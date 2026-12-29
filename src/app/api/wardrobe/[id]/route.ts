import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, wardrobeItems } from "@/db";
import { getAuthenticatedContext } from "@/lib/api-auth";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  const { id } = await context.params;
  await getDb()
    .delete(wardrobeItems)
    .where(and(eq(wardrobeItems.id, id), eq(wardrobeItems.houseId, ctx.house.id)));
  return NextResponse.json({ ok: true });
}
