"use client";

import { runErrors } from "@/lib/run-safety";
import type { HandoffRules } from "@/lib/chain-review";
import { ExecutionSummary } from "./ExecutionSummary";
import React, { useEffect, useRef, useState } from "react";
import type {
  AIProviderId,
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

export interface StreamingTaskState {
  agentId: string;
  agentName: string;
  title: string;
  provider: AIProviderId;
  model: string;
  statusText: string;
  activeTool: string | null;
  toolsUsed: string[];
  text: string;
}

interface TaskDelegationPanelProps {
  agents: AgentProfile[];
  selectedAgentId: string | null;
  onSelectAgent?: (id: string) => void;
  cabinetFiles: CabinetFile[];
  tasks: TaskRun[];
  providers: ProviderConfig;
  isRunning: boolean;
  streamingRun?: StreamingTaskState | null;
  onDelegateSingle: (params: {
    agentId: string;
    title: string;
    prompt: string;
    fileIds: string[];
  }) => Promise<boolean>;
  onDelegateChain: (params: {
    agentIds: string[];
    rules: HandoffRules;
    title: string;
    prompt: string;
    fileIds: string[];
  }) => Promise<boolean>;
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

const TOOL_LABELS: Record<string, string> = {
  search_live_ai_models: "Consultando catálogo ao vivo de modelos",
  search_live_web: "Pesquisando fontes abertas na web",
  fetch_public_url: "Lendo URL pública de referência",
  search_house_cabinet: "Pesquisando trechos no Armário Drive",
};

function taskFailure(task: TaskRun | null) {
  if (!task) return null;
  if (task.status === "error" || task.errorMessage) {
    return !task.errorMessage || /no output generated/i.test(task.errorMessage) ? runErrors.empty : task.errorMessage;
  }
  if (task.status === "completed" && (!task.output.trim() || /^no output generated/i.test(task.output))) return runErrors.empty;
  return null;
}

export function TaskDelegationPanel({
  agents,
  selectedAgentId,
  onSelectAgent,
  cabinetFiles,
  tasks,
  providers,
  isRunning,
  streamingRun,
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
  const [minChars, setMinChars] = useState("1");
  const [terms, setTerms] = useState("");
  useEffect(() => {
    setChainIds((prev) => {
      const keep = prev.filter((id) => agents.some((a) => a.id === id));
      return keep.length === prev.length ? prev : keep;
    });
  }, [agents]);
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [attachedIds, setAttachedIds] = useState<string[]>(() =>
    cabinetFiles.filter((f) => f.pinnedForContext).map((f) => f.id)
  );
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    tasks[0]?.id ?? null
  );
  const liveOutputRef = useRef<HTMLPreElement | null>(null);
  const latestTaskId = tasks[0]?.id ?? null;

  useEffect(() => {
    if (selectedAgentId && agents.some((a) => a.id === selectedAgentId)) {
      setAgentId(selectedAgentId);
    }
  }, [selectedAgentId, agents]);

  useEffect(() => {
    setAttachedIds((prev) => prev.filter((id) => cabinetFiles.some((f) => f.id === id)));
  }, [cabinetFiles]);

  useEffect(() => {
    if (latestTaskId) {
      setSelectedTaskId(latestTaskId);
    }
  }, [latestTaskId]);

  useEffect(() => {
    if (liveOutputRef.current) {
      liveOutputRef.current.scrollTop = liveOutputRef.current.scrollHeight;
    }
  }, [streamingRun?.text]);

  const MAX_PROMPT_CHARS = 12000;
  const effectiveAgentId =
    agents.some((a) => a.id === agentId) ? agentId : agents[0]?.id ?? "";
  const attachedChars = cabinetFiles
    .filter((f) => attachedIds.includes(f.id))
    .reduce((acc, f) => acc + f.content.length, 0);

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
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      onNotify("Descreva a tarefa antes de delegar.");
      return;
    }
    if (trimmedPrompt.length > MAX_PROMPT_CHARS) {
      onNotify(
        `O briefing excede o limite de ${MAX_PROMPT_CHARS.toLocaleString("pt-BR")} caracteres. Reduza o texto antes de enviar.`
      );
      return;
    }
    const cleanTitle = title.trim() || trimmedPrompt.slice(0, 56);
    let succeeded = false;
    if (mode === "single") {
      if (!effectiveAgentId) return;
      succeeded = await onDelegateSingle({
        agentId: effectiveAgentId,
        title: cleanTitle,
        prompt: trimmedPrompt,
        fileIds: attachedIds,
      });
    } else {
      const validChain = chainIds.filter((id) => agents.some((a) => a.id === id));
      if (validChain.length < 2) {
        onNotify("Selecione pelo menos 2 agentes para uma cadeia colaborativa.");
        return;
      }
      const requiredTerms = terms.split(";").map((term) => term.trim()).filter(Boolean);
      if (requiredTerms.length > 10 || requiredTerms.some((term) => term.length > 80)) {
        onNotify("Use até 10 termos de até 80 caracteres cada.");
        return;
      }
      succeeded = await onDelegateChain({
        rules: { minChars: Number(minChars), requiredTerms },
        agentIds: validChain,
        title: cleanTitle,
        prompt: trimmedPrompt,
        fileIds: attachedIds,
      });
    }
    if (succeeded) {
      setTitle("");
      setPrompt("");
    }
  }

  const activeTask =
    tasks.find((t) => t.id === selectedTaskId) ?? tasks[0] ?? null;
  const activeFailure = taskFailure(activeTask);
  const latest = tasks[0];
  const failure = taskFailure(latest) || latest?.details?.review?.issues.join(" ");
  const alertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (failure && !isRunning) alertRef.current?.scrollIntoView({ block: "nearest" });
  }, [failure, isRunning, latest?.id]);
  const selectedAgents = (mode === "single" ? [effectiveAgentId] : chainIds)
    .map((id) => agents.find((agent) => agent.id === id))
    .filter((agent) => agent != null);
  const engines = new Set(selectedAgents.map((agent) => {
    const provider = agent.providerOverride ?? providers.defaultProvider;
    return PROVIDER_CATALOG[provider].shortName + " · " + (agent.modelOverride ?? providers.models[provider]);
  }));
  const activeProviderName = engines.size > 1 ? "Vários" :
    PROVIDER_CATALOG[selectedAgents[0]?.providerOverride ?? providers.defaultProvider].shortName;

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="ah-card-roof p-4 space-y-3">
        <fieldset disabled={isRunning} className="space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex border" style={{ borderColor: "var(--line-strong)" }}>
              <button
                type="button"
                aria-pressed={mode === "single"}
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
                aria-pressed={mode === "chain"}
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
                onChange={(e) => {
                  setAgentId(e.target.value);
                  onSelectAgent?.(e.target.value);
                }}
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
                      aria-pressed={active}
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
              <details className="mt-3 border-y border-[var(--line)] py-2 text-xs">
                <summary className="cursor-pointer font-semibold">
                  Verificação entre etapas · {terms.trim() || Number(minChars) > 1 ? "Personalizada" : "Padrão"}
                </summary>
                <div className="grid grid-cols-[6rem_1fr] gap-3 mt-3">
                  <label className="font-semibold">Mínimo
                    <input type="number" min="1" max="12000" required value={minChars}
                      onChange={(e) => setMinChars(e.target.value)} className="ah-input mt-1 !min-h-[36px]" />
                  </label>
                  <label className="font-semibold">Termos obrigatórios
                    <input value={terms} maxLength={810} onChange={(e) => setTerms(e.target.value)}
                      placeholder="Ex. 480; 4,16; prazo" className="ah-input mt-1 !min-h-[36px]" />
                  </label>
                </div>
                <p className="mt-2 text-[var(--muted)]">
                  Separe até 10 termos por ponto e vírgula. Cada resposta intermediária precisa conter todos
                  eles e ter entre {minChars || 1} e 12.000 caracteres. Se faltar algo, a cadeia para e a entrega fica no histórico.
                </p>
              </details>
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="block text-xs font-semibold mb-1">
              Título curto (opcional)
            </label>
            <input
              id="task-title"
              maxLength={mode === "chain" ? 124 : 140}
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
              maxLength={MAX_PROMPT_CHARS}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Descreva o que o agente deve produzir..."
              className="ah-input text-sm"
            />
            <div
              className="flex items-center justify-between mt-1 text-[11px] font-mono"
              style={{
                color: prompt.length > MAX_PROMPT_CHARS ? "var(--brand-red)" : "var(--muted)",
              }}
            >
              <span>Limite do briefing: {MAX_PROMPT_CHARS.toLocaleString("pt-BR")} caracteres</span>
              <span className="tabular-nums">
                {prompt.length.toLocaleString("pt-BR")} / {MAX_PROMPT_CHARS.toLocaleString("pt-BR")}
              </span>
            </div>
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
                    aria-pressed={checked}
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

          <p
            className="text-[11px] leading-snug px-2.5 py-2 border"
            style={{
              background: "var(--surface-page)",
              borderColor: "var(--line)",
              color: "var(--muted)",
            }}
          >
            <strong className="break-all">{[...engines].join(" / ") || "Selecione a equipe"}</strong>
            {" · "}{attachedIds.length} arquivo(s) ({attachedChars.toLocaleString("pt-BR")} caracteres).
            {" "}Evite enviar dados pessoais
            sensíveis e revise a resposta antes de uso operacional.
          </p>

          <button
            type="submit"
            disabled={isRunning || !prompt.trim() || (mode === "chain" && selectedAgents.length < 2)}
            className="ah-btn-primary w-full"
          >
            {isRunning
              ? "Transmitindo resposta ao vivo..."
              : mode === "single"
                ? "Delegar tarefa ao agente"
                : "Iniciar cadeia multi-agente"}
          </button>
          {!isRunning && latest && failure && (
            <div ref={alertRef} role="alert" className="scroll-mb-5 border-l-[3px] border-[var(--brand-red)] bg-[var(--red-50)] px-3 py-2.5 text-sm break-words">
              <strong className="text-[var(--red-700)]">
                {latest.chainGroupId ? "Cadeia interrompida" : "Tarefa interrompida"} · {latest.agentName}
                {latest.title.match(/^\[Etapa \d+\/\d+\]/)?.[0]?.replace("[", " · ").replace("]", "")}
              </strong>
              <p className="mt-1">{failure}</p>
              {failure === runErrors.training && (
                <button type="button" className="mt-2 cursor-pointer underline font-semibold"
                  onClick={() => {
                    setTitle("Plano técnico para um modelo de IA");
                    setPrompt("Elabore um plano técnico para um modelo de IA a partir do briefing abaixo. Especifique o problema, dados necessários, arquitetura, métricas, testes e código de exemplo. Identifique informações que faltam.\n\n" + latest.prompt.slice(0, 11500));
                    document.getElementById("task-prompt")?.focus();
                  }}>
                  Preparar briefing para um plano técnico
                </button>
              )}
            </div>
          )}
        </fieldset>
      </form>

      <div className="ah-card p-4 space-y-3">
        <h3 className="font-bold text-sm">Entregas e histórico ({tasks.length})</h3>

        {streamingRun && (
          <div
            aria-live="polite"
            className="p-3.5 border-2 space-y-2.5"
            style={{
              background: "var(--red-50)",
              borderColor: "var(--brand-red)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 shrink-0 animate-pulse"
                  style={{ background: "var(--brand-red)" }}
                />
                <p className="font-bold text-xs truncate">
                  Ao vivo — {streamingRun.agentName}: {streamingRun.title}
                </p>
              </div>
              <span
                className="text-[11px] font-mono px-2 py-0.5 border"
                style={{
                  background: "var(--white)",
                  borderColor: "var(--brand-red)",
                  color: "var(--brand-red)",
                }}
              >
                {streamingRun.model}
              </span>
            </div>

            <div
              className="px-2.5 py-1.5 border flex flex-wrap items-center gap-2 text-[11px] font-mono"
              style={{ background: "var(--white)", borderColor: "var(--line)" }}
            >
              <span className="font-semibold" style={{ color: "var(--brand-red)" }}>
                {streamingRun.activeTool
                  ? TOOL_LABELS[streamingRun.activeTool] || `Ferramenta: ${streamingRun.activeTool}`
                  : streamingRun.statusText}
              </span>
              {streamingRun.toolsUsed.map((toolName) => (
                <span
                  key={toolName}
                  className="px-1.5 py-0.5 border"
                  style={{ background: "var(--surface-page)", borderColor: "var(--line)" }}
                >
                  {toolName}
                </span>
              ))}
            </div>

            <pre
              ref={liveOutputRef}
              className="text-xs whitespace-pre-wrap font-sans p-3 border max-h-72 overflow-y-auto leading-relaxed"
              style={{ background: "var(--white)", borderColor: "var(--line)" }}
            >
              {streamingRun.text || "Aguardando primeiros tokens do modelo..."}
            </pre>
          </div>
        )}

        {tasks.length === 0 && !streamingRun ? (
          <p className="text-xs py-2" style={{ color: "var(--muted)" }}>
            Nenhuma tarefa delegada ainda. Use um exemplo acima para acompanhar o agente
            consultando o Armário e transmitindo a resposta ao vivo na mesa.
          </p>
        ) : tasks.length > 0 ? (
          <>
            <div className="flex flex-wrap gap-1.5">
              {tasks.slice(0, 8).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={activeTask?.id === t.id}
                  onClick={() => setSelectedTaskId(t.id)}
                  className="text-xs px-2.5 py-1.5 border cursor-pointer truncate max-w-[200px]"
                  style={{
                    background:
                      activeTask?.id === t.id ? "var(--red-50)" : "var(--white)",
                    borderColor:
                      activeTask?.id === t.id ? "var(--brand-red)" : "var(--line)",
                  }}
                >
                  {taskFailure(t) ? "Falha · " : ""}{t.agentName}: {t.title}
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
                    {activeFailure ? "Falha" : activeTask.mode === "simulation" ? "Simulação" : "IA Real"}
                  </span>
                </div>

                {!activeFailure && <ExecutionSummary task={activeTask} tasks={tasks} onSelect={setSelectedTaskId} />}

                {activeTask.toolsUsed && activeTask.toolsUsed.length > 0 && (
                  <div
                    className="px-2.5 py-1.5 border flex flex-wrap items-center gap-2 text-[11px] font-mono"
                    style={{ background: "var(--white)", borderColor: "var(--line)" }}
                  >
                    <span className="font-semibold" style={{ color: "var(--brand-red)" }}>
                      Pesquisa ao vivo:
                    </span>
                    {activeTask.toolsUsed.map((toolName) => (
                      <span
                        key={toolName}
                        className="px-1.5 py-0.5 border"
                        style={{ background: "var(--surface-page)", borderColor: "var(--line)" }}
                      >
                        {toolName}
                      </span>
                    ))}
                  </div>
                )}

                <pre
                  className="text-xs whitespace-pre-wrap font-sans p-3 border max-h-72 overflow-y-auto leading-relaxed"
                  style={{ background: "var(--white)", borderColor: "var(--line)" }}
                >
                  {activeFailure || (activeTask.status === "running" ? "Em execução…" : activeTask.output)}
                </pre>

                {!activeFailure && activeTask.status === "completed" && (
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
                      navigator.clipboard?.writeText(activeTask.output).catch(() => {});
                      onNotify("Entrega copiada para a área de transferência.");
                    }}
                    className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
                  >
                    <IconCopy size={13} /> Copiar resumo
                  </button>
                </div>
                )}
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}