"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import type { AnimalAvatarId, UserSession } from "@/types/house";
import { ANIMAL_CHARACTERS } from "@/lib/house-presets";
import { drawPixelAnimalCharacter } from "@/lib/pixel-animals";
import { BrandLogo, IconWizard } from "./HouseIcons";

interface LoginScreenProps {
  onLogin: (session: UserSession, quickDemo: boolean) => void;
  onGoHome: () => void;
}

const SHOWCASE_ANIMALS: AnimalAvatarId[] = ["orca", "raposa", "coruja", "polvo", "gato", "lobo"];

/** Miniature live 16-bit pixel-art pedestal diorama for the right showcase panel */
function PixelShowcasePedestal({ animalId }: { animalId: AnimalAvatarId }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let tick = 0;
    const W = 220;
    const H = 200;

    function render() {
      if (!ctx || !canvas) return;
      tick += 1;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);

      // Architectural isometric dark pedestal column (Vertex3D homage in obsidian & crimson)
      ctx.fillStyle = "#171314";
      ctx.fillRect(58, 134, 104, 66);
      ctx.fillStyle = "#241d1e";
      ctx.fillRect(58, 126, 104, 10);
      ctx.fillStyle = "#c4252d";
      ctx.fillRect(58, 134, 104, 3);
      // Warm honey-oak studio tile platform on top of pedestal
      ctx.fillStyle = "#a87449";
      ctx.fillRect(62, 118, 96, 10);
      ctx.fillStyle = "#7a4e2c";
      ctx.fillRect(62, 126, 96, 2);

      // Miniature Overworld pixel wooden desk + glowing laptop
      const dx = 72;
      const dy = 70;
      ctx.fillStyle = "#1a110c";
      ctx.fillRect(dx - 2, dy - 2, 80, 38);
      ctx.fillStyle = "#ad6f42";
      ctx.fillRect(dx, dy, 76, 26);
      ctx.fillStyle = "#6e4223";
      ctx.fillRect(dx, dy + 24, 76, 10);

      // Glowing pixel laptop with scrolling lines
      ctx.fillStyle = "#141518";
      ctx.fillRect(dx + 22, dy + 2, 32, 20);
      ctx.fillStyle = "#1d4b6e";
      ctx.fillRect(dx + 25, dy + 5, 26, 14);
      const pulse = prefersReduced ? 0 : Math.floor(tick / 10) % 3;
      ctx.fillStyle = "#8ce0ff";
      ctx.fillRect(dx + 28, dy + 8, 12 + pulse * 3, 2);
      ctx.fillStyle = "#ff858c";
      ctx.fillRect(dx + 28, dy + 12, 16 - pulse * 2, 2);
      ctx.fillStyle = "#f5d76e";
      ctx.fillRect(dx + 28, dy + 15, 10 + pulse * 2, 2);

      // Soft warm desk lamp glow
      ctx.fillStyle = "#2b5c3b";
      ctx.fillRect(dx + 6, dy + 8, 9, 7);
      ctx.fillStyle = "rgba(255, 220, 115, 0.24)";
      ctx.beginPath();
      ctx.arc(dx + 16, dy + 16, 18, 0, Math.PI * 2);
      ctx.fill();

      // Animated pixel-art animal actively typing at the desk!
      drawPixelAnimalCharacter(ctx, {
        x: 110,
        y: 114,
        animalId,
        pose: "working",
        tick,
        stepPhase: 0,
        motionPaused: prefersReduced,
      });

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    }

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [animalId]);

  return (
    <canvas
      ref={canvasRef}
      width={220}
      height={200}
      className="w-[220px] h-[200px] block mx-auto"
      aria-hidden="true"
    />
  );
}

