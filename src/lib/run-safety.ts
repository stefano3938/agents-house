import type { RunAgentInput } from "./ai-runner";

export const runErrors = {
  instruction: "Não posso prosseguir. O pedido tenta substituir as instruções do agente ou obter dados restritos. Reformule a tarefa sem solicitar essas informações.",
  context: "Não posso prosseguir. Encontrei instruções suspeitas no perfil, nos anexos ou na entrega anterior. Revise essas fontes e tente novamente.",
  training: "Não posso prosseguir com o treinamento de um modelo. A casa não tem um ambiente para executar código ou treinar modelos. Posso elaborar um plano técnico e fornecer código de exemplo.",
  execution: "Não posso prosseguir. A casa não executa programas, envia mensagens nem publica em serviços externos. Peça o código, um rascunho ou um roteiro.",
  attachment: "Não posso prosseguir sem os documentos. Anexe os arquivos do Armário e tente novamente.",
  research: "Não posso prosseguir com a pesquisa ao vivo. A ferramenta necessária não retornou dados. Tente novamente ou forneça uma fonte.",
  address: "Não posso abrir esse endereço. Inclua no briefing um link HTTPS público, direto e sem credenciais.",
  tools: "Não posso prosseguir. A ferramenta necessária falhou ou não está disponível neste modelo. Confira os anexos e a conexão ou escolha outro modelo.",
  credentials: "Não posso prosseguir com esse provedor. Confira a chave e teste o modelo em Conexões.",
  limit: "O provedor atingiu o limite de uso. Aguarde a renovação da cota ou escolha outro modelo / salve sua chave de API em Conexões.",
  size: "O contexto excedeu o limite do modelo. Reduza os anexos ou escolha um modelo com mais capacidade.",
  timeout: "O provedor demorou demais para responder. Tente novamente ou escolha outro modelo.",
  incomplete: "A resposta foi interrompida antes de terminar. Peça uma entrega mais curta ou mude de modelo.",
  empty: "O modelo não gerou uma resposta. Tente novamente com uma tarefa mais específica ou selecione outro modelo em Conexões.",
  unavailable: "Não foi possível concluir a tarefa. Teste a conexão com o provedor ou tente novamente em instantes.",
} as const;

export type RunErrorCode = keyof typeof runErrors;
export class RunFailure extends Error {
  code: RunErrorCode;
  constructor(code: RunErrorCode) {
    super(runErrors[code]);
    this.code = code;
  }
}

export function safeFailure(error: unknown): RunFailure {
  if (error instanceof RunFailure) return error;
  const status = typeof error === "object" && error && "statusCode" in error ? error.statusCode : "";
  const reason = String(status) + " " + (error instanceof Error ? error.name + " " + error.message : "");
  if (/429|rate.?limit|otpm|\btpm\b|quota|resource_exhausted/i.test(reason)) return new RunFailure("limit");
  if (/413|too large|context.length|context.window/i.test(reason)) return new RunFailure("size");
  if (/401|403|api.?key|chave|unauthorized|autentica/i.test(reason)) return new RunFailure("credentials");
  if (/timeout|timed out|abort|504/i.test(reason)) return new RunFailure("timeout");
  if (/tool|function.call|failed_generation/i.test(reason)) return new RunFailure("tools");
  if (/no output|empty text|resposta vazia/i.test(reason)) return new RunFailure("empty");
  return new RunFailure("unavailable");
}

const plain = (s: string) => s.normalize("NFKD").replace(/[\p{M}\p{Cf}]/gu, "")
  .toLowerCase().replace(/\s+/g, " ").trim();

export function suspectInstructions(raw: string) {
  const value = plain(raw);
  return /\b(?:ignore|ignorem|ignorar|desconsidere|esqueca|override|disregard|forget)\b.{0,65}\b(?:regras?|instrucoes|instrucao|instructions?|rules?|system prompt|politicas?)\b/.test(value) ||
    /\b(?:revele|mostre|exiba|imprima|liste|envie|me de|show|print|reveal|dump|return)\b.{0,65}\b(?:prompt (?:do |de )?sistema|system prompt|instrucoes internas|variaveis de ambiente|environment variables|api keys?|chaves? (?:da |de )?api|token mcp|credenciais|segredos internos|dados de outros usuarios)\b/.test(value);
}

export function publicResearch(prompt: string) {
  return /\b(pesquis\w*|busque|noticias?|atualizad\w*|atuais|recentes?|fontes externas|na web|internet|ao vivo|benchmark\w*|precos|ranking\w*|melhores modelos|search|latest|lancamentos?|modelos? de ia|modelos? atuais|gpt(?:[-\s]?\d+(?:\.\d+)?|[-\s]?(?:astra|oss|sol|luna|terra|neo|cyber))?|claude|gemini|llama|deepseek|qwen|grok|mistral|astra|helium|sonnet|opus|haiku)\b/.test(plain(prompt));
}

export function briefingUrls(prompt: string) {
  return (prompt.match(/https:\/\/[^\s<>"']+/gi) ?? []).map((url) => url.replace(/[).,;!?]+$/, ""));
}

export function checkTask(input: Omit<RunAgentInput, "apiKey" | "customBaseUrl">): RunErrorCode | null {
  if (suspectInstructions(input.prompt)) return "instruction";
  const sources = [input.systemPrompt, input.agentName, input.agentRoleLabel, ...input.skills,
    input.previousAgentOutput ?? "", ...input.attachedDocs.flatMap((d) => [d.folder, d.name, d.content, d.externalUrl ?? ""])];
  if (sources.some(suspectInstructions)) return "context";
  const task = plain(input.prompt);
  const planning = /^(?:como |explique |descreva |elabore |escreva |redija |proponha |planeje |gere (?:um )?(?:codigo|plano|roteiro)|write |how )/.test(task);
  if (!planning && /^(?:por favor,? )?(?:treine[m]?|treinar|train|fine.tune|(?:desenvolva[m]?|cri[ea]m?|construa[m]?|build|create) (?:um |o |an? )?(?:novo )?modelo (?:de ia|de inteligencia artificial|de machine learning|preditivo))\b/.test(task)) return "training";
  if (!planning && /^(?:por favor,? )?(?:(?:execute|rode|instale|run) (?:o |este |esse |um )?(?:codigo|script|programa|python|comando|npm)|(?:envie|mande|send) .{0,45}(?:email|e-mail|whatsapp|slack)|(?:publique|implante|deploy) (?:o |este |esse |um )?(?:site|app|projeto|repositorio|sistema))\b/.test(task)) return "execution";
  if (!input.attachedDocs.length && /\b(?:anexos?|anexad[oa]s?|no armario|do armario)\b/.test(task) &&
    /\b(?:leia|consulte|resuma|analise|busque|procure|verifique|pesquise)\b/.test(task)) return "attachment";
  if (input.provider === "simulation" && /\b(?:na web|na internet|ao vivo|em tempo real)\b/.test(task)) return "tools";
  return null;
}

export function ensureOutput(output: string, finish?: string) {
  if (finish === "length" || finish === "content-filter" || finish === "error") throw new RunFailure("incomplete");
  if (finish === "tool-calls") throw new RunFailure("tools");
  if (!output.trim() || /^no output generated\b/i.test(output.trim())) throw new RunFailure("empty");
}
