"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Copy,
  GitBranch,
  Loader2,
  Play,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type {
  AgentProfile,
  CabinetFile,
  GovernanceSettings,
  ProviderConfig,
  TaskRun,
} from "@/types/house";
import { inspectPromptGovernance } from "@/lib/governance";
import { PROVIDER_CATALOG } from "@/lib/house-presets";

interface TaskDelegationPanelProps {
  agents: AgentProfile[];
  selectedAgentId: string | null;
  cabinetFiles: CabinetFile[];
  tasks: TaskRun[];
  governance: GovernanceSettings;
  providers: ProviderConfig;
  isRunning: boolean;
  onDelegateSingle: (params: {
    agentId: string;
    title: string;
    prompt: string;
    fileIds: string[];
  }) => Promise<void>;
  onDelegateChain: (params: {
    agentIds: string[];
    title: string;
    prompt: string;
    fileIds: string[];
  }) => Promise<void>;
  onApproveTask: (taskId: string) => void;
  onSaveOutputToCabinet: (task: TaskRun) => void;
  onNotify: (msg: string) => void;
}

const SAMPLE_PROMPTS = [
  {
    title: "Diagnóstico de gargalos operacionais",
    prompt:
      "Analise o Manual de Processos e o Briefing Trimestral no Armário. Liste os 3 maiores gargalos de atendimento, proponha automações com IA mantendo revisão humana e defina indicadores (KPIs) para medir eficiência.",
  },
  {
    title: "Comunicado interno sobre uso ético de IA",
    prompt:
      "Redija um comunicado executivo claro para a equipe explicando como utilizar o Agents House seguindo as Diretrizes Éticas e LGPD do Armário, destacando boas práticas de privacidade.",
  },
];

