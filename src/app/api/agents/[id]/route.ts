import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { metric } from "@vercel/functions";
import { getDb, houseAgents } from "@/db";
import { getAuthenticatedContext } from "@/lib/api-auth";

const PatchAgentSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  roleLabel: z.string().min(1).max(80).optional(),
  description: z.string().max(400).optional(),
  systemPrompt: z.string().max(48000).optional(),
  skills: z.array(z.string().max(60)).max(12).optional(),
  animalId: z.enum(["orca", "raposa", "coruja", "lobo", "gato", "corvo", "urso", "polvo"]).optional(),
  preferredDeskId: z.string().max(40).optional(),
  preferredBedId: z.string().max(40).optional(),
  status: z.enum(["idle", "walking", "working", "reading_cabinet", "needs_input", "completed", "error"]).optional(),
  currentAction: z.string().max(160).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = PatchAgentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Dados de atualização inválidos." }, { status: 400 });
  }

  const d = parsed.data;
  const patch: Partial<typeof houseAgents.$inferInsert> = { updatedAt: new Date() };
  if (d.name !== undefined) patch.name = d.name;
  if (d.roleLabel !== undefined) patch.roleLabel = d.roleLabel;
  if (d.description !== undefined) patch.description = d.description;
  if (d.systemPrompt !== undefined) patch.systemPrompt = d.systemPrompt;
  if (d.skills !== undefined) patch.skillsJson = d.skills;
  if (d.animalId !== undefined) patch.animalId = d.animalId;
  if (d.preferredDeskId !== undefined) patch.preferredDeskId = d.preferredDeskId;
  if (d.preferredBedId !== undefined) patch.preferredBedId = d.preferredBedId;
  if (d.status !== undefined) patch.status = d.status;
  if (d.currentAction !== undefined) patch.currentAction = d.currentAction;

  const db = getDb();
  await db
    .update(houseAgents)
    .set(patch)
    .where(and(eq(houseAgents.id, id), eq(houseAgents.houseId, ctx.house.id)));

  metric("agents_house.db.write", 1, { entity: "agent", action: "patch" });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  }
  const { id } = await context.params;
  const db = getDb();
  await db
    .delete(houseAgents)
    .where(and(eq(houseAgents.id, id), eq(houseAgents.houseId, ctx.house.id)));

  metric("agents_house.db.write", 1, { entity: "agent", action: "delete" });
  return NextResponse.json({ ok: true });
}
