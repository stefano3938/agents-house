# Skills, Referências de Design e Modelos de IA (v0.5.0)

## 1. Skills Versionadas no Projeto (`.agents/skills/` — 24 Skills)

Todas as **24 skills** abaixo estão salvas e versionadas dentro da pasta `.agents/skills/` (fora do `.gitignore`):

### Design & Front-End (5)
1. **`design-system`** (`.agents/skills/design-system/SKILL.md`) — Tokens em 3 camadas (Primitive -> Semantic -> Component) e especificações.
2. **`frontend-design`** (`.agents/skills/frontend-design/SKILL.md`) — Direção visual autoral, tipografia expressiva e autocrítica visual via screenshots.
3. **`ui-ux-pro-max`** (`.agents/skills/ui-ux-pro-max/SKILL.md`) — Inteligência de UI/UX, acessibilidade, hierarquia e responsividade.
4. **`tailwind-design-system`** (`.agents/skills/tailwind-design-system/SKILL.md`) — Design systems escaláveis em Tailwind CSS v4 com `@theme inline`.
5. **`visual-design-foundations`** (`.agents/skills/visual-design-foundations/SKILL.md`) — Tipografia, teoria de cor, espaçamento, contraste WCAG e iconografia.

### Motion AI (`motiondivision/ai-kit` + pacote `motion@15.0.3`) (7)
6. **`animate`** (`.agents/skills/animate/SKILL.md`) — Boas práticas de animação em React/CSS/Motion, molas físicas, GPU transforms e `reducedMotion`.
7. **`add-component`** (`.agents/skills/add-component/SKILL.md`) — Padrões de componentes animados com Motion.
8. **`css-spring`** (`.agents/skills/css-spring/SKILL.md`) — Curvas `linear()` e molas em CSS.
9. **`docs`** (`.agents/skills/docs/SKILL.md`) — Consulta de APIs e exemplos oficiais da Motion.
10. **`performance-audit`** (`.agents/skills/performance-audit/SKILL.md`) — Auditoria de performance de animações e prevenção de layout thrash.
11. **`transition-preview`** (`.agents/skills/transition-preview/SKILL.md`) — Ajuste fino de curvas de easing e molas.
12. **`upgrade`** (`.agents/skills/upgrade/SKILL.md`) — Migração e atualização de versões da Motion.

### IA, Backend Serverless, Banco, Observabilidade, Deploy & GitHub (12)
13. **`ai-sdk`** (`.agents/skills/ai-sdk/SKILL.md`) — Vercel AI SDK 7 (`ToolLoopAgent`, `stream()`, `generate()`, `streamText`, ferramentas tipadas, `isStepCount`, docs em `node_modules/ai/docs/`).
14. **`ai-gateway`** (`.agents/skills/ai-gateway/SKILL.md`) — Descoberta ao vivo de modelos (`/v1/models`), roteamento, failover e custos.
15. **`auth`** (`.agents/skills/auth/SKILL.md`) — Better Auth com Drizzle Adapter, e-mail/senha, Google OAuth e sessões seguras.
16. **`vercel-storage`** (`.agents/skills/vercel-storage/SKILL.md`) — Neon Postgres (`@neondatabase/serverless`), Drizzle ORM, Blob e Global Config.
17. **`vercel-functions`** (`.agents/skills/vercel-functions/SKILL.md`) — Node.js Runtime, streaming SSE, limites e Fluid Compute.
18. **`custom-metrics`** (`.agents/skills/custom-metrics/SKILL.md`) — Instrumentação proativa com `metric()` de `@vercel/functions` (execuções, streaming, extração PDF/DOCX, banco, chaves e MCP).
19. **`deployments-cicd`** (`.agents/skills/deployments-cicd/SKILL.md`) — Deploy em produção na Vercel, inspeção e validação pós-deploy.
20. **`env-vars`** (`.agents/skills/env-vars/SKILL.md`) — Gestão de `.env.local`, `.env.development.local`, segredos na Vercel e proteção contra vazamento.
21. **`react-best-practices`** (`.agents/skills/react-best-practices/SKILL.md`) — Regras de performance React 19 e Next.js 16.
22. **`verification`** (`.agents/skills/verification/SKILL.md`) — Verificação ponta a ponta (navegador -> API -> banco -> resposta com evidências).
23. **`vercel-cli`** (`.agents/skills/vercel-cli/SKILL.md`) — CLI `vercel` para inspeção, logs de runtime, métricas e ambientes.
24. **`github`** (`.agents/skills/github/SKILL.md`) — Operações GitHub via `gh` CLI oficial (repositório, commits, tags e releases).

