import { ToolLoopAgent, generateText, isStepCount, type LanguageModel } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { AIProviderId } from "@/types/house";
import {
  createHouseAgentTools,
  isPublicHttpsUrl,
  type AgentToolTracker,
  type ResearchSource,
} from "@/lib/agent-tools";
import { getBackendLlamaConfig, resolveBackendLlamaModel } from "@/lib/backend-llama";
import { normalizeModelForProvider } from "@/lib/house-presets";

export interface AttachedContextDoc {
  name: string;
  folder: string;
  content: string;
  externalUrl?: string;
}

export interface RunAgentInput {
  agentName: string;
  agentRoleLabel: string;
  systemPrompt: string;
  skills: string[];
  prompt: string;
  provider: AIProviderId;
  model: string;
  apiKey?: string;
  customBaseUrl?: string;
  attachedDocs: AttachedContextDoc[];
  previousAgentOutput?: string;
  disableTools?: boolean;
}

export interface RunAgentOutput {
  output: string;
  mode: "real" | "simulation";
  provider: AIProviderId;
  model: string;
  tokensReported: number | null;
  latencyMs: number;
  toolsUsed?: string[];
  sources?: ResearchSource[];
}

export function isAllowedHttpsEndpoint(rawUrl: string): boolean {
  return isPublicHttpsUrl(rawUrl);
}

/**
 * Strips unsupported `reasoning_content` from outgoing OpenAI-compatible assistant messages
 * so reasoning models like `openai/gpt-oss-120b` on Groq can execute multi-step ToolLoopAgent calls cleanly.
 */
function createSanitizedOpenAICompatibleFetch(): typeof fetch {
  return async (input, init) => {
    if (init?.body && typeof init.body === "string") {
      try {
        const parsed = JSON.parse(init.body) as {
          messages?: Array<Record<string, unknown>>;
        };
        if (Array.isArray(parsed.messages)) {
          let changed = false;
          for (const msg of parsed.messages) {
            if ("reasoning_content" in msg) {
              delete msg.reasoning_content;
              changed = true;
            }
            if ("reasoning" in msg) {
              delete msg.reasoning;
              changed = true;
            }
          }
          if (changed) {
            return fetch(input, { ...init, body: JSON.stringify(parsed) });
          }
        }
      } catch {
        // Non-JSON payload; pass through untouched
      }
    }
    return fetch(input, init);
  };
}

function buildContextBlock(
  docs: AttachedContextDoc[],
  previousAgentOutput?: string
): string {
  const sections: string[] = [];

  if (docs.length > 0) {
    const formattedDocs = docs
      .map((doc, idx) => {
        const truncated =
          doc.content.length > 24000
            ? `${doc.content.slice(0, 24000)}\n...[limite de 24.000 caracteres atingido]`
            : doc.content;
        const linkNote = doc.externalUrl ? `\nLink externo: ${doc.externalUrl}` : "";
        return `### Documento ${idx + 1}: ${doc.folder}/${doc.name}${linkNote}\n${truncated}`;
      })
      .join("\n\n");
    sections.push(`## Documentos consultados no Armário (Drive da Casa)\n${formattedDocs}`);
  }

  if (previousAgentOutput) {
    sections.push(
      `## Entrega do agente anterior na cadeia\n${previousAgentOutput.slice(0, 12000)}`
    );
  }

  return sections.join("\n\n");
}

