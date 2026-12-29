"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { AgentProfile, AnimalAvatarId } from "@/types/house";
import {
  ANIMAL_CHARACTERS,
  ROLE_TEMPLATES,
  SIGNATURE_HOUSE_FURNITURE,
  createAgentFromTemplate,
} from "@/lib/house-presets";
import { BrandLogo } from "./HouseIcons";
import { HouseCanvas } from "./HouseCanvas";

interface LandingScreenProps {
  onStart: () => void;
  onGoHome: () => void;
}

type HomeZoneId = "office" | "cabinet" | "wardrobe" | "living" | "bedroom";

const HOME_ZONES: Array<{
  id: HomeZoneId;
  label: string;
  statusText: string;
  dotPos: { left: string; top: string };
}> = [
  {
    id: "office",
    label: "Estúdio",
    statusText: "Clara e Marina trabalhando nas mesas com monitores ativos.",
    dotPos: { left: "32%", top: "40%" },
  },
  {
    id: "cabinet",
    label: "Armário Drive",
    statusText: "Marina foi consultar os arquivos e notas guardados no Armário.",
    dotPos: { left: "79%", top: "74%" },
  },
  {
    id: "wardrobe",
    label: "Guarda-Roupa",
    statusText: "Guarda-Roupa aberto com personas, templates e skills reutilizáveis.",
    dotPos: { left: "65%", top: "74%" },
  },
  {
    id: "living",
    label: "Sala de Estar",
    statusText: "Lucas passou um café na sala enquanto aguarda o próximo briefing.",
    dotPos: { left: "26%", top: "74%" },
  },
  {
    id: "bedroom",
    label: "Dormitório",
    statusText: "Agentes sem tarefa ativa descansam no dormitório até a próxima delegação.",
    dotPos: { left: "80%", top: "40%" },
  },
];

function createPreviewAgents(): AgentProfile[] {
  const a0 = createAgentFromTemplate(ROLE_TEMPLATES[0], 0, SIGNATURE_HOUSE_FURNITURE);
  const a1 = createAgentFromTemplate(ROLE_TEMPLATES[1], 1, SIGNATURE_HOUSE_FURNITURE);
  const a2 = createAgentFromTemplate(ROLE_TEMPLATES[2], 2, SIGNATURE_HOUSE_FURNITURE);
  return [
    { ...a0, status: "working", currentAction: "Estruturando relatório na Mesa 1" },
    { ...a1, status: "reading_cabinet", currentAction: "Consultando arquivos no Armário" },
    { ...a2, status: "working", currentAction: "Redigindo briefing na Mesa 3" },
  ];
}

