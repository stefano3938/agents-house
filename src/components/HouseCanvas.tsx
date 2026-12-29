"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Archive,
  Coffee,
  Edit3,
  Lightbulb,
  Pause,
  Play,
  Plus,
  Shirt,
  Trash2,
  Users,
} from "lucide-react";
import type {
  AgentProfile,
  FurnitureItem,
  FurnitureKind,
  HouseTheme,
  RoomZone,
} from "@/types/house";
import { FURNITURE_CATALOG } from "@/lib/house-presets";
import {
  LOGICAL_H,
  LOGICAL_W,
  drawAgentSprite,
  drawFurnitureItem,
  drawRoomFloor,
  getAgentTargetPosition,
  roundRect,
  type AgentVisualPos,
  type Particle,
} from "@/lib/house-renderer";

interface HouseCanvasProps {
  houseName: string;
  theme: HouseTheme;
  lightsOn: boolean;
  pauseMotion: boolean;
  rooms: RoomZone[];
  furniture: FurnitureItem[];
  agents: AgentProfile[];
  selectedAgentId: string | null;
  cabinetCount: number;
  wardrobeCount: number;
  onSelectAgent: (agentId: string) => void;
  onOpenCabinet: () => void;
  onOpenWardrobe: () => void;
  onOpenTasks: () => void;
  onToggleLights: () => void;
  onToggleMotion: () => void;
  onToggleTheme: () => void;
  onFurnitureChange: (next: FurnitureItem[]) => void;
  onNotify: (msg: string) => void;
}

