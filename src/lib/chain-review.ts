import type { AIProviderId } from "@/types/house";

export interface HandoffRules {
  minChars: number;
  requiredTerms: string[];
}

export interface ExecutionDetails {
  inputTokens: number | null;
  outputTokens: number | null;
  estimatedUsd: number | null;
  priceSource: "included" | "simulation" | "OpenRouter" | "Vercel AI Gateway" | null;
  review?: HandoffRules & { issues: string[] };
}

const normalize = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

export function reviewHandoff(output: string, rules: HandoffRules) {
  const issues: string[] = [];
  const content = normalize(output);
  if (!content || output.trim().length < rules.minChars) {
    issues.push(`Entrega com ${output.trim().length} caracteres. Mínimo de ${rules.minChars}.`);
  }
  if (output.length > 12000) {
    issues.push("A entrega excede os 12.000 caracteres aceitos pela próxima etapa.");
  }
  const missing = rules.requiredTerms.filter((term) => {
    const needle = normalize(term);
    if (!needle) return true;
    for (let i = content.indexOf(needle); i >= 0; i = content.indexOf(needle, i + 1)) {
      const left = content[i - 1] ?? "";
      const right = content[i + needle.length] ?? "";
      if (/[\p{L}\d]/u.test(needle[0]) && /[\p{L}\d]/u.test(left)) continue;
      if (/\d$/.test(needle) ? /\d/.test(right) : /\p{L}$/u.test(needle) && /\p{L}/u.test(right)) continue;
      return false;
    }
    return true;
  });
  if (missing.length) issues.push(`Faltou incluir ${missing.join(" · ")}.`);
  return { ...rules, issues };
}

export interface CatalogModel {
  id: string;
  pricing?: { prompt?: string; completion?: string };
}

export function executionDetails(
  run: { provider: AIProviderId; model: string; inputTokens?: number; outputTokens?: number },
  catalog: CatalogModel[]
): ExecutionDetails {
  const { provider, model, inputTokens, outputTokens } = run;
  const details: ExecutionDetails = {
    inputTokens: inputTokens ?? null, outputTokens: outputTokens ?? null,
    estimatedUsd: null, priceSource: null,
  };
  if (provider === "simulation" || provider === "backend-llama") {
    details.estimatedUsd = 0;
    details.priceSource = provider === "simulation" ? "simulation" : "included";
    return details;
  }
  if (provider === "openai-compatible" || inputTokens == null || outputTokens == null) return details;
  const id = provider === "openrouter" ? model : `${provider}/${model}`;
  const rates = catalog.find((entry) => entry?.id === id)?.pricing;
  if (typeof rates?.prompt !== "string" || typeof rates.completion !== "string" ||
      !rates.prompt.trim() || !rates.completion.trim()) return details;
  const input = Number(rates.prompt);
  const output = Number(rates.completion);
  const total = input * inputTokens + output * outputTokens;
  if (input >= 0 && output >= 0 && Number.isFinite(total)) {
    details.estimatedUsd = total;
    details.priceSource = provider === "openrouter" ? "OpenRouter" : "Vercel AI Gateway";
  }
  return details;
}
