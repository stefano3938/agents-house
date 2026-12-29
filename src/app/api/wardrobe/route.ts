import { NextResponse } from "next/server";
import { z } from "zod";
import { metric } from "@vercel/functions";
import { getDb, wardrobeItems } from "@/db";
import { getAuthenticatedContext } from "@/lib/api-auth";
import { newId } from "@/lib/house-db";

const CreateWardrobeSchema = z.object({
  name: z.string().min(1).max(120),
  category: z.enum(["persona", "prompt_template", "skill"]).default("skill"),
  description: z.string().max(300).default(""),
  content: z.string().min(1).max(20000),
  tags: z.array(z.string().max(40)).max(10).default([]),
});

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = CreateWardrobeSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Item inválido." }, { status: 400 });

  const d = parsed.data;
  const now = new Date();
  const id = newId("wardrobe");

  await getDb().insert(wardrobeItems).values({
    id, houseId: ctx.house.id, name: d.name, category: d.category,
    description: d.description, content: d.content, tagsJson: d.tags, createdAt: now,
  });

  metric("agents_house.db.write", 1, { entity: "wardrobe", action: "create" });
  return NextResponse.json({
    ok: true,
    item: {
      id, name: d.name, category: d.category, description: d.description,
      content: d.content, tags: d.tags, createdAt: now.toISOString(),
    },
  });
}
