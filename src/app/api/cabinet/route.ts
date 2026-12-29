import { NextResponse } from "next/server";
import { z } from "zod";
import { metric } from "@vercel/functions";
import { cabinetFiles, getDb } from "@/db";
import { getAuthenticatedContext } from "@/lib/api-auth";
import { newId } from "@/lib/house-db";

const CreateFileSchema = z.object({
  name: z.string().min(1).max(160),
  folder: z.string().max(80).default("Geral"),
  kind: z.enum(["markdown", "note", "json", "upload", "gdrive_link"]).default("markdown"),
  mimeType: z.string().max(120).default("text/markdown"),
  sizeBytes: z.number().int().min(0).max(50_000_000).optional(),
  content: z.string().max(120000).default(""),
  externalUrl: z.string().max(500).optional(),
  tags: z.array(z.string().max(40)).max(12).default([]),
  pinnedForContext: z.boolean().default(true),
  createdBy: z.string().max(80).optional(),
});

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const parsed = CreateFileSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: "Arquivo inválido." }, { status: 400 });

  const d = parsed.data;
  const now = new Date();
  const id = newId("file");
  const sizeBytes = d.sizeBytes ?? Buffer.byteLength(d.content, "utf8");
  const createdBy = d.createdBy || ctx.user.name;

  await getDb().insert(cabinetFiles).values({
    id,
    houseId: ctx.house.id,
    name: d.name,
    folder: d.folder,
    kind: d.kind,
    mimeType: d.mimeType,
    sizeBytes,
    content: d.content,
    externalUrl: d.externalUrl ?? null,
    tagsJson: d.tags,
    pinnedForContext: d.pinnedForContext,
    createdBy,
    createdAt: now,
    updatedAt: now,
  });

  metric("agents_house.db.write", 1, { entity: "cabinet_file", action: "create" });
  return NextResponse.json({
    ok: true,
    file: {
      id, name: d.name, folder: d.folder, kind: d.kind, mimeType: d.mimeType,
      sizeBytes, content: d.content, externalUrl: d.externalUrl, tags: d.tags,
      pinnedForContext: d.pinnedForContext, createdBy,
      createdAt: now.toISOString(), updatedAt: now.toISOString(),
    },
  });
}
