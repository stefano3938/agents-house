import { NextResponse } from "next/server";
import { hasDatabaseConfigured } from "@/db";
import { isGoogleOAuthConfigured } from "@/lib/auth";
import { getBackendLlamaStatus } from "@/lib/backend-llama";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "Agents House",
    version: "0.3.1",
    database: hasDatabaseConfigured() ? "neon-postgres" : "unconfigured",
    auth: {
      engine: "better-auth",
      emailPassword: true,
      googleOAuth: isGoogleOAuthConfigured(),
    },
    backendLlama: getBackendLlamaStatus(),
    providers: [
      "backend-llama",
      "google",
      "openai",
      "anthropic",
      "openrouter",
      "openai-compatible",
      "simulation",
    ],
    mcpEndpoint: "/api/mcp",
    timestamp: new Date().toISOString(),
  });
}