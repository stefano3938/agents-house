"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Building2,
  FolderLock,
  Home,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import type { UserSession } from "@/types/house";
import { AVATAR_PALETTES } from "@/lib/house-presets";

interface LoginScreenProps {
  onLogin: (session: UserSession, quickDemo: boolean) => void;
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [role, setRole] = useState("Gestor de Operações & IA");
  const [avatarColor, setAvatarColor] = useState(AVATAR_PALETTES[0].shirt);
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Informe seu nome para abrir a sua casa de agentes.");
      return;
    }
    setError("");
    onLogin(
      {
        name: trimmedName,
        email: email.trim() || `${trimmedName.toLowerCase().replace(/\s+/g, ".")}@local.house`,
        organization: organization.trim() || "Minha Organização",
        role: role.trim() || "Coordenador",
        avatarColor,
        loggedInAt: new Date().toISOString(),
      },
      false
    );
  }

  function handleQuickDemo() {
    onLogin(
      {
        name: name.trim() || "Visitante Avaliador",
        email: email.trim() || "avaliador@agents-house.local",
        organization: organization.trim() || "Organização Modelo",
        role: role.trim() || "Líder de Projeto",
        avatarColor,
        loggedInAt: new Date().toISOString(),
      },
      true
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--paper)" }}>
      <header
        className="w-full border-b px-6 py-4"
        style={{ borderColor: "var(--line)", background: "var(--paper-bright)" }}
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: "var(--green)", color: "#fffef9" }}
              aria-hidden="true"
            >
              <Home className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight block leading-none">
                Agents House
              </span>
              <span className="text-xs" style={{ color: "var(--muted)" }}>
                Ambiente Visual de Orquestração de Agentes de IA
              </span>
            </div>
          </div>

          <span
            className="px-3 py-1.5 rounded-full border text-xs font-medium"
            style={{
              background: "var(--tint-sage)",
              borderColor: "var(--line-card)",
              color: "var(--green)",
            }}
          >
            v1 · Sem banco de dados (100% local no navegador)
          </span>
        </div>
      </header>

      <main
        id="main-content"
        className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center"
      >
        <section className="lg:col-span-7 space-y-6" aria-labelledby="hero-heading">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border"
            style={{
              background: "var(--tint-sand)",
              borderColor: "var(--tint-sand-line)",
              color: "var(--gold-text)",
            }}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Inspirado em Agent Office · OpenAI, Anthropic, Gemini, OpenCode & MCP
          </div>

          <h1
            id="hero-heading"
            className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08]"
            style={{ color: "var(--ink)" }}
          >
            Visualize, organize e delegue tarefas para seus{" "}
            <span
              style={{
                fontFamily: "var(--serif)",
                fontStyle: "italic",
                color: "var(--green-text)",
                fontWeight: 600,
              }}
            >
              agentes de IA
            </span>{" "}
            dentro de uma casa viva.
          </h1>

          <p className="text-base sm:text-lg max-w-2xl" style={{ color: "var(--muted)" }}>
            No <strong>Agents House</strong>, cada agente especialista tem sua mesa, quarto
            e papel claro — enquanto o <strong>Armário (Drive da Casa)</strong> e o{" "}
            <strong>Guarda-Roupa</strong> centralizam documentos, personas e regras éticas
            com supervisão humana.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div
              className="p-4 rounded-xl border"
              style={{ background: "var(--tint-sage)", borderColor: "var(--line-card)" }}
            >
              <Users className="w-5 h-5 mb-2" style={{ color: "var(--green)" }} aria-hidden="true" />
              <h2 className="font-semibold text-sm mb-1">Casa & Equipe sob medida</h2>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Escolha quantos agentes adicionar, personalize móveis e acompanhe cada tarefa em tempo real.
              </p>
            </div>
            <div
              className="p-4 rounded-xl border"
              style={{ background: "var(--tint-sand)", borderColor: "var(--tint-sand-line)" }}
            >
              <FolderLock className="w-5 h-5 mb-2" style={{ color: "var(--gold-text)" }} aria-hidden="true" />
              <h2 className="font-semibold text-sm mb-1">Armário Drive & Guarda-Roupa</h2>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Guarde arquivos, notas, links do Google Drive e skills localmente (IndexedDB) para os agentes lerem.
              </p>
            </div>
            <div
              className="p-4 rounded-xl border"
              style={{ background: "var(--tint-mist)", borderColor: "var(--line-card)" }}
            >
              <ShieldCheck className="w-5 h-5 mb-2" style={{ color: "var(--green)" }} aria-hidden="true" />
              <h2 className="font-semibold text-sm mb-1">Governança, Ética & MCP</h2>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Detector automático de PII/LGPD, trilha de auditoria e servidor MCP para Antigravity, OpenCode e Codex.
              </p>
            </div>
          </div>

          <div
            className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4"
            style={{ background: "var(--paper-bright)", borderColor: "var(--line-card)" }}
          >
            <div className="flex items-center gap-4 text-xs font-medium" style={{ color: "var(--muted)" }}>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--status-working)" }} />
                Trabalhando na mesa
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full ah-badge-halo"
                  style={{ background: "var(--status-input)" }}
                />
                Aguardando entrada
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--status-idle)" }} />
                Descansando na cama
              </span>
            </div>
            <span className="text-xs font-mono" style={{ color: "var(--green-text)" }}>
              /api/mcp · JSON-RPC 2.0
            </span>
          </div>
        </section>

        <section className="lg:col-span-5" aria-labelledby="login-heading">
          <div className="ah-card p-7 shadow-sm">
            <div className="mb-5">
              <h2 id="login-heading" className="text-xl font-bold mb-1">
                Acesse sua Casa de Agentes
              </h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                Entre com seu perfil local para montar sua casa e conectar suas APIs de IA.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="login-name" className="block text-sm font-medium mb-1">
                  Seu nome <span aria-hidden="true" style={{ color: "var(--status-error)" }}>*</span>
                </label>
                <input
                  id="login-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Stefano Silva"
                  className="ah-input"
                  autoComplete="name"
                />
              </div>

              <div>
                <label htmlFor="login-email" className="block text-sm font-medium mb-1">
                  E-mail (opcional — sessão local)
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@organizacao.com.br"
                  className="ah-input"
                  autoComplete="email"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="login-org" className="block text-sm font-medium mb-1">
                    Organização / Equipe
                  </label>
                  <input
                    id="login-org"
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Ex.: Operações Digitais"
                    className="ah-input"
                  />
                </div>
                <div>
                  <label htmlFor="login-role" className="block text-sm font-medium mb-1">
                    Seu papel
                  </label>
                  <input
                    id="login-role"
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Gestor / Estudante"
                    className="ah-input"
                  />
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium mb-2">Cor do seu perfil</span>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Cor do perfil">
                  {AVATAR_PALETTES.slice(0, 6).map((p) => (
                    <button
                      key={p.shirt}
                      type="button"
                      role="radio"
                      aria-checked={avatarColor === p.shirt}
                      aria-label={p.label}
                      onClick={() => setAvatarColor(p.shirt)}
                      className="w-9 h-9 rounded-full border-2 flex items-center justify-center cursor-pointer"
                      style={{
                        background: p.shirt,
                        borderColor: avatarColor === p.shirt ? "var(--gold-deep)" : "transparent",
                        boxShadow: avatarColor === p.shirt ? "0 0 0 2px var(--gold)" : "none",
                      }}
                    >
                      {avatarColor === p.shirt && (
                        <span className="w-2.5 h-2.5 rounded-full bg-white" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="text-sm px-3 py-2 rounded-lg border"
                  style={{
                    background: "#fdf2f1",
                    borderColor: "#e6b8b3",
                    color: "var(--status-error)",
                  }}
                >
                  {error}
                </div>
              )}

              <button type="submit" className="ah-btn-primary w-full">
                Entrar e Montar Minha Casa
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1" style={{ background: "var(--line)" }} />
              <span className="text-xs uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                ou
              </span>
              <div className="h-px flex-1" style={{ background: "var(--line)" }} />
            </div>

            <button
              type="button"
              onClick={handleQuickDemo}
              className="ah-btn-secondary w-full"
            >
              <Building2 className="w-4 h-4" aria-hidden="true" />
              Abrir Casa Demonstração Pronta (3 agentes)
            </button>

            <p className="text-xs mt-4 leading-relaxed" style={{ color: "var(--muted)" }}>
              <strong>Privacidade v1:</strong> Não há banco de dados remoto. Sua sessão, casa,
              Armário (IndexedDB) e chaves de API ficam armazenados exclusivamente no seu navegador.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
