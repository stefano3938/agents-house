import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { isAllowedLoopbackOrigin, runHouseAgent } from "@/lib/ai-runner";

const TestConnectionSchema = z.object({
  provider: z.enum([
    "simulation",
    "openai",
    "anthropic",
    "google",
    "openrouter",
    "openai-compatible",
    "opencode-local",
  ]),
  model: z.string().max(120).optional(),
  apiKey: z.string().max(400).optional(),
  customBaseUrl: z.string().max(300).optional(),
  opencodeServerUrl: z.string().max(300).optional(),
});

export async function POST(request: Request) {
  const startedAt = performance.now();
  let providerTag = "unknown";

  try {
    const body = await request.json();
    const parsed = TestConnectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Parâmetros de conexão inválidos." },
        { status: 400 }
      );
    }

    const { provider, model, apiKey, customBaseUrl, opencodeServerUrl } = parsed.data;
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

    if (provider === "opencode-local") {
      const baseUrl = (opencodeServerUrl || "http://127.0.0.1:4096").replace(/\/+$/, "");
      if (!isAllowedLoopbackOrigin(baseUrl)) {
        return NextResponse.json(
          {
            ok: false,
            error: "Apenas origens locais (http://127.0.0.1:<porta> ou http://localhost:<porta>) são permitidas.",
          },
          { status: 400 }
        );
      }

      const healthRes = await fetch(`${baseUrl}/global/health`, {
        signal: AbortSignal.timeout(4000),
      });
      if (!healthRes.ok) {
        throw new Error(`OpenCode respondeu HTTP ${healthRes.status}. Verifique se 'opencode serve --port 4096' está rodando.`);
      }
      const data = await healthRes.json().catch(() => ({}));
      metric("agents_house.connection.tested", 1, { outcome: "success", provider });
      return NextResponse.json({
        ok: true,
        provider,
        message: `OpenCode Local conectado em ${baseUrl}.`,
        runtimeInfo: data,
        latencyMs: Math.round(performance.now() - startedAt),
      });
    }

    const result = await runHouseAgent({
      agentName: "Verificador",
      agentRoleLabel: "Teste de Conexão",
      systemPrompt: "Responda apenas: Conexão OK.",
      skills: [],
      prompt: "Responda apenas 'Conexão OK'.",
      provider,
      model: model || "",
      apiKey,
      customBaseUrl,
      attachedDocs: [],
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
    metric("agents_house.connection.tested", 1, {
      outcome: "error",
      provider: providerTag,
    });
    const message =
      error instanceof Error ? error.message : "Falha ao validar conexão.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
