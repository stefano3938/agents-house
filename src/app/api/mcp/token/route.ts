import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { getAuthenticatedContext } from "@/lib/api-auth";
import { getOrRotateMcpToken } from "@/lib/house-db";

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: "Faça login para acessar o token MCP da sua casa." }, { status: 401 });
  }
  const { token, tokenHint } = await getOrRotateMcpToken(ctx.house.id, false);
  return NextResponse.json({ ok: true, houseId: ctx.house.id, token, tokenHint }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ ok: false, error: "Faça login para rotacionar o token MCP." }, { status: 401 });
  }
  const { token, tokenHint } = await getOrRotateMcpToken(ctx.house.id, true);
  metric("agents_house.mcp.token_rotated", 1, { outcome: "success" });
  return NextResponse.json({ ok: true, houseId: ctx.house.id, token, tokenHint }, { headers: { "Cache-Control": "no-store" } });
}
