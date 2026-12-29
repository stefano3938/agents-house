"use client";

import React from "react";
import { ANIMAL_CHARACTERS } from "@/lib/house-presets";
import {
  BrandHouseMark,
  IconAgents,
  IconCabinet,
  IconShield,
} from "./HouseIcons";

interface LandingScreenProps {
  onStart: () => void;
}

export function LandingScreen({ onStart }: LandingScreenProps) {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--white)" }}>
      <header
        className="w-full border-b px-6 py-4"
        style={{ borderColor: "var(--line)", background: "var(--white)" }}
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 flex items-center justify-center border"
              style={{
                background: "var(--brand-red)",
                borderColor: "var(--charcoal)",
                color: "var(--white)",
              }}
            >
              <BrandHouseMark size={22} />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight block leading-none">
                Agents House
              </span>
              <span className="text-xs" style={{ color: "var(--muted)" }}>
                Casa visual de agentes de Inteligência Artificial
              </span>
            </div>
          </div>

          <button type="button" onClick={onStart} className="ah-btn-primary !min-h-[40px]">
            Iniciar
          </button>
        </div>
      </header>

      <main id="main-content" className="flex-1 w-full">
        <section
          className="border-b"
          style={{ borderColor: "var(--line)", background: "var(--surface-page)" }}
        >
          <div className="max-w-6xl mx-auto px-6 py-14 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div
                className="inline-block border-l-4 pl-3 text-sm font-semibold"
                style={{ borderColor: "var(--brand-red)", color: "var(--brand-red)" }}
              >
                Orquestração visual sem banco de dados na v1
              </div>

              <h1 className="text-4xl sm:text-5xl font-bold leading-[1.08]" style={{ color: "var(--ink)" }}>
                Uma casa dedicada para organizar e delegar tarefas aos seus agentes de IA.
              </h1>

              <p className="text-base sm:text-lg max-w-xl" style={{ color: "var(--muted)" }}>
                Reúna seus agentes especialistas em uma planta clara com mesas de trabalho,
                quartos de descanso, Guarda-Roupa de habilidades e Armário Drive local.
                Conecte OpenAI, Anthropic, Google Gemini, OpenCode ou clientes MCP.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={onStart}
                  className="ah-btn-primary !min-h-[50px] !px-9 text-base"
                >
                  Iniciar
                </button>
                <span className="text-xs max-w-[240px]" style={{ color: "var(--muted)" }}>
                  Acesso local imediato. Suas chaves e documentos ficam apenas no navegador.
                </span>
              </div>

              <div className="pt-4">
                <p className="text-xs font-semibold mb-2.5" style={{ color: "var(--ink)" }}>
                  Personagens ilustrados disponíveis para sua equipe
                </p>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {ANIMAL_CHARACTERS.map((animal) => (
                    <div
                      key={animal.id}
                      className="border bg-white p-1 flex flex-col items-center"
                      style={{ borderColor: "var(--line)" }}
                      title={`${animal.species}: ${animal.summary}`}
                    >
                      <img
                        src={animal.imageUrl}
                        alt={animal.species}
                        className="w-12 h-12 object-contain block"
                      />
                      <span className="text-[10px] font-medium mt-1" style={{ color: "var(--muted)" }}>
                        {animal.species}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div
                className="border-2 bg-white p-4"
                style={{ borderColor: "var(--charcoal)" }}
              >
                <img
                  src="/house-hero.svg"
                  alt="Ilustração arquitetônica da Agents House com telhado vermelho e fachada branca"
                  className="w-full h-auto block"
                />
                <div
                  className="mt-3 pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs"
                  style={{ borderColor: "var(--line)", color: "var(--muted)" }}
                >
                  <span>Escritório, quartos, sala de estar, guarda-roupa e armário Drive</span>
                  <span className="font-semibold" style={{ color: "var(--brand-red)" }}>
                    MCP pronto para Antigravity, OpenCode e Codex
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 border" style={{ borderColor: "var(--line)" }}>
            <div
              className="p-6 border-b md:border-b-0 md:border-r bg-white space-y-2.5"
              style={{ borderColor: "var(--line)" }}
            >
              <IconAgents size={22} />
              <h2 className="font-bold text-base">Agentes com papéis definidos</h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                Escolha quantos agentes adicionar e combine especialistas em pesquisa, redação,
                engenharia, processos e auditoria ética.
              </p>
            </div>

            <div
              className="p-6 border-b md:border-b-0 md:border-r bg-white space-y-2.5"
              style={{ borderColor: "var(--line)" }}
            >
              <IconCabinet size={22} />
              <h2 className="font-bold text-base">Armário Drive e Guarda-Roupa</h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                Armazene notas, arquivos do computador e links do Google Drive localmente em
                IndexedDB para contextualizar cada tarefa delegada.
              </p>
            </div>

            <div className="p-6 bg-white space-y-2.5">
              <IconShield size={22} />
              <h2 className="font-bold text-base">Governança, LGPD e MCP</h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                Proteção automática contra vazamento de dados pessoais (PII), aprovação humana e
                endpoint MCP nativo para integrar ferramentas externas.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}