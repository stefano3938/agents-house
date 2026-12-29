"use client";

import React, { useState } from "react";
import { Plus, Trash2, UserCheck } from "lucide-react";
import type { AgentProfile, FurnitureItem } from "@/types/house";
import {
  AVATAR_PALETTES,
  ROLE_TEMPLATES,
  createAgentFromTemplate,
} from "@/lib/house-presets";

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
    onNotify(`${created.name} (${created.roleLabel}) chegou à casa!`);
  }

  return (
    <div className="space-y-4">
      <div className="ah-card p-4 space-y-3">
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
            <Plus className="w-3.5 h-3.5" /> Novo Agente
          </button>
        </div>

        {showAdd && (
          <div
            className="p-3 rounded-xl border space-y-2"
            style={{ background: "var(--tint-sage)", borderColor: "var(--line-card)" }}
          >
            <p className="text-xs font-semibold">Escolha um especialista para adicionar:</p>
            <div className="flex flex-wrap gap-1.5">
              {ROLE_TEMPLATES.map((tpl, idx) => (
                <button
                  key={tpl.role}
                  type="button"
                  onClick={() => handleQuickAdd(idx)}
                  className="ah-btn-secondary !min-h-[32px] !px-2.5 text-xs"
                >
                  + {tpl.roleLabel}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          {agents.map((a) => {
            const active = selected?.id === a.id;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => onSelectAgent(a.id)}
                className="w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer"
                style={{
                  background: active ? "var(--tint-sage)" : "var(--paper)",
                  borderColor: active ? "var(--green)" : "var(--line-card)",
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0"
                    style={{ background: a.avatar.shirt }}
                  >
                    {a.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{a.name}</p>
                    <p className="text-[11px] truncate" style={{ color: "var(--muted)" }}>
                      {a.roleLabel} · {a.currentAction}
                    </p>
                  </div>
                </div>
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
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
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4" style={{ color: "var(--green)" }} />
              <h3 className="font-bold text-sm">Perfil de {selected.name}</h3>
            </div>
            <button
              type="button"
              disabled={agents.length <= 1}
              onClick={() => onRemoveAgent(selected.id)}
              className="p-1.5 rounded-lg border cursor-pointer disabled:opacity-40"
              style={{ borderColor: "var(--line)", color: "var(--status-error)" }}
              aria-label={`Remover ${selected.name}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {/* Honest usage stats */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded-lg border" style={{ background: "var(--paper)", borderColor: "var(--line)" }}>
              <p className="text-[10px] uppercase" style={{ color: "var(--muted)" }}>Tarefas</p>
              <p className="font-bold text-sm tabular-nums">{selected.stats.tasksRun}</p>
            </div>
            <div className="p-2 rounded-lg border" style={{ background: "var(--paper)", borderColor: "var(--line)" }}>
              <p className="text-[10px] uppercase" style={{ color: "var(--muted)" }}>Tokens</p>
              <p className="font-bold text-xs tabular-nums">
                {selected.stats.tokensReported !== null
                  ? selected.stats.tokensReported
                  : "Não reportado"}
              </p>
            </div>
            <div className="p-2 rounded-lg border" style={{ background: "var(--paper)", borderColor: "var(--line)" }}>
              <p className="text-[10px] uppercase" style={{ color: "var(--muted)" }}>Latência</p>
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
            <label className="block text-xs font-semibold mb-1">System Prompt</label>
            <textarea
              rows={3}
              value={selected.systemPrompt}
              onChange={(e) =>
                onUpdateAgent(selected.id, { systemPrompt: e.target.value })
              }
              className="ah-input text-xs"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold mr-1">Traje:</span>
            {AVATAR_PALETTES.map((pal) => (
              <button
                key={pal.shirt}
                type="button"
                onClick={() => onUpdateAgent(selected.id, { avatar: pal })}
                aria-label={`Traje ${pal.label}`}
                className="w-6 h-6 rounded-full border-2 cursor-pointer"
                style={{
                  background: pal.shirt,
                  borderColor:
                    selected.avatar.shirt === pal.shirt ? "var(--gold-deep)" : "transparent",
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
