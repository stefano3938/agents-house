"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Copy,
  Cpu,
  KeyRound,
  Loader2,
  PlugZap,
  RefreshCw,
  Terminal,
} from "lucide-react";
import type { AIProviderId, ProviderConfig } from "@/types/house";
import { PROVIDER_CATALOG } from "@/lib/house-presets";

interface IntegrationsPanelProps {
  providers: ProviderConfig;
  onChangeProviders: (next: ProviderConfig) => void;
  onLogAudit: (summary: string, severity?: "info" | "warning") => void;
  onNotify: (msg: string) => void;
}

export function IntegrationsPanel({
  providers,
  onChangeProviders,
  onLogAudit,
  onNotify,
}: IntegrationsPanelProps) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [mcpTab, setMcpTab] = useState<"antigravity" | "opencode" | "codex">("antigravity");
  const [mcpLiveOutput, setMcpLiveOutput] = useState<string>("");
  const [mcpTesting, setMcpTesting] = useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://agents-house.vercel.app";
  const mcpUrl = `${origin}/api/mcp`;

  const activeMeta = PROVIDER_CATALOG[providers.defaultProvider];

  async function handleTestProvider() {
    setTesting(true);
    setTestResult(null);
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
      const msg = data.ok ? data.message || "Conexão OK!" : data.error || "Falha ao conectar.";
      setTestResult({ ok: data.ok, msg });
      onLogAudit(`Teste de conexão (${p}): ${msg}`, data.ok ? "info" : "warning");
    } catch {
      setTestResult({ ok: false, msg: "Erro de rede ao testar provedor." });
    } finally {
      setTesting(false);
    }
  }

  async function handleLiveMcpProbe() {
    setMcpTesting(true);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      });
      const json = await res.json();
      setMcpLiveOutput(JSON.stringify(json, null, 2));
      onLogAudit("Endpoint MCP /api/mcp validado (tools/list).");
      onNotify("Servidor MCP respondeu com sucesso!");
    } catch {
      setMcpLiveOutput("Erro ao consultar /api/mcp.");
    } finally {
      setMcpTesting(false);
    }
  }

  const mcpSnippets: Record<"antigravity" | "opencode" | "codex", { title: string; code: string; note: string }> = {
    antigravity: {
      title: "Google Antigravity (~/.gemini/config/mcp_config.json)",
      code: JSON.stringify(
        {
          mcpServers: {
            "agents-house": {
              serverUrl: mcpUrl,
            },
          },
        },
        null,
        2
      ),
      note: "Adicione em Plugins → MCP Servers (+ Custom) no Antigravity ou no arquivo mcp_config.json. O Antigravity poderá ler/gravar no Armário e reportar presença na casa.",
    },
    opencode: {
      title: "OpenCode CLI (MCP + opencode serve)",
      code: `# 1) Conectar OpenCode ao servidor MCP da Agents House:\nopencode mcp add agents-house --url ${mcpUrl}\n\n# 2) Opcional: rodar OpenCode local para delegar prompts pela casa:\nopencode serve --port 4096 --cors ${origin}`,
      note: "Funciona nos dois sentidos: o OpenCode usa o Armário via MCP e a Agents House pode enviar tarefas para sua sessão local via opencode serve.",
    },
    codex: {
      title: "OpenAI Codex CLI (MCP HTTP ou stdio local)",
      code: `# Via endpoint Streamable HTTP:\ncodex mcp add agents-house --url ${mcpUrl}\n\n# Ou via servidor MCP stdio incluso no repositório:\n# (~/.codex/config.toml)\n[mcp_servers.agents_house]\ncommand = "node"\nargs = ["mcp-server/index.mjs"]`,
      note: "Permite que agentes do Codex CLI consultem documentos do Armário e publiquem status direto na Agents House.",
    },
  };

  function copySnippet(text: string) {
    navigator.clipboard?.writeText(text);
    onNotify("Configuração copiada!");
  }

  return (
    <div className="space-y-4">
      {/* Provider API configuration */}
      <div className="ah-card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4" style={{ color: "var(--green)" }} />
          <h3 className="font-bold text-sm">Provedor de IA Principal (BYOK)</h3>
        </div>

        <div>
          <label htmlFor="int-provider" className="block text-xs font-semibold mb-1">
            Motor ativo para delegações
          </label>
          <select
            id="int-provider"
            value={providers.defaultProvider}
            onChange={(e) => {
              onChangeProviders({
                ...providers,
                defaultProvider: e.target.value as AIProviderId,
              });
              setTestResult(null);
            }}
            className="ah-input !min-h-[38px] text-xs"
          >
            {(Object.keys(PROVIDER_CATALOG) as AIProviderId[]).map((pid) => (
              <option key={pid} value={pid}>
                {PROVIDER_CATALOG[pid].name}
              </option>
            ))}
          </select>
          <p className="text-[11px] mt-1" style={{ color: "var(--muted)" }}>
            {activeMeta.description}
          </p>
        </div>

        {activeMeta.needsApiKey && (
          <div>
            <label htmlFor="int-apikey" className="block text-xs font-semibold mb-1">
              Chave de API ({activeMeta.shortName}) — salva apenas no navegador
            </label>
            <input
              id="int-apikey"
              type="password"
              value={providers.apiKeys[providers.defaultProvider] ?? ""}
              onChange={(e) =>
                onChangeProviders({
                  ...providers,
                  apiKeys: {
                    ...providers.apiKeys,
                    [providers.defaultProvider]: e.target.value,
                  },
                })
              }
              placeholder={activeMeta.keyPlaceholder}
              className="ah-input !min-h-[38px] font-mono text-xs"
            />
          </div>
        )}

        {providers.defaultProvider === "openai-compatible" && (
          <div>
            <label htmlFor="int-baseurl" className="block text-xs font-semibold mb-1">
              Base URL Compatível OpenAI
            </label>
            <input
              id="int-baseurl"
              type="url"
              value={providers.customBaseUrl}
              onChange={(e) =>
                onChangeProviders({ ...providers, customBaseUrl: e.target.value })
              }
              className="ah-input !min-h-[38px] font-mono text-xs"
            />
          </div>
        )}

        {providers.defaultProvider === "opencode-local" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label htmlFor="int-oc-url" className="block text-xs font-semibold mb-1">
                URL OpenCode (loopback)
              </label>
              <input
                id="int-oc-url"
                type="url"
                value={providers.opencodeServerUrl}
                onChange={(e) =>
                  onChangeProviders({ ...providers, opencodeServerUrl: e.target.value })
                }
                className="ah-input !min-h-[36px] font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor="int-oc-sess" className="block text-xs font-semibold mb-1">
                Session ID (opcional)
              </label>
              <input
                id="int-oc-sess"
                type="text"
                value={providers.opencodeSessionId}
                onChange={(e) =>
                  onChangeProviders({ ...providers, opencodeSessionId: e.target.value })
                }
                placeholder="Vazio = cria nova sessão"
                className="ah-input !min-h-[36px] font-mono text-xs"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="int-model" className="block text-xs font-semibold mb-1">
            Modelo
          </label>
          <input
            id="int-model"
            type="text"
            value={providers.models[providers.defaultProvider]}
            onChange={(e) =>
              onChangeProviders({
                ...providers,
                models: {
                  ...providers.models,
                  [providers.defaultProvider]: e.target.value,
                },
              })
            }
            className="ah-input !min-h-[36px] font-mono text-xs"
          />
          <div className="flex flex-wrap gap-1 mt-1.5">
            {activeMeta.suggestedModels.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() =>
                  onChangeProviders({
                    ...providers,
                    models: { ...providers.models, [providers.defaultProvider]: m },
                  })
                }
                className="text-[11px] font-mono px-2 py-0.5 rounded border cursor-pointer"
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

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleTestProvider}
            disabled={testing}
            className="ah-btn-primary !min-h-[36px] !px-3.5 text-xs"
          >
            {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Cpu className="w-3.5 h-3.5" />}
            Testar Conexão
          </button>
          {testResult && (
            <span
              role="status"
              className="text-xs font-semibold inline-flex items-center gap-1"
              style={{ color: testResult.ok ? "var(--green)" : "var(--status-error)" }}
            >
              {testResult.ok && <CheckCircle2 className="w-3.5 h-3.5" />}
              {testResult.msg}
            </span>
          )}
        </div>
      </div>

      {/* MCP Server Hub for Antigravity, OpenCode & Codex */}
      <div className="ah-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PlugZap className="w-4 h-4" style={{ color: "var(--green)" }} />
            <h3 className="font-bold text-sm">Servidor MCP (Antigravity, OpenCode & Codex)</h3>
          </div>
          <button
            type="button"
            onClick={handleLiveMcpProbe}
            disabled={mcpTesting}
            className="ah-btn-secondary !min-h-[32px] !px-2.5 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${mcpTesting ? "animate-spin" : ""}`} />
            Testar /api/mcp
          </button>
        </div>

        <p className="text-xs" style={{ color: "var(--muted)" }}>
          Endpoint ativo: <code className="font-mono font-semibold">{mcpUrl}</code>
        </p>

        <div className="flex gap-1.5">
          {(["antigravity", "opencode", "codex"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setMcpTab(tab)}
              className="text-xs px-2.5 py-1.5 rounded-lg border font-semibold capitalize cursor-pointer"
              style={{
                background: mcpTab === tab ? "var(--green)" : "var(--paper)",
                color: mcpTab === tab ? "#fffef9" : "var(--ink)",
                borderColor: mcpTab === tab ? "var(--green)" : "var(--line-card)",
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        <div
          className="p-3 rounded-xl border space-y-2"
          style={{ background: "var(--forest)", color: "#eef4ee", borderColor: "var(--forest)" }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold inline-flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5" />
              {mcpSnippets[mcpTab].title}
            </span>
            <button
              type="button"
              onClick={() => copySnippet(mcpSnippets[mcpTab].code)}
              className="text-[11px] px-2 py-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer inline-flex items-center gap-1"
            >
              <Copy className="w-3 h-3" /> Copiar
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
            className="text-[11px] font-mono p-2.5 rounded-lg border max-h-44 overflow-auto"
            style={{ background: "var(--paper-deep)", borderColor: "var(--line)" }}
          >
            {mcpLiveOutput}
          </pre>
        )}
      </div>
    </div>
  );
}
