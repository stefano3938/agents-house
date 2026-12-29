"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { AgentProfile, FurnitureItem } from "@/types/house";
import { arrangeFurniture, assignPlaces, freeFloor, walkingRoute, type Point } from "@/lib/house-layout";
import {
  LOGICAL_H,
  LOGICAL_W,
  drawHouseBackdrop,
  drawIllustratedAgentOnFloor,
  drawStudioFurniture,
  drawRpgTooltip,
  type AgentVisualPos,
  type PixelSpark,
} from "@/lib/house-renderer";
import { IconCabinet, IconPause, IconWardrobe } from "./HouseIcons";

const activities: Record<string, string> = {
  search_live_ai_models: "Consultando modelos",
  search_live_web: "Pesquisando na web",
  fetch_public_url: "Lendo uma página",
  search_house_cabinet: "Buscando no Armário",
};

const dialogue = {
  desk: "Pronto para o próximo briefing!",
  bed: "Só mais cinco minutinhos…",
  sofa: "Vamos conversar sobre a tarefa?",
  coffee: "Uma pausa para o café?",
  cat_bed: "Prrr…",
  plant: "Uma gota já ajuda!",
  bookshelf: "Qual vai ser a próxima leitura?",
  cabinet: "Vamos consultar os arquivos?",
  wardrobe: "Hora de trocar de papel?",
};

interface HouseCanvasProps {
  live?: { agentId: string; activeTool: string | null; text: string; statusText: string } | null;
  houseName: string;
  pauseMotion: boolean;
  furniture: FurnitureItem[];
  agents: AgentProfile[];
  selectedAgentId: string | null;
  cabinetCount: number;
  wardrobeCount: number;
  compact?: boolean;
  onSelectAgent: (agentId: string) => void;
  onOpenCabinet: () => void;
  onOpenWardrobe: () => void;
  onToggleMotion?: () => void;
  onNotify: (msg: string) => void;
}