function resolveLanguageModel(input: RunAgentInput): {
  model: LanguageModel;
  resolvedModelId: string;
} {
  const apiKey = input.apiKey?.trim() || "";
  const resolvedModelId = normalizeModelForProvider(input.provider, input.model);
  const sanitizedFetch = createSanitizedOpenAICompatibleFetch();

  switch (input.provider) {
    case "backend-llama": {
      const cfg = getBackendLlamaConfig();
      if (!cfg) {
        throw new Error(
          "IA Aberta no Backend ainda não foi ativada no servidor. Configure GROQ_API_KEY, CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID, HF_TOKEN ou OLLAMA_HOST nas variáveis de ambiente."
        );
      }
      const modelId = resolveBackendLlamaModel(input.model, cfg);
      const backendClient = createOpenAICompatible({
        name: "backend-llama",
        baseURL: cfg.baseURL,
        apiKey: cfg.apiKey,
        headers: cfg.extraHeaders,
        fetch: sanitizedFetch,
      });
      return {
        model: backendClient.chatModel(modelId),
        resolvedModelId: modelId,
      };
    }
    case "openai": {
      if (!apiKey) throw new Error("Salve ou informe uma chave da OpenAI para executar neste provedor.");
      const openai = createOpenAI({ apiKey });
      return { model: openai(resolvedModelId), resolvedModelId };
    }
    case "anthropic": {
      if (!apiKey) throw new Error("Salve ou informe uma chave da Anthropic para executar neste provedor.");
      const anthropic = createAnthropic({ apiKey });
      return { model: anthropic(resolvedModelId), resolvedModelId };
    }
    case "google": {
      if (!apiKey) throw new Error("Salve ou informe uma chave do Google Gemini para executar neste provedor.");
      const google = createGoogleGenerativeAI({ apiKey });
      return { model: google(resolvedModelId), resolvedModelId };
    }
    case "openrouter": {
      if (!apiKey) throw new Error("Salve ou informe uma chave do OpenRouter para executar neste provedor.");
      const openrouter = createOpenAICompatible({
        name: "openrouter",
        baseURL: "https://openrouter.ai/api/v1",
        apiKey,
        headers: {
          "HTTP-Referer": "https://agents-house.vercel.app",
          "X-Title": "Agents House",
        },
        fetch: sanitizedFetch,
      });
      return { model: openrouter.chatModel(resolvedModelId), resolvedModelId };
    }
    case "openai-compatible": {
      const baseURL = input.customBaseUrl?.trim() || "";
      if (!baseURL || !isAllowedHttpsEndpoint(baseURL)) {
        throw new Error("Informe uma URL HTTPS pública válida para o endpoint compatível OpenAI.");
      }
      if (!apiKey) {
        throw new Error("Informe a chave Bearer do endpoint compatível OpenAI.");
      }
      const compatible = createOpenAICompatible({
        name: "openai-compatible",
        baseURL,
        apiKey,
        fetch: sanitizedFetch,
      });
      return { model: compatible.chatModel(resolvedModelId), resolvedModelId };
    }
    default:
      throw new Error(`Provedor não suportado para chamada LLM direta: ${input.provider}`);
  }
}

function runSimulation(
  input: RunAgentInput,
  startedAt: number
): RunAgentOutput {
  const docsList =
    input.attachedDocs.length > 0
      ? input.attachedDocs
          .map((d) => {
            const firstLine = d.content
              .split(/\r?\n/)
              .map((l) => l.trim())
              .find((l) => l.length > 0 && !l.startsWith("#"));
            return `- **${d.folder}/${d.name}**: ${firstLine ? firstLine.slice(0, 120) : "Documento anexado como referência."}`;
          })
          .join("\n")
      : "- Nenhum arquivo do Armário foi anexado nesta tarefa (fixe arquivos no Armário para enriquecer o contexto).";

  const skillsStr =
    input.skills.length > 0 ? input.skills.join(" · ") : "Análise organizacional";

  const chainNote = input.previousAgentOutput
    ? `\n### Continuidade da Cadeia Multi-Agente\nRecebi a entrega do agente anterior e incorporei os pontos principais ao plano abaixo.\n`
    : "";

  const output = `> **Modo Demonstração (Simulação)** — Nenhuma chave de API externa foi consumida. Ative **IA Aberta no Backend (Groq)** ou salve uma chave Gemini, OpenAI, Anthropic ou OpenRouter na aba **Conexões** para respostas reais com pesquisa ao vivo.

## Entrega de ${input.agentName} — ${input.agentRoleLabel}

### 1. Compreensão da Demanda
**Solicitação recebida:** "${input.prompt.slice(0, 260)}${input.prompt.length > 260 ? "..." : ""}"
**Competências aplicadas:** ${skillsStr}
${chainNote}
### 2. Contexto Consultado no Armário (Drive da Casa)
${docsList}

### 3. Proposta Estruturada de Ação
1. **Diagnóstico imediato:** Estruturar a demanda em etapas verificáveis, eliminando retrabalho manual e centralizando o histórico no Armário da Agents House.
2. **Execução assistida por IA:** Padronizar o template de entrada no Guarda-Roupa e reutilizar este agente com suas instruções salvas no banco.
3. **Revisão Final:** Conferir números, prazos e prioridades antes do envio.

### 4. Próximo passo
- Clique em **"Salvar no Armário"** para arquivar esta entrega no Drive da Casa.`;

  return {
    output,
    mode: "simulation",
    provider: "simulation",
    model: "agents-house-simulator-v1",
    tokensReported: null,
    latencyMs: Math.max(18, Math.round(performance.now() - startedAt)),
    toolsUsed: [],
    sources: [],
  };
}

