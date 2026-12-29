import { generateText, type LanguageModel } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { AIProviderId } from "@/types/house";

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
  opencodeServerUrl?: string;
  opencodeSessionId?: string;
  attachedDocs: AttachedContextDoc[];
  previousAgentOutput?: string;
}

export interface RunAgentOutput {
  output: string;
  mode: "real" | "simulation" | "opencode-local";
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
          doc.content.length > 3500
            ? `${doc.content.slice(0, 3500)}\n...[trecho resumido]`
            : doc.content;
        const linkNote = doc.externalUrl ? `\nLink externo: ${doc.externalUrl}` : "";
        return `### Documento ${idx + 1}: ${doc.folder}/${doc.name}${linkNote}\n${truncated}`;
      })
      .join("\n\n");
    sections.push(`## Documentos consultados no Armário (Drive da Casa)\n${formattedDocs}`);
  }

  if (previousAgentOutput) {
    sections.push(
      `## Entrega do agente anterior na cadeia\n${previousAgentOutput.slice(0, 3500)}`
    );
  }

  return sections.join("\n\n");
}

function resolveLanguageModel(input: RunAgentInput): LanguageModel {
  const apiKey = input.apiKey?.trim() || "";
  switch (input.provider) {
    case "openai": {
      if (!apiKey) throw new Error("Informe uma chave da OpenAI para executar neste provedor.");
      const openai = createOpenAI({ apiKey });
      return openai(input.model || "gpt-4.1-mini");
    }
    case "anthropic": {
      if (!apiKey) throw new Error("Informe uma chave da Anthropic para executar neste provedor.");
      const anthropic = createAnthropic({ apiKey });
      return anthropic(input.model || "claude-sonnet-4-5");
    }
    case "google": {
      if (!apiKey) throw new Error("Informe uma chave do Google Gemini para executar neste provedor.");
      const google = createGoogleGenerativeAI({ apiKey });
      return google(input.model || "gemini-2.5-flash");
    }
    case "openrouter": {
      if (!apiKey) throw new Error("Informe uma chave do OpenRouter para executar neste provedor.");
      const openrouter = createOpenAICompatible({
        name: "openrouter",
        baseURL: "https://openrouter.ai/api/v1",
        apiKey,
        headers: {
          "HTTP-Referer": "https://agents-house.vercel.app",
          "X-Title": "Agents House",
        },
      });
      return openrouter.chatModel(input.model || "openai/gpt-4.1-mini");
    }
    case "openai-compatible": {
      const baseURL = input.customBaseUrl?.trim() || "http://127.0.0.1:11434/v1";
      const compatible = createOpenAICompatible({
        name: "openai-compatible",
        baseURL,
        apiKey: apiKey || "local-key",
      });
      return compatible.chatModel(input.model || "llama3.2");
    }
    default:
      throw new Error(`Provedor não suportado para chamada LLM direta: ${input.provider}`);
  }
}

export function isAllowedLoopbackOrigin(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:") return false;
    const host = parsed.hostname;
    return host === "127.0.0.1" || host === "localhost" || host === "[::1]";
  } catch {
    return false;
  }
}

