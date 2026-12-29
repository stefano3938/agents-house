"use client";

import React, { useEffect, useRef, useState } from "react";
import type { AgentProfile, AnimalAvatarId, FurnitureItem } from "@/types/house";
import { ANIMAL_CHARACTERS } from "@/lib/house-presets";
import {
  LOGICAL_H,
  LOGICAL_W,
  drawHouseBackdrop,
  drawIllustratedAgentOnFloor,
  drawStudioFurniture,
  getAgentTargetPosition,
  type AgentVisualPos,
  type PixelSpark,
} from "@/lib/house-renderer";
import { IconCabinet, IconPause, IconWardrobe } from "./HouseIcons";

interface HouseCanvasProps {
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
  furniture,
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
  const imageCacheRef = useRef<Map<AnimalAvatarId, HTMLImageElement>>(new Map());
  const hoverItemRef = useRef<{ type: "agent" | "furniture"; id: string } | null>(null);

  const [hint, setHint] = useState(
    "Clique em um agente, no Armário, no Guarda-Roupa, na mesa de café ou no gato Pipoca."
  );

  useEffect(() => {
    for (const animal of ANIMAL_CHARACTERS) {
      if (!imageCacheRef.current.has(animal.id)) {
        const img = new Image();
        img.src = animal.imageUrl;
        imageCacheRef.current.set(animal.id, img);
      }
    }
  }, []);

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
      ctx.imageSmoothingEnabled = false;

      drawHouseBackdrop(ctx, houseName, tick, motionPaused);

      for (let i = 0; i < furniture.length; i++) {
        const item = furniture[i];
        drawStudioFurniture(ctx, item, {
          motionPaused,
          tick,
          agents,
          furniture,
          cabinetCount,
          wardrobeCount,
          isHovered:
            hoverItemRef.current?.type === "furniture" &&
            hoverItemRef.current.id === item.id,
        });
      }

      const sortedAgents = [...agents].sort((a, b) => {
        const pa = posMapRef.current.get(a.id)?.y ?? 0;
        const pb = posMapRef.current.get(b.id)?.y ?? 0;
        return pa - pb;
      });

      for (let i = 0; i < sortedAgents.length; i++) {
        const agent = sortedAgents[i];
        const pos = posMapRef.current.get(agent.id);
        if (!pos) continue;
        drawIllustratedAgentOnFloor(ctx, agent, pos, imageCacheRef.current, {
          motionPaused,
          tick,
          isSelected: selectedAgentId === agent.id,
          isHovered:
            hoverItemRef.current?.type === "agent" &&
            hoverItemRef.current.id === agent.id,
        });
      }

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
  }, [agents, furniture, houseName, pauseMotion, selectedAgentId, cabinetCount, wardrobeCount]);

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
      if (pos && Math.abs(x - pos.x) <= 28 && y >= pos.y - 34 && y <= pos.y + 44) {
        return {
          type: "agent" as const,
          id: a.id,
          label: `${a.name} (${a.roleLabel}) — ${a.currentAction}`,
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
        : "Clique em um agente, no Armário, no Guarda-Roupa, na mesa de café ou no gato Pipoca."
    );
  }

  function handleClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const { x, y } = getCanvasCoords(e);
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
        onNotify(`${furn.label} selecionado.`);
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
          {hint}
        </p>
        <button
          type="button"
          onClick={() => {
            if (agents[0]) onSelectAgent(agents[0].id);
          }}
          className="underline cursor-pointer font-medium"
          style={{ color: "var(--brand-red)" }}
        >
          Selecionar primeiro agente
        </button>
      </div>
    </div>
  );
}