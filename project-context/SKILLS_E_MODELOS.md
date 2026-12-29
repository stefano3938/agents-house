# Skills, Referências de Design e Modelos de IA

## 1. Skills Versionadas no Projeto (`.agents/skills/`)

Todas as 12 skills abaixo estão instaladas e versionadas dentro da pasta `.agents/skills/`:

### Design & Front-End
1. **`design-system`** (`.agents/skills/design-system/SKILL.md`) — Arquitetura de tokens em 3 camadas (Primitive -> Semantic -> Component) e especificações de componentes.
2. **`frontend-design`** (`.agents/skills/frontend-design/SKILL.md`) — Direção visual autoral, tipografia expressiva e autocrítica visual via screenshots.
3. **`ui-ux-pro-max`** (`.agents/skills/ui-ux-pro-max/SKILL.md`) — Inteligência de UI/UX, acessibilidade, hierarquia, responsividade e padrões de interação.
4. **`tailwind-design-system`** (`.agents/skills/tailwind-design-system/SKILL.md`) — Design systems escaláveis em Tailwind CSS v4 com `@theme inline` e variáveis CSS.
5. **`visual-design-foundations`** (`.agents/skills/visual-design-foundations/SKILL.md`) — Fundamentos de tipografia, teoria de cor, espaçamento, contraste WCAG e iconografia coerente.

### Motion AI (`motiondivision/ai-kit` + pacote `motion@15.0.3`)
6. **`animate`** (`.agents/skills/animate/SKILL.md`) — Boas práticas de animação em React/CSS/Motion, molas físicas, GPU transforms e `reducedMotion`.
7. **`add-component`** (`.agents/skills/add-component/SKILL.md`) — Padrões de componentes animados com Motion.
8. **`css-spring`** (`.agents/skills/css-spring/SKILL.md`) — Curvas `linear()` e molas em CSS.
9. **`docs`** (`.agents/skills/docs/SKILL.md`) — Consulta de APIs e exemplos oficiais da Motion.
10. **`performance-audit`** (`.agents/skills/performance-audit/SKILL.md`) — Auditoria de performance de animações e prevenção de layout thrash.
11. **`transition-preview`** (`.agents/skills/transition-preview/SKILL.md`) — Ajuste fino de curvas de easing e molas.
12. **`upgrade`** (`.agents/skills/upgrade/SKILL.md`) — Migração e atualização de versões da Motion.

### Skills do Ecossistema (ambiente Antigravity / Vercel / GitHub)
- `ai-sdk` (Vercel AI SDK 7), `custom-metrics` (`@vercel/functions` `metric()`), `deployments-cicd`, `verification`, `github` (`gh` CLI).

---

## 2. Modelos e Referências Visuais / Funcionais

| Referência | Onde foi aplicada | O que foi aproveitado |
| --- | --- | --- |
| **NosytLabs/agent-office** (`https://github.com/NosytLabs/agent-office`, MIT) | Arquitetura da casa e estados de agentes | Conceito de estúdio 2D onde agentes reagem a tarefas e dinâmica de atividade visual (adaptado para arquitetura 100% web). |
| **`halden-stories.html`** | `LandingScreen.tsx` | Homepage sem scroll vertical, 3 zonas espaciais, título display com 1 palavra destacada, fonte monospace, pontos pulsantes no mapa e régua vertical com agulha vermelha. |
| **`vertex3d-login.html`** | `LoginScreen.tsx` | Split screen 50/50 com formulário enxuto à esquerda e vitrine escura dramática à direita com título em degradê, marca d'água `AH`, órbita elíptica e pedestal central. |
| **Overworld** (`https://www.motionin.design/gallery/overworld`) | `house-renderer.ts` e `pixel-animals.ts` | Estética 16-bit RPG aconchegante: tábuas de madeira, janelas panorâmicas com nuvens e raios de sol, tapete persa e tapete circular, fachada de pedra com porta e arbustos floridos, luminária/vela e tooltips RPG. |
| **Estilo Orca** | `public/agents/*.svg` | 8 ícones monocromáticos escultóricos em preto, branco e vermelho (Orca, Raposa, Coruja, Lobo, Gato, Corvo, Urso e Polvo). |
| **msitarzewski/agency-agents** (`https://github.com/msitarzewski/agency-agents`, MIT) | `/api/agency-agents` e `AgencyImportModal.tsx` | Catálogo ao vivo com 284 agentes especializados em Markdown (YAML frontmatter + prompt completo) importáveis com 1 clique. |

---

## 3. Modelos e Provedores de IA Configurados (Catálogo Atual + `/api/models` ao vivo)

Configurados em `src/lib/house-presets.ts`, atualizáveis ao vivo em `GET /api/models` e executados via Vercel AI SDK 7 em `src/lib/ai-runner.ts`:

| Provedor | Modelo padrão | Modelos sugeridos | Observação |
| --- | --- | --- | --- |
| **IA Aberta no Backend (`backend-llama`)** | `openai/gpt-oss-120b` | `openai/gpt-oss-120b`, `qwen/qwen3.8-27b`, `openai/gpt-oss-20b` | Executa modelos open-weights reais pelo servidor via `GROQ_API_KEY` (ativo na Vercel, <1s de latência, rate limit 25 req/h) sem exigir chave do usuário. |
| **Google Gemini (`google`)** | `gemini-helium` | `gemini-helium`, `gemini-4-neon`, `gemini-4-hydrogen`, `gemini-4-carbon`, `gemini-3.8-flash`, `gemini-3.5-flash-lite` | Modelos ativos (removidos `gemini-2.0-flash` e `gemini-2.5-flash` descontinuados). Chave criptografada AES-256-GCM no Neon. |
| **OpenAI (`openai`)** | `gpt-6.2-sol` | `gpt-6.2-sol`, `gpt-6.3-astra`, `gpt-6.1-terra`, `gpt-6-luna`, `gpt-5.6-sol` | Geração atual GPT-6 / GPT-5.6. Chave criptografada AES-256-GCM no Neon. |
| **Anthropic (`anthropic`)** | `claude-sonnet-5-6` | `claude-sonnet-5-6`, `claude-opus-5-6`, `claude-haiku-5-5`, `claude-fable-5-2` | Geração atual Claude 5.6 / 5.5. Chave criptografada AES-256-GCM no Neon. |
| **OpenRouter (`openrouter`)** | `google/gemini-helium` | `google/gemini-helium`, `openai/gpt-6.2-sol`, `anthropic/claude-sonnet-5.6`, `meta-llama/llama-4-maverick`, `google/gemma-4-31b-it:free`, `google/gemma-4-26b-a4b-it:free` | Modelos atuais + opção `:free` atualizada ao vivo via `openrouter.ai/api/v1/models`. |
| **Compatível OpenAI (`openai-compatible`)** | `llama-3.3-70b-versatile` | `llama-3.3-70b-versatile`, `meta-llama/llama-4-scout-17b-16e-instruct`, `openai/gpt-oss-120b` | Endpoint HTTPS público (Groq, Cerebras, Together, Azure, Fireworks; bloqueia HTTP/localhost). |
| **Modo Demonstração (`simulation`)** | `agents-house-simulator-v1` | `agents-house-simulator-v1` | Funciona offline sem chave externa lendo arquivos reais do Armário. |

### Login com Google (OAuth via Better Auth)
- Suportado nativamente em `src/lib/auth.ts` (`socialProviders.google`) integrado ao banco Neon Postgres (`user`, `account`, `session`). Basta configurar `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` (Redirect URI: `/api/auth/callback/google`).