export function TaskDelegationPanel({
  agents,
  selectedAgentId,
  cabinetFiles,
  tasks,
  governance,
  providers,
  isRunning,
  onDelegateSingle,
  onDelegateChain,
  onApproveTask,
  onSaveOutputToCabinet,
  onNotify,
}: TaskDelegationPanelProps) {
  const [mode, setMode] = useState<"single" | "chain">("single");
  const [agentId, setAgentId] = useState<string>(
    selectedAgentId ?? agents[0]?.id ?? ""
  );
  const [chainIds, setChainIds] = useState<string[]>(() =>
    agents.slice(0, Math.min(3, agents.length)).map((a) => a.id)
  );
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [attachedIds, setAttachedIds] = useState<string[]>(() =>
    cabinetFiles.filter((f) => f.pinnedForContext).map((f) => f.id)
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    tasks[0]?.id ?? null
  );

  const effectiveAgentId =
    agents.some((a) => a.id === agentId) ? agentId : agents[0]?.id ?? "";

  const liveGov = useMemo(
    () =>
      inspectPromptGovernance(prompt, {
        piiGuardEnabled: governance.piiGuardEnabled,
        redactPiiAutomatically: governance.redactPiiAutomatically,
        maxPromptChars: governance.maxPromptChars,
      }),
    [prompt, governance]
  );

  function toggleAttach(fileId: string) {
    setAttachedIds((prev) =>
      prev.includes(fileId) ? prev.filter((x) => x !== fileId) : [...prev, fileId]
    );
  }

  function toggleChainAgent(id: string) {
    setChainIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) {
      onNotify("Descreva a tarefa antes de delegar.");
      return;
    }
    const cleanTitle = title.trim() || prompt.trim().slice(0, 56);
    if (mode === "single") {
      if (!effectiveAgentId) return;
      await onDelegateSingle({
        agentId: effectiveAgentId,
        title: cleanTitle,
        prompt: prompt.trim(),
        fileIds: attachedIds,
      });
    } else {
      const validChain = chainIds.filter((id) => agents.some((a) => a.id === id));
      if (validChain.length < 2) {
        onNotify("Selecione pelo menos 2 agentes para uma cadeia colaborativa.");
        return;
      }
      await onDelegateChain({
        agentIds: validChain,
        title: cleanTitle,
        prompt: prompt.trim(),
        fileIds: attachedIds,
      });
    }
    setTitle("");
    setPrompt("");
  }

  const activeTask =
    tasks.find((t) => t.id === selectedTaskId) ?? tasks[0] ?? null;

  const activeProviderName = PROVIDER_CATALOG[providers.defaultProvider].shortName;

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="ah-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMode("single")}
              className={mode === "single" ? "ah-btn-primary !min-h-[34px] !px-3 text-xs" : "ah-btn-secondary !min-h-[34px] !px-3 text-xs"}
            >
              <Sparkles className="w-3.5 h-3.5" /> 1 Agente
            </button>
            <button
              type="button"
              onClick={() => setMode("chain")}
              className={mode === "chain" ? "ah-btn-primary !min-h-[34px] !px-3 text-xs" : "ah-btn-secondary !min-h-[34px] !px-3 text-xs"}
            >
              <GitBranch className="w-3.5 h-3.5" /> Cadeia Multi-Agente
            </button>
          </div>
          <span
            className="text-[11px] font-semibold px-2.5 py-1 rounded-full border"
            style={{
              background: "var(--tint-sage)",
              borderColor: "var(--line-card)",
              color: "var(--green)",
            }}
          >
            Motor: {activeProviderName}
          </span>
        </div>

        {mode === "single" ? (
          <div>
            <label htmlFor="delegate-agent" className="block text-xs font-semibold mb-1">
              Delegar para
            </label>
            <select
              id="delegate-agent"
              value={effectiveAgentId}
              onChange={(e) => setAgentId(e.target.value)}
              className="ah-input !min-h-[38px] text-sm"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} — {a.roleLabel}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <span className="block text-xs font-semibold mb-1.5">
              Ordem de execução na casa (cada agente recebe a entrega do anterior):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {agents.map((a) => {
                const idx = chainIds.indexOf(a.id);
                const active = idx !== -1;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => toggleChainAgent(a.id)}
                    className="text-xs px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer"
                    style={{
                      background: active ? "var(--green)" : "var(--paper)",
                      color: active ? "#fffef9" : "var(--ink)",
                      borderColor: active ? "var(--green)" : "var(--line-card)",
                    }}
                  >
                    {active ? `${idx + 1}. ` : "+ "}
                    {a.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="task-title" className="block text-xs font-semibold mb-1">
            Título curto (opcional)
          </label>
          <input
            id="task-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex.: Relatório de eficiência operacional Q4"
            className="ah-input !min-h-[38px] text-sm"
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label htmlFor="task-prompt" className="text-xs font-semibold">
              Instrução / Briefing da tarefa
            </label>
            <div className="flex gap-1.5">
              {SAMPLE_PROMPTS.map((sp, i) => (
                <button
                  key={sp.title}
                  type="button"
                  onClick={() => {
                    setTitle(sp.title);
                    setPrompt(sp.prompt);
                  }}
                  className="text-[11px] underline cursor-pointer"
                  style={{ color: "var(--green)" }}
                >
                  Exemplo {i + 1}
                </button>
              ))}
            </div>
          </div>
          <textarea
            id="task-prompt"
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Descreva o que o(s) agente(s) devem produzir..."
            className="ah-input text-sm"
          />
        </div>

        {/* Cabinet file context selector */}
        <div>
          <span className="block text-xs font-semibold mb-1.5">
            Arquivos do Armário (Drive) anexados como contexto ({attachedIds.length}):
          </span>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {cabinetFiles.map((f) => {
              const checked = attachedIds.includes(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleAttach(f.id)}
                  className="text-[11px] px-2.5 py-1 rounded-md border cursor-pointer flex items-center gap-1"
                  style={{
                    background: checked ? "var(--tint-sand)" : "var(--paper)",
                    borderColor: checked ? "var(--gold-deep)" : "var(--line-card)",
                    color: "var(--ink)",
                  }}
                >
                  <Archive className="w-3 h-3" aria-hidden="true" />
                  {f.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live PII / Ethics warning */}
        {liveGov.report.hasPii && (
          <div
            role="alert"
            className="p-2.5 rounded-lg border text-xs flex items-start gap-2"
            style={{
              background: "#fdf7e8",
              borderColor: "var(--gold-deep)",
              color: "#734b0d",
            }}
          >
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Guarda LGPD/Ética detectou dados sensíveis:</strong>{" "}
              {liveGov.report.findings.map((f) => `${f.label} (${f.count})`).join(", ")}.{" "}
              {governance.redactPiiAutomatically
                ? "Eles serão anonimizados automaticamente antes do envio."
                : "Ative a anonimização na aba Governança ou remova-os manualmente."}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isRunning || !prompt.trim()}
          className="ah-btn-primary w-full"
        >
          {isRunning ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Executando na casa...
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              {mode === "single" ? "Delegar Tarefa ao Agente" : "Iniciar Cadeia Multi-Agente"}
            </>
          )}
        </button>
      </form>

      {/* Task Results & History */}
      <div className="ah-card p-4 space-y-3">
        <h3 className="font-bold text-sm">
          Entregas e Histórico ({tasks.length})
        </h3>

        {tasks.length === 0 ? (
          <p className="text-xs py-3" style={{ color: "var(--muted)" }}>
            Nenhuma tarefa delegada ainda. Use um dos exemplos acima e veja o agente andar até o Armário e depois até a mesa!
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5">
              {tasks.slice(0, 8).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTaskId(t.id)}
                  className="text-xs px-2.5 py-1.5 rounded-lg border cursor-pointer truncate max-w-[200px]"
                  style={{
                    background:
                      activeTask?.id === t.id ? "var(--tint-sage)" : "var(--paper)",
                    borderColor:
                      activeTask?.id === t.id ? "var(--green)" : "var(--line-card)",
                  }}
                >
                  {t.agentName}: {t.title}
                </button>
              ))}
            </div>

            {activeTask && (
              <div
                className="p-3.5 rounded-xl border space-y-2.5"
                style={{ background: "var(--paper)", borderColor: "var(--line-card)" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm">{activeTask.title}</p>
                    <p className="text-[11px] tabular-nums" style={{ color: "var(--muted)" }}>
                      {activeTask.agentName} · {activeTask.model} ·{" "}
                      {activeTask.tokensReported !== null
                        ? `${activeTask.tokensReported} tokens`
                        : "Tokens: Não reportado"}{" "}
                      · {activeTask.latencyMs !== null ? `${activeTask.latencyMs} ms` : "—"}
                    </p>
                  </div>

                  <span
                    className="text-[11px] font-bold px-2.5 py-1 rounded-full"
                    style={{
                      background:
                        activeTask.mode === "simulation"
                          ? "var(--tint-sand)"
                          : "var(--tint-sage)",
                      color:
                        activeTask.mode === "simulation"
                          ? "var(--gold-text)"
                          : "var(--green)",
                    }}
                  >
                    {activeTask.mode === "simulation"
                      ? "Simulação IA"
                      : activeTask.mode === "opencode-local"
                        ? "OpenCode Local"
                        : "IA Real"}
                  </span>
                </div>

                {activeTask.awaitingApproval && (
                  <div
                    className="p-2.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-xs"
                    style={{
                      background: "#fdf7e8",
                      borderColor: "var(--gold-deep)",
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: "#734b0d" }}>
                      <AlertTriangle className="w-4 h-4" />
                      Supervisão Humana: confirme para aprovar esta entrega.
                    </span>
                    <button
                      type="button"
                      onClick={() => onApproveTask(activeTask.id)}
                      className="ah-btn-primary !min-h-[32px] !px-3 text-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Aprovar Entrega
                    </button>
                  </div>
                )}

                <pre
                  className="text-xs whitespace-pre-wrap font-sans p-3 rounded-lg border max-h-72 overflow-y-auto leading-relaxed"
                  style={{
                    background: "var(--paper-bright)",
                    borderColor: "var(--line)",
                  }}
                >
                  {activeTask.errorMessage || activeTask.output}
                </pre>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onSaveOutputToCabinet(activeTask)}
                    className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
                  >
                    <Archive className="w-3.5 h-3.5" /> Salvar no Armário (Drive)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeTask.output);
                      onNotify("Entrega copiada para a área de transferência.");
                    }}
                    className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copiar resumo
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
