import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { safeFailure } from "@/lib/run-safety";
import { isAllowedHttpsEndpoint, runHouseAgent } from "@/lib/ai-runner";
import { getAuthenticatedContext } from "@/lib/api-auth";
import { getDecryptedProviderKey } from "@/lib/house-db";
import type { AIProviderId } from "@/types/house";

const TestConnectionSchema = z.object({
  provider: z.enum([
    "backend-llama", "simulation",
    "openai",
    "anthropic",
    "google",
    "openrouter",
    "openai-compatible",
  ]),
  model: z.string().max(120).optional(),
  apiKey: z.string().max(400).optional(),
  customBaseUrl: z.string().max(300).optional(),
});

export async function POST(request: Request) {
  const startedAt = performance.now();
  let providerTag = "unknown";

  try {
    const body = await request.json();
    const parsed = TestConnectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Parâmetros de conexão inválidos." }, { status: 400 });
    }

    const { provider, model, apiKey, customBaseUrl } = parsed.data;
    providerTag = provider;

    if (provider === "simulation") {
      metric("agents_house.connection.tested", 1, { outcome: "success", provider });
      return NextResponse.json({
        ok: true,
        provider,
        message: "Modo Demonstração ativo e pronto para uso sem chave de API.",
        latencyMs: Math.round(performance.now() - startedAt),
      });
    }

    const authCtx = await getAuthenticatedContext();
    let effectiveKey = apiKey?.trim() || undefined;
    const effectiveBaseUrl = customBaseUrl?.trim() || authCtx?.house.customBaseUrl;

    if (!effectiveKey && authCtx && provider !== "backend-llama") {
      effectiveKey = await getDecryptedProviderKey(authCtx.house.id, provider as AIProviderId);
    }

    if (provider === "openai-compatible" && (!effectiveBaseUrl || !isAllowedHttpsEndpoint(effectiveBaseUrl))) {
      return NextResponse.json(
        { ok: false, error: "Apenas endpoints HTTPS públicos válidos são aceitos na web." },
        { status: 400 }
      );
    }

    const result = await runHouseAgent({
      agentName: "Verificador",
      agentRoleLabel: "Teste de Conexão",
      systemPrompt: "Responda apenas: Conexão OK.",
      skills: [],
      prompt: "Responda apenas 'Conexão OK'.",
      provider,
      model: model || "",
      apiKey: effectiveKey,
      customBaseUrl: effectiveBaseUrl,
      attachedDocs: [], disableTools: true,
    });

    metric("agents_house.connection.tested", 1, { outcome: "success", provider });
    return NextResponse.json({
      ok: true,
      provider,
      model: result.model,
      message: `Conexão validada com sucesso (${result.latencyMs} ms).`,
      tokensReported: result.tokensReported,
      latencyMs: result.latencyMs,
    });
  } catch (error) {
    metric("agents_house.connection.tested", 1, { outcome: "error", provider: providerTag });
    const message = safeFailure(error).message;
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
