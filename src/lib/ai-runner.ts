import { generateText, type LanguageModel } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { AIProviderId } from "@/types/house";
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
}

export interface RunAgentOutput {
  output: string;
  mode: "real" | "simulation";
  provider: AIProviderId;
  model: string;
  tokensReported: number | null;
  latencyMs: number;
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
          doc.content.length > 4500
            ? `${doc.content.slice(0, 4500)}\n...[trecho resumido]`
            : doc.content;
        const linkNote = doc.externalUrl ? `\nLink externo: ${doc.externalUrl}` : "";
        return `### Documento ${idx + 1}: ${doc.folder}/${doc.name}${linkNote}\n${truncated}`;
      })
      .join("\n\n");
    sections.push(`## Documentos consultados no Armário (Drive da Casa)\n${formattedDocs}`);
  }

  if (previousAgentOutput) {
    sections.push(
      `## Entrega do agente anterior na cadeia\n${previousAgentOutput.slice(0, 4500)}`
    );
  }

  return sections.join("\n\n");
}

export function isAllowedHttpsEndpoint(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function resolveLanguageModel(input: RunAgentInput): {
  model: LanguageModel;
  resolvedModelId: string;
} {
  const apiKey = input.apiKey?.trim() || "";
  const resolvedModelId = normalizeModelForProvider(input.provider, input.model);

  switch (input.provider) {
    case "backend-llama": {
      const cfg = getBackendLlamaConfig();
      if (!cfg) {
        throw new Error(
          "Llama no Backend ainda não foi ativado no servidor. Configure GROQ_API_KEY (gratuito sem cartão em console.groq.com), CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID, HF_TOKEN ou OLLAMA_HOST nas variáveis de ambiente."
        );
      }
      const modelId = resolveBackendLlamaModel(input.model, cfg);
      const llamaClient = createOpenAICompatible({
        name: "backend-llama",
        baseURL: cfg.baseURL,
        apiKey: cfg.apiKey,
        headers: cfg.extraHeaders,
      });
      return {
        model: llamaClient.chatModel(modelId),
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

  const output = `> **Modo Demonstração (Simulação)** — Nenhuma chave de API externa foi consumida. Ative **Llama no Backend** ou salve uma chave Gemini, OpenAI, Anthropic ou OpenRouter na aba **Conexões** para respostas de LLMs reais.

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
  };
}

export async function runHouseAgent(input: RunAgentInput): Promise<RunAgentOutput> {
  const startedAt = performance.now();

  if (input.provider === "simulation") {
    return runSimulation(input, startedAt);
  }

  const { model, resolvedModelId } = resolveLanguageModel(input);
  const contextBlock = buildContextBlock(input.attachedDocs, input.previousAgentOutput);

  const instructions = [
    `Você é ${input.agentName}, atuando como ${input.agentRoleLabel} dentro da plataforma Agents House.`,
    input.systemPrompt,
    input.skills.length > 0 ? `Suas especialidades: ${input.skills.join(", ")}.` : "",
    "Responda de forma clara, objetiva e estruturada em Markdown em português brasileiro, sem usar emojis.",
  ]
    .filter(Boolean)
    .join("\n");

  const fullPrompt = [contextBlock, `## Tarefa delegada\n${input.prompt}`]
    .filter(Boolean)
    .join("\n\n");

  const result = await generateText({
    model,
    instructions,
    prompt: fullPrompt,
    maxOutputTokens: input.provider === "backend-llama" ? 1200 : 1600,
  });

  const usage = result.usage;
  let tokensReported: number | null = null;
  if (usage) {
    if (typeof usage.totalTokens === "number") {
      tokensReported = usage.totalTokens;
    } else if (
      typeof usage.inputTokens === "number" ||
      typeof usage.outputTokens === "number"
    ) {
      tokensReported = (usage.inputTokens ?? 0) + (usage.outputTokens ?? 0);
    }
  }

  return {
    output: result.text || "(O modelo retornou uma resposta vazia.)",
    mode: "real",
    provider: input.provider,
    model: resolvedModelId,
    tokensReported,
    latencyMs: Math.round(performance.now() - startedAt),
  };
}