import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getDb, houseAgents, taskRuns } from "@/db";
import { runHouseAgent } from "@/lib/ai-runner";
import { checkBackendLlamaRateLimit } from "@/lib/backend-llama";
import { getAuthenticatedContext } from "@/lib/api-auth";
import { getDecryptedProviderKey, newId } from "@/lib/house-db";
import type { AIProviderId } from "@/types/house";

const RunRequestSchema = z.object({
  agentId: z.string().max(80).optional(),
  title: z.string().max(140).optional(),
  chainGroupId: z.string().max(80).optional(),
  attachedFileIds: z.array(z.string().max(80)).max(12).default([]),
  agentName: z.string().min(1).max(80),
  agentRoleLabel: z.string().min(1).max(80),
  systemPrompt: z.string().max(48000).default(""),
  skills: z.array(z.string().max(60)).max(12).default([]),
  prompt: z.string().min(1, "Descreva a tarefa a ser delegada.").max(12000),
  provider: z.enum([
    "backend-llama", "simulation",
    "openai",
    "anthropic",
    "google",
    "openrouter",
    "openai-compatible",
  ]),
  model: z.string().max(120).default("agents-house-simulator-v1"),
  apiKey: z.string().max(400).optional(),
  customBaseUrl: z.string().max(300).optional(),
  attachedDocs: z
    .array(
      z.object({
        name: z.string().max(160),
        folder: z.string().max(80),
        content: z.string().max(24000),
        externalUrl: z.string().max(400).optional(),
      })
    )
    .max(8)
    .default([]),
  previousAgentOutput: z.string().max(12000).optional(),
});

export async function POST(request: Request) {
  const startedAt = performance.now();
  let providerTag = "unknown";

  try {
    const body = await request.json();
    const parsed = RunRequestSchema.safeParse(body);

    if (!parsed.success) {
      metric("agents_house.task.executed", 1, { outcome: "validation_error" });
      return NextResponse.json(
        {
          ok: false,
          error: "Dados inválidos na solicitação de delegação.",
          issues: parsed.error.issues.map((i) => i.message),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    providerTag = data.provider;

    const authCtx = await getAuthenticatedContext();
    let effectiveApiKey = data.apiKey?.trim() || undefined;
    const effectiveBaseUrl = data.customBaseUrl?.trim() || authCtx?.house.customBaseUrl;

    if (data.provider === "backend-llama") {
      const rlKey = authCtx?.house.id || request.headers.get("x-forwarded-for") || "anon";
      const rl = checkBackendLlamaRateLimit(rlKey);
      if (!rl.allowed) {
        return NextResponse.json(
          { ok: false, error: "Limite horário do Llama gratuito atingido (20 execuções/hora). Aguarde ou salve sua chave de API na aba Conexões." },
          { status: 429 }
        );
      }
    }

    if (!effectiveApiKey && authCtx && data.provider !== "simulation" && data.provider !== "backend-llama") {
      effectiveApiKey = await getDecryptedProviderKey(
        authCtx.house.id,
        data.provider as AIProviderId
      );
    }

    const result = await runHouseAgent({
      agentName: data.agentName,
      agentRoleLabel: data.agentRoleLabel,
      systemPrompt: data.systemPrompt,
      skills: data.skills,
      prompt: data.prompt,
      provider: data.provider,
      model: data.model,
      apiKey: effectiveApiKey,
      customBaseUrl: effectiveBaseUrl,
      attachedDocs: data.attachedDocs,
      previousAgentOutput: data.previousAgentOutput,
    });

    const now = new Date();
    const taskId = newId("task");

    if (authCtx) {
      const db = getDb();
      await db.insert(taskRuns).values({
        id: taskId,
        houseId: authCtx.house.id,
        agentId: data.agentId || "agent",
        agentName: data.agentName,
        title: (data.title || data.prompt.slice(0, 60)).slice(0, 140),
        prompt: data.prompt,
        chainGroupId: data.chainGroupId ?? null,
        status: "completed",
        mode: result.mode,
        provider: result.provider,
        model: result.model,
        attachedFileIdsJson: data.attachedFileIds,
        output: result.output,
        tokensReported: result.tokensReported,
        latencyMs: result.latencyMs,
        createdAt: now,
        completedAt: now,
      });

      if (data.agentId) {
        const existing = await db
          .select()
          .from(houseAgents)
          .where(and(eq(houseAgents.id, data.agentId), eq(houseAgents.houseId, authCtx.house.id)))
          .limit(1);

        if (existing[0]) {
          await db
            .update(houseAgents)
            .set({
              status: "idle",
              currentAction: "Entrega concluída",
              lastOutput: result.output,
              tasksRun: existing[0].tasksRun + 1,
              tokensReported:
                result.tokensReported !== null
                  ? (existing[0].tokensReported ?? 0) + result.tokensReported
                  : existing[0].tokensReported,
              lastLatencyMs: result.latencyMs,
              updatedAt: now,
            })
            .where(eq(houseAgents.id, existing[0].id));
        }
      }
    }

    metric("agents_house.task.executed", 1, { outcome: "success", provider: providerTag, mode: result.mode });
    metric("agents_house.task.duration_ms", performance.now() - startedAt, { provider: providerTag });

    return NextResponse.json({ ok: true, taskId, ...result });
  } catch (error) {
    metric("agents_house.task.executed", 1, { outcome: "error", provider: providerTag });
    metric("agents_house.task.duration_ms", performance.now() - startedAt, { provider: providerTag });
    const message = error instanceof Error ? error.message : "Erro inesperado ao executar o agente.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
