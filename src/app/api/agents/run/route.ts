import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { runHouseAgent } from "@/lib/ai-runner";
import { inspectPromptGovernance } from "@/lib/governance";

const RunRequestSchema = z.object({
  agentName: z.string().min(1).max(80),
  agentRoleLabel: z.string().min(1).max(80),
  systemPrompt: z.string().max(4000).default(""),
  skills: z.array(z.string().max(60)).max(12).default([]),
  prompt: z.string().min(1, "Descreva a tarefa a ser delegada.").max(12000),
  provider: z.enum([
    "simulation",
    "openai",
    "anthropic",
    "google",
    "openrouter",
    "openai-compatible",
    "opencode-local",
  ]),
  model: z.string().max(120).default("agents-house-simulator-v1"),
  apiKey: z.string().max(400).optional(),
  customBaseUrl: z.string().max(300).optional(),
  opencodeServerUrl: z.string().max(300).optional(),
  opencodeSessionId: z.string().max(120).optional(),
  attachedDocs: z
    .array(
      z.object({
        name: z.string().max(160),
        folder: z.string().max(80),
        content: z.string().max(12000),
        externalUrl: z.string().max(400).optional(),
      })
    )
    .max(8)
    .default([]),
  previousAgentOutput: z.string().max(6000).optional(),
  governance: z
    .object({
      piiGuardEnabled: z.boolean().default(true),
      redactPiiAutomatically: z.boolean().default(true),
      maxPromptChars: z.number().int().min(200).max(12000).default(8192),
    })
    .optional(),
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

    const { sanitizedPrompt, report } = inspectPromptGovernance(data.prompt, {
      piiGuardEnabled: data.governance?.piiGuardEnabled ?? true,
      redactPiiAutomatically: data.governance?.redactPiiAutomatically ?? true,
      maxPromptChars: data.governance?.maxPromptChars ?? 8192,
    });

    const result = await runHouseAgent({
      agentName: data.agentName,
      agentRoleLabel: data.agentRoleLabel,
      systemPrompt: data.systemPrompt,
      skills: data.skills,
      prompt: sanitizedPrompt,
      provider: data.provider,
      model: data.model,
      apiKey: data.apiKey,
      customBaseUrl: data.customBaseUrl,
      opencodeServerUrl: data.opencodeServerUrl,
      opencodeSessionId: data.opencodeSessionId,
      attachedDocs: data.attachedDocs,
      previousAgentOutput: data.previousAgentOutput,
    });

    metric("agents_house.task.executed", 1, {
      outcome: "success",
      provider: providerTag,
      mode: result.mode,
    });
    metric("agents_house.task.duration_ms", performance.now() - startedAt, {
      provider: providerTag,
    });

    return NextResponse.json({
      ok: true,
      ...result,
      governance: report,
    });
  } catch (error) {
    metric("agents_house.task.executed", 1, {
      outcome: "error",
      provider: providerTag,
    });
    metric("agents_house.task.duration_ms", performance.now() - startedAt, {
      provider: providerTag,
    });

    const message =
      error instanceof Error
        ? error.message
        : "Erro inesperado ao executar o agente.";

    return NextResponse.json(
      { ok: false, error: message },
      { status: 500 }
    );
  }
}
