"use client";

import React, { useState } from "react";
import { Download, ShieldCheck, ShieldAlert } from "lucide-react";
import type { AuditEntry, GovernanceSettings } from "@/types/house";
import { ETHICAL_PRINCIPLES, inspectPromptGovernance } from "@/lib/governance";

interface GovernancePanelProps {
  governance: GovernanceSettings;
  auditLog: AuditEntry[];
  onChangeGovernance: (next: GovernanceSettings) => void;
  onExportBackup: () => void;
  onNotify: (msg: string) => void;
}

export function GovernancePanel({
  governance,
  auditLog,
  onChangeGovernance,
  onExportBackup,
  onNotify,
}: GovernancePanelProps) {
  const [sampleText, setSampleText] = useState(
    "Favor revisar o contrato do cliente João Silva, CPF 123.456.789-00, contato joao@empresa.com.br."
  );

  const testCheck = inspectPromptGovernance(sampleText, {
    piiGuardEnabled: governance.piiGuardEnabled,
    redactPiiAutomatically: governance.redactPiiAutomatically,
    maxPromptChars: governance.maxPromptChars,
  });

  function exportAuditCsv() {
    const headers = ["timestamp", "category", "severity", "actor", "summary"];
    const rows = auditLog.map((e) =>
      [e.timestamp, e.category, e.severity, e.actor, e.summary]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `agents-house-auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Trilha de auditoria exportada em CSV.");
  }

  return (
    <div className="space-y-4">
      <div className="ah-card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" style={{ color: "var(--green)" }} />
          <h3 className="font-bold text-sm">Guardrails de Ética, LGPD e Qualidade</h3>
        </div>

        <div className="space-y-2.5 text-xs">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={governance.piiGuardEnabled}
              onChange={(e) =>
                onChangeGovernance({ ...governance, piiGuardEnabled: e.target.checked })
              }
              className="mt-0.5"
            />
            <span>
              <strong>Detector de PII e Credenciais (LGPD):</strong> identifica CPF, CNPJ, e-mail,
              telefone, cartão e chaves de API antes de qualquer chamada externa.
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={governance.redactPiiAutomatically}
              onChange={(e) =>
                onChangeGovernance({
                  ...governance,
                  redactPiiAutomatically: e.target.checked,
                })
              }
              className="mt-0.5"
            />
            <span>
              <strong>Anonimização automática:</strong> substitui dados sensíveis detectados por
              marcadores seguros (ex.: <code>[CPF_OCULTADO]</code>) antes do envio ao LLM.
            </span>
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={governance.humanApprovalForExternal}
              onChange={(e) =>
                onChangeGovernance({
                  ...governance,
                  humanApprovalForExternal: e.target.checked,
                })
              }
              className="mt-0.5"
            />
            <span>
              <strong>Modo Human-in-the-Loop rigoroso:</strong> toda entrega concluída coloca o
              agente na Sala aguardando aprovação humana explícita.
            </span>
          </label>
        </div>

        {/* Interactive PII Sandbox */}
        <div
          className="p-3 rounded-xl border space-y-2"
          style={{ background: "var(--paper-deep)", borderColor: "var(--line)" }}
        >
          <p className="text-xs font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" style={{ color: "var(--gold-text)" }} />
            Simulador ao vivo do Detector de Privacidade (LGPD)
          </p>
          <textarea
            rows={2}
            value={sampleText}
            onChange={(e) => setSampleText(e.target.value)}
            aria-label="Texto de teste para detector de dados pessoais"
            className="ah-input !min-h-[54px] text-xs"
          />
          <p className="text-[11px]" style={{ color: "var(--muted)" }}>
            <strong>Saída sanitizada:</strong>{" "}
            <code className="font-mono">{testCheck.sanitizedPrompt}</code>
          </p>
        </div>
      </div>

      {/* Ethical principles */}
      <div className="ah-card p-4 space-y-2.5">
        <h3 className="font-bold text-sm">Princípios Éticos da Plataforma</h3>
        <div className="space-y-2">
          {ETHICAL_PRINCIPLES.map((p) => (
            <div
              key={p.id}
              className="p-2.5 rounded-lg border"
              style={{ background: "var(--tint-sage)", borderColor: "var(--line-card)" }}
            >
              <p className="text-xs font-bold">{p.title}</p>
              <p className="text-[11px] mt-0.5" style={{ color: "var(--muted)" }}>
                {p.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Audit log */}
      <div className="ah-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm">Trilha de Auditoria ({auditLog.length})</h3>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={exportAuditCsv}
              className="ah-btn-secondary !min-h-[32px] !px-2.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={onExportBackup}
              className="ah-btn-secondary !min-h-[32px] !px-2.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" /> Backup JSON
            </button>
          </div>
        </div>

        <div className="max-h-52 overflow-y-auto space-y-1.5">
          {auditLog.slice(0, 30).map((entry) => (
            <div
              key={entry.id}
              className="p-2 rounded-lg border text-[11px] flex items-start justify-between gap-2"
              style={{ background: "var(--paper)", borderColor: "var(--line)" }}
            >
              <div>
                <span className="font-bold uppercase mr-1.5" style={{ color: "var(--green)" }}>
                  [{entry.category}]
                </span>
                <span>{entry.summary}</span>
              </div>
              <span className="font-mono shrink-0" style={{ color: "var(--muted)" }}>
                {new Date(entry.timestamp).toLocaleTimeString("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          ))}
          {auditLog.length === 0 && (
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              Nenhum evento registrado ainda.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
