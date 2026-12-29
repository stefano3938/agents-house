import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { metric } from "@vercel/functions";
import { getDb, houseAgents, houses } from "@/db";
import { getAuthenticatedContext } from "@/lib/api-auth";
import {
  loadFullHouseBundle,
  newId,
  saveProviderKeyForHouse,
} from "@/lib/house-db";
import {
  ROLE_TEMPLATES,
  SIGNATURE_HOUSE_FURNITURE,
  createAgentFromTemplate,
} from "@/lib/house-presets";
import type { AIProviderId } from "@/types/house";

const ProviderEnum = z.enum([
  "backend-llama", "simulation",
  "openai",
  "anthropic",
  "google",
  "openrouter",
  "openai-compatible",
]);

const PatchHouseSchema = z.object({
  houseName: z.string().min(1).max(80).optional(),
  defaultProvider: ProviderEnum.optional(),
  models: z.record(z.string(), z.string().max(120)).optional(),
  customBaseUrl: z.string().max(300).optional(),
  pauseMotion: z.boolean().optional(),
  setupComplete: z.boolean().optional(),
});

const SetupHouseSchema = z.object({
  quickDemo: z.boolean().optional(),
  houseName: z.string().min(1).max(80).optional(),
  defaultProvider: ProviderEnum.optional(),
  models: z.record(z.string(), z.string().max(120)).optional(),
  customBaseUrl: z.string().max(300).optional(),
  apiKeys: z.record(z.string(), z.string().max(400)).optional(),
  agents: z
    .array(
      z.object({
        id: z.string().max(80).optional(),
        name: z.string().min(1).max(80),
        role: z.string().max(40).default("researcher"),
        roleLabel: z.string().min(1).max(80),
        description: z.string().max(400).default(""),
        systemPrompt: z.string().max(48000).default(""),
        skills: z.array(z.string().max(60)).max(12).default([]),
        animalId: z.string().max(30).default("orca"),
        preferredDeskId: z.string().max(40).optional(),
        preferredBedId: z.string().max(40).optional(),
      })
    )
    .max(8)
    .optional(),
});

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  }
  const bundle = await loadFullHouseBundle(ctx.user);
  return NextResponse.json({ ok: true, ...bundle });
}

export async function PATCH(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const parsed = PatchHouseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Dados inválidos." }, { status: 400 });
  }

  const d = parsed.data;
  const db = getDb();
  const patch: Partial<typeof houses.$inferInsert> = { updatedAt: new Date() };
  if (d.houseName !== undefined) patch.name = d.houseName;
  if (d.defaultProvider !== undefined) patch.defaultProvider = d.defaultProvider;
  if (d.models !== undefined) patch.modelsJson = d.models;
  if (d.customBaseUrl !== undefined) patch.customBaseUrl = d.customBaseUrl;
  if (d.pauseMotion !== undefined) patch.pauseMotion = d.pauseMotion;
  if (d.setupComplete !== undefined) patch.setupComplete = d.setupComplete;

  await db.update(houses).set(patch).where(eq(houses.id, ctx.house.id));
  metric("agents_house.db.write", 1, { entity: "house", action: "patch" });

  const bundle = await loadFullHouseBundle(ctx.user);
  return NextResponse.json({ ok: true, ...bundle });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const parsed = SetupHouseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Configuração da casa inválida." }, { status: 400 });
  }

  const d = parsed.data;
  const db = getDb();
  const now = new Date();

  const houseName =
    d.houseName?.trim() ||
    (ctx.user.organization.toLowerCase().startsWith("casa")
      ? ctx.user.organization
      : `Casa de ${ctx.user.organization || ctx.user.name}`);

  await db
    .update(houses)
    .set({
      name: houseName,
      defaultProvider: d.defaultProvider ?? ctx.house.defaultProvider,
      modelsJson: d.models ?? ctx.house.modelsJson,
      customBaseUrl: d.customBaseUrl ?? ctx.house.customBaseUrl,
      setupComplete: true,
      updatedAt: now,
    })
    .where(eq(houses.id, ctx.house.id));

  // Encrypt and save any API keys entered during setup
  if (d.apiKeys) {
    for (const [prov, keyVal] of Object.entries(d.apiKeys)) {
      if (keyVal && keyVal.trim().length > 0 && prov !== "simulation" && prov !== "backend-llama") {
        await saveProviderKeyForHouse(ctx.house.id, prov as AIProviderId, keyVal.trim());
      }
    }
  }

  // Replace agents list if supplied or quickDemo requested
  const desks = SIGNATURE_HOUSE_FURNITURE.filter((f) => f.kind === "desk");
  const beds = SIGNATURE_HOUSE_FURNITURE.filter((f) => f.kind === "bed");

  const incomingAgents =
    d.agents && d.agents.length > 0
      ? d.agents
      : d.quickDemo
        ? [
            createAgentFromTemplate(ROLE_TEMPLATES[0], 0, SIGNATURE_HOUSE_FURNITURE),
            createAgentFromTemplate(ROLE_TEMPLATES[1], 1, SIGNATURE_HOUSE_FURNITURE),
            createAgentFromTemplate(ROLE_TEMPLATES[2], 2, SIGNATURE_HOUSE_FURNITURE),
          ]
        : null;

  if (incomingAgents) {
    await db.delete(houseAgents).where(eq(houseAgents.houseId, ctx.house.id));
    await db.insert(houseAgents).values(
      incomingAgents.slice(0, 8).map((a, idx) => ({
        id: a.id && a.id.startsWith("agent_") ? a.id : newId("agent"),
        houseId: ctx.house.id,
        name: a.name,
        role: a.role,
        roleLabel: a.roleLabel,
        description: a.description ?? "",
        systemPrompt: a.systemPrompt ?? "",
        skillsJson: a.skills ?? [],
        animalId: a.animalId ?? "orca",
        preferredDeskId: a.preferredDeskId ?? desks[idx % desks.length]?.id ?? null,
        preferredBedId: a.preferredBedId ?? beds[idx % beds.length]?.id ?? null,
        status: "idle",
        currentAction: "Descansando no dormitório",
        tasksRun: 0,
        sortOrder: idx,
        createdAt: now,
        updatedAt: now,
      }))
    );
  }

  metric("agents_house.db.write", 1, { entity: "house", action: "setup" });
  const bundle = await loadFullHouseBundle(ctx.user);
  return NextResponse.json({ ok: true, ...bundle });
}
