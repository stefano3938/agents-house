import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "Agents House",
    version: "1.0.0",
    database: "none (v1 local browser storage + IndexedDB Drive)",
    providers: [
      "simulation",
      "openai",
      "anthropic",
      "google",
      "openrouter",
      "openai-compatible",
      "opencode-local",
    ],
    mcpEndpoint: "/api/mcp",
    timestamp: new Date().toISOString(),
  });
}
