import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { metric } from "@vercel/functions";
import { getDb, providerKeys } from "@/db";
import { getAuthenticatedContext } from "@/lib/api-auth";
import { deleteProviderKeyForHouse, saveProviderKeyForHouse } from "@/lib/house-db";
import type { AIProviderId } from "@/types/house";

const CloudProviderEnum = z.enum([
  "openai",
  "anthropic",
  "google",
  "openrouter",
  "openai-compatible",
]);

const SaveKeySchema = z.object({
  provider: CloudProviderEnum,
  apiKey: z.string().min(4, "Chave de API muito curta.").max(400),
});

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  }
  const db = getDb();
  const rows = await db
    .select({ provider: providerKeys.provider, keyHint: providerKeys.keyHint })
    .from(providerKeys)
    .where(eq(providerKeys.houseId, ctx.house.id));

  const keys: Record<string, string> = {};
  for (const r of rows) keys[r.provider] = r.keyHint;
  return NextResponse.json({ ok: true, keys });
}

export async function PUT(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: "Faça login para salvar chaves criptografadas no banco." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const parsed = SaveKeySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message || "Chave de API inválida." },
      { status: 400 }
    );
  }

  const saved = await saveProviderKeyForHouse(
    ctx.house.id,
    parsed.data.provider as AIProviderId,
    parsed.data.apiKey
  );
  metric("agents_house.keys.updated", 1, { provider: parsed.data.provider, action: "save" });

  return NextResponse.json({
    ok: true,
    provider: saved.provider,
    keyHint: saved.keyHint,
  });
}

export async function DELETE(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: "Não autenticado." }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const provider = searchParams.get("provider") || "";
  const parsed = CloudProviderEnum.safeParse(provider);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Provedor inválido." }, { status: 400 });
  }

  await deleteProviderKeyForHouse(ctx.house.id, parsed.data as AIProviderId);
  metric("agents_house.keys.updated", 1, { provider: parsed.data, action: "delete" });

  return NextResponse.json({ ok: true, provider: parsed.data });
}
