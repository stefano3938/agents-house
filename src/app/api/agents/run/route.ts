import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { getDb, houseAgents, taskRuns } from "@/db";
import {
  runHouseAgent,
  streamHouseAgent,
  type RunAgentOutput,
} from "@/lib/ai-runner";
import { checkBackendLlamaRateLimit } from "@/lib/backend-llama";
import { getAuthenticatedContext } from "@/lib/api-auth";
import { getDecryptedProviderKey, newId } from "@/lib/house-db";
import { MAX_STORED_DOC_CHARS } from "@/lib/cabinet-context";
import type { AIProviderId } from "@/types/house";
import { briefingUrls, checkTask, runErrors, safeFailure } from "@/lib/run-safety";
import { isPublicHttpsUrl } from "@/lib/public-fetch";
import { executionDetails, reviewHandoff, type CatalogModel, type ExecutionDetails } from "@/lib/chain-review";

const RunRequestSchema = z.object({
  agentId: z.string().max(80).optional(),
  title: z.string().max(140).optional(),
  chainGroupId: z.string().max(80).optional(),
  handoff: z.object({
    minChars: z.number().int().min(1).max(12000),
    requiredTerms: z.array(z.string().trim().min(1).max(80)).max(10),
  }).optional(),
  attachedFileIds: z.array(z.string().max(80)).max(12).default([]),
  agentName: z.string().min(1).max(80),
  agentRoleLabel: z.string().min(1).max(80),
  systemPrompt: z.string().max(48000).default(""),
  skills: z.array(z.string().max(60)).max(12).default([]),
  prompt: z.string().min(1, "Descreva a tarefa a ser delegada.").max(12000),
  provider: z.enum([
    "backend-llama",
    "simulation",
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
        content: z.string().max(MAX_STORED_DOC_CHARS),
        externalUrl: z.string().max(400).optional(),
      })
    )
    .max(8)
    .default([]),
  previousAgentOutput: z.string().max(12000).optional(),
  stream: z.boolean().optional().default(false),
});

async function priceCatalog(provider: AIProviderId): Promise<CatalogModel[]> {
  if (provider === "simulation" || provider === "backend-llama" || provider === "openai-compatible") return [];
  const url = provider === "openrouter"
    ? "https://openrouter.ai/api/v1/models"
    : "https://ai-gateway.vercel.sh/v1/models";
  try {
    const response = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(3000) });
    if (!response.ok) return [];
    const catalog = await response.json();
    return Array.isArray(catalog.data) ? catalog.data : [];
  } catch {
    return [];
  }
}

