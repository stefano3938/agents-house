"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  MAX_AGENT_INSTRUCTION_CHARS,
  parseAgentMarkdown,
  type ParsedMarkdownAgent,
} from "@/lib/agent-markdown";
import { getAnimalImage } from "@/lib/house-presets";
import { useDialogAccessibility } from "@/lib/use-dialog-accessibility";
import {
  IconClose,
  IconDownload,
  IconPlus,
  IconUpload,
} from "./HouseIcons";

interface AgencyCatalogEntry {
  path: string;
  division: string;
  divisionLabel: string;
  title: string;
  rawUrl: string;
}

interface DivisionItem {
  id: string;
  label: string;
}

interface AgencyImportModalProps {
  initialTab?: "agency" | "markdown";
  canAddMore: boolean;
  onImportAgent: (parsed: ParsedMarkdownAgent) => void;
  onClose: () => void;
}

export function AgencyImportModal({
  initialTab = "agency",
  canAddMore,
  onImportAgent,
  onClose,
}: AgencyImportModalProps) {
  const [tab, setTab] = useState<"agency" | "markdown">(initialTab);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [catalogError, setCatalogError] = useState("");
  const [agentsList, setAgentsList] = useState<AgencyCatalogEntry[]>([]);
  const [divisions, setDivisions] = useState<DivisionItem[]>([]);
  const [selectedDivision, setSelectedDivision] = useState("all");
  const [search, setSearch] = useState("");
  const [importingPath, setImportingPath] = useState<string | null>(null);

  // Markdown file / raw paste state
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  useDialogAccessibility(dialogRef, onClose);
  const [mdFilename, setMdFilename] = useState("");
  const [mdText, setMdText] = useState("");
  const [mdError, setMdError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadCatalog() {
      setLoadingCatalog(true);
      setCatalogError("");
      try {
        const res = await fetch("/api/agency-agents");
        const data = (await res.json()) as {
          ok: boolean;
          agents?: AgencyCatalogEntry[];
          divisions?: DivisionItem[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.ok) {
          setCatalogError(data.error || "Não foi possível carregar o catálogo.");
          return;
        }
        setAgentsList(data.agents ?? []);
        setDivisions(data.divisions ?? []);
      } catch {
        if (!cancelled) setCatalogError("Erro de rede ao consultar agency-agents.");
      } finally {
        if (!cancelled) setLoadingCatalog(false);
      }
    }
    void loadCatalog();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = agentsList.filter((item) => {
    if (selectedDivision !== "all" && item.division !== selectedDivision) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.divisionLabel.toLowerCase().includes(q) ||
      item.path.toLowerCase().includes(q)
    );
  });

  async function handleImportFromAgency(entry: AgencyCatalogEntry) {
    if (!canAddMore) {
      setCatalogError("Limite máximo de 8 agentes na casa atingido. Remova um agente para importar.");
      return;
    }
    setImportingPath(entry.path);
    setCatalogError("");
    try {
      const res = await fetch(`/api/agency-agents?path=${encodeURIComponent(entry.path)}`);
      const data = (await res.json()) as {
        ok: boolean;
        parsed?: ParsedMarkdownAgent;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.parsed) {
        setCatalogError(data.error || "Falha ao baixar perfil do agente.");
        return;
      }
      onImportAgent(data.parsed);
      onClose();
    } catch {
      setCatalogError("Erro de rede ao importar perfil.");
    } finally {
      setImportingPath(null);
    }
  }

  async function handleMdFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMdError("");
    const text = await file.text();
    if (!text.trim()) {
      setMdError("O arquivo selecionado está vazio.");
      return;
    }
    setMdFilename(file.name);
    setMdText(text.slice(0, MAX_AGENT_INSTRUCTION_CHARS));
    e.target.value = "";
  }

  const parsedPreview: ParsedMarkdownAgent | null = mdText.trim()
    ? parseAgentMarkdown(mdText, { filename: mdFilename || "agente-personalizado.md" })
    : null;

  function handleConfirmMarkdownImport() {
    if (!canAddMore) {
      setMdError("Limite máximo de 8 agentes na casa atingido.");
      return;
    }
    if (!parsedPreview) {
      setMdError("Selecione um arquivo .md ou cole o conteúdo Markdown do agente.");
      return;
    }
    onImportAgent(parsedPreview);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(20, 16, 16, 0.72)" }}
      role="dialog"
      aria-modal="true"
      aria-label="Importar perfil de agente"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        ref={dialogRef}
        tabIndex={-1}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", visualDuration: 0.28, bounce: 0.08 }}
        className="ah-card-roof w-full max-w-4xl max-h-[86vh] flex flex-col overflow-hidden"
        style={{ background: "var(--white)" }}
      >
        {/* Top bar */}
        <div
          className="px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: "var(--line)", background: "var(--white)" }}
        >
          <div className="flex items-center border" style={{ borderColor: "var(--line-strong)" }}>
            <button
              type="button"
              onClick={() => setTab("agency")}
              className="px-4 py-2 text-xs font-semibold border-r cursor-pointer flex items-center gap-2"
              style={{
                borderColor: "var(--line-strong)",
                background: tab === "agency" ? "var(--brand-red)" : "var(--white)",
                color: tab === "agency" ? "var(--white)" : "var(--ink)",
              }}
            >
              <IconDownload size={14} />
              Biblioteca agency-agents ({agentsList.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("markdown")}
              className="px-4 py-2 text-xs font-semibold cursor-pointer flex items-center gap-2"
              style={{
                background: tab === "markdown" ? "var(--brand-red)" : "var(--white)",
                color: tab === "markdown" ? "var(--white)" : "var(--ink)",
              }}
            >
              <IconUpload size={14} />
              Importar arquivo .md
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de importação"
            className="p-2 border cursor-pointer"
            style={{ borderColor: "var(--line-strong)", background: "var(--white)" }}
          >
            <IconClose size={15} />
          </button>
        </div>

        {/* Body */}
        {tab === "agency" ? (
          <div className="flex-1 min-h-0 flex flex-col p-5 gap-3.5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Perfis oficiais de{" "}
                <a
                  href="https://github.com/msitarzewski/agency-agents"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold"
                  style={{ color: "var(--brand-red)" }}
                >
                  msitarzewski/agency-agents
                </a>
                . O contexto completo em Markdown é importado direto para a instrução do agente.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar agente (ex.: Frontend, AI Engineer, Brand, Growth, QA)..."
                className="ah-input !min-h-[38px] text-xs sm:col-span-8"
              />
              <select
                value={selectedDivision}
                onChange={(e) => setSelectedDivision(e.target.value)}
                aria-label="Filtrar divisão"
                className="ah-input !min-h-[38px] text-xs sm:col-span-4"
              >
                <option value="all">Todas as divisões ({agentsList.length})</option>
                {divisions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            {catalogError && (
              <div
                role="alert"
                className="text-xs px-3 py-2 border"
                style={{
                  background: "var(--red-50)",
                  borderColor: "var(--brand-red)",
                  color: "var(--red-700)",
                }}
              >
                {catalogError}
              </div>
            )}

            <div
              className="flex-1 min-h-[260px] overflow-y-auto border divide-y"
              style={{ borderColor: "var(--line)" }}
            >
              {loadingCatalog ? (
                <div className="p-8 text-center text-xs" style={{ color: "var(--muted)" }}>
                  Carregando catálogo do GitHub (msitarzewski/agency-agents)...
                </div>
              ) : filtered.length === 0 ? (
                <div className="p-8 text-center text-xs" style={{ color: "var(--muted)" }}>
                  Nenhum perfil encontrado para &ldquo;{search}&rdquo;.
                </div>
              ) : (
                filtered.slice(0, 120).map((entry) => {
                  const busy = importingPath === entry.path;
                  return (
                    <div
                      key={entry.path}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white hover:bg-[#fcf8f7]"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-xs">{entry.title}</span>
                          <span
                            className="font-mono text-[10px] px-1.5 py-0.5 border uppercase"
                            style={{
                              background: "var(--surface-page)",
                              borderColor: "var(--line)",
                              color: "var(--muted)",
                            }}
                          >
                            {entry.divisionLabel}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] truncate mt-0.5" style={{ color: "var(--muted)" }}>
                          {entry.path}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={busy || !canAddMore || importingPath !== null}
                        onClick={() => handleImportFromAgency(entry)}
                        className="ah-btn-secondary !min-h-[32px] !px-3 text-xs shrink-0"
                      >
                        <IconPlus size={12} />
                        {busy ? "Importando..." : "Importar"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm">Criar agente a partir de um arquivo .md</h3>
                <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                  Compatível com arquivos Markdown do <code>agency-agents</code> (frontmatter YAML) ou qualquer arquivo <code>.md</code> com instruções e contexto.
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="ah-btn-primary !min-h-[38px] !px-4 text-xs"
                >
                  <IconUpload size={14} />
                  Selecionar arquivo .md
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".md,.markdown,.txt,text/markdown,text/plain"
                  onChange={handleMdFileChange}
                  className="hidden"
                />
              </div>
            </div>

            {mdFilename && (
              <div
                className="px-3 py-2 border text-xs font-mono flex items-center justify-between"
                style={{ background: "var(--surface-page)", borderColor: "var(--line-strong)" }}
              >
                <span>Arquivo carregado: <strong>{mdFilename}</strong></span>
                <span>{mdText.length.toLocaleString("pt-BR")} caracteres</span>
              </div>
            )}

            <div>
              <label htmlFor="md-raw-paste" className="block text-xs font-semibold mb-1">
                Conteúdo do arquivo .md (ou cole diretamente aqui)
              </label>
              <textarea
                id="md-raw-paste"
                rows={9}
                value={mdText}
                onChange={(e) => setMdText(e.target.value.slice(0, MAX_AGENT_INSTRUCTION_CHARS))}
                placeholder={`---\nname: Especialista em Produto\ndescription: Organiza roadmap, métricas e specs.\n---\n\n# Especialista em Produto\n\nEscreva aqui todo o contexto, processos e regras do agente...`}
                className="ah-input font-mono text-xs resize-y"
              />
            </div>

            {parsedPreview && (
              <div
                className="p-3.5 border flex flex-wrap items-center justify-between gap-3"
                style={{ background: "var(--red-50)", borderColor: "var(--red-200)" }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={getAnimalImage(parsedPreview.animalId)}
                    alt={parsedPreview.name}
                    className="w-11 h-11 border bg-white object-contain shrink-0"
                    style={{ borderColor: "var(--charcoal)" }}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">
                      {parsedPreview.name} — {parsedPreview.roleLabel}
                    </p>
                    <p className="text-[11px] truncate" style={{ color: "var(--muted)" }}>
                      {parsedPreview.description}
                    </p>
                    <p className="font-mono text-[10px] mt-0.5" style={{ color: "var(--brand-red)" }}>
                      Contexto pronto: {parsedPreview.systemPrompt.length.toLocaleString("pt-BR")} /{" "}
                      {MAX_AGENT_INSTRUCTION_CHARS.toLocaleString("pt-BR")} caracteres
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAddMore}
                  onClick={handleConfirmMarkdownImport}
                  className="ah-btn-primary !min-h-[38px] !px-4 text-xs shrink-0"
                >
                  <IconPlus size={13} />
                  Criar agente na casa
                </button>
              </div>
            )}

            {mdError && (
              <div
                role="alert"
                className="text-xs px-3 py-2 border"
                style={{
                  background: "var(--red-50)",
                  borderColor: "var(--brand-red)",
                  color: "var(--red-700)",
                }}
              >
                {mdError}
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}