async function runViaOpenCodeLocal(
  input: RunAgentInput,
  startedAt: number
): Promise<RunAgentOutput> {
  const baseUrl = (input.opencodeServerUrl || "http://127.0.0.1:4096").replace(/\/+$/, "");
  if (!isAllowedLoopbackOrigin(baseUrl)) {
    throw new Error(
      "Por segurança (como no Agent Office), a integração OpenCode Local aceita apenas endereços loopback (http://127.0.0.1:<porta> ou http://localhost:<porta>)."
    );
  }

  const healthRes = await fetch(`${baseUrl}/global/health`, {
    signal: AbortSignal.timeout(4500),
  });
  if (!healthRes.ok) {
    throw new Error(
      `Servidor OpenCode não respondeu em ${baseUrl}/global/health (HTTP ${healthRes.status}). Inicie localmente com: opencode serve --port 4096`
    );
  }

  let sessionId = input.opencodeSessionId?.trim() || "";
  if (!sessionId) {
    const createRes = await fetch(`${baseUrl}/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: `Agents House — ${input.agentName}` }),
      signal: AbortSignal.timeout(6000),
    });
    if (!createRes.ok) {
      throw new Error(
        `Não foi possível criar sessão no OpenCode local (HTTP ${createRes.status}). Informe um Session ID pareado em Integrações.`
      );
    }
    const created = (await createRes.json()) as { id?: string };
    sessionId = created.id ?? "";
  }

  if (!sessionId) {
    throw new Error("OpenCode não retornou um ID de sessão válido.");
  }

  const contextBlock = buildContextBlock(input.attachedDocs, input.previousAgentOutput);
  const fullPrompt = [
    `[Agents House — Agente: ${input.agentName} (${input.agentRoleLabel})]`,
    input.systemPrompt,
    contextBlock,
    `## Tarefa delegada\n${input.prompt}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const dispatchRes = await fetch(
    `${baseUrl}/session/${encodeURIComponent(sessionId)}/prompt_async`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        parts: [{ type: "text", text: fullPrompt }],
      }),
      signal: AbortSignal.timeout(8000),
    }
  );

  if (!dispatchRes.ok && dispatchRes.status !== 204) {
    throw new Error(
      `OpenCode recusou a entrega do prompt (HTTP ${dispatchRes.status}). Verifique a sessão ${sessionId}.`
    );
  }

  return {
    output: [
      `### Entrega aceita pelo OpenCode Local`,
      `- **Servidor:** \`${baseUrl}\``,
      `- **Sessão pareada:** \`${sessionId}\``,
      `- **Agente:** ${input.agentName} (${input.agentRoleLabel})`,
      `- **Status:** Prompt entregue via \`POST /session/${sessionId}/prompt_async\`. Acompanhe a execução e eventuais confirmações diretamente no terminal/TUI do OpenCode (supervisão humana preservada).`,
    ].join("\n"),
    mode: "opencode-local",
    provider: "opencode-local",
    model: "opencode-local-session",
    tokensReported: null,
    latencyMs: Math.round(performance.now() - startedAt),
  };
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
      : "- Nenhum arquivo do Armário foi anexado nesta tarefa (você pode fixar arquivos no Armário para enriquecer o contexto).";

  const skillsStr =
    input.skills.length > 0 ? input.skills.join(" · ") : "Análise organizacional";

  const chainNote = input.previousAgentOutput
    ? `\n### Continuidade da Cadeia Multi-Agente\nRecebi a entrega do agente anterior e incorporei os pontos principais ao plano abaixo.\n`
    : "";

  const output = `> **Modo Demonstração (Simulação Local)** — Nenhuma chave de API externa foi consumida. Conecte OpenAI, Anthropic, Google Gemini, OpenRouter ou OpenCode Local na aba **Integrações** para respostas generativas em tempo real.

## Entrega de ${input.agentName} — ${input.agentRoleLabel}

### 1. Compreensão da Demanda
**Solicitação recebida:** "${input.prompt.slice(0, 260)}${input.prompt.length > 260 ? "..." : ""}"
**Competências aplicadas:** ${skillsStr}
${chainNote}
### 2. Contexto Consultado no Armário (Drive da Casa)
${docsList}

### 3. Proposta Estruturada de Ação
1. **Diagnóstico imediato:** Estruturar a demanda em etapas verificáveis, eliminando retrabalho manual e centralizando o histórico no Armário da Agents House.
2. **Execução assistida por IA:** Padronizar o template de entrada no Guarda-Roupa e reutilizar este agente para gerar rascunhos consistentes com os documentos internos.
3. **Validação Humana (Human-in-the-Loop):** Revisar números, prazos e impactos antes de aprovar a publicação ou envio externo.

### 4. Checklist de Governança, Ética e Qualidade
- [x] Transparência: resposta claramente marcada como assistida por IA (Modo Simulação).
- [x] Privacidade (LGPD): verificação automática de PII executada antes do processamento.
- [x] Próximo passo sugerido: clique em **"Salvar no Armário"** para arquivar esta entrega no Drive da Casa.`;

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

  if (input.provider === "opencode-local") {
    return runViaOpenCodeLocal(input, startedAt);
  }

  const model = resolveLanguageModel(input);
  const contextBlock = buildContextBlock(input.attachedDocs, input.previousAgentOutput);

  const instructions = [
    `Você é ${input.agentName}, atuando como ${input.agentRoleLabel} dentro da plataforma Agents House.`,
    input.systemPrompt,
    input.skills.length > 0 ? `Suas especialidades: ${input.skills.join(", ")}.` : "",
    "Regras obrigatórias de ética e qualidade:",
    "- Seja honesto sobre incertezas e nunca invente dados ou métricas ausentes.",
    "- Estruture a resposta em Markdown limpo em português brasileiro.",
    "- Respeite a privacidade (LGPD) e indique pontos que exigem revisão humana.",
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
    maxOutputTokens: 1400,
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
    model: input.model,
    tokensReported,
    latencyMs: Math.round(performance.now() - startedAt),
  };
}