async function persistTaskResult(
  authCtx: NonNullable<Awaited<ReturnType<typeof getAuthenticatedContext>>>,
  data: z.infer<typeof RunRequestSchema>,
  result: RunAgentOutput,
  taskId: string,
  details: ExecutionDetails
) {
  const now = new Date();
  const db = getDb();
  await db.insert(taskRuns).values({
    id: taskId,
    houseId: authCtx.house.id,
    agentId: data.agentId || "agent",
    agentName: data.agentName,
    title: (data.title || data.prompt.slice(0, 60)).slice(0, 140),
    prompt: data.prompt,
    chainGroupId: data.chainGroupId ?? null,
    details,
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
      .where(
        and(eq(houseAgents.id, data.agentId), eq(houseAgents.houseId, authCtx.house.id))
      )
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

    const issue = checkTask(data) ?? (briefingUrls(data.prompt).some((url) => !isPublicHttpsUrl(url)) ? "address" : null);
    if (issue) {
      metric("agents_house.task.blocked", 1, { reason: issue });
      return NextResponse.json({ ok: false, code: issue, error: runErrors[issue] }, { status: 422 });
    }

    const authCtx = await getAuthenticatedContext();
    let effectiveApiKey = data.apiKey?.trim() || undefined;
    const effectiveBaseUrl = data.customBaseUrl?.trim() || authCtx?.house.customBaseUrl;

    if (authCtx && data.agentId) {
      const [agent] = await getDb().select({ id: houseAgents.id }).from(houseAgents)
        .where(and(eq(houseAgents.id, data.agentId), eq(houseAgents.houseId, authCtx.house.id))).limit(1);
      if (!agent) return NextResponse.json({ ok: false, error: "Selecione um agente desta casa." }, { status: 403 });
    }

    if (data.provider === "backend-llama") {
      const rlKey = authCtx?.house.id || request.headers.get("x-forwarded-for") || "anon";
      const rl = checkBackendLlamaRateLimit(rlKey);
      if (!rl.allowed) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Limite horário do Llama gratuito atingido (25 execuções/hora). Aguarde ou salve sua chave de API na aba Conexões.",
          },
          { status: 429 }
        );
      }
    }

    if (
      !effectiveApiKey &&
      authCtx &&
      data.provider !== "simulation" &&
      data.provider !== "backend-llama"
    ) {
      effectiveApiKey = await getDecryptedProviderKey(
        authCtx.house.id,
        data.provider as AIProviderId
      );
    }

    if (data.provider === "openai-compatible" && (!effectiveBaseUrl || !isPublicHttpsUrl(effectiveBaseUrl))) {
      return NextResponse.json({ ok: false, code: "address", error: runErrors.address }, { status: 400 });
    }
    if (data.provider !== "backend-llama" && data.provider !== "simulation" && !effectiveApiKey) {
      return NextResponse.json({ ok: false, code: "credentials", error: runErrors.credentials }, { status: 422 });
    }

    const runnerInput = {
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
    };

    const catalog = priceCatalog(data.provider);
    const finishRun = async (result: RunAgentOutput, taskId: string) => {
      const details = executionDetails(result, await catalog);
      if (data.handoff) {
        details.review = reviewHandoff(result.output, data.handoff);
        metric("agents_house.chain.handoff", 1, {
          outcome: details.review.issues.length ? "blocked" : "passed",
        });
      }
      if (authCtx) await persistTaskResult(authCtx, data, result, taskId, details);
      return { ok: true, taskId, ...result, details };
    };

    if (data.stream) {
      const encoder = new TextEncoder();
      const taskId = newId("task");

      const stream = new ReadableStream({
        async start(controller) {
          const send = (payload: Record<string, unknown>) => {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
          };

          try {
            const result = await streamHouseAgent(runnerInput, (ev) => {
              send(ev as unknown as Record<string, unknown>);
            });

            const payload = await finishRun(result, taskId);

            metric("agents_house.task.executed", 1, {
              outcome: "success",
              provider: providerTag,
              mode: result.mode,
              delivery: "stream",
            });
            metric("agents_house.task.duration_ms", performance.now() - startedAt, {
              provider: providerTag,
              delivery: "stream",
            });

            send({ type: "done", ...payload });
          } catch (err) {
            metric("agents_house.task.executed", 1, {
              outcome: "error",
              provider: providerTag,
              delivery: "stream",
            });
            metric("agents_house.task.duration_ms", performance.now() - startedAt, {
              provider: providerTag,
              delivery: "stream",
            });
            const failure = safeFailure(err);
            send({ type: "error", ok: false, code: failure.code, error: failure.message });
          } finally {
            controller.close();
          }
        },
      });

      return new Response(stream, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
        },
      });
    }

    const result = await runHouseAgent(runnerInput);
    const taskId = newId("task");

    const payload = await finishRun(result, taskId);

    metric("agents_house.task.executed", 1, {
      outcome: "success",
      provider: providerTag,
      mode: result.mode,
      delivery: "json",
    });
    metric("agents_house.task.duration_ms", performance.now() - startedAt, {
      provider: providerTag,
      delivery: "json",
    });

    return NextResponse.json(payload);
  } catch (error) {
    metric("agents_house.task.executed", 1, { outcome: "error", provider: providerTag });
    metric("agents_house.task.duration_ms", performance.now() - startedAt, {
      provider: providerTag,
    });
    const failure = safeFailure(error);
    return NextResponse.json({ ok: false, code: failure.code, error: failure.message }, { status: 502 });
  }
}