"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import type { AnimalAvatarId, UserSession } from "@/types/house";
import { ANIMAL_CHARACTERS } from "@/lib/house-presets";
import { drawPixelAnimalCharacter } from "@/lib/pixel-animals";
import { authClient } from "@/lib/auth-client";
import { BrandLogo } from "./HouseIcons";

interface LoginScreenProps {
  onCloudAuthSuccess: (isNewAccount: boolean) => Promise<void>;
  onGuestDemo: (session: UserSession) => void;
  onGoHome: () => void;
}

const SHOWCASE_ANIMALS: AnimalAvatarId[] = ["orca", "raposa", "coruja", "polvo", "gato", "lobo"];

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

      ctx.fillStyle = "#171314";
      ctx.fillRect(58, 134, 104, 66);
      ctx.fillStyle = "#241d1e";
      ctx.fillRect(58, 126, 104, 10);
      ctx.fillStyle = "#c4252d";
      ctx.fillRect(58, 134, 104, 3);
      ctx.fillStyle = "#a87449";
      ctx.fillRect(62, 118, 96, 10);
      ctx.fillStyle = "#7a4e2c";
      ctx.fillRect(62, 126, 96, 2);

      const dx = 72;
      const dy = 70;
      ctx.fillStyle = "#1a110c";
      ctx.fillRect(dx - 2, dy - 2, 80, 38);
      ctx.fillStyle = "#ad6f42";
      ctx.fillRect(dx, dy, 76, 26);
      ctx.fillStyle = "#6e4223";
      ctx.fillRect(dx, dy + 24, 76, 10);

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

      ctx.fillStyle = "#2b5c3b";
      ctx.fillRect(dx + 6, dy + 8, 9, 7);
      ctx.fillStyle = "rgba(255, 220, 115, 0.24)";
      ctx.beginPath();
      ctx.arc(dx + 16, dy + 16, 18, 0, Math.PI * 2);
      ctx.fill();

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

