"use client";

import React, { useState } from "react";
import type { AgentProfile, FurnitureItem } from "@/types/house";
import {
  ANIMAL_CHARACTERS,
  ROLE_TEMPLATES,
  createAgentFromTemplate,
  getAnimalImage,
} from "@/lib/house-presets";
import { IconPlus, IconTrash } from "./HouseIcons";

interface AgentsManagerPanelProps {
  agents: AgentProfile[];
  selectedAgentId: string | null;
  furniture: FurnitureItem[];
  onSelectAgent: (id: string) => void;
  onUpdateAgent: (id: string, patch: Partial<AgentProfile>) => void;
  onAddAgent: (agent: AgentProfile) => void;
  onRemoveAgent: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function AgentsManagerPanel({
  agents,
  selectedAgentId,
  furniture,
  onSelectAgent,
  onUpdateAgent,
  onAddAgent,
  onRemoveAgent,
  onNotify,
}: AgentsManagerPanelProps) {
  const [showAdd, setShowAdd] = useState(false);
  const selected =
    agents.find((a) => a.id === selectedAgentId) ?? agents[0] ?? null;

  const desks = furniture.filter((f) => f.kind === "desk");
  const beds = furniture.filter((f) => f.kind === "bed");

  function handleQuickAdd(tplIndex: number) {
    if (agents.length >= 8) {
      onNotify("Limite máximo de 8 agentes na casa atingido.");
      return;
    }
    const tpl = ROLE_TEMPLATES[tplIndex];
    const created = createAgentFromTemplate(tpl, agents.length, furniture);
    if (agents.some((a) => a.name === created.name)) {
      created.name = `${created.name} ${agents.length + 1}`;
    }
    onAddAgent(created);
    onSelectAgent(created.id);
    setShowAdd(false);
    onNotify(`${created.name} (${created.roleLabel}) chegou à casa.`);
  }

  return (
    <div className="space-y-4">
      <div className="ah-card-roof p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-sm">
            Moradores da Casa ({agents.length}/8)
          </h3>
          <button
            type="button"
            disabled={agents.length >= 8}
            onClick={() => setShowAdd((v) => !v)}
            className="ah-btn-primary !min-h-[34px] !px-3 text-xs"
          >
            <IconPlus size={13} /> Novo agente
          </button>
        </div>

        {showAdd && (
          <div
            className="p-3 border space-y-2"
            style={{ background: "var(--red-50)", borderColor: "var(--red-200)" }}
          >
            <p className="text-xs font-semibold">Adicionar especialista:</p>
            <div className="flex flex-wrap gap-1.5">
              {ROLE_TEMPLATES.map((tpl, idx) => (
                <button
                  key={tpl.role}
                  type="button"
                  onClick={() => handleQuickAdd(idx)}
                  className="ah-btn-secondary !min-h-[32px] !px-2.5 text-xs"
                >
                  <IconPlus size={12} /> {tpl.roleLabel}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="border bg-white" style={{ borderColor: "var(--line)" }}>
          {agents.map((a) => {
            const active = selected?.id === a.id;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => onSelectAgent(a.id)}
                className="w-full p-2.5 border-b last:border-b-0 text-left flex items-center justify-between gap-2.5 cursor-pointer"
                style={{
                  borderColor: "var(--line)",
                  background: active ? "var(--red-50)" : "var(--white)",
                  borderLeft: active ? "3px solid var(--brand-red)" : "3px solid transparent",
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={getAnimalImage(a.animalId)}
                    alt={a.name}
                    className="w-10 h-10 border object-contain bg-white shrink-0"
                    style={{ borderColor: "var(--charcoal)" }}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{a.name}</p>
                    <p className="text-[11px] truncate" style={{ color: "var(--muted)" }}>
                      {a.roleLabel} — {a.currentAction}
                    </p>
                  </div>
                </div>
                <span
                  className="w-2.5 h-2.5 shrink-0"
                  style={{
                    background:
                      a.status === "working" || a.status === "reading_cabinet"
                        ? "var(--status-working)"
                        : a.status === "needs_input"
                          ? "var(--status-input)"
                          : "var(--status-idle)",
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {selected && (
        <div className="ah-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <img
                src={getAnimalImage(selected.animalId)}
                alt={selected.name}
                className="w-10 h-10 border object-contain bg-white"
                style={{ borderColor: "var(--charcoal)" }}
              />
              <h3 className="font-bold text-sm">Perfil de {selected.name}</h3>
            </div>
            <button
              type="button"
              disabled={agents.length <= 1}
              onClick={() => onRemoveAgent(selected.id)}
              className="p-2 border cursor-pointer disabled:opacity-40"
              style={{ borderColor: "var(--line-strong)", color: "var(--brand-red)" }}
              aria-label={`Remover ${selected.name}`}
            >
              <IconTrash size={14} />
            </button>
          </div>

          <div className="grid grid-cols-3 border text-center" style={{ borderColor: "var(--line)" }}>
            <div className="p-2 border-r" style={{ borderColor: "var(--line)" }}>
              <p className="text-[11px]" style={{ color: "var(--muted)" }}>Tarefas</p>
              <p className="font-bold text-sm tabular-nums">{selected.stats.tasksRun}</p>
            </div>
            <div className="p-2 border-r" style={{ borderColor: "var(--line)" }}>
              <p className="text-[11px]" style={{ color: "var(--muted)" }}>Tokens</p>
              <p className="font-bold text-xs tabular-nums">
                {selected.stats.tokensReported !== null
                  ? selected.stats.tokensReported
                  : "Não reportado"}
              </p>
            </div>
            <div className="p-2">
              <p className="text-[11px]" style={{ color: "var(--muted)" }}>Latência</p>
              <p className="font-bold text-xs tabular-nums">
                {selected.stats.lastLatencyMs !== null
                  ? `${selected.stats.lastLatencyMs} ms`
                  : "Não reportado"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Nome</label>
              <input
                type="text"
                value={selected.name}
                onChange={(e) => onUpdateAgent(selected.id, { name: e.target.value })}
                className="ah-input !min-h-[36px] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Função</label>
              <input
                type="text"
                value={selected.roleLabel}
                onChange={(e) => onUpdateAgent(selected.id, { roleLabel: e.target.value })}
                className="ah-input !min-h-[36px] text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Mesa preferida</label>
              <select
                value={selected.preferredDeskId ?? ""}
                onChange={(e) =>
                  onUpdateAgent(selected.id, { preferredDeskId: e.target.value })
                }
                className="ah-input !min-h-[36px] text-xs"
              >
                {desks.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Cama preferida</label>
              <select
                value={selected.preferredBedId ?? ""}
                onChange={(e) =>
                  onUpdateAgent(selected.id, { preferredBedId: e.target.value })
                }
                className="ah-input !min-h-[36px] text-xs"
              >
                {beds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Instrução (System Prompt)</label>
            <textarea
              rows={3}
              value={selected.systemPrompt}
              onChange={(e) =>
                onUpdateAgent(selected.id, { systemPrompt: e.target.value })
              }
              className="ah-input text-xs"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold mb-1.5">Personagem ilustrado</span>
            <div className="grid grid-cols-8 gap-1">
              {ANIMAL_CHARACTERS.map((animal) => {
                const active = selected.animalId === animal.id;
                return (
                  <button
                    key={animal.id}
                    type="button"
                    onClick={() => onUpdateAgent(selected.id, { animalId: animal.id })}
                    title={animal.species}
                    aria-label={`Escolher ${animal.species}`}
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
      )}
    </div>
  );
}