export function LoginScreen({ onLogin, onGoHome }: LoginScreenProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [role, setRole] = useState("Coordenador");
  const [error, setError] = useState("");
  const [showcaseIdx, setShowcaseIdx] = useState(0);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const isReady = name.trim().length > 0;
  const activeAnimalId = SHOWCASE_ANIMALS[showcaseIdx % SHOWCASE_ANIMALS.length];
  const activeAnimalMeta = ANIMAL_CHARACTERS.find((a) => a.id === activeAnimalId);

  useEffect(() => {
    const id = setInterval(() => {
      setShowcaseIdx((i) => (i + 1) % SHOWCASE_ANIMALS.length);
    }, 3400);
    return () => clearInterval(id);
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Informe seu nome para abrir sua casa de agentes.");
      nameInputRef.current?.focus();
      return;
    }
    setError("");
    onLogin(
      {
        name: trimmedName,
        email: email.trim() || `${trimmedName.toLowerCase().replace(/\s+/g, ".")}@local.house`,
        organization: organization.trim() || "Minha Equipe",
        role: role.trim() || "Coordenador",
        loggedInAt: new Date().toISOString(),
      },
      false
    );
  }

  function handleQuickDemo() {
    onLogin(
      {
        name: name.trim() || "Visitante",
        email: email.trim() || "visitante@agents-house.local",
        organization: organization.trim() || "Casa Modelo",
        role: role.trim() || "Coordenador",
        loggedInAt: new Date().toISOString(),
      },
      true
    );
  }

  function handleQuickWizard() {
    onLogin(
      {
        name: name.trim() || "Visitante",
        email: email.trim() || "visitante@agents-house.local",
        organization: organization.trim() || "Minha Casa",
        role: role.trim() || "Coordenador",
        loggedInAt: new Date().toISOString(),
      },
      false
    );
  }

  return (
    <main
      id="main-content"
      className="min-h-screen lg:h-screen w-full grid grid-cols-1 lg:grid-cols-2 lg:overflow-hidden"
      style={{ background: "var(--white)", color: "var(--ink)" }}
    >
      {/* ========================= LEFT PANEL: AUTH (Vertex3D structure in Agents House Red & White identity) ========================= */}
      <section
        aria-label="Entrar na Agents House"
        className="relative flex flex-col justify-between px-6 sm:px-10 py-6 border-b lg:border-b-0 lg:border-r"
        style={{ background: "var(--white)", borderColor: "var(--line)" }}
      >
        {/* Top bar: Clickable transparent PNG logo left + sharp status chip right */}
        <header className="flex items-center justify-between gap-4 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 cursor-pointer text-left"
            aria-label="Agents House — Voltar para a página inicial"
          >
            <BrandLogo size={32} />
            <span className="font-bold text-lg tracking-tight">Agents House</span>
          </button>

          <span
            className="font-mono text-[11px] px-2.5 py-1 border"
            style={{
              borderColor: "var(--line-strong)",
              background: "var(--surface-page)",
              color: "var(--muted)",
            }}
          >
            Português · Local v1
          </span>
        </header>

        {/* Centered compact form column (matching Vertex3D proportions & vertical rhythm) */}
        <div className="flex-1 flex items-center justify-center py-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", visualDuration: 0.4, bounce: 0.08 }}
            className="w-full max-w-[376px] space-y-4"
          >
            <div>
              <h1 className="text-[28px] font-bold leading-tight tracking-[-0.03em]">
                Bem-vindo!
              </h1>
              <p className="text-[13px] mt-1" style={{ color: "var(--muted)" }}>
                Entre na Agents House para montar sua equipe de agentes.
              </p>
            </div>

            {/* Two stacked quick-access entry buttons (Vertex3D quick-action slot) */}
            <div className="space-y-2.5 pt-1">
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.99 }}
                onClick={handleQuickDemo}
                className="w-full min-h-[42px] px-4 border flex items-center justify-center gap-2.5 text-[13px] font-semibold cursor-pointer transition-colors hover:border-[#c4252d]"
                style={{
                  background: "var(--surface-page)",
                  borderColor: "var(--line-strong)",
                  color: "var(--ink)",
                }}
              >
                <img src="/agents/orca.svg" alt="" className="w-5 h-5 object-contain" />
                <span>Entrar direto com 3 agentes prontos</span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.99 }}
                onClick={handleQuickWizard}
                className="w-full min-h-[42px] px-4 border flex items-center justify-center gap-2.5 text-[13px] font-medium cursor-pointer transition-colors hover:border-[#c4252d]"
                style={{
                  background: "var(--white)",
                  borderColor: "var(--line-strong)",
                  color: "var(--ink)",
                }}
              >
                <IconWizard size={16} />
                <span>Montar equipe como visitante</span>
              </motion.button>
            </div>

            {/* Vertex3D-style OR divider */}
            <div
              role="separator"
              className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-widest py-0.5"
              style={{ color: "var(--muted)" }}
            >
              <span className="flex-1 h-px" style={{ background: "var(--line)" }} />
              <span>OU</span>
              <span className="flex-1 h-px" style={{ background: "var(--line)" }} />
            </div>

            {/* Crisp profile form */}
            <form onSubmit={handleSubmit} className="space-y-3" noValidate>
              <div>
                <label htmlFor="login-name" className="block text-xs font-semibold mb-1">
                  Seu nome <span aria-hidden="true" style={{ color: "var(--brand-red)" }}>*</span>
                </label>
                <input
                  ref={nameInputRef}
                  id="login-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Ex.: Stefano Silva"
                  className="ah-input !min-h-[40px] text-[13px]"
                  autoComplete="name"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="login-email" className="text-xs font-semibold">
                    E-mail
                  </label>
                  <span className="text-[11px]" style={{ color: "var(--muted)" }}>
                    Opcional
                  </span>
                </div>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@organizacao.com.br"
                  className="ah-input !min-h-[40px] text-[13px]"
                  autoComplete="email"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="login-org" className="block text-xs font-semibold mb-1">
                    Organização
                  </label>
                  <input
                    id="login-org"
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Ex.: Estúdio"
                    className="ah-input !min-h-[38px] text-[13px]"
                  />
                </div>
                <div>
                  <label htmlFor="login-role" className="block text-xs font-semibold mb-1">
                    Seu papel
                  </label>
                  <input
                    id="login-role"
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Coordenador"
                    className="ah-input !min-h-[38px] text-[13px]"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="text-xs px-3 py-2 border"
                  style={{
                    background: "var(--red-50)",
                    borderColor: "var(--brand-red)",
                    color: "var(--red-700)",
                  }}
                >
                  {error}
                </div>
              )}

              {/* Vertex3D-style reactive button: activates in bold crimson once Name is entered */}
              <motion.button
                type="submit"
                whileTap={isReady ? { scale: 0.99 } : undefined}
                aria-disabled={!isReady}
                className="w-full min-h-[42px] px-4 border text-[13px] font-semibold transition-colors cursor-pointer"
                style={{
                  background: isReady ? "var(--brand-red)" : "var(--surface-subtle)",
                  borderColor: isReady ? "var(--brand-red)" : "var(--line)",
                  color: isReady ? "var(--white)" : "var(--muted)",
                }}
              >
                Continuar para montar a casa
              </motion.button>
            </form>

            <p className="text-center text-xs pt-1" style={{ color: "var(--muted)" }}>
              Sem banco de dados na v1.{" "}
              <button
                type="button"
                onClick={onGoHome}
                className="underline cursor-pointer font-semibold"
                style={{ color: "var(--brand-red)" }}
              >
                Voltar à página inicial
              </button>
            </p>
          </motion.div>
        </div>

        <div className="h-2 shrink-0" aria-hidden="true" />
      </section>

      {/* ========================= RIGHT PANEL: SHOWCASE (Vertex3D dramatic layout adapted to Crimson + Obsidian + Live Pixel Art) ========================= */}
      <section
        aria-label="Agents House em destaque"
        className="relative hidden lg:flex flex-col items-center justify-center overflow-hidden px-10"
        style={{
          background:
            "linear-gradient(180deg, #0b0909 0%, #100c0c 48%, #1a1112 100%)",
          color: "var(--white)",
        }}
      >
        {/* Subtle crimson architectural floor glow (Vertex3D violet glow -> Agents House crimson!) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%]"
          style={{
            background:
              "radial-gradient(115% 85% at 50% 100%, rgba(196, 37, 45, 0.28), rgba(196, 37, 45, 0) 72%)",
          }}
        />

        <div className="relative z-10 w-full max-w-[500px] flex flex-col items-center">
          {/* Vertex3D 2-line luminance-ramp display headline */}
          <motion.h2
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", visualDuration: 0.55, bounce: 0.08 }}
            className="text-center text-[40px] xl:text-[44px] font-bold leading-[1.08] tracking-[-0.04em]"
          >
            <span className="block text-white">8 agentes. 1 casa viva</span>
            <span
              className="block"
              style={{
                background: "linear-gradient(180deg, #f58a8f 0%, #c4252d 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              trabalhando com você.
            </span>
          </motion.h2>

          {/* Centerpiece Stage: Ghost "AH" wordmark + Elliptical crimson orbit + Live Pixel Animal Pedestal! */}
          <div className="relative w-full h-[320px] mt-8 flex items-center justify-center">
            {/* Ghost architectural "AH" watermark echoing Vertex3D's ghost "3D" */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 flex items-center justify-center font-bold tracking-[-0.06em]"
              style={{
                fontSize: "176px",
                lineHeight: 1,
                color: "rgba(255, 255, 255, 0.04)",
              }}
            >
              AH
            </div>

            {/* Back half of elliptical crimson orbit ring */}
            <svg
              viewBox="0 0 420 120"
              className="pointer-events-none absolute bottom-10 w-[390px] h-[110px]"
              aria-hidden="true"
            >
              <path
                d="M 24 60 A 186 28 0 0 1 396 60"
                fill="none"
                stroke="rgba(196, 37, 45, 0.25)"
                strokeWidth="1.2"
              />
            </svg>

            {/* Live animated pixel-art animal typing on pedestal (click to cycle animals!) */}
            <button
              type="button"
              onClick={() => setShowcaseIdx((i) => (i + 1) % SHOWCASE_ANIMALS.length)}
              title="Trocar agente em destaque"
              className="relative z-10 -mt-2 cursor-pointer group"
            >
              <PixelShowcasePedestal animalId={activeAnimalId} />
            </button>

            {/* Front half of elliptical crimson orbit ring + glowing node */}
            <svg
              viewBox="0 0 420 120"
              className="pointer-events-none absolute bottom-10 z-20 w-[390px] h-[110px]"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="ahOrbitFront" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#c4252d" stopOpacity="0.35" />
                  <stop offset="50%" stopColor="#ff6b72" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#c4252d" stopOpacity="0.45" />
                </linearGradient>
              </defs>
              <path
                d="M 24 60 A 186 28 0 0 0 396 60"
                fill="none"
                stroke="url(#ahOrbitFront)"
                strokeWidth="1.5"
              />
              <circle cx="332" cy="80" r="5" fill="#ff6b72" />
              <circle cx="332" cy="80" r="10" fill="#c4252d" fillOpacity="0.3" />
            </svg>
          </div>

          <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-white/55 -mt-4">
            {activeAnimalMeta ? `${activeAnimalMeta.species} trabalhando ao vivo · clique para alternar` : "Agentes em pixel art"}
          </p>
        </div>
      </section>
    </main>
  );
}