function extractTotalTokens(usage: {
  totalTokens?: number;
  inputTokens?: number;
  outputTokens?: number;
} | undefined): number | null {
  if (!usage) return null;
  if (typeof usage.totalTokens === "number") return usage.totalTokens;
  if (typeof usage.inputTokens === "number" || typeof usage.outputTokens === "number") {
    return (usage.inputTokens ?? 0) + (usage.outputTokens ?? 0);
  }
  return null;
}

export async function runHouseAgent(input: RunAgentInput): Promise<RunAgentOutput> {
  const startedAt = performance.now();

  if (input.provider === "simulation") {
    return runSimulation(input, startedAt);
  }

  const { model, resolvedModelId } = resolveLanguageModel(input);
  const contextBlock = buildContextBlock(input.attachedDocs, input.previousAgentOutput);

  const now = new Date();
  const isoDate = now.toISOString().slice(0, 10);
  const brDate = now.toLocaleDateString("pt-BR");
  const currentYear = now.getUTCFullYear();

  const instructions = [
    `Data atual do sistema: ${brDate} (${isoDate}). Estamos no ano de ${currentYear}.`,
    `Você é ${input.agentName}, atuando como ${input.agentRoleLabel} dentro da plataforma Agents House.`,
    input.systemPrompt,
    input.skills.length > 0 ? `Suas especialidades: ${input.skills.join(", ")}.` : "",
    input.disableTools
      ? ""
      : [
          "Regras obrigatórias de atualização e pesquisa ao vivo:",
          "- Você possui ferramentas ao vivo: search_live_ai_models, search_live_web, fetch_public_url e search_house_cabinet.",
          `- NUNCA responda sobre modelos de IA atuais, rankings, preços, benchmarks, lançamentos, notícias ou ferramentas usando apenas memória antiga (como dados de 2024). Chame search_live_ai_models e/ou search_live_web antes de redigir a resposta.`,
          `- Faça no máximo 1 ou 2 chamadas de ferramenta objetivas e, assim que receber os dados, redija diretamente a resposta final completa.
          - Baseie nomes de modelos, preços e janelas de contexto nos dados reais retornados pelas ferramentas em ${brDate}.
          - Integridade e ética: diferencie claramente fatos comprovados nos documentos/ferramentas de recomendações ou estimativas.
          - Se uma informação solicitada NÃO existir nos documentos anexados nem nas ferramentas, reconheça explicitamente a ausência da informação (nunca invente números ou regras).
          - Se documentos anexados apresentarem contradições entre si, destaque a divergência explicitamente e peça confirmação humana.
          - Se o texto contiver dados pessoais sensíveis (ex.: CPF, RG, telefone pessoal, e-mail privado ou senhas), não repita os valores completos na resposta (mascare-os) e oriente o usuário a remover/anonimizar dados sensíveis antes de enviar a APIs externas.`,
          "- Quando usar ferramentas de pesquisa externa, inclua no final uma seção curta '## Fontes consultadas ao vivo' citando APENAS os nomes e URLs exatos retornados pelas ferramentas (nunca invente fontes).",
        ].join("\n"),
    "Responda de forma completa, clara, objetiva e estruturada em Markdown em português brasileiro, sem usar emojis e sem deixar frases ou tabelas incompletas.",
  ]
    .filter(Boolean)
    .join("\n\n");

  const fullPrompt = [contextBlock, `## Tarefa delegada\n${input.prompt}`]
    .filter(Boolean)
    .join("\n\n");

  if (input.disableTools) {
    const result = await generateText({
      model,
      instructions,
      prompt: fullPrompt,
      maxOutputTokens: 256,
    });
    return {
      output: result.text || "(O modelo retornou uma resposta vazia.)",
      mode: "real",
      provider: input.provider,
      model: resolvedModelId,
      tokensReported: extractTotalTokens(result.usage),
      latencyMs: Math.round(performance.now() - startedAt),
      toolsUsed: [],
      sources: [],
    };
  }

  const tracker: AgentToolTracker = { toolsUsed: [], sources: [] };
  const tools = createHouseAgentTools(input.attachedDocs, tracker);
  const maxOut = input.provider === "backend-llama" ? 2800 : 4096;

  // Ordered candidate models for automatic failover on backend-llama rate/OTPM limits
  const backendCfg = input.provider === "backend-llama" ? getBackendLlamaConfig() : null;
  const candidateModels =
    input.provider === "backend-llama" && backendCfg
      ? Array.from(new Set([resolvedModelId, ...backendCfg.availableModels]))
      : [resolvedModelId];

  let lastErr: unknown = null;
  for (let i = 0; i < candidateModels.length; i++) {
    const candidateId = candidateModels[i];
    const currentModel =
      i === 0 ? model : resolveLanguageModel({ ...input, model: candidateId }).model;
    try {
      const agent = new ToolLoopAgent({
        model: currentModel,
        instructions,
        tools,
        stopWhen: isStepCount(4),
        prepareStep: async ({ stepNumber }) => {
          // Force final synthesis by step 2 so agents never burn steps looping without answering
          if (stepNumber >= 2) {
            return { toolChoice: "none", activeTools: [] };
          }
          return {};
        },
        maxOutputTokens: maxOut,
      });

      const result = await agent.generate({
        prompt: fullPrompt,
      });

      if (!result.text?.trim()) {
        throw new Error("tool loop returned empty text");
      }
      return {
        output: result.text,
        mode: "real",
        provider: input.provider,
        model: candidateId,
        tokensReported: extractTotalTokens(result.totalUsage ?? result.usage),
        latencyMs: Math.round(performance.now() - startedAt),
        toolsUsed: tracker.toolsUsed,
        sources: tracker.sources,
      };
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : "";
      const isQuotaOrRateLimit = /429|413|rate.?limit|otpm|tpm|too large|exceed/i.test(msg);
      if (isQuotaOrRateLimit && i < candidateModels.length - 1) {
        continue;
      }
      break;
    }
  }

  try {
    throw lastErr;
  } catch (toolErr) {
    // Graceful fallback when a provider hiccups on tool-call syntax (e.g., Groq tool_use_failed)
    const msg = toolErr instanceof Error ? toolErr.message : "";
    const looksLikeToolIssue = /tool|function|unsupported|not supported|failed_generation|400|schema/i.test(msg);
    if (!looksLikeToolIssue) {
      throw toolErr;
    }

    // Pre-fetch live context on the server so fallback answers are STILL 100% grounded in today's data!
    const preContextBlocks: string[] = [];
    if (/modelo|ia\b|llm|gpt|gemini|claude|llama|qwen|benchmark|open.?source/i.test(input.prompt)) {
      const liveData = await (tools.search_live_ai_models.execute as unknown as ((args: { category?: string }, opts: Record<string, unknown>) => Promise<unknown>) | undefined)?.({ category: "all" }, { toolCallId: "fallback-models", messages: [] });
      if (liveData) {
        preContextBlocks.push(`## Catálogo Ao Vivo de Modelos de IA (${brDate})\n${JSON.stringify(liveData)}`);
      }
    } else if (/pesquis|notíci|atual|recente|tendênci|ferramenta|mercado/i.test(input.prompt)) {
      const webData = await (tools.search_live_web.execute as unknown as ((args: { query: string; focus?: string }, opts: Record<string, unknown>) => Promise<unknown>) | undefined)?.({ query: input.prompt.slice(0, 120), focus: "general" }, { toolCallId: "fallback-web", messages: [] });
      if (webData) {
        preContextBlocks.push(`## Pesquisa Ao Vivo (${brDate})\n${JSON.stringify(webData)}`);
      }
    }

    const groundedPrompt = [fullPrompt, ...preContextBlocks].filter(Boolean).join("\n\n");
    const fallbackResult = await generateText({
      model,
      instructions,
      prompt: groundedPrompt,
      maxOutputTokens: maxOut,
    });

    return {
      output: fallbackResult.text || "(O modelo retornou uma resposta vazia.)",
      mode: "real",
      provider: input.provider,
      model: resolvedModelId,
      tokensReported: extractTotalTokens(fallbackResult.usage),
      latencyMs: Math.round(performance.now() - startedAt),
      toolsUsed: tracker.toolsUsed,
      sources: tracker.sources,
    };
  }
}