---

## 2. Modelos e Referências Visuais / Funcionais

| Referência | Onde foi aplicada | O que foi aproveitado |
| --- | --- | --- |
| **NosytLabs/agent-office** (`https://github.com/NosytLabs/agent-office`, MIT) | Arquitetura da casa e estados de agentes | Estúdio 2D onde agentes reagem a tarefas e ferramentas ao vivo (100% web com streaming). |
| **`halden-stories.html`** | `LandingScreen.tsx` | Homepage sem scroll vertical, 3 zonas espaciais, título display com 1 palavra destacada e régua vertical. |
| **`vertex3d-login.html`** | `LoginScreen.tsx` | Split screen 50/50 com formulário enxuto à esquerda e vitrine escura à direita com pedestal pixel art. |
| **Overworld** (`https://www.motionin.design/gallery/overworld`) | `house-renderer.ts` e `pixel-animals.ts` | Estética 16-bit RPG aconchegante com janelas panorâmicas, tapetes, fachada de pedra e tooltips. |
| **Estilo Orca** | `public/agents/*.svg` | 8 ícones monocromáticos escultóricos em preto, branco e vermelho. |
| **msitarzewski/agency-agents** (`https://github.com/msitarzewski/agency-agents`, MIT) | `/api/agency-agents`, `AgencyImportModal.tsx` e `agent-markdown.ts` | Catálogo ao vivo com 284 agentes em Markdown importáveis + exportação `.md` com frontmatter YAML. |

---

## 3. Modelos e Provedores de IA Configurados (Catálogo Atual + `/api/models` ao vivo)

| Provedor | Modelo padrão | Modelos sugeridos | Observação |
| --- | --- | --- | --- |
| **IA Aberta no Backend (`backend-llama`)** | `openai/gpt-oss-120b` | `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b` | Motor open-weights real via `GROQ_API_KEY` com failover automático e streaming SSE sem exigir chave do usuário. |
| **Google Gemini (`google`)** | `gemini-helium` | `gemini-helium`, `gemini-4-neon`, `gemini-4-hydrogen`, `gemini-4-carbon`, `gemini-3.8-flash` | Modelos ativos (removidos `gemini-2.0-flash` e `gemini-2.5-flash`). Chave criptografada AES-256-GCM no Neon. |
| **OpenAI (`openai`)** | `gpt-6.2-sol` | `gpt-6.2-sol`, `gpt-6.3-astra`, `gpt-6.1-terra`, `gpt-6-luna`, `gpt-5.6-sol` | Geração atual GPT-6 / GPT-5.6. Chave criptografada AES-256-GCM no Neon. |
| **Anthropic (`anthropic`)** | `claude-sonnet-5-6` | `claude-sonnet-5-6`, `claude-opus-5-6`, `claude-haiku-5-5`, `claude-fable-5-2` | Geração atual Claude 5.6 / 5.5. Chave criptografada AES-256-GCM no Neon. |
| **OpenRouter (`openrouter`)** | `google/gemini-helium` | `google/gemini-helium`, `openai/gpt-6.2-sol`, `anthropic/claude-sonnet-5.6`, `meta-llama/llama-4-maverick`, `google/gemma-4-31b-it:free` | Modelos atuais + opção `:free` atualizada ao vivo. |
| **Compatível OpenAI (`openai-compatible`)** | `openai/gpt-oss-120b` | `openai/gpt-oss-120b`, `meta-llama/llama-4-scout-17b-16e-instruct` | Endpoint HTTPS público (proteção SSRF). |
| **Modo Demonstração (`simulation`)** | `agents-house-simulator-v1` | `agents-house-simulator-v1` | Offline com streaming progressivo e leitura dos arquivos do Armário. |

### Login com Google (OAuth via Better Auth)
- Ativo em produção (`GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` como Secrets na Vercel) em `src/lib/auth.ts` integrado ao Neon Postgres (`user`, `account`, `session`).