export function LoginScreen({
  onCloudAuthSuccess,
  onGuestDemo,
  onGoHome,
}: LoginScreenProps) {
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organization, setOrganization] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [showcaseIdx, setShowcaseIdx] = useState(0);

  useEffect(() => {
    fetch("/api/models", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { auth?: { googleEnabled?: boolean } }) => {
        setGoogleEnabled(Boolean(d.auth?.googleEnabled));
      })
      .catch(() => setGoogleEnabled(false));
  }, []);

  async function handleGoogleLogin() {
    setError("");
    if (googleEnabled === false) {
      const origin = typeof window !== "undefined" ? window.location.origin : "https://agents-house.vercel.app";
      setError(
        `Login com Google pronto no backend: configure GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET nas variáveis de ambiente (Redirect URI: ${origin}/api/auth/callback/google).`
      );
      return;
    }
    setGoogleLoading(true);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      });
      if (res?.error) {
        setError(res.error.message || "Não foi possível iniciar o login com Google.");
        setGoogleLoading(false);
      }
    } catch {
      setError("Erro de conexão ao autenticar com Google.");
      setGoogleLoading(false);
    }
  }

  const isReady =
    authMode === "signin"
      ? email.trim().length > 3 && password.length >= 6
      : name.trim().length > 0 && email.trim().length > 3 && password.length >= 6;

  const activeAnimalId = SHOWCASE_ANIMALS[showcaseIdx % SHOWCASE_ANIMALS.length];
  const activeAnimalMeta = ANIMAL_CHARACTERS.find((a) => a.id === activeAnimalId);

  useEffect(() => {
    const id = setInterval(() => {
      setShowcaseIdx((i) => (i + 1) % SHOWCASE_ANIMALS.length);
    }, 3400);
    return () => clearInterval(id);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Informe um e-mail válido.");
      return;
    }
    if (password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (authMode === "signup" && !name.trim()) {
      setError("Informe seu nome para criar sua conta.");
      return;
    }

    setSubmitting(true);
    try {
      if (authMode === "signup") {
        const res = await authClient.signUp.email({
          name: name.trim(),
          email: cleanEmail,
          password,
          // Additional Better Auth fields defined in src/lib/auth.ts
          ...({
            organization: organization.trim() || "Minha Equipe",
            role: "Coordenador",
          } as Record<string, string>),
        });
        if (res.error) {
          setError(res.error.message || "Não foi possível criar sua conta.");
          return;
        }
        await onCloudAuthSuccess(true);
      } else {
        const res = await authClient.signIn.email({
          email: cleanEmail,
          password,
        });
        if (res.error) {
          setError(res.error.message || "E-mail ou senha inválidos.");
          return;
        }
        await onCloudAuthSuccess(false);
      }
    } catch {
      setError("Erro de conexão ao autenticar. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleQuickGuest() {
    onGuestDemo({
      name: name.trim() || "Visitante",
      email: email.trim() || "visitante@agents-house.web",
      organization: organization.trim() || "Casa Modelo",
      role: "Coordenador",
      loggedInAt: new Date().toISOString(),
      mode: "guest",
    });
  }

  return (
    <main
      id="main-content"
      className="min-h-screen lg:h-screen w-full grid grid-cols-1 lg:grid-cols-2 lg:overflow-hidden"
      style={{ background: "var(--white)", color: "var(--ink)" }}
    >
      {/* LEFT PANEL: AUTH (Vertex3D structure in Agents House Red & White identity) */}
      <section
        aria-label="Entrar na Agents House"
        className="relative flex flex-col justify-between px-6 sm:px-10 py-6 border-b lg:border-b-0 lg:border-r"
        style={{ background: "var(--white)", borderColor: "var(--line)" }}
      >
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
            Português · v0.3
          </span>
        </header>

        <div className="flex-1 flex items-center justify-center py-4">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", visualDuration: 0.4, bounce: 0.08 }}
            className="w-full max-w-[376px] space-y-4"
          >
            <div>
              <h1 className="text-[28px] font-bold leading-tight tracking-[-0.03em]">
                {authMode === "signin" ? "Bem-vindo!" : "Criar conta"}
              </h1>
              <p className="text-[13px] mt-1" style={{ color: "var(--muted)" }}>
                {authMode === "signin"
                  ? "Entre para sincronizar sua casa, chaves de API e MCP na nuvem."
                  : "Crie sua conta gratuita para salvar sua casa e agentes no banco."}
              </p>
            </div>

            {/* Mode switch: Entrar | Criar conta */}
            <div className="grid grid-cols-2 border" style={{ borderColor: "var(--line-strong)" }}>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signin");
                  setError("");
                }}
                className="py-2 text-xs font-semibold border-r cursor-pointer"
                style={{
                  borderColor: "var(--line-strong)",
                  background: authMode === "signin" ? "var(--charcoal)" : "var(--white)",
                  color: authMode === "signin" ? "var(--white)" : "var(--ink)",
                }}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signup");
                  setError("");
                }}
                className="py-2 text-xs font-semibold cursor-pointer"
                style={{
                  background: authMode === "signup" ? "var(--charcoal)" : "var(--white)",
                  color: authMode === "signup" ? "var(--white)" : "var(--ink)",
                }}
              >
                Criar conta
              </button>
            </div>

            {/* Google OAuth (Better Auth -> Neon Postgres) */}
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.99 }}
              disabled={googleLoading}
              onClick={handleGoogleLogin}
              className="w-full min-h-[40px] px-4 border flex items-center justify-center gap-2.5 text-[13px] font-semibold cursor-pointer transition-colors hover:border-[#c4252d]"
              style={{
                background: "var(--white)",
                borderColor: "var(--line-strong)",
                color: "var(--ink)",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"/>
                <path fill="#FBBC05" d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"/>
                <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"/>
              </svg>
              <span>
                {googleLoading
                  ? "Conectando ao Google..."
                  : "Continuar com Google"}
              </span>
            </motion.button>

            <div
              role="separator"
              className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-widest"
              style={{ color: "var(--muted)" }}
            >
              <span className="flex-1 h-px" style={{ background: "var(--line)" }} />
              <span>OU</span>
              <span className="flex-1 h-px" style={{ background: "var(--line)" }} />
            </div>

            <form onSubmit={handleSubmit} className="space-y-2.5" noValidate>
              {authMode === "signup" && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="login-name" className="block text-xs font-semibold mb-1">
                      Seu nome <span aria-hidden="true" style={{ color: "var(--brand-red)" }}>*</span>
                    </label>
                    <input
                      id="login-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex.: Stefano"
                      className="ah-input !min-h-[38px] text-[13px]"
                      autoComplete="name"
                    />
                  </div>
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
                </div>
              )}

              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold mb-1">
                  E-mail <span aria-hidden="true" style={{ color: "var(--brand-red)" }}>*</span>
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@organizacao.com.br"
                  className="ah-input !min-h-[38px] text-[13px]"
                  autoComplete="email"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold mb-1">
                  Senha <span aria-hidden="true" style={{ color: "var(--brand-red)" }}>*</span>
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="ah-input !min-h-[38px] text-[13px]"
                  autoComplete={authMode === "signin" ? "current-password" : "new-password"}
                />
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

              <motion.button
                type="submit"
                disabled={submitting}
                whileTap={isReady ? { scale: 0.99 } : undefined}
                aria-disabled={!isReady || submitting}
                className="w-full min-h-[42px] px-4 border text-[13px] font-semibold transition-colors cursor-pointer"
                style={{
                  background: isReady ? "var(--brand-red)" : "var(--surface-subtle)",
                  borderColor: isReady ? "var(--brand-red)" : "var(--line)",
                  color: isReady ? "var(--white)" : "var(--muted)",
                }}
              >
                {submitting
                  ? "Autenticando..."
                  : authMode === "signin"
                    ? "Entrar na minha casa"
                    : "Criar conta e montar casa"}
              </motion.button>
            </form>

            <p className="text-center text-xs pt-1" style={{ color: "var(--muted)" }}>
              {authMode === "signin" ? "Ainda não tem conta? " : "Já tem conta? "}
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === "signin" ? "signup" : "signin");
                  setError("");
                }}
                className="underline cursor-pointer font-semibold"
                style={{ color: "var(--brand-red)" }}
              >
                {authMode === "signin" ? "Criar conta" : "Fazer login"}
              </button>
            </p>

            <button
              type="button"
              onClick={handleQuickGuest}
              className="w-full min-h-[36px] px-3 border flex items-center justify-center gap-2 text-xs font-semibold cursor-pointer transition-colors hover:border-[#c4252d]"
              style={{
                background: "var(--surface-page)",
                borderColor: "var(--line)",
                color: "var(--muted)",
              }}
            >
              <img src="/agents/orca.svg" alt="" className="w-4 h-4 object-contain" />
              <span>Testar sem conta (modo visitante · 3 agentes)</span>
            </button>
          </motion.div>
        </div>

        <div className="h-2 shrink-0" aria-hidden="true" />
      </section>

      {/* RIGHT PANEL: SHOWCASE (Obsidian + Crimson + Live Pixel Animal Pedestal) */}
      <section
        aria-label="Agents House em destaque"
        className="relative hidden lg:flex flex-col items-center justify-center overflow-hidden px-10"
        style={{
          background:
            "linear-gradient(180deg, #0b0909 0%, #100c0c 48%, #1a1112 100%)",
          color: "var(--white)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%]"
          style={{
            background:
              "radial-gradient(115% 85% at 50% 100%, rgba(196, 37, 45, 0.28), rgba(196, 37, 45, 0) 72%)",
          }}
        />

        <div className="relative z-10 w-full max-w-[500px] flex flex-col items-center">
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

          <div className="relative w-full h-[320px] mt-8 flex items-center justify-center">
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

            <button
              type="button"
              onClick={() => setShowcaseIdx((i) => (i + 1) % SHOWCASE_ANIMALS.length)}
              title="Trocar agente em destaque"
              className="relative z-10 -mt-2 cursor-pointer group"
            >
              <PixelShowcasePedestal animalId={activeAnimalId} />
            </button>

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