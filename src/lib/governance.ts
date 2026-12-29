import type { GovernanceCheckResult, PiiFinding } from "@/types/house";

interface Detector {
  type: PiiFinding["type"];
  label: string;
  regex: RegExp;
  placeholder: string;
}

const DETECTORS: Detector[] = [
  {
    type: "api_key",
    label: "Chave de API / Token sensível",
    regex: /\b(?:sk-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{30,}|gh[pousr]_[A-Za-z0-9]{20,})\b/g,
    placeholder: "[CHAVE_API_OCULTADA]",
  },
  {
    type: "cpf",
    label: "CPF (dado pessoal LGPD)",
    regex: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g,
    placeholder: "[CPF_OCULTADO]",
  },
  {
    type: "cnpj",
    label: "CNPJ",
    regex: /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g,
    placeholder: "[CNPJ_OCULTADO]",
  },
  {
    type: "credit_card",
    label: "Possível número de cartão",
    regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
    placeholder: "[CARTAO_OCULTADO]",
  },
  {
    type: "email",
    label: "Endereço de e-mail",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    placeholder: "[EMAIL_OCULTADO]",
  },
  {
    type: "phone",
    label: "Telefone brasileiro",
    regex: /\b(?:\+55\s?)?\(?\d{2}\)?\s?9?\d{4}-\d{4}\b/g,
    placeholder: "[TELEFONE_OCULTADO]",
  },
];

function maskPreview(value: string): string {
  if (value.length <= 6) return "***";
  return `${value.slice(0, 3)}***${value.slice(-2)}`;
}

export function inspectPromptGovernance(
  prompt: string,
  options: {
    piiGuardEnabled?: boolean;
    redactPiiAutomatically?: boolean;
    maxPromptChars?: number;
  } = {}
): { sanitizedPrompt: string; report: GovernanceCheckResult } {
  const {
    piiGuardEnabled = true,
    redactPiiAutomatically = false,
    maxPromptChars = 8192,
  } = options;

  const findings: PiiFinding[] = [];
  const warnings: string[] = [];
  let sanitizedPrompt = prompt;

  if (prompt.length > maxPromptChars) {
    warnings.push(
      `Prompt excede o limite configurado de ${maxPromptChars} caracteres (${prompt.length} caracteres).`
    );
  }

  if (piiGuardEnabled) {
    for (const detector of DETECTORS) {
      const matches = prompt.match(detector.regex);
      if (matches && matches.length > 0) {
        findings.push({
          type: detector.type,
          label: detector.label,
          matchPreview: maskPreview(matches[0]),
          count: matches.length,
        });
        if (redactPiiAutomatically) {
          sanitizedPrompt = sanitizedPrompt.replace(
            detector.regex,
            detector.placeholder
          );
        }
      }
    }
  }

  if (findings.length > 0 && !redactPiiAutomatically) {
    warnings.push(
      "Foram detectados dados potencialmente sensíveis (LGPD/segurança). Recomenda-se ativar a anonimização automática antes do envio a APIs externas."
    );
  }

  const hasApiLeak = findings.some((f) => f.type === "api_key");
  if (hasApiLeak) {
    warnings.push(
      "Atenção crítica: possível credencial/chave de API encontrada no corpo do texto."
    );
  }

  return {
    sanitizedPrompt,
    report: {
      passed: warnings.length === 0 && !hasApiLeak,
      hasPii: findings.length > 0,
      findings,
      redactedApplied: findings.length > 0 && redactPiiAutomatically,
      warnings,
    },
  };
}

export const ETHICAL_PRINCIPLES = [
  {
    id: "transparencia",
    title: "Transparência e Honestidade de Estado",
    description:
      "Todo conteúdo gerado por IA exibe selo claro de origem. Métricas ausentes são exibidas como 'Não reportado', nunca como zeros artificiais; o Modo Simulação é sempre rotulado explicitamente.",
  },
  {
    id: "privacidade",
    title: "Privacidade por Design (LGPD & Zero-DB na v1)",
    description:
      "Na v1 não existe banco de dados centralizado: chaves de API, histórico e o Armário (Drive da Casa) residem apenas no navegador do usuário, com detector de PII/credenciais antes de envios externos.",
  },
  {
    id: "supervisao",
    title: "Supervisão Humana (Human-in-the-Loop)",
    description:
      "Os agentes atuam como copilotos sob delegação explícita. Ações sensíveis podem exigir revisão humana, e o usuário mantém controle total sobre prompts, arquivos anexados e auditoria.",
  },
  {
    id: "rastreabilidade",
    title: "Rastreabilidade e Auditoria",
    description:
      "Cada delegação, alteração no Armário, teste de conexão e alerta ético é registrado em trilha de auditoria local exportável em JSON ou CSV para prestação de contas organizacional.",
  },
] as const;