export function HouseCanvas({
  houseName,
  theme,
  lightsOn,
  pauseMotion,
  rooms,
  furniture,
  agents,
  selectedAgentId,
  cabinetCount,
  wardrobeCount,
  onSelectAgent,
  onOpenCabinet,
  onOpenWardrobe,
  onOpenTasks,
  onToggleLights,
  onToggleMotion,
  onToggleTheme,
  onFurnitureChange,
  onNotify,
}: HouseCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const posMapRef = useRef<Map<string, AgentVisualPos>>(new Map());
  const particlesRef = useRef<Particle[]>([]);
  const hoverItemRef = useRef<{ type: "agent" | "furniture"; id: string } | null>(null);

  const [hint, setHint] = useState(
    "Clique em um agente, no Armário (Drive), no Guarda-Roupa, no café, na luminária ou no gato Pipoca."
  );
  const [editMode, setEditMode] = useState(false);
  const [placingKind, setPlacingKind] = useState<FurnitureKind | null>(null);
  const [selectedFurnId, setSelectedFurnId] = useState<string | null>(null);

  function spawnParticles(x: number, y: number, text: string, color: string, count = 4) {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y - 8,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.65 - Math.random() * 0.4,
        life: 0,
        maxLife: 55 + Math.random() * 25,
        text,
        color,
      });
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const motionPaused = pauseMotion || prefersReduced;

    let rafId = 0;
    let tick = 0;

    agents.forEach((agent, idx) => {
      const target = getAgentTargetPosition(agent, idx, furniture);
      const existing = posMapRef.current.get(agent.id);
      if (!existing) {
        posMapRef.current.set(agent.id, {
          x: target.x,
          y: target.y,
          targetX: target.x,
          targetY: target.y,
          stepPhase: idx * 1.4,
          facing: 1,
        });
      } else {
        existing.targetX = target.x;
        existing.targetY = target.y;
      }
    });

    function render() {
      if (!ctx || !canvas) return;
      tick += 1;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== LOGICAL_W * dpr || canvas.height !== LOGICAL_H * dpr) {
        canvas.width = LOGICAL_W * dpr;
        canvas.height = LOGICAL_H * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = theme === "oak" ? "#dfe7d6" : "#d7e0dc";
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      ctx.fillStyle = "rgba(36, 84, 66, 0.12)";
      for (let gx = 14; gx < LOGICAL_W; gx += 44) {
        ctx.fillRect(gx, 10, 4, 4);
        ctx.fillRect(gx, LOGICAL_H - 14, 4, 4);
      }

      ctx.fillStyle = "#2b4b3d";
      roundRect(ctx, 22, 22, LOGICAL_W - 44, LOGICAL_H - 44, 12);
      ctx.fill();

      rooms.forEach((r) => drawRoomFloor(ctx, r, theme));

      ctx.fillStyle = theme === "oak" ? "#ede3cc" : "#e3e7e6";
      ctx.fillRect(566, 175, 22, 48);
      ctx.fillRect(280, 336, 56, 22);
      ctx.fillRect(720, 336, 56, 22);
      ctx.fillRect(566, 440, 22, 46);

      furniture.forEach((item) =>
        drawFurnitureItem(ctx, item, {
          theme,
          lightsOn,
          motionPaused,
          tick,
          agents,
          furniture,
          cabinetCount,
          wardrobeCount,
          isHovered:
            hoverItemRef.current?.type === "furniture" &&
            hoverItemRef.current.id === item.id,
          isSelectedEdit: editMode && selectedFurnId === item.id,
        })
      );

      const sortedAgents = [...agents].sort((a, b) => {
        const pa = posMapRef.current.get(a.id)?.y ?? 0;
        const pb = posMapRef.current.get(b.id)?.y ?? 0;
        return pa - pb;
      });

      for (const agent of sortedAgents) {
        const pos = posMapRef.current.get(agent.id);
        if (!pos) continue;
        drawAgentSprite(ctx, agent, pos, {
          motionPaused,
          tick,
          isSelected: selectedAgentId === agent.id,
          isHovered:
            hoverItemRef.current?.type === "agent" &&
            hoverItemRef.current.id === agent.id,
        });
      }

      const alive: Particle[] = [];
      for (const p of particlesRef.current) {
        p.life += 1;
        if (p.life < p.maxLife) {
          p.x += p.vx;
          p.y += p.vy;
          ctx.save();
          ctx.globalAlpha = 1 - p.life / p.maxLife;
          ctx.fillStyle = p.color;
          ctx.font = "700 13px system-ui, sans-serif";
          ctx.fillText(p.text, p.x, p.y);
          ctx.restore();
          alive.push(p);
        }
      }
      particlesRef.current = alive;

      if (!lightsOn) {
        ctx.fillStyle = "rgba(18, 34, 30, 0.32)";
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      if (editMode) {
        ctx.strokeStyle = "rgba(161, 108, 36, 0.28)";
        ctx.lineWidth = 1;
        for (let x = 40; x < LOGICAL_W - 30; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 30);
          ctx.lineTo(x, LOGICAL_H - 30);
          ctx.stroke();
        }
        for (let y = 40; y < LOGICAL_H - 30; y += 40) {
          ctx.beginPath();
          ctx.moveTo(30, y);
          ctx.lineTo(LOGICAL_W - 30, y);
          ctx.stroke();
        }
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    }

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    agents,
    furniture,
    rooms,
    theme,
    lightsOn,
    pauseMotion,
    selectedAgentId,
    editMode,
    selectedFurnId,
    cabinetCount,
    wardrobeCount,
  ]);

  function getCanvasCoords(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * LOGICAL_W,
      y: ((e.clientY - rect.top) / rect.height) * LOGICAL_H,
    };
  }

  function hitTest(x: number, y: number) {
    for (let i = agents.length - 1; i >= 0; i--) {
      const a = agents[i];
      const pos = posMapRef.current.get(a.id);
      if (pos && Math.hypot(x - pos.x, y - (pos.y - 4)) <= 24) {
        return { type: "agent" as const, id: a.id, label: `${a.name} (${a.roleLabel}) — ${a.currentAction}` };
      }
    }
    for (let i = furniture.length - 1; i >= 0; i--) {
      const f = furniture[i];
      if (x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h) {
        return { type: "furniture" as const, id: f.id, label: f.label };
      }
    }
    return null;
  }

  function handleMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    const { x, y } = getCanvasCoords(e);
    const hit = hitTest(x, y);
    hoverItemRef.current = hit ? { type: hit.type, id: hit.id } : null;
    if (editMode) {
      if (placingKind) {
        setHint(`Modo Edição: clique dentro de um cômodo para posicionar "${placingKind}".`);
      } else if (hit?.type === "furniture") {
        setHint(`Modo Edição: clique para selecionar "${hit.label}".`);
      } else {
        setHint("Modo Edição: escolha um móvel abaixo para posicionar na casa.");
      }
      return;
    }
    setHint(
      hit
        ? hit.label
        : "Clique em um agente, no Armário (Drive), no Guarda-Roupa, no café, na luminária ou no gato Pipoca."
    );
  }

  function handleClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const { x, y } = getCanvasCoords(e);
    if (editMode) {
      if (placingKind) {
        const spec = FURNITURE_CATALOG.find((c) => c.kind === placingKind);
        if (!spec) return;
        const clampedX = Math.max(40, Math.min(LOGICAL_W - spec.w - 40, Math.round(x - spec.w / 2)));
        const clampedY = Math.max(45, Math.min(LOGICAL_H - spec.h - 40, Math.round(y - spec.h / 2)));
        const room =
          rooms.find((r) => clampedX >= r.x && clampedX <= r.x + r.w && clampedY >= r.y && clampedY <= r.y + r.h) ??
          rooms[0];
        onFurnitureChange([
          ...furniture,
          {
            id: `furn-${placingKind}-${Date.now()}`,
            kind: placingKind,
            label: spec.label,
            x: clampedX,
            y: clampedY,
            w: spec.w,
            h: spec.h,
            roomId: room.id,
            interactive: true,
          },
        ]);
        onNotify(`${spec.label} adicionado(a) em ${room.name}.`);
        setPlacingKind(null);
        return;
      }
      const hit = hitTest(x, y);
      setSelectedFurnId(hit?.type === "furniture" ? hit.id : null);
      return;
    }

    const hit = hitTest(x, y);
    if (!hit) return;
    if (hit.type === "agent") {
      onSelectAgent(hit.id);
      return;
    }
    const furn = furniture.find((f) => f.id === hit.id);
    if (!furn) return;
    switch (furn.kind) {
      case "cabinet":
        onOpenCabinet();
        break;
      case "wardrobe":
        onOpenWardrobe();
        break;
      case "whiteboard":
        onOpenTasks();
        break;
      case "lamp":
        onToggleLights();
        break;
      case "coffee":
        spawnParticles(furn.x + furn.w / 2, furn.y + 10, "☕", "#6b4423", 5);
        onNotify("Café fresquinho passado na sala!");
        break;
      case "plant":
        spawnParticles(furn.x + furn.w / 2, furn.y + 8, "💧", "#2e5f8a", 5);
        onNotify("Planta regada com sucesso.");
        break;
      case "cat_bed":
        spawnParticles(furn.x + furn.w / 2, furn.y + 4, "♥", "#b04c4c", 4);
        onNotify("Pipoca ronrona feliz na sala.");
        break;
      default:
        onNotify(`${furn.label} inspecionado.`);
    }
  }

  function removeSelectedFurniture() {
    if (!selectedFurnId) return;
    const target = furniture.find((f) => f.id === selectedFurnId);
    if (!target) return;
    if (
      (target.kind === "cabinet" && furniture.filter((f) => f.kind === "cabinet").length <= 1) ||
      (target.kind === "wardrobe" && furniture.filter((f) => f.kind === "wardrobe").length <= 1)
    ) {
      onNotify("Mantenha pelo menos um Armário e um Guarda-Roupa na casa.");
      return;
    }
    onFurnitureChange(furniture.filter((f) => f.id !== selectedFurnId));
    setSelectedFurnId(null);
    onNotify(`${target.label} removido da casa.`);
  }

  return (
    <div className="ah-card overflow-hidden flex flex-col">
      <div
        className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2"
        style={{ borderColor: "var(--line)", background: "var(--paper-deep)" }}
      >
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span style={{ color: "var(--ink)" }}>{houseName}</span>
          <span style={{ color: "var(--muted)" }}>·</span>
          <span style={{ color: "var(--muted)" }}>
            {agents.length} {agents.length === 1 ? "agente" : "agentes"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={onOpenCabinet} className="ah-btn-secondary !min-h-[34px] !px-2.5 text-xs">
            <Archive className="w-3.5 h-3.5" aria-hidden="true" />
            Armário ({cabinetCount})
          </button>
          <button type="button" onClick={onOpenWardrobe} className="ah-btn-secondary !min-h-[34px] !px-2.5 text-xs">
            <Shirt className="w-3.5 h-3.5" aria-hidden="true" />
            Guarda-Roupa ({wardrobeCount})
          </button>
          <button type="button" onClick={onToggleLights} aria-pressed={lightsOn} className="ah-btn-secondary !min-h-[34px] !px-2.5 text-xs">
            <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
            {lightsOn ? "Luzes: On" : "Luzes: Off"}
          </button>
          <button type="button" onClick={onToggleTheme} className="ah-btn-secondary !min-h-[34px] !px-2.5 text-xs">
            {theme === "oak" ? "Carvalho" : "Ardósia"}
          </button>
          <button type="button" onClick={onToggleMotion} aria-pressed={pauseMotion} className="ah-btn-secondary !min-h-[34px] !px-2.5 text-xs">
            {pauseMotion ? (
              <><Play className="w-3.5 h-3.5" aria-hidden="true" /> Retomar</>
            ) : (
              <><Pause className="w-3.5 h-3.5" aria-hidden="true" /> Pausar</>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditMode((v) => !v);
              setPlacingKind(null);
              setSelectedFurnId(null);
            }}
            aria-pressed={editMode}
            className={editMode ? "ah-btn-primary !min-h-[34px] !px-2.5 text-xs" : "ah-btn-secondary !min-h-[34px] !px-2.5 text-xs"}
          >
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            {editMode ? "Concluir Edição" : "Editar Móveis"}
          </button>
        </div>
      </div>

      <div className="relative w-full bg-[#dfe7d6]">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onClick={handleClick}
          role="img"
          aria-label={`Planta interativa da casa ${houseName} com ${agents.length} agentes, escritório com mesas, quartos com camas, sala de estar, guarda-roupa e armário Drive.`}
          className="w-full h-auto block cursor-pointer select-none"
          style={{ aspectRatio: `${LOGICAL_W} / ${LOGICAL_H}` }}
        />
      </div>

      {editMode && (
        <div
          className="px-4 py-3 border-t space-y-2.5"
          style={{ background: "var(--tint-sand)", borderColor: "var(--tint-sand-line)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold" style={{ color: "var(--gold-text)" }}>
              Editor da Casa — Clique num móvel abaixo e depois no mapa para posicionar:
            </span>
            {selectedFurnId && (
              <button
                type="button"
                onClick={removeSelectedFurniture}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border flex items-center gap-1 cursor-pointer"
                style={{ background: "#fdf2f1", borderColor: "#e6b8b3", color: "var(--status-error)" }}
              >
                <Trash2 className="w-3.5 h-3.5" /> Remover selecionado
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FURNITURE_CATALOG.map((item) => (
              <button
                key={item.kind}
                type="button"
                onClick={() => setPlacingKind((curr) => (curr === item.kind ? null : item.kind))}
                className="text-xs px-2.5 py-1.5 rounded-lg border font-medium flex items-center gap-1 cursor-pointer"
                style={{
                  background: placingKind === item.kind ? "var(--green)" : "var(--paper-bright)",
                  color: placingKind === item.kind ? "#fffef9" : "var(--ink)",
                  borderColor: placingKind === item.kind ? "var(--green)" : "var(--line-card)",
                }}
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div
        className="px-4 py-2.5 border-t flex flex-wrap items-center justify-between gap-2 text-xs"
        style={{ borderColor: "var(--line)", background: "var(--paper-bright)", color: "var(--muted)" }}
      >
        <p className="m-0 font-medium" aria-live="polite">{hint}</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const coffee = furniture.find((f) => f.kind === "coffee");
              if (coffee) spawnParticles(coffee.x + 40, coffee.y + 10, "☕", "#6b4423", 4);
              onNotify("Café fresquinho servido na sala!");
            }}
            className="underline cursor-pointer hover:opacity-80 inline-flex items-center gap-1"
          >
            <Coffee className="w-3.5 h-3.5" aria-hidden="true" /> Passar café
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => {
              if (agents[0]) onSelectAgent(agents[0].id);
            }}
            className="underline cursor-pointer hover:opacity-80 inline-flex items-center gap-1"
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" /> Focar 1º agente
          </button>
        </div>
      </div>
    </div>
  );
}