export function LandingScreen({ onStart, onGoHome }: LandingScreenProps) {
  const [activeZone, setActiveZone] = useState<HomeZoneId>("office");
  const [previewAgents, setPreviewAgents] = useState<AgentProfile[]>(() =>
    createPreviewAgents()
  );
  const [selectedPreviewId, setSelectedPreviewId] = useState<string | null>(null);
  const [liveNote, setLiveNote] = useState<string>(HOME_ZONES[0].statusText);

  // Autonomous subtle life loop on the home house preview so agents feel alive right away
  useEffect(() => {
    const timer = setInterval(() => {
      setPreviewAgents((prev) =>
        prev.map((a, idx) => {
          if (idx === 1) {
            const nextReading = a.status !== "reading_cabinet";
            return {
              ...a,
              status: nextReading ? "reading_cabinet" : "working",
              currentAction: nextReading
                ? "Consultando arquivos no Armário"
                : "Implementando automação na Mesa 2",
            };
          }
          return a;
        })
      );
    }, 5200);
    return () => clearInterval(timer);
  }, []);

  function activateZone(zoneId: HomeZoneId) {
    setActiveZone(zoneId);
    const zone = HOME_ZONES.find((z) => z.id === zoneId);
    if (zone) setLiveNote(zone.statusText);

    setPreviewAgents((prev) =>
      prev.map((a, idx) => {
        if (zoneId === "office") {
          return {
            ...a,
            status: "working",
            currentAction: `Trabalhando na Mesa ${idx + 1}`,
          };
        }
        if (zoneId === "cabinet" && idx === 1) {
          return {
            ...a,
            status: "reading_cabinet",
            currentAction: "Lendo documentos no Armário Drive",
          };
        }
        if (zoneId === "wardrobe" && idx === 0) {
          return {
            ...a,
            status: "reading_cabinet",
            currentAction: "Trocando skill no Guarda-Roupa",
          };
        }
        if (zoneId === "living" && idx === 2) {
          return {
            ...a,
            status: "needs_input",
            currentAction: "Na sala de estar aguardando comando",
          };
        }
        if (zoneId === "bedroom" && idx === 2) {
          return {
            ...a,
            status: "idle",
            currentAction: "Descansando no dormitório",
          };
        }
        return a;
      })
    );
  }

  function handleSelectAnimalIcon(animalId: AnimalAvatarId, species: string) {
    setPreviewAgents((prev) => {
      const next = [...prev];
      if (next[0]) {
        next[0] = {
          ...next[0],
          animalId,
          status: "working",
          currentAction: `${species} em ação na Mesa 1`,
        };
      }
      return next;
    });
    setActiveZone("office");
    setLiveNote(`Agente ${species} assumiu a Mesa 1 no estúdio ao vivo.`);
  }

  const activeZoneIdx = HOME_ZONES.findIndex((z) => z.id === activeZone);
  const needleY = 22 + activeZoneIdx * 44;
  const activeAnimalId = previewAgents[0]?.animalId;

  return (
    <div
      className="h-screen w-screen overflow-hidden flex flex-col select-none"
      style={{ background: "var(--surface-page)", color: "var(--ink)" }}
    >
      {/* Top minimal architectural bar (Halden-inspired: ONLY Logo left + live telemetry right, NO Iniciar button, NO subtitle) */}
      <header className="w-full px-8 pt-6 pb-2 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-3 cursor-pointer text-left group"
          aria-label="Agents House — Voltar ao início"
        >
          <BrandLogo size={34} />
          <span className="font-bold text-lg tracking-tight">Agents House</span>
        </button>

        <div
          className="text-right font-mono text-[11px] leading-[17px] tracking-wide"
          style={{ color: "var(--ink)" }}
          aria-hidden="true"
        >
          <div>4 CÔMODOS · CASA ATIVA</div>
          <div style={{ color: "var(--brand-red)" }}>
            {previewAgents.filter((a) => a.status !== "idle").length} AGENTES TRABALHANDO
          </div>
        </div>
      </header>

      {/* Main zero-scroll stage modeled directly on Halden Stories 3-zone spatial composition */}
      <main
        id="main-content"
        className="flex-1 min-h-0 w-full max-w-[1440px] mx-auto px-8 pb-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
      >
        {/* LEFT: Editorial Intro + Iniciar CTA + Agentes icon strip */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", visualDuration: 0.45, bounce: 0.12 }}
          className="lg:col-span-4 space-y-5"
        >
          <h1 className="text-4xl xl:text-[48px] font-bold leading-[0.98] tracking-[-0.028em]">
            Sua casa viva para{" "}
            <span style={{ color: "var(--brand-red)" }}>agentes</span> de IA
            trabalharem
          </h1>

          <p
            className="font-mono text-[12.5px] leading-[22px] max-w-[340px]"
            style={{ color: "var(--muted)" }}
          >
            Clique em um cômodo ou agente na planta ao lado para testar o ambiente
            agora mesmo. Entre para montar sua equipe e conectar sua API.
          </p>

          <div className="pt-1">
            <motion.button
              type="button"
              onClick={onStart}
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.98 }}
              className="ah-btn-primary !min-h-[48px] !px-10 text-base"
            >
              Iniciar
            </motion.button>
          </div>

          {/* Clean "Agentes" label + Orca-style sculptural icons (clickable live preview!) */}
          <div className="pt-3 space-y-2">
            <p className="font-mono text-[11px] font-semibold tracking-[0.16em] uppercase" style={{ color: "var(--muted)" }}>
              Agentes
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-8 lg:grid-cols-4 gap-1.5 max-w-[300px]">
              {ANIMAL_CHARACTERS.map((animal) => {
                const isCurrent = activeAnimalId === animal.id;
                return (
                <motion.button
                  key={animal.id}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleSelectAnimalIcon(animal.id, animal.species)}
                  title={`Testar ${animal.species} na mesa`}
                  aria-label={`Agente ${animal.species}`}
                  className="border p-1.5 cursor-pointer flex flex-col items-center hover:border-[#c4252d]"
                  style={{
                    borderColor: isCurrent ? "var(--brand-red)" : "var(--line-strong)",
                    background: isCurrent ? "var(--red-50)" : "var(--white)",
                    borderWidth: isCurrent ? "1.5px" : "1px",
                  }}
                >
                  <img
                    src={animal.imageUrl}
                    alt={animal.species}
                    className="w-10 h-10 object-contain block"
                  />
                </motion.button>
                );
              })}
            </div>
          </div>
        </motion.section>

        {/* CENTER: Live Interactive Example House with Working Agents + Halden-style crimson hotspots */}
        <motion.section
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", visualDuration: 0.5, bounce: 0.1 }}
          className="lg:col-span-6 flex flex-col gap-2.5"
          aria-label="Exemplo interativo da casa com agentes trabalhando"
        >
          <div className="relative w-full">
            <HouseCanvas
              houseName="AGENTS HOUSE"
              pauseMotion={false}
              furniture={SIGNATURE_HOUSE_FURNITURE}
              agents={previewAgents}
              selectedAgentId={selectedPreviewId}
              cabinetCount={3}
              wardrobeCount={3}
              compact
              onSelectAgent={(id) => {
                setSelectedPreviewId(id);
                const found = previewAgents.find((a) => a.id === id);
                if (found) {
                  setPreviewAgents((prev) =>
                    prev.map((a) =>
                      a.id === id
                        ? {
                            ...a,
                            status: a.status === "working" ? "reading_cabinet" : "working",
                            currentAction:
                              a.status === "working"
                                ? "Consultando Armário Drive"
                                : "Executando tarefa na mesa",
                          }
                        : a
                    )
                  );
                  setLiveNote(
                    `${found.name} alternou atividade ao vivo na casa.`
                  );
                }
              }}
              onOpenCabinet={() => activateZone("cabinet")}
              onOpenWardrobe={() => activateZone("wardrobe")}
              onNotify={(msg) => setLiveNote(msg)}
            />

            {/* Pulsing Halden-style crimson interactive dots over key house rooms */}
            {HOME_ZONES.map((z) => {
              const isSelected = activeZone === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => activateZone(z.id)}
                  aria-label={`Interagir com ${z.label}`}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center cursor-pointer"
                  style={{ left: z.dotPos.left, top: z.dotPos.top }}
                >
                  <motion.span
                    animate={{ scale: isSelected ? [1, 1.55, 1] : [0.85, 1.25, 0.85], opacity: [0.55, 0.15, 0.55] }}
                    transition={{ duration: 2.1, repeat: Infinity, ease: "easeOut" }}
                    className="absolute w-7 h-7"
                    style={{
                      background: "radial-gradient(circle, rgba(196,37,45,0.45) 0%, rgba(196,37,45,0) 70%)",
                    }}
                  />
                  <span
                    className="relative w-3 h-3 border border-white"
                    style={{ background: isSelected ? "var(--brand-red)" : "var(--charcoal)" }}
                  />
                </button>
              );
            })}
          </div>

          {/* Live single-line interaction bar (stays strictly inside 100vh) */}
          <div
            className="border px-3.5 py-2 bg-white flex items-center justify-between gap-3 text-xs"
            style={{ borderColor: "var(--charcoal)" }}
          >
            <AnimatePresence mode="wait">
              <motion.p
                key={liveNote}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="m-0 font-mono text-[11.5px] truncate"
                style={{ color: "var(--ink)" }}
                aria-live="polite"
              >
                {liveNote}
              </motion.p>
            </AnimatePresence>
            <span
              className="font-mono text-[10px] font-semibold uppercase shrink-0"
              style={{ color: "var(--brand-red)" }}
            >
              Ao vivo
            </span>
          </div>
        </motion.section>

        {/* RIGHT: Halden-style Zone Selector + Vertical Tick Ruler with animated crimson needle */}
        <aside className="hidden lg:flex lg:col-span-2 flex-col items-end justify-center">
          <h2
            className="font-mono text-[10.5px] tracking-[0.22em] uppercase mb-3 mr-10"
            style={{ color: "var(--muted)" }}
          >
            Cômodos
          </h2>
          <div className="flex items-start gap-4">
          <nav aria-label="Escolher cômodo" className="text-right">
            <ol className="list-none m-0 p-0">
              {HOME_ZONES.map((zone) => {
                const on = activeZone === zone.id;
                return (
                  <li key={zone.id}>
                    <button
                      type="button"
                      onMouseEnter={() => activateZone(zone.id)}
                      onClick={() => activateZone(zone.id)}
                      className="block ml-auto font-mono text-[18px] leading-[44px] tracking-[-0.01em] cursor-pointer transition-colors"
                      style={{
                        color: on ? "var(--brand-red)" : "var(--ink)",
                        fontWeight: on ? 600 : 400,
                      }}
                    >
                      {zone.label}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Architectural vertical tick ruler aligned 1:1 with the 5 x 44px zone rows */}
          <div className="w-6 h-[220px] shrink-0" aria-hidden="true">
            <svg viewBox="0 0 24 220" className="w-full h-full overflow-visible">
              <line x1="12" y1="6" x2="12" y2="214" stroke="#1a1616" strokeWidth="1" opacity="0.32" />
              {Array.from({ length: 23 }).map((_, i) => (
                <line
                  key={i}
                  x1={i % 4 === 0 ? 7 : 9}
                  x2={i % 4 === 0 ? 17 : 15}
                  y1={10 + i * 9}
                  y2={10 + i * 9}
                  stroke="#1a1616"
                  strokeWidth="1"
                  opacity={i % 4 === 0 ? 0.55 : 0.25}
                />
              ))}
              <motion.line
                x1="0"
                x2="24"
                stroke="#c4252d"
                strokeWidth="2"
                animate={{ y1: needleY, y2: needleY }}
                transition={{ type: "spring", stiffness: 320, damping: 28 }}
              />
            </svg>
          </div>
          </div>
        </aside>
      </main>
    </div>
  );
}