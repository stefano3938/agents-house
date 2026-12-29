"use client";

import React, { useState } from "react";
import type {
  AgentProfile,
  CabinetFile,
  ProviderConfig,
  TaskRun,
} from "@/types/house";
import { PROVIDER_CATALOG } from "@/lib/house-presets";
import {
  IconCabinet,
  IconChain,
  IconCopy,
  IconDelegate,
} from "./HouseIcons";

interface TaskDelegationPanelProps {
  agents: AgentProfile[];
  selectedAgentId: string | null;
  cabinetFiles: CabinetFile[];
  tasks: TaskRun[];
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
  onSaveOutputToCabinet: (task: TaskRun) => void;
  onNotify: (msg: string) => void;
}

const SAMPLE_PROMPTS = [
  {
    title: "Diagnóstico de gargalos operacionais",
    prompt:
      "Analise o Manual de Processos e o Briefing Trimestral no Armário. Liste os 3 maiores gargalos de atendimento, proponha melhorias práticas e defina indicadores (KPIs).",
  },
  {
    title: "Resumo executivo semanal",
    prompt:
      "Redija um resumo executivo curto e claro com base nos documentos do Armário destacando prioridades da semana e próximos passos.",
  },
];

export function TaskDelegationPanel({
  agents,
  selectedAgentId,
  cabinetFiles,
  tasks,
  providers,
  isRunning,
  onDelegateSingle,
  onDelegateChain,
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
      <form onSubmit={handleSubmit} className="ah-card-roof p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex border" style={{ borderColor: "var(--line-strong)" }}>
            <button
              type="button"
              onClick={() => setMode("single")}
              className="px-3 py-1.5 text-xs font-semibold border-r cursor-pointer flex items-center gap-1.5"
              style={{
                borderColor: "var(--line-strong)",
                background: mode === "single" ? "var(--brand-red)" : "var(--white)",
                color: mode === "single" ? "var(--white)" : "var(--ink)",
              }}
            >
              <IconDelegate size={14} /> 1 Agente
            </button>
            <button
              type="button"
              onClick={() => setMode("chain")}
              className="px-3 py-1.5 text-xs font-semibold cursor-pointer flex items-center gap-1.5"
              style={{
                background: mode === "chain" ? "var(--brand-red)" : "var(--white)",
                color: mode === "chain" ? "var(--white)" : "var(--ink)",
              }}
            >
              <IconChain size={14} /> Cadeia Multi-Agente
            </button>
          </div>
          <span
            className="text-xs font-semibold px-2.5 py-1 border"
            style={{
              background: "var(--red-50)",
              borderColor: "var(--red-200)",
              color: "var(--brand-red)",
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
              Ordem de execução (cada agente recebe a entrega do anterior):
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
                    className="text-xs px-2.5 py-1.5 border font-semibold cursor-pointer"
                    style={{
                      background: active ? "var(--brand-red)" : "var(--white)",
                      color: active ? "var(--white)" : "var(--ink)",
                      borderColor: active ? "var(--brand-red)" : "var(--line-strong)",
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
            placeholder="Ex.: Relatório de eficiência operacional"
            className="ah-input !min-h-[38px] text-sm"
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label htmlFor="task-prompt" className="text-xs font-semibold">
              Briefing da tarefa
            </label>
            <div className="flex gap-2">
              {SAMPLE_PROMPTS.map((sp, i) => (
                <button
                  key={sp.title}
                  type="button"
                  onClick={() => {
                    setTitle(sp.title);
                    setPrompt(sp.prompt);
                  }}
                  className="text-xs underline cursor-pointer font-medium"
                  style={{ color: "var(--brand-red)" }}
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
            placeholder="Descreva o que o agente deve produzir..."
            className="ah-input text-sm"
          />
        </div>

        <div>
          <span className="block text-xs font-semibold mb-1.5">
            Arquivos do Armário anexados como contexto ({attachedIds.length}):
          </span>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {cabinetFiles.map((f) => {
              const checked = attachedIds.includes(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleAttach(f.id)}
                  className="text-xs px-2.5 py-1 border cursor-pointer flex items-center gap-1.5"
                  style={{
                    background: checked ? "var(--red-50)" : "var(--white)",
                    borderColor: checked ? "var(--brand-red)" : "var(--line)",
                    color: "var(--ink)",
                  }}
                >
                  <IconCabinet size={12} />
                  {f.name}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={isRunning || !prompt.trim()}
          className="ah-btn-primary w-full"
        >
          {isRunning
            ? "Executando na casa..."
            : mode === "single"
              ? "Delegar tarefa ao agente"
              : "Iniciar cadeia multi-agente"}
        </button>
      </form>

      <div className="ah-card p-4 space-y-3">
        <h3 className="font-bold text-sm">Entregas e histórico ({tasks.length})</h3>

        {tasks.length === 0 ? (
          <p className="text-xs py-2" style={{ color: "var(--muted)" }}>
            Nenhuma tarefa delegada ainda. Use um exemplo acima para acompanhar o agente
            consultando o Armário e trabalhando na mesa.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5">
              {tasks.slice(0, 8).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTaskId(t.id)}
                  className="text-xs px-2.5 py-1.5 border cursor-pointer truncate max-w-[200px]"
                  style={{
                    background:
                      activeTask?.id === t.id ? "var(--red-50)" : "var(--white)",
                    borderColor:
                      activeTask?.id === t.id ? "var(--brand-red)" : "var(--line)",
                  }}
                >
                  {t.agentName}: {t.title}
                </button>
              ))}
            </div>

            {activeTask && (
              <div
                className="p-3.5 border space-y-2.5"
                style={{ background: "var(--surface-page)", borderColor: "var(--line)" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm">{activeTask.title}</p>
                    <p className="text-xs tabular-nums" style={{ color: "var(--muted)" }}>
                      {activeTask.agentName} — {activeTask.model} —{" "}
                      {activeTask.tokensReported !== null
                        ? `${activeTask.tokensReported} tokens`
                        : "Tokens: Não reportado"}{" "}
                      — {activeTask.latencyMs !== null ? `${activeTask.latencyMs} ms` : "—"}
                    </p>
                  </div>

                  <span
                    className="text-xs font-bold px-2.5 py-1 border"
                    style={{
                      background: "var(--white)",
                      borderColor: "var(--brand-red)",
                      color: "var(--brand-red)",
                    }}
                  >
                    {activeTask.mode === "simulation"
                      ? "Simulação"
                      : activeTask.mode === "opencode-local"
                        ? "OpenCode Local"
                        : "IA Real"}
                  </span>
                </div>

                <pre
                  className="text-xs whitespace-pre-wrap font-sans p-3 border max-h-72 overflow-y-auto leading-relaxed"
                  style={{ background: "var(--white)", borderColor: "var(--line)" }}
                >
                  {activeTask.errorMessage || activeTask.output}
                </pre>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onSaveOutputToCabinet(activeTask)}
                    className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
                  >
                    <IconCabinet size={13} /> Salvar no Armário
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeTask.output);
                      onNotify("Entrega copiada para a área de transferência.");
                    }}
                    className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
                  >
                    <IconCopy size={13} /> Copiar resumo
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