export function HouseCanvas({
  houseName,
  pauseMotion,
  furniture: items,
  live,
  agents,
  selectedAgentId,
  cabinetCount,
  wardrobeCount,
  compact = false,
  onSelectAgent,
  onOpenCabinet,
  onOpenWardrobe,
  onToggleMotion,
  onNotify,
}: HouseCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const posMapRef = useRef<Map<string, AgentVisualPos>>(new Map());
  const sparksRef = useRef<PixelSpark[]>([]);
  const furniture = useMemo(() => arrangeFurniture(items, agents.length), [items, agents.length]);
  const manual = useRef(new Map<string, Point>());
  const [moveId, setMoveId] = useState(0);
  const speech = useRef<(Point & { text: string; until: number }) | null>(null);
  const hoverItemRef = useRef<{ type: "agent" | "furniture"; id: string } | null>(null);
  const defaultHint = "Selecione um agente e clique no chão livre para movê-lo.";
  const [hint, setHint] = useState(defaultHint);
  const liveId = live?.agentId;
  const activity = live?.activeTool
    ? activities[live.activeTool] ?? "Consultando ferramenta"
    : live?.text ? "Redigindo a entrega" : live?.statusText;

  function spawnPixelSparks(x: number, y: number, color: string, count = 8) {
    for (let i = 0; i < count; i++) {
      sparksRef.current.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y - 4,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -0.7 - Math.random() * 0.6,
        life: 0,
        maxLife: 38 + Math.random() * 20,
        size: 4,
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
    let start = 0;
    let last = 0;
    const places = assignPlaces(agents, furniture);
    const occupied = new Set<string>();
    const sortedAgents = [...agents];
    const positions = posMapRef.current;
    for (const id of positions.keys()) {
      if (!places.has(id)) {
        positions.delete(id);
        manual.current.delete(id);
      }
    }
    for (const agent of agents) {
      const point = manual.current.get(agent.id);
      if (!point) continue;
      const others = [...places].filter(([id]) => id !== agent.id).map(([, place]) => place);
      if (agent.status === "idle" && freeFloor(point, furniture, others)) {
        places.set(agent.id, { ...point, manual: true });
      } else {
        manual.current.delete(agent.id);
      }
    }
    agents.forEach((agent, idx) => {
      const target = places.get(agent.id);
      if (!target) return;
      if (target.seat) occupied.add(target.seat);
      const existing = positions.get(agent.id);
      if (!existing) {
        positions.set(agent.id, {
          x: target.x, y: target.y, targetX: target.x, targetY: target.y,
          stepPhase: idx * 1.4, route: [], manual: target.manual,
        });
      } else {
        if (existing.targetX !== target.x || existing.targetY !== target.y) {
          existing.route = walkingRoute(existing, target, furniture);
          const length = existing.route.reduce((sum, point, i, route) => {
            const prev = route[i - 1] ?? existing;
            return sum + Math.hypot(point.x - prev.x, point.y - prev.y);
          }, 0);
          existing.speed = target.manual ? 4.8 : Math.max(5, length / 32);
          existing.targetX = target.x;
          existing.targetY = target.y;
        }
        existing.manual = target.manual;
      }
    });

    function render(now: number) {
      if (!ctx || !canvas) return;
      start ||= now;
      const frames = Math.min(3, (now - (last || now)) * 0.06);
      last = now;
      const tick = Math.floor((now - start) * 0.06);
      const dpr = Math.round(Math.min(window.devicePixelRatio || 1, 2) * 20) / 20;
      if (canvas.width !== LOGICAL_W * dpr || canvas.height !== LOGICAL_H * dpr) {
        canvas.width = LOGICAL_W * dpr;
        canvas.height = LOGICAL_H * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = false;

      drawHouseBackdrop(ctx, houseName, tick, motionPaused);

      for (let i = 0; i < furniture.length; i++) {
        const item = furniture[i];
        drawStudioFurniture(ctx, item, {
          motionPaused,
          tick,
          agents,
          occupied: occupied.has(item.id),
          cabinetCount,
          wardrobeCount,
          isHovered:
            (!speech.current || now >= speech.current.until) &&
            hoverItemRef.current?.type === "furniture" &&
            hoverItemRef.current.id === item.id,
        });
      }

      sortedAgents.sort((a, b) => {
        const pa = posMapRef.current.get(a.id)?.y ?? 0;
        const pb = posMapRef.current.get(b.id)?.y ?? 0;
        return pa - pb;
      });

      for (let i = 0; i < sortedAgents.length; i++) {
        const agent = sortedAgents[i];
        const pos = posMapRef.current.get(agent.id);
        if (!pos) continue;
        drawIllustratedAgentOnFloor(ctx, agent, pos, {
          frames,
          motionPaused,
          tick,
          isSelected: selectedAgentId === agent.id,
          isHovered:
            agent.id !== liveId && hoverItemRef.current?.type === "agent" &&
            hoverItemRef.current.id === agent.id,
        });
      }

      const bubble = speech.current;
      if (bubble && now < bubble.until) {
        drawRpgTooltip(ctx, bubble.x, bubble.y, bubble.text, "#1a1616");
      }
      const speaker = liveId ? positions.get(liveId) : null;
      if (speaker && activity) {
        drawRpgTooltip(ctx, speaker.x, speaker.y - 75, activity);
      }

      if (motionPaused) sparksRef.current.length = 0;
      const alive: PixelSpark[] = [];
      for (let i = 0; i < sparksRef.current.length; i++) {
        const p = sparksRef.current[i];
        p.life += 1;
        if (p.life < p.maxLife) {
          p.x += p.vx;
          p.y += p.vy;
          ctx.save();
          ctx.globalAlpha = 1 - p.life / p.maxLife;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
          ctx.restore();
          alive.push(p);
        }
      }
      sparksRef.current = alive;

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    }

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [agents, furniture, houseName, pauseMotion, selectedAgentId, cabinetCount, wardrobeCount, moveId, activity, liveId]);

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
      if (pos && Math.abs(x - pos.x) <= 28 && y >= pos.y - 42 && y <= pos.y + 47) {
        return {
          type: "agent" as const,
          id: a.id,
          label: `${a.name} (${a.roleLabel}) — ${pos.route.length ? "Caminhando" : pos.manual ? "Em pausa" : a.currentAction}`,
        };
      }
    }
    for (let i = furniture.length - 1; i >= 0; i--) {
      const f = furniture[i];
      if (x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h + 18) {
        return { type: "furniture" as const, id: f.id, label: f.label };
      }
    }
    return null;
  }

  function handleMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    const { x, y } = getCanvasCoords(e);
    const hit = hitTest(x, y);
    hoverItemRef.current = hit ? { type: hit.type, id: hit.id } : null;
    setHint(
      hit
        ? hit.label
        : defaultHint
    );
  }

  function handleClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const { x, y } = getCanvasCoords(e);
    const hit = hitTest(x, y);
    if (!hit) {
      if (compact) return;
      const agent = agents.find((a) => a.id === selectedAgentId);
      if (!agent) return onNotify("Selecione um agente antes de escolher o destino.");
      if (agent.status !== "idle") return onNotify("O agente precisa estar livre para caminhar.");
      const others = [...posMapRef.current].filter(([id]) => id !== agent.id)
        .map(([, p]) => ({ x: p.targetX, y: p.targetY }));
      if (!freeFloor({ x, y }, furniture, others)) return onNotify("Escolha um espaço livre no chão da casa.");
      manual.current.set(agent.id, { x, y });
      setMoveId((id) => id + 1);
      setHint(`Destino de ${agent.name} definido. A próxima tarefa assume o controle.`);
      return;
    }

    if (hit.type === "agent") {
      speech.current = null;
      onSelectAgent(hit.id);
      return;
    }

    const furn = furniture.find((f) => f.id === hit.id);
    if (!furn) return;

    const text = dialogue[furn.kind];
    speech.current = { text, x: furn.x + furn.w / 2, y: furn.y - 52, until: performance.now() + 3000 };
    setHint(text);
    switch (furn.kind) {
      case "cabinet":
        onOpenCabinet();
        break;
      case "wardrobe":
        onOpenWardrobe();
        break;
      case "coffee":
        spawnPixelSparks(furn.x + furn.w / 2, furn.y + 10, "#ffffff", 7);
        onNotify("Café fresco preparado na sala de estar.");
        break;
      case "plant":
        spawnPixelSparks(furn.x + furn.w / 2, furn.y + 10, "#74c28a", 7);
        onNotify("Planta da sala regada.");
        break;
      case "cat_bed":
        spawnPixelSparks(furn.x + furn.w / 2, furn.y + 6, "#c4252d", 6);
        onNotify("Pipoca ronrona na almofada.");
        break;
      default:
        onNotify(text);
    }
  }

  if (compact) {
    return (
      <div className="border-[1.5px] bg-[#1f1b1b] overflow-hidden" style={{ borderColor: "var(--charcoal)" }}>
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onClick={handleClick}
          role="img"
          aria-label={`Exemplo interativo da casa ${houseName} com ${agents.length} agentes trabalhando.`}
          className="w-full h-auto block cursor-pointer select-none"
          style={{ aspectRatio: `${LOGICAL_W} / ${LOGICAL_H}` }}
        />
      </div>
    );
  }

  return (
    <div className="ah-card-roof overflow-hidden flex flex-col">
      <div
        className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2"
        style={{ borderColor: "var(--line)", background: "var(--white)" }}
      >
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span>{houseName}</span>
          <span className="h-3.5 w-px" style={{ background: "var(--line-strong)" }} />
          <span style={{ color: "var(--muted)" }}>
            {agents.length} {agents.length === 1 ? "agente na casa" : "agentes na casa"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenCabinet}
            className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
          >
            <IconCabinet size={15} />
            Armário ({cabinetCount})
          </button>
          <button
            type="button"
            onClick={onOpenWardrobe}
            className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
          >
            <IconWardrobe size={15} />
            Guarda-Roupa ({wardrobeCount})
          </button>
          {onToggleMotion && (
            <button
              type="button"
              onClick={onToggleMotion}
              aria-pressed={pauseMotion}
              className="ah-btn-secondary !min-h-[34px] !px-3 text-xs"
            >
              <IconPause paused={pauseMotion} size={14} />
              {pauseMotion ? "Retomar" : "Pausar"}
            </button>
          )}
        </div>
      </div>

      <div className="relative w-full bg-[#1f1b1b]">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => { hoverItemRef.current = null; setHint(defaultHint); }}
          onClick={handleClick}
          role="img"
          aria-label={`Planta da casa ${houseName} com ${agents.length} agentes, mesas, camas, sala de estar, guarda-roupa e armário Drive.`}
          className="w-full h-auto block cursor-pointer select-none"
          style={{ aspectRatio: `${LOGICAL_W} / ${LOGICAL_H}` }}
        />
      </div>

      <div
        className="px-4 py-2.5 border-t flex flex-wrap items-center justify-between gap-2 text-xs"
        style={{ borderColor: "var(--line)", background: "var(--white)", color: "var(--muted)" }}
      >
        <p className="m-0 font-medium" aria-live="polite">
          {live && activity ? `${agents.find((a) => a.id === liveId)?.name} · ${activity}` : hint}
        </p>
        <button
          type="button"
          onClick={() => {
            if (selectedAgentId && manual.current.has(selectedAgentId)) {
              manual.current.delete(selectedAgentId);
              setMoveId((id) => id + 1);
              setHint(defaultHint);
            } else if (agents[0]) onSelectAgent(agents[0].id);
          }}
          className="underline cursor-pointer font-medium"
          style={{ color: "var(--brand-red)" }}
        >
          {selectedAgentId && manual.current.has(selectedAgentId) && agents.some((a) => a.id === selectedAgentId && a.status === "idle") ? "Voltar à cama" : "Selecionar primeiro agente"}
        </button>
      </div>
    </div>
  );
}