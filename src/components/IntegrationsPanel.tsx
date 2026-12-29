"use client";

import React, { useEffect, useState } from "react";
import type { AIProviderId, McpConnectionInfo, ProviderConfig } from "@/types/house";
import { PROVIDER_CATALOG } from "@/lib/house-presets";
import { IconCheck, IconCopy, IconPlug, IconTrash } from "./HouseIcons";

interface IntegrationsPanelProps {
  isCloudMode: boolean;
  providers: ProviderConfig;
  mcpInfo?: McpConnectionInfo;
  onChangeProviders: (next: ProviderConfig) => void;
  onSaveApiKey: (provider: AIProviderId, apiKey: string) => Promise<{ ok: boolean; msg: string }>;
  onDeleteApiKey: (provider: AIProviderId) => Promise<void>;
  onUpdateMcpInfo: (next: McpConnectionInfo) => void;
  onNotify: (msg: string) => void;
}

export function IntegrationsPanel({
  isCloudMode,
  providers,
  mcpInfo,
  onChangeProviders,
  onSaveApiKey,
  onDeleteApiKey,
  onUpdateMcpInfo,
  onNotify,
}: IntegrationsPanelProps) {
  const [draftKey, setDraftKey] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const [mcpTab, setMcpTab] = useState<"antigravity" | "codex" | "cursor">("antigravity");
  const [mcpLiveOutput, setMcpLiveOutput] = useState<string>("");
  const [mcpTesting, setMcpTesting] = useState(false);
  const [tokenBusy, setTokenBusy] = useState(false);
  const [liveCatalog, setLiveCatalog] = useState<Partial<Record<AIProviderId, string[]>>>({});
  const [backendLlamaStatus, setBackendLlamaStatus] = useState<{
    configured: boolean;
    engine: string;
    defaultModel: string;
    setupHint: string;
  } | null>(null);
  const [refreshingModels, setRefreshingModels] = useState(false);

  async function loadLiveModels(forceRefresh = false) {
    setRefreshingModels(true);
    try {
      const qs = forceRefresh
        ? `?refresh=1&provider=${encodeURIComponent(providers.defaultProvider)}`
        : "";
      const res = await fetch(`/api/models${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        catalog?: Partial<Record<AIProviderId, string[]>>;
        backendLlama?: {
          configured: boolean;
          engine: string;
          defaultModel: string;
          setupHint: string;
        };
      };
      if (data.catalog) setLiveCatalog(data.catalog);
      if (data.backendLlama) setBackendLlamaStatus(data.backendLlama);
      if (forceRefresh) onNotify("Lista de modelos atualizada ao vivo.");
    } catch {
      if (forceRefresh) onNotify("Não foi possível atualizar catálogo ao vivo.");
    } finally {
      setRefreshingModels(false);
    }
  }

  useEffect(() => {
    void loadLiveModels(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://agents-house.vercel.app";
  const mcpUrl = `${origin}/api/mcp`;

  const currentProvider = providers.defaultProvider;
  const activeMeta = PROVIDER_CATALOG[currentProvider];
  const savedHint = providers.savedKeyHints?.[currentProvider];
  const guestKey = providers.apiKeys[currentProvider] ?? "";

  async function handleSaveKeyClick() {
    if (!draftKey.trim()) {
      setTestResult({ ok: false, msg: "Digite ou cole sua chave de API antes de salvar." });
      return;
    }
    setSavingKey(true);
    setTestResult(null);
    try {
      const res = await onSaveApiKey(currentProvider, draftKey.trim());
      setTestResult(res);
      if (res.ok) setDraftKey("");
    } finally {
      setSavingKey(false);
    }
  }

  async function handleDeleteKeyClick() {
    await onDeleteApiKey(currentProvider);
    setDraftKey("");
    setTestResult(null);
  }

  async function handleTestProvider() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/connections/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: currentProvider,
          model: providers.models[currentProvider],
          apiKey: draftKey.trim() || (!isCloudMode ? guestKey : undefined),
          customBaseUrl: providers.customBaseUrl,
        }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string; error?: string };
      const msg = data.ok ? data.message || "Conexão validada." : data.error || "Falha ao conectar.";
      setTestResult({ ok: data.ok, msg });
    } catch {
      setTestResult({ ok: false, msg: "Erro de rede ao testar provedor." });
    } finally {
      setTesting(false);
    }
  }

  async function handleRevealOrRotateToken(rotate: boolean) {
    if (!isCloudMode) {
      onNotify("Crie uma conta ou faça login para gerar seu Token MCP persistente.");
      return;
    }
    setTokenBusy(true);
    try {
      const res = await fetch("/api/mcp/token", {
        method: rotate ? "POST" : "GET",
      });
      const data = (await res.json()) as {
        ok: boolean;
        token?: string;
        tokenHint?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.token) {
        onNotify(data.error || "Não foi possível obter o token MCP.");
        return;
      }
      onUpdateMcpInfo({
        hasToken: true,
        tokenHint: data.tokenHint || null,
        revealedToken: data.token,
      });
      navigator.clipboard?.writeText(data.token).catch(() => {});
      onNotify(
        rotate
          ? "Novo token MCP gerado e copiado (o anterior foi revogado)."
          : "Token MCP revelado e copiado."
      );
    } catch {
      onNotify("Erro ao consultar /api/mcp/token.");
    } finally {
      setTokenBusy(false);
    }
  }

  async function handleLiveMcpProbe() {
    setMcpTesting(true);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (mcpInfo?.revealedToken) {
        headers.Authorization = `Bearer ${mcpInfo.revealedToken}`;
      }
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers,
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: isCloudMode ? "tools/call" : "tools/list",
          params: isCloudMode ? { name: "list_house_agents", arguments: {} } : {},
        }),
      });
      const json = await res.json();
      setMcpLiveOutput(JSON.stringify(json, null, 2));
      onNotify("Servidor MCP Web respondeu com sucesso.");
    } catch {
      setMcpLiveOutput("Erro ao consultar /api/mcp.");
    } finally {
      setMcpTesting(false);
    }
  }

  const displayToken = mcpInfo?.revealedToken || "<SEU_TOKEN_MCP>";

  const mcpSnippets: Record<"antigravity" | "codex" | "cursor", { title: string; code: string; note: string }> = {
    antigravity: {
      title: "Google Antigravity (Streamable HTTP — mcp_config.json)",
      code: JSON.stringify(
        {
          mcpServers: {
            "agents-house": {
              serverUrl: mcpUrl,
              headers: {
                Authorization: `Bearer ${displayToken}`,
              },
            },
          },
        },
        null,
        2
      ),
      note: "Cole em Plugins > MCP Servers (+ Custom) no Antigravity. Todas as ações sincronizam direto no banco Neon da sua casa.",
    },
    codex: {
      title: "OpenAI Codex (MCP HTTP Web)",
      code: `codex mcp add agents-house \\\n  --url "${mcpUrl}" \\\n  --header "Authorization: Bearer ${displayToken}"`,
      note: "Conecta o Codex diretamente ao servidor MCP HTTP da Agents House sem instalar nada local.",
    },
    cursor: {
      title: "Cursor / Claude / Cliente MCP HTTP",
      code: JSON.stringify(
        {
          mcpServers: {
            "agents-house": {
              url: mcpUrl,
              transport: "streamable-http",
              headers: {
                Authorization: `Bearer ${displayToken}`,
              },
            },
          },
        },
        null,
        2
      ),
      note: "Compatível com qualquer cliente MCP Streamable HTTP usando Bearer Token.",
    },
  };

  function copySnippet(text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    onNotify("Configuração copiada.");
  }

  return (
    <div className="space-y-4">
      {/* API Keys & Provider Card */}
      <div className="ah-card-roof p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IconPlug size={17} />
            <h3 className="font-bold text-sm">Provedor e Chaves de API</h3>
          </div>
          <span
            className="font-mono text-[10px] px-2 py-0.5 border uppercase"
            style={{
              background: isCloudMode ? "var(--red-50)" : "var(--surface-page)",
              borderColor: isCloudMode ? "var(--red-200)" : "var(--line)",
              color: isCloudMode ? "var(--brand-red)" : "var(--muted)",
            }}
          >
            {isCloudMode ? "Cofre AES-256 · Neon" : "Modo Visitante"}
          </span>
        </div>

        <div>
          <label htmlFor="int-provider" className="block text-xs font-semibold mb-1">
            Motor ativo para delegações
          </label>
          <select
            id="int-provider"
            value={currentProvider}
            onChange={(e) => {
              onChangeProviders({
                ...providers,
                defaultProvider: e.target.value as AIProviderId,
              });
              setDraftKey("");
              setTestResult(null);
            }}
            className="ah-input !min-h-[38px] text-xs"
          >
            {(Object.keys(PROVIDER_CATALOG) as AIProviderId[]).map((pid) => (
              <option key={pid} value={pid}>
                {PROVIDER_CATALOG[pid].name}
                {providers.savedKeyHints?.[pid] ? " (Chave salva)" : ""}
              </option>
            ))}
          </select>
          <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
            {activeMeta.description}
          </p>
        </div>

        {currentProvider === "backend-llama" && (
          <div
            className="p-3 border space-y-1.5 text-xs"
            style={{
              background: backendLlamaStatus?.configured ? "var(--red-50)" : "var(--surface-page)",
              borderColor: backendLlamaStatus?.configured ? "var(--brand-red)" : "var(--line-strong)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">
                {backendLlamaStatus?.configured
                  ? `Ativo no servidor: ${backendLlamaStatus.engine}`
                  : "Llama gratuito pronto para ativar no backend"}
              </span>
              <span
                className="font-mono text-[10px] px-1.5 py-0.5 border uppercase"
                style={{
                  background: "var(--white)",
                  borderColor: "var(--line)",
                  color: backendLlamaStatus?.configured ? "var(--brand-red)" : "var(--muted)",
                }}
              >
                {backendLlamaStatus?.configured ? "Online" : "Requer env"}
              </span>
            </div>
            <p className="text-[11px]" style={{ color: "var(--muted)" }}>
              {backendLlamaStatus?.setupHint ||
                "Configure GROQ_API_KEY (grátis sem cartão), CLOUDFLARE_API_TOKEN, HF_TOKEN ou OLLAMA_HOST no servidor."}
            </p>
          </div>
        )}

        {activeMeta.needsApiKey && (
          <div className="space-y-2">
            {isCloudMode && savedHint && (
              <div
                className="px-3 py-2 border flex items-center justify-between gap-2 text-xs"
                style={{ background: "var(--red-50)", borderColor: "var(--red-200)" }}
              >
                <span className="font-mono">
                  Chave salva criptografada: <strong>{savedHint}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleDeleteKeyClick}
                  className="text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  style={{ color: "var(--brand-red)" }}
                >
                  <IconTrash size={12} /> Remover
                </button>
              </div>
            )}

            <div>
              <label htmlFor="int-apikey" className="block text-xs font-semibold mb-1">
                {savedHint ? "Substituir chave de API" : `Chave de API (${activeMeta.shortName})`}
              </label>
              <div className="flex gap-2">
                <input
                  id="int-apikey"
                  type="password"
                  value={isCloudMode ? draftKey : guestKey}
                  onChange={(e) => {
                    if (isCloudMode) {
                      setDraftKey(e.target.value);
                    } else {
                      onChangeProviders({
                        ...providers,
                        apiKeys: { ...providers.apiKeys, [currentProvider]: e.target.value },
                      });
                    }
                  }}
                  placeholder={savedHint ? "Cole uma nova chave para substituir" : activeMeta.keyPlaceholder}
                  className="ah-input !min-h-[38px] font-mono text-xs flex-1"
                />
                {isCloudMode && (
                  <button
                    type="button"
                    disabled={savingKey || !draftKey.trim()}
                    onClick={handleSaveKeyClick}
                    className="ah-btn-secondary !min-h-[38px] !px-3 text-xs shrink-0"
                  >
                    {savingKey ? "Salvando..." : "Salvar chave"}
                  </button>
                )}
              </div>
              <p className="text-[11px] mt-1" style={{ color: "var(--muted)" }}>
                {isCloudMode
                  ? "A chave é criptografada com AES-256-GCM no backend e nunca retorna em texto puro ao navegador."
                  : "No modo visitante a chave fica apenas nesta sessão. Crie uma conta para salvar no banco."}
              </p>
            </div>
          </div>
        )}

        {currentProvider === "openai-compatible" && (
          <div>
            <label htmlFor="int-baseurl" className="block text-xs font-semibold mb-1">
              Base URL HTTPS compatível OpenAI
            </label>
            <input
              id="int-baseurl"
              type="url"
              value={providers.customBaseUrl}
              onChange={(e) =>
                onChangeProviders({ ...providers, customBaseUrl: e.target.value })
              }
              placeholder="https://api.groq.com/openai/v1"
              className="ah-input !min-h-[38px] font-mono text-xs"
            />
          </div>
        )}

        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <label htmlFor="int-model" className="block text-xs font-semibold">
              Modelo
            </label>
            <button
              type="button"
              disabled={refreshingModels}
              onClick={() => void loadLiveModels(true)}
              className="font-mono text-[11px] underline cursor-pointer"
              style={{ color: "var(--brand-red)" }}
            >
              {refreshingModels ? "Atualizando..." : "Atualizar modelos ao vivo"}
            </button>
          </div>
          <input
            id="int-model"
            type="text"
            value={providers.models[currentProvider]}
            onChange={(e) =>
              onChangeProviders({
                ...providers,
                models: {
                  ...providers.models,
                  [currentProvider]: e.target.value,
                },
              })
            }
            className="ah-input !min-h-[36px] font-mono text-xs"
          />
          <div className="flex flex-wrap gap-1 mt-1.5">
            {(liveCatalog[currentProvider] ?? activeMeta.suggestedModels).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() =>
                  onChangeProviders({
                    ...providers,
                    models: { ...providers.models, [currentProvider]: m },
                  })
                }
                className="text-xs font-mono px-2 py-0.5 border cursor-pointer"
                style={{
                  background:
                    providers.models[currentProvider] === m ? "var(--red-50)" : "var(--white)",
                  borderColor:
                    providers.models[currentProvider] === m ? "var(--brand-red)" : "var(--line)",
                }}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleTestProvider}
            disabled={testing}
            className="ah-btn-primary !min-h-[36px] !px-4 text-xs"
          >
            {testing ? "Testando..." : "Testar conexão"}
          </button>
          {testResult && (
            <span
              role="status"
              className="text-xs font-semibold inline-flex items-center gap-1"
              style={{ color: testResult.ok ? "var(--ink)" : "var(--brand-red)" }}
            >
              {testResult.ok && <IconCheck size={13} />}
              {testResult.msg}
            </span>
          )}
        </div>
      </div>

      {/* Persistent 100% Web MCP Server Card */}
      <div className="ah-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm">Servidor MCP Web (Streamable HTTP)</h3>
          <button
            type="button"
            onClick={handleLiveMcpProbe}
            disabled={mcpTesting}
            className="ah-btn-secondary !min-h-[32px] !px-3 text-xs"
          >
            {mcpTesting ? "Testando..." : "Testar /api/mcp"}
          </button>
        </div>

        <p className="text-xs" style={{ color: "var(--muted)" }}>
          Endpoint HTTPS: <code className="font-mono font-semibold">{mcpUrl}</code>
        </p>

        {/* Per-House MCP Bearer Token controls */}
        <div
          className="p-3 border space-y-2"
          style={{ background: "var(--surface-page)", borderColor: "var(--line-strong)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold">Token Bearer MCP da sua casa</span>
            <span className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>
              {isCloudMode
                ? mcpInfo?.revealedToken
                  ? mcpInfo.revealedToken
                  : mcpInfo?.tokenHint || "Ativo no banco"
                : "Requer conta"}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!isCloudMode || tokenBusy}
              onClick={() => handleRevealOrRotateToken(false)}
              className="ah-btn-secondary !min-h-[32px] !px-3 text-xs"
            >
              <IconCopy size={12} />
              {mcpInfo?.revealedToken ? "Copiar token" : "Revelar e copiar token"}
            </button>
            <button
              type="button"
              disabled={!isCloudMode || tokenBusy}
              onClick={() => handleRevealOrRotateToken(true)}
              className="ah-btn-secondary !min-h-[32px] !px-3 text-xs"
            >
              Gerar novo token
            </button>
          </div>
        </div>

        <div className="flex border w-fit" style={{ borderColor: "var(--line-strong)" }}>
          {(["antigravity", "codex", "cursor"] as const).map((tab, i) => (
            <button
              key={tab}
              type="button"
              onClick={() => setMcpTab(tab)}
              className={`text-xs px-3 py-1.5 font-semibold capitalize cursor-pointer ${
                i < 2 ? "border-r" : ""
              }`}
              style={{
                borderColor: "var(--line-strong)",
                background: mcpTab === tab ? "var(--charcoal)" : "var(--white)",
                color: mcpTab === tab ? "var(--white)" : "var(--ink)",
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        <div
          className="p-3 border space-y-2"
          style={{ background: "#1a1616", color: "#f7f4f2", borderColor: "#1a1616" }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold">{mcpSnippets[mcpTab].title}</span>
            <button
              type="button"
              onClick={() => copySnippet(mcpSnippets[mcpTab].code)}
              className="text-[11px] px-2 py-1 border border-white/25 hover:bg-white/10 cursor-pointer inline-flex items-center gap-1"
            >
              <IconCopy size={12} /> Copiar
            </button>
          </div>
          <pre className="text-[11px] font-mono overflow-x-auto m-0 leading-relaxed">
            {mcpSnippets[mcpTab].code}
          </pre>
        </div>
        <p className="text-xs" style={{ color: "var(--muted)" }}>
          {mcpSnippets[mcpTab].note}
        </p>

        {mcpLiveOutput && (
          <pre
            className="text-[11px] font-mono p-2.5 border max-h-44 overflow-auto"
            style={{ background: "var(--surface-page)", borderColor: "var(--line)" }}
          >
            {mcpLiveOutput}
          </pre>
        )}
      </div>
    </div>
  );
}