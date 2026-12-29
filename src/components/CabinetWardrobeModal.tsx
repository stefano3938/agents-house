"use client";

import React, { useRef, useState } from "react";
import type {
  AgentProfile,
  CabinetFile,
  WardrobeCategory,
  WardrobeItem,
} from "@/types/house";
import { useDialogAccessibility } from "@/lib/use-dialog-accessibility";
import {
  IconCabinet,
  IconClose,
  IconLink,
  IconPin,
  IconPlus,
  IconTrash,
  IconUpload,
  IconWardrobe,
} from "./HouseIcons";

interface CabinetWardrobeModalProps {
  mode: "cabinet" | "wardrobe";
  onChangeMode: (m: "cabinet" | "wardrobe") => void;
  onClose: () => void;
  files: CabinetFile[];
  wardrobe: WardrobeItem[];
  agents: AgentProfile[];
  userName: string;
  onUpdateFiles: (next: CabinetFile[]) => void;
  onUpdateWardrobe: (next: WardrobeItem[]) => void;
  onApplyWardrobeToAgent: (agentId: string, item: WardrobeItem) => void;
  onNotify: (msg: string) => void;
}

export function CabinetWardrobeModal({
  mode,
  onChangeMode,
  onClose,
  files,
  wardrobe,
  agents,
  userName,
  onUpdateFiles,
  onUpdateWardrobe,
  onApplyWardrobeToAgent,
  onNotify,
}: CabinetWardrobeModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  useDialogAccessibility(dialogRef, onClose);
  const [selectedFolder, setSelectedFolder] = useState<string>("Todas");
  const [search, setSearch] = useState("");
  const [editingFileId, setEditingFileId] = useState<string | null>(files[0]?.id ?? null);

  const [showNewForm, setShowNewForm] = useState<"none" | "note" | "gdrive">("none");
  const [newTitle, setNewTitle] = useState("");
  const [newFolder, setNewFolder] = useState("Processos");
  const [newContent, setNewContent] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");

  const [targetAgentId, setTargetAgentId] = useState<string>(agents[0]?.id ?? "");
  const [wName, setWName] = useState("");
  const [wCategory, setWCategory] = useState<WardrobeCategory>("prompt_template");
  const [wDesc, setWDesc] = useState("");
  const [wContent, setWContent] = useState("");
  const [showNewWardrobe, setShowNewWardrobe] = useState(false);
  const [extractingUpload, setExtractingUpload] = useState(false);

  const folders = ["Todas", ...Array.from(new Set(files.map((f) => f.folder)))];
  const filteredFiles = files.filter((f) => {
    const folderMatch = selectedFolder === "Todas" || f.folder === selectedFolder;
    const q = search.trim().toLowerCase();
    const textMatch =
      !q ||
      f.name.toLowerCase().includes(q) ||
      f.content.toLowerCase().includes(q) ||
      f.folder.toLowerCase().includes(q);
    return folderMatch && textMatch;
  });

  const activeFile = files.find((f) => f.id === editingFileId) ?? filteredFiles[0] ?? null;

  function handleCreateNote(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const now = new Date().toISOString();
    const isLink = showNewForm === "gdrive";
    const file: CabinetFile = {
      id: `file-${Date.now()}`,
      name: isLink
        ? newTitle.trim()
        : newTitle.trim().endsWith(".md") || newTitle.trim().endsWith(".txt")
          ? newTitle.trim()
          : `${newTitle.trim()}.md`,
      folder: isLink ? "Google Drive" : newFolder.trim() || "Geral",
      kind: isLink ? "gdrive_link" : "markdown",
      mimeType: isLink ? "text/uri-list" : "text/markdown",
      sizeBytes: new Blob([newContent]).size,
      content:
        newContent.trim() ||
        (isLink
          ? `Referência externa do Google Drive vinculada em ${new Date().toLocaleDateString("pt-BR")}.`
          : ""),
      externalUrl: isLink ? newLinkUrl.trim() : undefined,
      tags: isLink ? ["google-drive"] : ["nota"],
      pinnedForContext: true,
      createdAt: now,
      updatedAt: now,
      createdBy: userName,
    };
    onUpdateFiles([file, ...files]);
    setEditingFileId(file.id);
    setShowNewForm("none");
    setNewTitle("");
    setNewContent("");
    setNewLinkUrl("");
    onNotify(`"${file.name}" salvo no Armário.`);
  }

  const MAX_DOC_CHARS = 120000;

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const uploaded = e.target.files;
    if (!uploaded || uploaded.length === 0) return;
    setExtractingUpload(true);
    const added: CabinetFile[] = [];
    const errors: string[] = [];
    let truncatedCount = 0;
    let extractedBinaryCount = 0;

    try {
      for (const f of Array.from(uploaded)) {
        const lower = f.name.toLowerCase();
        const isPdfOrDocx =
          lower.endsWith(".pdf") ||
          lower.endsWith(".docx") ||
          f.type === "application/pdf" ||
          f.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        const isTextFile =
          f.type.startsWith("text/") ||
          f.type === "application/json" ||
          /\.(md|markdown|txt|json|csv|tsv|xml|yaml|yml|ts|tsx|js|jsx|py|html|css|log|sql)$/i.test(f.name);

        if (!isPdfOrDocx && !isTextFile) {
          errors.push(`${f.name} (formato não suportado)`);
          continue;
        }

        const now = new Date().toISOString();
        let content = "";
        let mimeType = f.type || "text/plain";
        const tags = ["upload"];

        if (isPdfOrDocx) {
          const fd = new FormData();
          fd.append("file", f);
          const res = await fetch("/api/cabinet/extract", {
            method: "POST",
            body: fd,
          });
          const data = await res.json().catch(() => ({ ok: false, error: "Erro ao extrair documento." }));
          if (!res.ok || !data.ok || typeof data.content !== "string") {
            errors.push(data.error || `Falha ao extrair ${f.name}`);
            continue;
          }
          content = data.content;
          mimeType = data.mimeType || mimeType;
          if (data.format) tags.push(String(data.format));
          if (data.truncated) truncatedCount += 1;
          extractedBinaryCount += 1;
        } else {
          const rawText = await f.text();
          content = rawText;
          if (rawText.length > MAX_DOC_CHARS) {
            content = rawText.slice(0, MAX_DOC_CHARS);
            truncatedCount += 1;
          }
        }

        added.push({
          id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: f.name,
          folder: isPdfOrDocx ? "Documentos Extraídos" : "Uploads",
          kind: "upload",
          mimeType,
          sizeBytes: new Blob([content]).size,
          content,
          tags,
          pinnedForContext: true,
          createdAt: now,
          updatedAt: now,
          createdBy: userName,
        });
      }

      if (added.length > 0) {
        onUpdateFiles([...added, ...files]);
        setEditingFileId(added[0].id);
      }

      if (errors.length > 0) {
        onNotify(errors[0]);
      } else if (truncatedCount > 0) {
        onNotify(
          `${added.length} arquivo(s) salvo(s) com extração de texto (limite de 120.000 caracteres com indexação inteligente).`
        );
      } else if (extractedBinaryCount > 0) {
        onNotify(
          `${added.length} documento(s) extraído(s) (PDF/DOCX) e pronto(s) para contexto dos agentes.`
        );
      } else if (added.length > 0) {
        onNotify(`${added.length} arquivo(s) guardado(s) no Armário.`);
      }
    } finally {
      setExtractingUpload(false);
      e.target.value = "";
    }
  }

  function togglePin(id: string) {
    onUpdateFiles(
      files.map((f) => (f.id === id ? { ...f, pinnedForContext: !f.pinnedForContext } : f))
    );
  }

  function updateFileContent(id: string, content: string) {
    onUpdateFiles(
      files.map((f) =>
        f.id === id
          ? { ...f, content, sizeBytes: new Blob([content]).size, updatedAt: new Date().toISOString() }
          : f
      )
    );
  }

  function deleteFile(id: string) {
    const next = files.filter((f) => f.id !== id);
    onUpdateFiles(next);
    if (editingFileId === id) setEditingFileId(next[0]?.id ?? null);
    onNotify("Arquivo removido do Armário.");
  }

  function handleAddWardrobe(e: React.FormEvent) {
    e.preventDefault();
    if (!wName.trim() || !wContent.trim()) return;
    const item: WardrobeItem = {
      id: `wardrobe-${Date.now()}`,
      name: wName.trim(),
      category: wCategory,
      description: wDesc.trim() || "Habilidade salva no Guarda-Roupa.",
      content: wContent.trim(),
      tags: [wCategory],
      createdAt: new Date().toISOString(),
    };
    onUpdateWardrobe([item, ...wardrobe]);
    setWName("");
    setWDesc("");
    setWContent("");
    setShowNewWardrobe(false);
    onNotify(`"${item.name}" guardado no Guarda-Roupa.`);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(26, 22, 22, 0.65)" }}
      role="dialog"
      aria-modal="true"
      aria-label="Armário Drive e Guarda-Roupa da Casa"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="ah-card-roof w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden outline-none"
        style={{ background: "var(--white)" }}
      >
        <div
          className="px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: "var(--line)", background: "var(--white)" }}
        >
          <div className="flex items-center border" style={{ borderColor: "var(--line-strong)" }}>
            <button
              type="button"
              onClick={() => onChangeMode("cabinet")}
              className="px-4 py-2 text-xs font-semibold border-r cursor-pointer flex items-center gap-2"
              style={{
                borderColor: "var(--line-strong)",
                background: mode === "cabinet" ? "var(--brand-red)" : "var(--white)",
                color: mode === "cabinet" ? "var(--white)" : "var(--ink)",
              }}
            >
              <IconCabinet size={15} />
              Armário Drive ({files.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeMode("wardrobe")}
              className="px-4 py-2 text-xs font-semibold cursor-pointer flex items-center gap-2"
              style={{
                background: mode === "wardrobe" ? "var(--brand-red)" : "var(--white)",
                color: mode === "wardrobe" ? "var(--white)" : "var(--ink)",
              }}
            >
              <IconWardrobe size={15} />
              Guarda-Roupa ({wardrobe.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="p-2 border cursor-pointer"
            style={{ borderColor: "var(--line-strong)", background: "var(--white)" }}
          >
            <IconClose size={16} />
          </button>
        </div>

        {mode === "cabinet" ? (
          <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <div
              className="md:col-span-5 border-r p-4 overflow-y-auto space-y-3"
              style={{ borderColor: "var(--line)", background: "var(--surface-page)" }}
            >
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowNewForm(showNewForm === "note" ? "none" : "note")}
                  className="ah-btn-primary !min-h-[34px] !px-3 text-xs"
                >
                  <IconPlus size={13} /> Nova nota
                </button>
                <button
                  type="button"
                  disabled={extractingUpload}
                  onClick={() => fileInputRef.current?.click()}
                  className="ah-btn-secondary !min-h-[34px] !px-3 text-xs disabled:opacity-50"
                >
                  <IconUpload size={13} /> {extractingUpload ? "Extraindo..." : "Subir PDF / DOCX / TXT"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewForm(showNewForm === "gdrive" ? "none" : "gdrive")}
                  className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
                >
                  <IconLink size={13} /> Link Google Drive
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.md,.markdown,.txt,.json,.csv,.tsv,.xml,.yaml,.yml,.ts,.tsx,.js,.jsx,.py,.html,.css,.log,.sql"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {showNewForm !== "none" && (
                <form onSubmit={handleCreateNote} className="ah-card p-3 space-y-2.5">
                  <p className="text-xs font-bold">
                    {showNewForm === "gdrive"
                      ? "Vincular pasta ou arquivo do Google Drive"
                      : "Novo documento no Armário"}
                  </p>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={showNewForm === "gdrive" ? "Nome da pasta ou documento" : "Ex.: Fluxo_Vendas.md"}
                    className="ah-input !min-h-[36px] text-xs"
                  />
                  {showNewForm === "gdrive" ? (
                    <input
                      type="url"
                      required
                      value={newLinkUrl}
                      onChange={(e) => setNewLinkUrl(e.target.value)}
                      placeholder="https://drive.google.com/..."
                      className="ah-input !min-h-[36px] text-xs"
                    />
                  ) : (
                    <input
                      type="text"
                      value={newFolder}
                      onChange={(e) => setNewFolder(e.target.value)}
                      placeholder="Pasta (ex.: Processos, Briefings)"
                      className="ah-input !min-h-[36px] text-xs"
                    />
                  )}
                  <textarea
                    rows={3}
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    placeholder="Conteúdo em Markdown ou resumo para os agentes..."
                    className="ah-input !min-h-[70px] text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewForm("none")}
                      className="ah-btn-secondary !min-h-[32px] !px-3 text-xs"
                    >
                      Cancelar
                    </button>
                    <button type="submit" className="ah-btn-primary !min-h-[32px] !px-3 text-xs">
                      Salvar
                    </button>
                  </div>
                </form>
              )}

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar no Armário..."
                aria-label="Buscar documentos no Armário"
                className="ah-input !min-h-[36px] text-xs"
              />

              <div className="flex flex-wrap gap-1">
                {folders.map((folder) => (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => setSelectedFolder(folder)}
                    className="text-[11px] font-semibold px-2.5 py-1 border cursor-pointer"
                    style={{
                      background:
                        selectedFolder === folder ? "var(--charcoal)" : "var(--white)",
                      color: selectedFolder === folder ? "var(--white)" : "var(--ink)",
                      borderColor:
                        selectedFolder === folder ? "var(--charcoal)" : "var(--line)",
                    }}
                  >
                    {folder}
                  </button>
                ))}
              </div>

              <div className="border bg-white" style={{ borderColor: "var(--line)" }}>
                {filteredFiles.map((file) => {
                  const selected = activeFile?.id === file.id;
                  return (
                    <div
                      key={file.id}
                      onClick={() => setEditingFileId(file.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setEditingFileId(file.id);
                      }}
                      className="p-2.5 border-b last:border-b-0 cursor-pointer flex items-start justify-between gap-2"
                      style={{
                        borderColor: "var(--line)",
                        background: selected ? "var(--red-50)" : "var(--white)",
                        borderLeft: selected ? "3px solid var(--brand-red)" : "3px solid transparent",
                      }}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{file.name}</p>
                        <p className="text-[11px]" style={{ color: "var(--muted)" }}>
                          {file.folder} — {Math.max(1, Math.round(file.sizeBytes / 1024))} KB
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          togglePin(file.id);
                        }}
                        title={
                          file.pinnedForContext
                            ? "Fixado no contexto dos agentes"
                            : "Fixar para agentes lerem"
                        }
                        className="p-1.5 border cursor-pointer shrink-0"
                        style={{
                          background: file.pinnedForContext ? "var(--red-50)" : "var(--white)",
                          borderColor: file.pinnedForContext ? "var(--brand-red)" : "var(--line)",
                        }}
                      >
                        <IconPin pinned={file.pinnedForContext} size={13} />
                      </button>
                    </div>
                  );
                })}
                {filteredFiles.length === 0 && (
                  <p className="text-xs text-center py-6" style={{ color: "var(--muted)" }}>
                    Nenhum arquivo encontrado nesta pasta.
                  </p>
                )}
              </div>
            </div>

            <div className="md:col-span-7 p-5 overflow-y-auto flex flex-col gap-3">
              {activeFile ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-base">{activeFile.name}</h3>
                      <p className="text-xs" style={{ color: "var(--muted)" }}>
                        Pasta: <strong>{activeFile.folder}</strong> — Autor: {activeFile.createdBy} —{" "}
                        {activeFile.content.length.toLocaleString("pt-BR")} caracteres
                        {activeFile.content.length > 24000 ? " (indexação inteligente ativa)" : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {activeFile.externalUrl && (
                        <a
                          href={activeFile.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
                        >
                          Abrir Google Drive
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteFile(activeFile.id)}
                        className="ah-btn-secondary !min-h-[34px] !px-2.5 text-xs"
                        style={{ color: "var(--brand-red)" }}
                      >
                        <IconTrash size={14} /> Excluir
                      </button>
                    </div>
                  </div>

                  <label htmlFor="cabinet-editor" className="text-xs font-semibold">
                    Conteúdo sincronizado no Drive da Casa
                  </label>
                  <textarea
                    id="cabinet-editor"
                    rows={14}
                    value={activeFile.content}
                    onChange={(e) => updateFileContent(activeFile.id, e.target.value)}
                    className="ah-input font-mono text-xs flex-1 !min-h-[260px]"
                  />
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-sm" style={{ color: "var(--muted)" }}>
                  Selecione ou crie um documento no Armário da Casa.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base">
                  Guarda-Roupa de Personas, Templates e Skills
                </h3>
                <p className="text-xs" style={{ color: "var(--muted)" }}>
                  Aplique instruções reutilizáveis diretamente a qualquer agente da casa.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="wardrobe-target-agent" className="text-xs font-semibold">
                  Aplicar em:
                </label>
                <select
                  id="wardrobe-target-agent"
                  value={targetAgentId}
                  onChange={(e) => setTargetAgentId(e.target.value)}
                  className="ah-input !w-auto !min-h-[36px] !py-1 text-xs"
                >
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.roleLabel})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowNewWardrobe((v) => !v)}
                  className="ah-btn-primary !min-h-[36px] !px-3 text-xs"
                >
                  <IconPlus size={13} /> Guardar item
                </button>
              </div>
            </div>

            {showNewWardrobe && (
              <form onSubmit={handleAddWardrobe} className="ah-card p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={wName}
                  onChange={(e) => setWName(e.target.value)}
                  placeholder="Nome (ex.: Skill: Revisor ABNT)"
                  className="ah-input !min-h-[38px] text-xs"
                />
                <select
                  value={wCategory}
                  onChange={(e) => setWCategory(e.target.value as WardrobeCategory)}
                  className="ah-input !min-h-[38px] text-xs"
                >
                  <option value="persona">Persona</option>
                  <option value="prompt_template">Template de Prompt</option>
                  <option value="skill">Skill / Habilidade</option>
                </select>
                <input
                  type="text"
                  value={wDesc}
                  onChange={(e) => setWDesc(e.target.value)}
                  placeholder="Descrição curta"
                  className="ah-input !min-h-[38px] text-xs md:col-span-2"
                />
                <textarea
                  rows={3}
                  required
                  value={wContent}
                  onChange={(e) => setWContent(e.target.value)}
                  placeholder="Instrução que será adicionada ao agente..."
                  className="ah-input text-xs md:col-span-2"
                />
                <div className="md:col-span-2 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowNewWardrobe(false)} className="ah-btn-secondary !min-h-[34px] text-xs">
                    Cancelar
                  </button>
                  <button type="submit" className="ah-btn-primary !min-h-[34px] text-xs">
                    Salvar no Guarda-Roupa
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {wardrobe.map((item) => (
                <div key={item.id} className="ah-card p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-sm">{item.name}</span>
                      <span
                        className="text-[11px] font-semibold px-2 py-0.5 border"
                        style={{
                          background: "var(--red-50)",
                          borderColor: "var(--red-200)",
                          color: "var(--brand-red)",
                        }}
                      >
                        {item.category}
                      </span>
                    </div>
                    <p className="text-xs mb-2" style={{ color: "var(--muted)" }}>
                      {item.description}
                    </p>
                    <p
                      className="text-xs p-2.5 border font-mono"
                      style={{ background: "var(--surface-page)", borderColor: "var(--line)" }}
                    >
                      {item.content}
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!targetAgentId}
                      onClick={() => onApplyWardrobeToAgent(targetAgentId, item)}
                      className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
                    >
                      Aplicar no agente
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}