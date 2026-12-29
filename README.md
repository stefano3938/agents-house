# Agents House (v0.3.0 — em desenvolvimento)

**Aplicação web interativa em pixel art para criar, visualizar e delegar tarefas para agentes de IA dentro de uma casa — com banco de dados Neon Postgres, autenticação Better Auth, cofre criptografado AES-256-GCM para chaves de API, servidor MCP Web (Streamable HTTP com Bearer Token), Armário Drive, Guarda-Roupa e importação de perfis do [msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents) ou arquivos `.md`.**

- **Repositório (GitHub):** [https://github.com/stefano3938/agents-house](https://github.com/stefano3938/agents-house)
- **Produção (Vercel):** [https://agents-house.vercel.app](https://agents-house.vercel.app)
- **Inspiração base:** [NosytLabs/agent-office](https://github.com/NosytLabs/agent-office) (MIT) · [Overworld](https://www.motionin.design/gallery/overworld) · [agency-agents](https://github.com/msitarzewski/agency-agents) (MIT)
- **Stack atual (v0.3.0 · 100% Web):** Next.js 16 (App Router) + React 19 + Neon Postgres (`@neondatabase/serverless`) + Drizzle ORM + Better Auth + Vercel AI SDK 7 + Motion AI

---

## Novidades da v0.3.0

1. **Banco de Dados Neon Postgres + Drizzle ORM:** persistência completa de contas, casas, agentes, arquivos do Armário Drive, itens do Guarda-Roupa e histórico de entregas (`task_runs`) na nuvem.
2. **Autenticação Real (Better Auth):** tela de login split 50/50 com abas **Entrar** e **Criar conta** (e-mail + senha com sessões em cookies seguros), preservando o acesso rápido em modo visitante.
3. **Cofre Criptografado de Chaves de API (`AES-256-GCM`):** chaves de OpenAI, Anthropic, Google Gemini, OpenRouter e endpoints HTTPS compatíveis são criptografadas no servidor antes de ir ao Postgres e nunca retornam em texto puro ao navegador (apenas dica mascarada, ex.: `sk-p••••4a9f`).
4. **Servidor MCP 100% Web Persistente (`/api/mcp`):** Streamable HTTP JSON-RPC 2.0 conectado ao Neon Postgres com **Bearer Token revogável por casa** (`/api/mcp/token`), pronto para Google Antigravity, OpenAI Codex e Cursor sem exigir binários locais.
5. **Arquitetura 100% Web:** removidos `opencode-local` e a ponte local `mcp-server/` (stdio), com proteção SSRF bloqueando HTTP/localhost em endpoints compatíveis.

---

## Como Executar Localmente e Validar

1. Copie `.env.example` para `.env.local` (ou rode `vercel env pull .env.local`) e configure `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` e `APP_ENCRYPTION_KEY`.
2. Execute:

```bash
npm install
npm run db:push     # Aplica o schema Drizzle no Neon Postgres
npm run dev         # http://localhost:3000
npm run typecheck   # TypeScript estrito
npm run build       # Build de produção Next.js 16
npm test            # Testes E2E: Neon DB, Better Auth, cofre AES-256, MCP Web e agency-agents
```

---

## Memória do Projeto, Skills e Roadmap (Versionados)

- [Guia para Agentes (`AGENTS.md`)](AGENTS.md)
- [Preferências e Instruções do Usuário](project-context/PREFERENCIAS_E_INSTRUCOES.md)
- [Skills, Modelos e Referências](project-context/SKILLS_E_MODELOS.md)
- [Arquitetura e Operação](project-context/ARQUITETURA_E_OPERACAO.md)
- [Tarefas Faltantes até v1.0.0](project-context/TAREFAS_E_ROADMAP.md)
- [Guia de Integrações APIs e MCP Web](docs/INTEGRACOES_MCP.md)
- Skills locais versionadas em `.agents/skills/`
