"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Cpu,
  Home,
  KeyRound,
  Loader2,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import type {
  AIProviderId,
  AgentProfile,
  HouseLayoutId,
  HouseTheme,
  ProviderConfig,
  UserSession,
} from "@/types/house";
import {
  AVATAR_PALETTES,
  DEFAULT_PROVIDER_CONFIG,
  HOUSE_LAYOUTS,
  PROVIDER_CATALOG,
  ROLE_TEMPLATES,
  createAgentFromTemplate,
} from "@/lib/house-presets";

interface HouseSetupWizardProps {
  user: UserSession;
  onComplete: (config: {
    houseName: string;
    layoutId: HouseLayoutId;
    theme: HouseTheme;
    agents: AgentProfile[];
    providers: ProviderConfig;
  }) => void;
  onBackToLogin: () => void;
}

export function HouseSetupWizard({
  user,
  onComplete,
  onBackToLogin,
}: HouseSetupWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [houseName, setHouseName] = useState(`Casa de ${user.organization}`);
  const [layoutId, setLayoutId] = useState<HouseLayoutId>("studio");
  const [theme, setTheme] = useState<HouseTheme>("oak");

  const [agents, setAgents] = useState<AgentProfile[]>(() => {
    const layout = HOUSE_LAYOUTS.studio;
    return [
      createAgentFromTemplate(ROLE_TEMPLATES[0], 0, layout.furniture),
      createAgentFromTemplate(ROLE_TEMPLATES[1], 1, layout.furniture),
      createAgentFromTemplate(ROLE_TEMPLATES[4], 2, layout.furniture),
    ];
  });

  const [providers, setProviders] = useState<ProviderConfig>(() => ({
    ...DEFAULT_PROVIDER_CONFIG,
    apiKeys: {},
    models: { ...DEFAULT_PROVIDER_CONFIG.models },
  }));

  const [testingConn, setTestingConn] = useState(false);
  const [connFeedback, setConnFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  function setAgentCount(targetCount: number) {
    const clamped = Math.max(1, Math.min(8, targetCount));
    const layout = HOUSE_LAYOUTS[layoutId];
    setAgents((prev) => {
      if (clamped === prev.length) return prev;
      if (clamped < prev.length) return prev.slice(0, clamped);
      const next = [...prev];
      while (next.length < clamped) {
        const tpl = ROLE_TEMPLATES[next.length % ROLE_TEMPLATES.length];
        const created = createAgentFromTemplate(tpl, next.length, layout.furniture);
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
    const layout = HOUSE_LAYOUTS[layoutId];
    const tpl = ROLE_TEMPLATES[roleIndex];
    const created = createAgentFromTemplate(tpl, agents.length, layout.furniture);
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
        msg: data.ok ? data.message || "Conexão validada!" : data.error || "Falha na conexão.",
      });
    } catch {
      setConnFeedback({ ok: false, msg: "Erro de rede ao testar conexão." });
    } finally {
      setTestingConn(false);
    }
  }

  function finishSetup() {
    const layout = HOUSE_LAYOUTS[layoutId];
    const desks = layout.furniture.filter((f) => f.kind === "desk");
    const beds = layout.furniture.filter((f) => f.kind === "bed");
    const assigned = agents.map((agent, idx) => ({
      ...agent,
      preferredDeskId: desks[idx % Math.max(desks.length, 1)]?.id,
      preferredBedId: beds[idx % Math.max(beds.length, 1)]?.id,
    }));

    onComplete({
      houseName: houseName.trim() || "Agents House",
      layoutId,
      theme,
      agents: assigned,
      providers,
    });
  }

  const activeProviderMeta = PROVIDER_CATALOG[providers.defaultProvider];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--paper)" }}>
      <header
        className="w-full border-b px-6 py-4"
        style={{ borderColor: "var(--line)", background: "var(--paper-bright)" }}
      >
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center"
              style={{ background: "var(--green)", color: "#fffef9" }}
            >
              <Home className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-bold text-base leading-tight">
                Montagem da sua Agents House
              </h1>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Bem-vindo(a), {user.name} · {user.organization}
              </p>
            </div>
          </div>

          <nav aria-label="Etapas de criação da casa" className="flex items-center gap-2 text-xs font-semibold">
            {[
              { n: 1 as const, label: "1. Planta da Casa" },
              { n: 2 as const, label: "2. Escolher Agentes" },
              { n: 3 as const, label: "3. Conectar API / MCP" },
            ].map((s) => {
              const active = step === s.n;
              const done = step > s.n;
              return (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => setStep(s.n)}
                  className="px-3 py-2 rounded-lg border cursor-pointer flex items-center gap-1.5"
                  style={{
                    background: active
                      ? "var(--green)"
                      : done
                        ? "var(--tint-sage)"
                        : "var(--paper-bright)",
                    color: active ? "#fffef9" : "var(--ink)",
                    borderColor: active ? "var(--green)" : "var(--line-card)",
                  }}
                >
                  {done && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                  {s.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main id="main-content" className="flex-1 max-w-5xl w-full mx-auto px-6 py-8">
        {step === 1 && (
          <section className="space-y-6" aria-labelledby="step1-title">
            <div>
              <h2 id="step1-title" className="text-2xl font-bold mb-1">
                1. Escolha a planta e o estilo da sua casa
              </h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                Toda planta inclui Escritório (mesas), Quartos (camas), Sala de Estar,{" "}
                <strong>Guarda-Roupa</strong> e <strong>Armário (Drive local)</strong>.
              </p>
            </div>

            <div className="ah-card p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="house-name" className="block text-sm font-semibold mb-1.5">
                  Nome da sua Casa
                </label>
                <input
                  id="house-name"
                  type="text"
                  value={houseName}
                  onChange={(e) => setHouseName(e.target.value)}
                  className="ah-input"
                  placeholder="Ex.: Casa de Operações IA"
                />
              </div>

              <div>
                <span className="block text-sm font-semibold mb-1.5">
                  Acabamento dos cômodos
                </span>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      { id: "oak", name: "Carvalho Quente", swatch: "#d9bc8c" },
                      { id: "slate", name: "Ardósia Moderna", swatch: "#cbd2d6" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTheme(opt.id)}
                      className="p-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer"
                      style={{
                        background: theme === opt.id ? "var(--tint-sage)" : "var(--paper-bright)",
                        borderColor: theme === opt.id ? "var(--green)" : "var(--line-card)",
                      }}
                    >
                      <span
                        className="w-6 h-6 rounded-md border shrink-0"
                        style={{ background: opt.swatch, borderColor: "var(--line)" }}
                      />
                      <span className="text-sm font-medium">{opt.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Object.values(HOUSE_LAYOUTS).map((preset) => {
                const selected = layoutId === preset.id;
                const deskCount = preset.furniture.filter((f) => f.kind === "desk").length;
                const bedCount = preset.furniture.filter((f) => f.kind === "bed").length;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setLayoutId(preset.id)}
                    className="ah-card p-5 text-left transition-all cursor-pointer flex flex-col justify-between"
                    style={{
                      borderColor: selected ? "var(--green)" : "var(--line-card)",
                      background: selected ? "var(--tint-sage)" : "var(--paper-bright)",
                      boxShadow: selected ? "0 0 0 2px var(--green)" : "none",
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <h3 className="font-bold text-base">{preset.name}</h3>
                        {selected && (
                          <CheckCircle2 className="w-5 h-5" style={{ color: "var(--green)" }} />
                        )}
                      </div>
                      <p className="text-xs mb-4" style={{ color: "var(--muted)" }}>
                        {preset.subtitle}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
                      <span className="px-2 py-1 rounded-md border" style={{ background: "var(--paper-bright)", borderColor: "var(--line)" }}>
                        {deskCount} mesas
                      </span>
                      <span className="px-2 py-1 rounded-md border" style={{ background: "var(--paper-bright)", borderColor: "var(--line)" }}>
                        {bedCount} camas
                      </span>
                      <span className="px-2 py-1 rounded-md border" style={{ background: "var(--paper-bright)", borderColor: "var(--line)" }}>
                        {preset.recommendedAgents}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="space-y-6" aria-labelledby="step2-title">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="step2-title" className="text-2xl font-bold mb-1">
                  2. Quantos e quais agentes vão morar na casa?
                </h2>
                <p className="text-sm" style={{ color: "var(--muted)" }}>
                  Escolha de 1 a 8 agentes, combine especialidades organizacionais e personalize nome, cor e missão.
                </p>
              </div>

              <div className="ah-card px-4 py-3 flex items-center gap-3">
                <Users className="w-4 h-4" style={{ color: "var(--green)" }} />
                <span className="text-sm font-semibold">Quantidade:</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setAgentCount(n)}
                      className="w-8 h-8 rounded-lg text-xs font-bold border cursor-pointer"
                      style={{
                        background: agents.length === n ? "var(--green)" : "var(--paper)",
                        color: agents.length === n ? "#fffef9" : "var(--ink)",
                        borderColor: agents.length === n ? "var(--green)" : "var(--line-card)",
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="ah-card p-4">
              <p className="text-xs font-semibold uppercase tracking-wide mb-2.5" style={{ color: "var(--muted)" }}>
                Adicionar especialista rapidamente (máx. 8 agentes)
              </p>
              <div className="flex flex-wrap gap-2">
                {ROLE_TEMPLATES.map((tpl, idx) => (
                  <button
                    key={tpl.role}
                    type="button"
                    disabled={agents.length >= 8}
                    onClick={() => addRoleTemplate(idx)}
                    className="ah-btn-secondary text-xs !min-h-[36px] !px-3"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    {tpl.roleLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {agents.map((agent, idx) => (
                <div key={agent.id} className="ah-card p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs"
                        style={{ background: agent.avatar.shirt }}
                      >
                        {agent.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                        Agente #{idx + 1}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={agents.length <= 1}
                      onClick={() => removeAgent(agent.id)}
                      aria-label={`Remover agente ${agent.name}`}
                      className="p-2 rounded-lg border cursor-pointer disabled:opacity-40"
                      style={{ borderColor: "var(--line)", color: "var(--status-error)" }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-medium mb-1">Nome</label>
                      <input
                        type="text"
                        value={agent.name}
                        onChange={(e) => updateAgent(agent.id, { name: e.target.value })}
                        className="ah-input !min-h-[38px] !py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Função / Cargo</label>
                      <input
                        type="text"
                        value={agent.roleLabel}
                        onChange={(e) => updateAgent(agent.id, { roleLabel: e.target.value })}
                        className="ah-input !min-h-[38px] !py-1.5 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">Instrução do agente</label>
                    <textarea
                      rows={2}
                      value={agent.systemPrompt}
                      onChange={(e) => updateAgent(agent.id, { systemPrompt: e.target.value })}
                      className="ah-input !min-h-[60px] text-xs"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs mr-1" style={{ color: "var(--muted)" }}>Traje:</span>
                    {AVATAR_PALETTES.slice(0, 6).map((pal) => (
                      <button
                        key={pal.shirt}
                        type="button"
                        onClick={() => updateAgent(agent.id, { avatar: pal })}
                        aria-label={`Traje ${pal.label}`}
                        className="w-6 h-6 rounded-full border-2 cursor-pointer"
                        style={{
                          background: pal.shirt,
                          borderColor: agent.avatar.shirt === pal.shirt ? "var(--gold-deep)" : "transparent",
                        }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-6" aria-labelledby="step3-title">
            <div>
              <h2 id="step3-title" className="text-2xl font-bold mb-1">
                3. Conecte sua API de IA (ou use o Modo Demonstração)
              </h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                Conecte OpenAI, Anthropic, Google Gemini, OpenRouter, servidor compatível ou{" "}
                <strong>OpenCode Local</strong>. Você pode trocar ou adicionar chaves depois dentro da casa.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-2.5">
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
                      className="w-full p-3.5 rounded-xl border text-left cursor-pointer transition-colors"
                      style={{
                        background: active ? "var(--tint-sage)" : "var(--paper-bright)",
                        borderColor: active ? "var(--green)" : "var(--line-card)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm">{meta.name}</span>
                        {active && <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: "var(--green)" }} />}
                      </div>
                      <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
                        {meta.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="ah-card p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-5 h-5" style={{ color: "var(--green)" }} />
                    <h3 className="font-bold text-base">{activeProviderMeta.name}</h3>
                  </div>

                  {activeProviderMeta.needsApiKey && (
                    <div>
                      <label htmlFor="wizard-apikey" className="block text-sm font-medium mb-1">
                        Chave de API (armazenada apenas no seu navegador)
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
                      <label htmlFor="wizard-baseurl" className="block text-sm font-medium mb-1">
                        Base URL (compatível OpenAI)
                      </label>
                      <input
                        id="wizard-baseurl"
                        type="url"
                        value={providers.customBaseUrl}
                        onChange={(e) =>
                          setProviders((prev) => ({ ...prev, customBaseUrl: e.target.value }))
                        }
                        placeholder="http://127.0.0.1:11434/v1"
                        className="ah-input font-mono text-sm"
                      />
                    </div>
                  )}

                  {providers.defaultProvider === "opencode-local" && (
                    <div className="space-y-3">
                      <div>
                        <label htmlFor="wizard-opencode-url" className="block text-sm font-medium mb-1">
                          URL do servidor OpenCode local (loopback)
                        </label>
                        <input
                          id="wizard-opencode-url"
                          type="url"
                          value={providers.opencodeServerUrl}
                          onChange={(e) =>
                            setProviders((prev) => ({ ...prev, opencodeServerUrl: e.target.value }))
                          }
                          placeholder="http://127.0.0.1:4096"
                          className="ah-input font-mono text-sm"
                        />
                      </div>
                      <div
                        className="p-3 rounded-lg text-xs font-mono border"
                        style={{ background: "var(--paper-deep)", borderColor: "var(--line)" }}
                      >
                        opencode serve --port 4096
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="wizard-model" className="block text-sm font-medium mb-1">
                      Modelo selecionado
                    </label>
                    <input
                      id="wizard-model"
                      type="text"
                      value={providers.models[providers.defaultProvider]}
                      onChange={(e) =>
                        setProviders((prev) => ({
                          ...prev,
                          models: {
                            ...prev.models,
                            [providers.defaultProvider]: e.target.value,
                          },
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
                          className="text-xs px-2.5 py-1 rounded-md border font-mono cursor-pointer"
                          style={{
                            background:
                              providers.models[providers.defaultProvider] === m
                                ? "var(--tint-sand)"
                                : "var(--paper)",
                            borderColor: "var(--line-card)",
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
                      {testingConn ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Cpu className="w-4 h-4" />
                      )}
                      Testar Conexão
                    </button>
                    {connFeedback && (
                      <span
                        role="status"
                        className="text-xs font-medium"
                        style={{
                          color: connFeedback.ok ? "var(--green)" : "var(--status-error)",
                        }}
                      >
                        {connFeedback.msg}
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className="p-4 rounded-xl border text-xs space-y-1.5"
                  style={{ background: "var(--tint-mist)", borderColor: "var(--line-card)" }}
                >
                  <p className="font-semibold" style={{ color: "var(--green)" }}>
                    MCP pronto para Antigravity, OpenCode e Codex CLI
                  </p>
                  <p style={{ color: "var(--muted)" }}>
                    Dentro da casa (aba <strong>Integrações</strong>), você terá o endpoint{" "}
                    <code className="font-mono">/api/mcp</code> e comandos prontos de{" "}
                    <code className="font-mono">opencode mcp add</code>,{" "}
                    <code className="font-mono">codex mcp add</code> e{" "}
                    <code className="font-mono">mcp_config.json</code> do Antigravity.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        <div
          className="mt-8 pt-5 border-t flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: "var(--line)" }}
        >
          <div>
            {step === 1 ? (
              <button type="button" onClick={onBackToLogin} className="ah-btn-secondary">
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Voltar ao Login
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="ah-btn-secondary"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Etapa Anterior
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="ah-btn-primary"
              >
                Próxima Etapa
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button type="button" onClick={finishSetup} className="ah-btn-primary">
                Abrir as Portas da Casa ({agents.length}{" "}
                {agents.length === 1 ? "agente" : "agentes"})
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
