import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { metric } from "@vercel/functions";
import { getDb, houseAgents } from "@/db";
import { getAuthenticatedContext } from "@/lib/api-auth";
import { newId } from "@/lib/house-db";
import { SIGNATURE_HOUSE_FURNITURE } from "@/lib/house-presets";

const CreateAgentSchema = z.object({
  name: z.string().min(1).max(80),
  role: z.string().max(40).default("researcher"),
  roleLabel: z.string().min(1).max(80),
  description: z.string().max(400).default(""),
  systemPrompt: z.string().max(48000).default(""),
  skills: z.array(z.string().max(60)).max(12).default([]),
  animalId: z.enum(["orca", "raposa", "coruja", "lobo", "gato", "corvo", "urso", "polvo"]).default("orca"),
  preferredDeskId: z.string().max(40).optional(),
  preferredBedId: z.string().max(40).optional(),
});

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const parsed = CreateAgentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Dados do agente inválidos." }, { status: 400 });
  }

  const db = getDb();
  const existing = await db
    .select({ id: houseAgents.id })
    .from(houseAgents)
    .where(eq(houseAgents.houseId, ctx.house.id));

  if (existing.length >= 8) {
    return NextResponse.json({ ok: false, error: "Limite máximo de 8 agentes na casa." }, { status: 400 });
  }

  const desks = SIGNATURE_HOUSE_FURNITURE.filter((f) => f.kind === "desk");
  const beds = SIGNATURE_HOUSE_FURNITURE.filter((f) => f.kind === "bed");
  const d = parsed.data;
  const idx = existing.length;
  const now = new Date();
  const id = newId("agent");

  await db.insert(houseAgents).values({
    id,
    houseId: ctx.house.id,
    name: d.name,
    role: d.role,
    roleLabel: d.roleLabel,
    description: d.description,
    systemPrompt: d.systemPrompt,
    skillsJson: d.skills,
    animalId: d.animalId,
    preferredDeskId: d.preferredDeskId ?? desks[idx % desks.length]?.id ?? null,
    preferredBedId: d.preferredBedId ?? beds[idx % beds.length]?.id ?? null,
    status: "idle",
    currentAction: "Descansando no dormitório",
    tasksRun: 0,
    sortOrder: idx,
    createdAt: now,
    updatedAt: now,
  });

  metric("agents_house.db.write", 1, { entity: "agent", action: "create" });
  return NextResponse.json({
    ok: true,
    agent: {
      id,
      name: d.name,
      role: d.role,
      roleLabel: d.roleLabel,
      description: d.description,
      systemPrompt: d.systemPrompt,
      skills: d.skills,
      animalId: d.animalId,
      preferredDeskId: d.preferredDeskId ?? desks[idx % desks.length]?.id,
      preferredBedId: d.preferredBedId ?? beds[idx % beds.length]?.id,
      status: "idle",
      currentAction: "Descansando no dormitório",
      stats: { tasksRun: 0, tokensReported: null, lastLatencyMs: null },
      createdAt: now.toISOString(),
    },
  });
}
