# Arquitetura, Mapa de Arquivos e Operação

## 1. Stack Atual (`v0.2.0`)
- **Runtime / Framework:** Node.js 22+, Next.js 16.5.3 (App Router + Turbopack), React 19, TypeScript 5.8
- **Estilização e Animação:** Tailwind CSS v4 (`@theme inline`, `Space Grotesk`, `IBM Plex Sans`, `IBM Plex Mono`) + `motion@15.0.3` (`motion/react`)
- **IA e Validação:** Vercel AI SDK 7 (`ai`, `@ai-sdk/openai`, `@ai-sdk/anthropic`, `@ai-sdk/google`, `@ai-sdk/openai-compatible`) + `zod@4`
- **Observabilidade:** `@vercel/functions` (`metric()`)
- **Persistência (pré-1.0, sem banco de dados):** `localStorage` (sessão, equipe, histórico de entregas, chaves BYOK) + `IndexedDB` (Armário Drive e Guarda-Roupa)

## 2. Mapa de Arquivos Principais
- `public/brand-logo.png` — Logo PNG RGBA 512x512 com fundo transparente.
- `public/agents/*.svg` — 8 marcas de animais estilo Orca (`orca`, `raposa`, `coruja`, `lobo`, `gato`, `corvo`, `urso`, `polvo`).
- `src/app/layout.tsx` & `src/app/globals.css` — Fontes Google, tokens CSS em 3 camadas e estilos arquitetônicos.
- `src/components/AgentsHouseApp.tsx` — Orquestrador principal (`home` -> `login` -> `wizard` -> `house`), `MotionConfig` e delegação individual/em cadeia.
- `src/components/LandingScreen.tsx` — Homepage sem scroll inspirada no `halden-stories.html` com casa interativa ao vivo.
- `src/components/LoginScreen.tsx` — Login split 50/50 inspirado no `vertex3d-login.html` com pedestal pixel art ao vivo.
- `src/components/HouseSetupWizard.tsx` — Montagem da equipe (1 a 8 agentes), importação `agency-agents` / `.md` e configuração de API.
- `src/components/HouseCanvas.tsx` — Wrapper React do Canvas 2D HiDPI (`imageSmoothingEnabled = false`).
- `src/lib/house-renderer.ts` — Renderizador 16-bit da casa inspirada no Overworld.
- `src/lib/pixel-animals.ts` — Motor próprio de sprites pixel art para os 8 animais em 5 poses animadas (`working`, `reading_cabinet`, `sleeping`, `waiting`, `walking`).
- `src/components/AgentsManagerPanel.tsx` — Gestão de moradores, campo único de instrução (48.000 chars) e botões `agency-agents` / `.md`.
- `src/components/AgencyImportModal.tsx` — Modal de busca/importação dos 284 perfis do `msitarzewski/agency-agents` e upload/colagem de `.md`.
- `src/lib/agent-markdown.ts` — Parser de YAML frontmatter + Markdown para perfis de agentes.
- `src/components/TaskDelegationPanel.tsx` — Delegação para 1 agente ou cadeia multi-agente com anexos do Armário.
- `src/components/CabinetWardrobeModal.tsx` — Armário Drive local (pastas, notas Markdown, uploads, links Google Drive) e Guarda-Roupa de skills.
- `src/components/IntegrationsPanel.tsx` — Provedores BYOK, OpenCode Local e snippets MCP (Antigravity, OpenCode, Codex).
- `src/components/HouseIcons.tsx` — Biblioteca exclusiva de ícones geométricos SVG + `BrandLogo`.

## 3. Rotas de API Serverless
- `GET /api/health` — Status da aplicação e versão atual (`0.2.0`).
- `POST /api/agents/run` — Executa agente (simulação, LLMs reais via AI SDK 7 ou OpenCode Local), aceita até `48.000` caracteres em `systemPrompt`.
- `POST /api/connections/test` — Valida credenciais ou conexão loopback do OpenCode.
- `GET /api/agency-agents` — Lista catálogo ao vivo do `msitarzewski/agency-agents` (cache 1h + fallback) e baixa/parseia `.md` via `?path=...`.
- `GET|POST /api/mcp` — Endpoint MCP JSON-RPC 2.0 (também há ponte stdio em `mcp-server/index.mjs`).

## 4. Comandos e Notas do Ambiente Windows
```powershell
npm run dev         # Servidor local http://localhost:3000
npm run typecheck   # tsc --noEmit
npm run build       # Build Next.js 16
npm test            # Testes E2E HTTP, agency-agents e MCP stdio
npm run mcp         # Servidor MCP local (stdio)
npx vercel deploy --prod --yes   # Deploy em produção (somente com aprovação)
```
- **Nota Windows (UTF-8 sem BOM):** ao gravar arquivos por scripts no PowerShell 5.1, usar sempre `UTF8Encoding($false)` ou Node `fs.writeFileSync(..., "utf8")` para evitar BOM em JSON/TS que quebra o Turbopack.
- **Nota GitHub nesta máquina:** quando `git.exe` não estiver no PATH, usar o launcher oficial `gh.cmd` do plugin GitHub via API REST Git (`blobs`/`trees`/`commits`/`refs`).
