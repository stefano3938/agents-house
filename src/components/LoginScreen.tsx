"use client";

import React, { useState } from "react";
import type { UserSession } from "@/types/house";
import { BrandHouseMark } from "./HouseIcons";

interface LoginScreenProps {
  onLogin: (session: UserSession, quickDemo: boolean) => void;
  onBackToLanding: () => void;
}

export function LoginScreen({ onLogin, onBackToLanding }: LoginScreenProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [role, setRole] = useState("Gestor de Operações");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Informe seu nome para abrir sua casa de agentes.");
      return;
    }
    setError("");
    onLogin(
      {
        name: trimmedName,
        email: email.trim() || `${trimmedName.toLowerCase().replace(/\s+/g, ".")}@local.house`,
        organization: organization.trim() || "Minha Organização",
        role: role.trim() || "Coordenador",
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
        loggedInAt: new Date().toISOString(),
      },
      true
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--surface-page)" }}>
      <header
        className="w-full border-b px-6 py-4"
        style={{ borderColor: "var(--line)", background: "var(--white)" }}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 flex items-center justify-center border"
              style={{
                background: "var(--brand-red)",
                borderColor: "var(--charcoal)",
                color: "var(--white)",
              }}
            >
              <BrandHouseMark size={20} />
            </div>
            <span className="font-bold text-base">Agents House</span>
          </div>

          <button
            type="button"
            onClick={onBackToLanding}
            className="ah-btn-secondary !min-h-[38px] text-xs"
          >
            Voltar ao início
          </button>
        </div>
      </header>

      <main
        id="main-content"
        className="flex-1 flex items-center justify-center px-6 py-12"
      >
        <div className="ah-card-roof w-full max-w-lg p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold mb-1.5">Entrar na Agents House</h1>
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              Identifique seu perfil local para escolher seus agentes e conectar sua API de IA.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-name" className="block text-sm font-semibold mb-1">
                Seu nome <span aria-hidden="true" style={{ color: "var(--brand-red)" }}>*</span>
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
              <label htmlFor="login-email" className="block text-sm font-semibold mb-1">
                E-mail (opcional)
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
                <label htmlFor="login-org" className="block text-sm font-semibold mb-1">
                  Organização ou equipe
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
                <label htmlFor="login-role" className="block text-sm font-semibold mb-1">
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

            {error && (
              <div
                role="alert"
                className="text-sm px-3 py-2 border"
                style={{
                  background: "var(--red-50)",
                  borderColor: "var(--brand-red)",
                  color: "var(--red-700)",
                }}
              >
                {error}
              </div>
            )}

            <button type="submit" className="ah-btn-primary w-full">
              Continuar para montar a casa
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1" style={{ background: "var(--line)" }} />
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              ou
            </span>
            <div className="h-px flex-1" style={{ background: "var(--line)" }} />
          </div>

          <button type="button" onClick={handleQuickDemo} className="ah-btn-secondary w-full">
            Entrar em demonstração pronta (3 agentes)
          </button>

          <p className="text-xs mt-5 leading-relaxed" style={{ color: "var(--muted)" }}>
            Privacidade v1: não há banco de dados remoto. Sessão, documentos do Armário e chaves de
            API permanecem exclusivamente no seu navegador.
          </p>
        </div>
      </main>
    </div>
  );
}