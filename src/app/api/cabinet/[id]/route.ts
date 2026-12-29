import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { metric } from "@vercel/functions";
import { cabinetFiles, getDb } from "@/db";
import { getAuthenticatedContext } from "@/lib/api-auth";

const PatchFileSchema = z.object({
  name: z.string().min(1).max(160).optional(),
  folder: z.string().max(80).optional(),
  content: z.string().max(120000).optional(),
  pinnedForContext: z.boolean().optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = PatchFileSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Dados inválidos." }, { status: 400 });

  const d = parsed.data;
  const patch: Partial<typeof cabinetFiles.$inferInsert> = { updatedAt: new Date() };
  if (d.name !== undefined) patch.name = d.name;
  if (d.folder !== undefined) patch.folder = d.folder;
  if (d.content !== undefined) {
    patch.content = d.content;
    patch.sizeBytes = Buffer.byteLength(d.content, "utf8");
  }
  if (d.pinnedForContext !== undefined) patch.pinnedForContext = d.pinnedForContext;

  await getDb()
    .update(cabinetFiles)
    .set(patch)
    .where(and(eq(cabinetFiles.id, id), eq(cabinetFiles.houseId, ctx.house.id)));

  metric("agents_house.db.write", 1, { entity: "cabinet_file", action: "patch" });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  const { id } = await context.params;
  await getDb()
    .delete(cabinetFiles)
    .where(and(eq(cabinetFiles.id, id), eq(cabinetFiles.houseId, ctx.house.id)));
  metric("agents_house.db.write", 1, { entity: "cabinet_file", action: "delete" });
  return NextResponse.json({ ok: true });
}
