"use client";

import React, { useState } from "react";
import type {
  AIProviderId,
  AgentProfile,
  ProviderConfig,
  UserSession,
} from "@/types/house";
import {
  ANIMAL_CHARACTERS,
  DEFAULT_PROVIDER_CONFIG,
  PROVIDER_CATALOG,
  ROLE_TEMPLATES,
  SIGNATURE_HOUSE_FURNITURE,
  createAgentFromTemplate,
  getAnimalImage,
} from "@/lib/house-presets";
import {
  MAX_AGENT_INSTRUCTION_CHARS,
  createAgentFromParsedMarkdown,
  type ParsedMarkdownAgent,
} from "@/lib/agent-markdown";
import { AgencyImportModal } from "./AgencyImportModal";
import {
  BrandLogo,
  IconCheck,
  IconDownload,
  IconPlug,
  IconPlus,
  IconTrash,
  IconUpload,
} from "./HouseIcons";

interface HouseSetupWizardProps {
  user: UserSession;
  onComplete: (config: {
    houseName: string;
    agents: AgentProfile[];
    providers: ProviderConfig;
  }) => void;
  onBackToLogin: () => void;
  onGoHome: () => void;
}

export function HouseSetupWizard({
  user,
  onComplete,
  onBackToLogin,
  onGoHome,
}: HouseSetupWizardProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [houseName, setHouseName] = useState(`Casa de ${user.organization}`);

  const [agents, setAgents] = useState<AgentProfile[]>(() => [
    createAgentFromTemplate(ROLE_TEMPLATES[0], 0, SIGNATURE_HOUSE_FURNITURE),
    createAgentFromTemplate(ROLE_TEMPLATES[1], 1, SIGNATURE_HOUSE_FURNITURE),
    createAgentFromTemplate(ROLE_TEMPLATES[4], 2, SIGNATURE_HOUSE_FURNITURE),
  ]);

  const [providers, setProviders] = useState<ProviderConfig>(() => ({
    ...DEFAULT_PROVIDER_CONFIG,
    apiKeys: {},
    models: { ...DEFAULT_PROVIDER_CONFIG.models },
  }));

  const [testingConn, setTestingConn] = useState(false);
  const [connFeedback, setConnFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [importModal, setImportModal] = useState<"closed" | "agency" | "markdown">("closed");

  function handleImportAgent(parsed: ParsedMarkdownAgent) {
    if (agents.length >= 8) return;
    const created = createAgentFromParsedMarkdown(parsed, agents.length, SIGNATURE_HOUSE_FURNITURE);
    if (agents.some((a) => a.name === created.name)) {
      created.name = `${created.name} ${agents.length + 1}`;
    }
    setAgents((prev) => [...prev, created]);
  }

  function setAgentCount(targetCount: number) {
    const clamped = Math.max(1, Math.min(8, targetCount));
    setAgents((prev) => {
      if (clamped === prev.length) return prev;
      if (clamped < prev.length) return prev.slice(0, clamped);
      const next = [...prev];
      while (next.length < clamped) {
        const tpl = ROLE_TEMPLATES[next.length % ROLE_TEMPLATES.length];
        const created = createAgentFromTemplate(tpl, next.length, SIGNATURE_HOUSE_FURNITURE);
        if (next.some((a) => a.name === created.name)) {
          created.name = `${created.name} ${next.length + 1}`;
        }
        next.push(created);
      }
      return next;
    });
  }

  function addRoleTemplate(roleIndex: number) {
    if (agents.length >= 8) return;
    const tpl = ROLE_TEMPLATES[roleIndex];
    const created = createAgentFromTemplate(tpl, agents.length, SIGNATURE_HOUSE_FURNITURE);
    if (agents.some((a) => a.name === created.name)) {
      created.name = `${created.name} ${agents.length + 1}`;
    }
    setAgents((prev) => [...prev, created]);
  }

  function updateAgent(id: string, patch: Partial<AgentProfile>) {
    setAgents((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }

  function removeAgent(id: string) {
    if (agents.length <= 1) return;
    setAgents((prev) => prev.filter((a) => a.id !== id));
  }

  async function handleTestConnection() {
    setTestingConn(true);
    setConnFeedback(null);
    try {
      const p = providers.defaultProvider;
      const res = await fetch("/api/connections/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: p,
          model: providers.models[p],
          apiKey: providers.apiKeys[p],
          customBaseUrl: providers.customBaseUrl,
          opencodeServerUrl: providers.opencodeServerUrl,
        }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string; error?: string };
      setConnFeedback({
        ok: data.ok,
        msg: data.ok ? data.message || "Conexão validada." : data.error || "Falha na conexão.",
      });
    } catch {
      setConnFeedback({ ok: false, msg: "Erro de rede ao testar conexão." });
    } finally {
      setTestingConn(false);
    }
  }

  function finishSetup() {
    const desks = SIGNATURE_HOUSE_FURNITURE.filter((f) => f.kind === "desk");
    const beds = SIGNATURE_HOUSE_FURNITURE.filter((f) => f.kind === "bed");
    const assigned = agents.map((agent, idx) => ({
      ...agent,
      preferredDeskId: desks[idx % desks.length]?.id,
      preferredBedId: beds[idx % beds.length]?.id,
    }));

    onComplete({
      houseName: houseName.trim() || "Agents House",
      agents: assigned,
      providers,
    });
  }

  const activeProviderMeta = PROVIDER_CATALOG[providers.defaultProvider];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--surface-page)" }}>
      <header
        className="w-full border-b px-6 py-4"
        style={{ borderColor: "var(--line)", background: "var(--white)" }}
      >
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-3 cursor-pointer"
            aria-label="Agents House — Voltar para a página inicial"
          >
            <BrandLogo size={32} />
            <span className="font-bold text-lg tracking-tight">Agents House</span>
          </button>

          <nav aria-label="Etapas de configuração" className="flex items-center border" style={{ borderColor: "var(--line-strong)" }}>
            {[
              { n: 1 as const, label: "1. Agentes da Casa" },
              { n: 2 as const, label: "2. Conexão de IA" },
            ].map((s, idx) => {
              const active = step === s.n;
              return (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => setStep(s.n)}
                  className={`px-4 py-2 text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                    idx === 0 ? "border-r" : ""
                  }`}
                  style={{
                    borderColor: "var(--line-strong)",
                    background: active ? "var(--brand-red)" : "var(--white)",
                    color: active ? "var(--white)" : "var(--ink)",
                  }}
                >
                  {step > s.n && <IconCheck size={13} />}
                  {s.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main id="main-content" className="flex-1 max-w-5xl w-full mx-auto px-6 py-8">
        {step === 1 && (
          <section className="space-y-6" aria-labelledby="step1-heading">
            <div>
              <h2 id="step1-heading" className="text-2xl font-bold mb-1">
                Escolha quantos e quais agentes vão morar na casa
              </h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                Defina o nome da casa, selecione de 1 a 8 moradores e escolha o personagem
                ilustrado de cada especialista.
              </p>
            </div>

            <div className="ah-card p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
              <div className="md:col-span-6">
                <label htmlFor="house-name" className="block text-sm font-semibold mb-1.5">
                  Nome da casa
                </label>
                <input
                  id="house-name"
                  type="text"
                  value={houseName}
                  onChange={(e) => setHouseName(e.target.value)}
                  className="ah-input"
                  placeholder="Ex.: Casa de Operações"
                />
              </div>

              <div className="md:col-span-6">
                <span className="block text-sm font-semibold mb-1.5">
                  Quantidade de agentes (1 a 8)
                </span>
                <div className="grid grid-cols-8 border" style={{ borderColor: "var(--line-strong)" }}>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setAgentCount(n)}
                      className="h-10 text-xs font-bold border-r last:border-r-0 cursor-pointer"
                      style={{
                        borderColor: "var(--line)",
                        background: agents.length === n ? "var(--brand-red)" : "var(--white)",
                        color: agents.length === n ? "var(--white)" : "var(--ink)",
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="ah-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold">Adicionar ou importar especialista</p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={agents.length >= 8}
                    onClick={() => setImportModal("agency")}
                    className="ah-btn-primary !min-h-[34px] !px-3 text-xs"
                  >
                    <IconDownload size={13} />
                    Biblioteca agency-agents
                  </button>
                  <button
                    type="button"
                    disabled={agents.length >= 8}
                    onClick={() => setImportModal("markdown")}
                    className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
                  >
                    <IconUpload size={13} />
                    Importar arquivo .md
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {ROLE_TEMPLATES.map((tpl, idx) => (
                  <button
                    key={tpl.role}
                    type="button"
                    disabled={agents.length >= 8}
                    onClick={() => addRoleTemplate(idx)}
                    className="ah-btn-secondary !min-h-[36px] !px-3 text-xs"
                  >
                    <IconPlus size={13} />
                    {tpl.roleLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {agents.map((agent, idx) => (
                <div key={agent.id} className="ah-card-roof p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <img
                        src={getAnimalImage(agent.animalId)}
                        alt={agent.name}
                        className="w-12 h-12 border object-contain bg-white"
                        style={{ borderColor: "var(--charcoal)" }}
                      />
                      <div>
                        <p className="text-sm font-bold leading-tight">{agent.name}</p>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>
                          Agente {idx + 1} de {agents.length}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={agents.length <= 1}
                      onClick={() => removeAgent(agent.id)}
                      aria-label={`Remover agente ${agent.name}`}
                      className="p-2 border cursor-pointer disabled:opacity-40"
                      style={{ borderColor: "var(--line-strong)", color: "var(--brand-red)" }}
                    >
                      <IconTrash size={15} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Nome</label>
                      <input
                        type="text"
                        value={agent.name}
                        onChange={(e) => updateAgent(agent.id, { name: e.target.value })}
                        className="ah-input !min-h-[36px] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Função</label>
                      <input
                        type="text"
                        value={agent.roleLabel}
                        onChange={(e) => updateAgent(agent.id, { roleLabel: e.target.value })}
                        className="ah-input !min-h-[36px] text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="text-xs font-semibold">Instrução e contexto do agente</label>
                      <span className="font-mono text-[10px] tabular-nums" style={{ color: "var(--muted)" }}>
                        {agent.systemPrompt.length.toLocaleString("pt-BR")} / {MAX_AGENT_INSTRUCTION_CHARS.toLocaleString("pt-BR")}
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      maxLength={MAX_AGENT_INSTRUCTION_CHARS}
                      value={agent.systemPrompt}
                      onChange={(e) => updateAgent(agent.id, { systemPrompt: e.target.value.slice(0, MAX_AGENT_INSTRUCTION_CHARS) })}
                      placeholder="Escreva ou cole todo o contexto, instruções ou Markdown do agente..."
                      className="ah-input font-mono !min-h-[96px] text-xs leading-relaxed resize-y"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-semibold mb-1.5">
                      Agente
                    </span>
                    <div className="grid grid-cols-8 gap-1">
                      {ANIMAL_CHARACTERS.map((animal) => {
                        const active = agent.animalId === animal.id;
                        return (
                          <button
                            key={animal.id}
                            type="button"
                            onClick={() => updateAgent(agent.id, { animalId: animal.id })}
                            title={animal.species}
                            aria-label={`Personagem ${animal.species}`}
                            className="p-0.5 border bg-white cursor-pointer"
                            style={{
                              borderColor: active ? "var(--brand-red)" : "var(--line)",
                              borderWidth: active ? "2px" : "1px",
                            }}
                          >
                            <img
                              src={animal.imageUrl}
                              alt={animal.species}
                              className="w-full h-auto block"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="space-y-6" aria-labelledby="step2-heading">
            <div>
              <h2 id="step2-heading" className="text-2xl font-bold mb-1">
                Conecte sua API de IA ou inicie em Modo Demonstração
              </h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                Suporte a OpenAI, Anthropic, Google Gemini, OpenRouter, endpoint compatível e
                OpenCode Local.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 border bg-white" style={{ borderColor: "var(--line)" }}>
                {(Object.keys(PROVIDER_CATALOG) as AIProviderId[]).map((pid) => {
                  const meta = PROVIDER_CATALOG[pid];
                  const active = providers.defaultProvider === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => {
                        setProviders((prev) => ({ ...prev, defaultProvider: pid }));
                        setConnFeedback(null);
                      }}
                      className="w-full p-3.5 border-b last:border-b-0 text-left cursor-pointer"
                      style={{
                        borderColor: "var(--line)",
                        background: active ? "var(--red-50)" : "var(--white)",
                        borderLeft: active ? "4px solid var(--brand-red)" : "4px solid transparent",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm">{meta.name}</span>
                        {active && <IconCheck size={14} />}
                      </div>
                      <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                        {meta.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="ah-card-roof p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <IconPlug size={18} />
                    <h3 className="font-bold text-base">{activeProviderMeta.name}</h3>
                  </div>

                  {activeProviderMeta.needsApiKey && (
                    <div>
                      <label htmlFor="wizard-apikey" className="block text-sm font-semibold mb-1">
                        Chave de API (armazenada somente no navegador)
                      </label>
                      <input
                        id="wizard-apikey"
                        type="password"
                        value={providers.apiKeys[providers.defaultProvider] ?? ""}
                        onChange={(e) =>
                          setProviders((prev) => ({
                            ...prev,
                            apiKeys: {
                              ...prev.apiKeys,
                              [prev.defaultProvider]: e.target.value,
                            },
                          }))
                        }
                        placeholder={activeProviderMeta.keyPlaceholder}
                        className="ah-input font-mono text-sm"
                      />
                    </div>
                  )}

                  {providers.defaultProvider === "openai-compatible" && (
                    <div>
                      <label htmlFor="wizard-baseurl" className="block text-sm font-semibold mb-1">
                        Base URL compatível OpenAI
                      </label>
                      <input
                        id="wizard-baseurl"
                        type="url"
                        value={providers.customBaseUrl}
                        onChange={(e) =>
                          setProviders((prev) => ({ ...prev, customBaseUrl: e.target.value }))
                        }
                        className="ah-input font-mono text-sm"
                      />
                    </div>
                  )}

                  {providers.defaultProvider === "opencode-local" && (
                    <div className="space-y-2.5">
                      <div>
                        <label htmlFor="wizard-opencode-url" className="block text-sm font-semibold mb-1">
                          URL local do OpenCode (loopback)
                        </label>
                        <input
                          id="wizard-opencode-url"
                          type="url"
                          value={providers.opencodeServerUrl}
                          onChange={(e) =>
                            setProviders((prev) => ({ ...prev, opencodeServerUrl: e.target.value }))
                          }
                          className="ah-input font-mono text-sm"
                        />
                      </div>
                      <div
                        className="p-3 border font-mono text-xs"
                        style={{ background: "var(--surface-page)", borderColor: "var(--line)" }}
                      >
                        opencode serve --port 4096
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="wizard-model" className="block text-sm font-semibold mb-1">
                      Modelo
                    </label>
                    <input
                      id="wizard-model"
                      type="text"
                      value={providers.models[providers.defaultProvider]}
                      onChange={(e) =>
                        setProviders((prev) => ({
                          ...prev,
                          models: { ...prev.models, [providers.defaultProvider]: e.target.value },
                        }))
                      }
                      className="ah-input font-mono text-sm"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {activeProviderMeta.suggestedModels.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() =>
                            setProviders((prev) => ({
                              ...prev,
                              models: { ...prev.models, [providers.defaultProvider]: m },
                            }))
                          }
                          className="text-xs px-2.5 py-1 border font-mono cursor-pointer"
                          style={{
                            background:
                              providers.models[providers.defaultProvider] === m
                                ? "var(--red-50)"
                                : "var(--white)",
                            borderColor:
                              providers.models[providers.defaultProvider] === m
                                ? "var(--brand-red)"
                                : "var(--line)",
                          }}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleTestConnection}
                      disabled={testingConn}
                      className="ah-btn-secondary"
                    >
                      {testingConn ? "Testando conexão..." : "Testar conexão"}
                    </button>
                    {connFeedback && (
                      <span
                        role="status"
                        className="text-xs font-semibold"
                        style={{ color: connFeedback.ok ? "var(--ink)" : "var(--brand-red)" }}
                      >
                        {connFeedback.msg}
                      </span>
                    )}
                  </div>
                </div>

                
              </div>
            </div>
          </section>
        )}

        <div
          className="mt-8 pt-5 border-t flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: "var(--line)" }}
        >
          {step === 1 ? (
            <button type="button" onClick={onBackToLogin} className="ah-btn-secondary">
              Voltar ao login
            </button>
          ) : (
            <button type="button" onClick={() => setStep(1)} className="ah-btn-secondary">
              Etapa anterior
            </button>
          )}

          {step === 1 ? (
            <button type="button" onClick={() => setStep(2)} className="ah-btn-primary">
              Próxima etapa
            </button>
          ) : (
            <button type="button" onClick={finishSetup} className="ah-btn-primary">
              Abrir a casa ({agents.length} {agents.length === 1 ? "agente" : "agentes"})
            </button>
          )}
        </div>
      </main>

      {importModal !== "closed" && (
        <AgencyImportModal
          initialTab={importModal}
          canAddMore={agents.length < 8}
          onImportAgent={handleImportAgent}
          onClose={() => setImportModal("closed")}
        />
      )}
    </div>
  );
}