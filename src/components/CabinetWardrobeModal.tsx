"use client";

import React, { useRef, useState } from "react";
import {
  Archive,
  ExternalLink,
  FilePlus2,
  FolderOpen,
  Link2,
  Pin,
  PinOff,
  Shirt,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type {
  AgentProfile,
  CabinetFile,
  WardrobeCategory,
  WardrobeItem,
} from "@/types/house";
import { AVATAR_PALETTES } from "@/lib/house-presets";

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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<string>("Todas");
  const [search, setSearch] = useState("");
  const [editingFileId, setEditingFileId] = useState<string | null>(files[0]?.id ?? null);

  // New note / link state
  const [showNewForm, setShowNewForm] = useState<"none" | "note" | "gdrive">("none");
  const [newTitle, setNewTitle] = useState("");
  const [newFolder, setNewFolder] = useState("Processos");
  const [newContent, setNewContent] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");

  // Wardrobe state
  const [targetAgentId, setTargetAgentId] = useState<string>(agents[0]?.id ?? "");
  const [wName, setWName] = useState("");
  const [wCategory, setWCategory] = useState<WardrobeCategory>("prompt_template");
  const [wDesc, setWDesc] = useState("");
  const [wContent, setWContent] = useState("");
  const [showNewWardrobe, setShowNewWardrobe] = useState(false);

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
      tags: isLink ? ["google-drive", "externo"] : ["nota"],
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
    onNotify(`"${file.name}" salvo no Armário (Drive da Casa).`);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const uploaded = e.target.files;
    if (!uploaded || uploaded.length === 0) return;
    const added: CabinetFile[] = [];
    for (const f of Array.from(uploaded)) {
      const now = new Date().toISOString();
      let content = "";
      if (
        f.type.startsWith("text/") ||
        /\.(md|txt|json|csv|xml|yaml|yml|ts|js|py)$/i.test(f.name)
      ) {
        content = (await f.text()).slice(0, 50000);
      } else {
        content = `[Arquivo binário armazenado localmente no Drive da Casa]\nNome: ${f.name}\nTipo: ${f.type || "desconhecido"}\nTamanho: ${Math.round(f.size / 1024)} KB.\nAdicione notas ou resumo abaixo para os agentes consultarem.`;
      }
      added.push({
        id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: f.name,
        folder: "Uploads",
        kind: "upload",
        mimeType: f.type || "application/octet-stream",
        sizeBytes: f.size,
        content,
        tags: ["upload"],
        pinnedForContext: true,
        createdAt: now,
        updatedAt: now,
        createdBy: userName,
      });
    }
    onUpdateFiles([...added, ...files]);
    if (added[0]) setEditingFileId(added[0].id);
    onNotify(`${added.length} arquivo(s) guardado(s) no Armário (IndexedDB).`);
    e.target.value = "";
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
      description: wDesc.trim() || "Item salvo no Guarda-Roupa da casa.",
      content: wContent.trim(),
      outfitPalette:
        wCategory === "outfit"
          ? AVATAR_PALETTES[wardrobe.length % AVATAR_PALETTES.length]
          : undefined,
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
      style={{ background: "rgba(22, 59, 48, 0.55)" }}
      role="dialog"
      aria-modal="true"
      aria-label="Armário Drive e Guarda-Roupa da Casa"
    >
      <div
        className="ah-card w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
        style={{ background: "var(--paper)" }}
      >
        {/* Modal header */}
        <div
          className="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: "var(--line)", background: "var(--paper-bright)" }}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeMode("cabinet")}
              className={mode === "cabinet" ? "ah-btn-primary !min-h-[38px] text-sm" : "ah-btn-secondary !min-h-[38px] text-sm"}
            >
              <Archive className="w-4 h-4" aria-hidden="true" />
              Armário · Drive da Casa ({files.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeMode("wardrobe")}
              className={mode === "wardrobe" ? "ah-btn-primary !min-h-[38px] text-sm" : "ah-btn-secondary !min-h-[38px] text-sm"}
            >
              <Shirt className="w-4 h-4" aria-hidden="true" />
              Guarda-Roupa · Skills & Trajes ({wardrobe.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="p-2 rounded-lg border cursor-pointer"
            style={{ borderColor: "var(--line-card)", background: "var(--paper)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === "cabinet" ? (
          <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12">
            {/* Left column: Folders & File List */}
            <div
              className="md:col-span-5 border-r p-4 overflow-y-auto space-y-3"
              style={{ borderColor: "var(--line)", background: "var(--paper-deep)" }}
            >
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowNewForm(showNewForm === "note" ? "none" : "note")}
                  className="ah-btn-primary !min-h-[34px] !px-3 text-xs"
                >
                  <FilePlus2 className="w-3.5 h-3.5" /> Nova Nota
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
                >
                  <Upload className="w-3.5 h-3.5" /> Subir Arquivo
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewForm(showNewForm === "gdrive" ? "none" : "gdrive")}
                  className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
                >
                  <Link2 className="w-3.5 h-3.5" /> Link Google Drive
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {showNewForm !== "none" && (
                <form
                  onSubmit={handleCreateNote}
                  className="ah-card p-3 space-y-2.5"
                >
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
                    placeholder={showNewForm === "gdrive" ? "Nome da pasta/documento" : "Ex.: Fluxo_Vendas.md"}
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
                    placeholder={
                      showNewForm === "gdrive"
                        ? "Resumo/notas para os agentes saberem o que há nesse link..."
                        : "Conteúdo em Markdown ou texto..."
                    }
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
                      Salvar no Armário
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

              <div className="flex flex-wrap gap-1.5">
                {folders.map((folder) => (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => setSelectedFolder(folder)}
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-full border cursor-pointer"
                    style={{
                      background:
                        selectedFolder === folder ? "var(--green)" : "var(--paper-bright)",
                      color: selectedFolder === folder ? "#fffef9" : "var(--ink)",
                      borderColor:
                        selectedFolder === folder ? "var(--green)" : "var(--line-card)",
                    }}
                  >
                    {folder}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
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
                      className="p-2.5 rounded-lg border cursor-pointer flex items-start justify-between gap-2"
                      style={{
                        background: selected ? "var(--tint-sage)" : "var(--paper-bright)",
                        borderColor: selected ? "var(--green)" : "var(--line-card)",
                      }}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{file.name}</p>
                        <p className="text-[11px]" style={{ color: "var(--muted)" }}>
                          <FolderOpen className="w-3 h-3 inline mr-1" />
                          {file.folder} · {Math.max(1, Math.round(file.sizeBytes / 1024))} KB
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
                        className="p-1.5 rounded-md border cursor-pointer shrink-0"
                        style={{
                          background: file.pinnedForContext ? "var(--tint-sand)" : "transparent",
                          borderColor: "var(--line)",
                          color: file.pinnedForContext ? "var(--gold-text)" : "var(--muted)",
                        }}
                      >
                        {file.pinnedForContext ? (
                          <Pin className="w-3.5 h-3.5" />
                        ) : (
                          <PinOff className="w-3.5 h-3.5" />
                        )}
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

            {/* Right column: File Editor / Preview */}
            <div className="md:col-span-7 p-5 overflow-y-auto flex flex-col gap-3">
              {activeFile ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-base">{activeFile.name}</h3>
                      <p className="text-xs" style={{ color: "var(--muted)" }}>
                        Pasta: <strong>{activeFile.folder}</strong> · Criado por {activeFile.createdBy} ·{" "}
                        {activeFile.pinnedForContext
                          ? "Fixado para contexto dos agentes"
                          : "Não fixado"}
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
                          <ExternalLink className="w-3.5 h-3.5" /> Abrir Google Drive
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteFile(activeFile.id)}
                        className="ah-btn-secondary !min-h-[34px] !px-2.5 text-xs"
                        style={{ color: "var(--status-error)" }}
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Excluir
                      </button>
                    </div>
                  </div>

                  <label htmlFor="cabinet-editor" className="text-xs font-semibold">
                    Conteúdo / Notas indexadas para os agentes (salvo localmente em IndexedDB)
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
          /* Wardrobe Tab */
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base">
                  Guarda-Roupa — Personas, Templates, Skills & Trajes
                </h3>
                <p className="text-xs" style={{ color: "var(--muted)" }}>
                  Aplique habilidades, personas ou visuais diretamente a qualquer morador da casa.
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
                  + Guardar Item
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
                  <option value="outfit">Traje Visual</option>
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
                  placeholder="Instrução / prompt que será anexado ao agente..."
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
                        className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border"
                        style={{
                          background: "var(--tint-sand)",
                          borderColor: "var(--tint-sand-line)",
                          color: "var(--gold-text)",
                        }}
                      >
                        {item.category}
                      </span>
                    </div>
                    <p className="text-xs mb-2" style={{ color: "var(--muted)" }}>
                      {item.description}
                    </p>
                    <p
                      className="text-xs p-2.5 rounded-lg border font-mono"
                      style={{ background: "var(--paper-deep)", borderColor: "var(--line)" }}
                    >
                      {item.content}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    {item.outfitPalette ? (
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <span
                          className="w-4 h-4 rounded-full"
                          style={{ background: item.outfitPalette.shirt }}
                        />
                        {item.outfitPalette.label}
                      </span>
                    ) : (
                      <span className="text-[11px]" style={{ color: "var(--muted)" }}>
                        Reutilizável em qualquer agente
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={!targetAgentId}
                      onClick={() => onApplyWardrobeToAgent(targetAgentId, item)}
                      className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Aplicar no agente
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
