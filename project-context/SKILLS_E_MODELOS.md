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
| **NosytLabs/agent-office** (`https://github.com/NosytLabs/agent-office`, MIT) | Arquitetura da casa, estados de agentes e integração OpenCode | Conceito de estúdio 2D onde agentes reagem a tarefas, integração segura loopback `opencode serve` e dinâmica de atividade visual. |
| **`halden-stories.html`** | `LandingScreen.tsx` | Homepage sem scroll vertical, 3 zonas espaciais, título display com 1 palavra destacada, fonte monospace, pontos pulsantes no mapa e régua vertical com agulha vermelha. |
| **`vertex3d-login.html`** | `LoginScreen.tsx` | Split screen 50/50 com formulário enxuto à esquerda e vitrine escura dramática à direita com título em degradê, marca d'água `AH`, órbita elíptica e pedestal central. |
| **Overworld** (`https://www.motionin.design/gallery/overworld`) | `house-renderer.ts` e `pixel-animals.ts` | Estética 16-bit RPG aconchegante: tábuas de madeira, janelas panorâmicas com nuvens e raios de sol, tapete persa e tapete circular, fachada de pedra com porta e arbustos floridos, luminária/vela e tooltips RPG. |
| **Estilo Orca** | `public/agents/*.svg` | 8 ícones monocromáticos escultóricos em preto, branco e vermelho (Orca, Raposa, Coruja, Lobo, Gato, Corvo, Urso e Polvo). |
| **msitarzewski/agency-agents** (`https://github.com/msitarzewski/agency-agents`, MIT) | `/api/agency-agents` e `AgencyImportModal.tsx` | Catálogo ao vivo com 284 agentes especializados em Markdown (YAML frontmatter + prompt completo) importáveis com 1 clique. |

---

## 3. Modelos e Provedores de IA Configurados

Configurados em `src/lib/house-presets.ts` e executados via Vercel AI SDK 7 em `src/lib/ai-runner.ts`:

| Provedor | Modelo padrão | Modelos sugeridos | Observação |
| --- | --- | --- | --- |
| **Modo Demonstração (`simulation`)** | `agents-house-simulator-v1` | `agents-house-simulator-v1` | Funciona sem chave externa lendo arquivos reais do Armário. |
| **OpenAI (`openai`)** | `gpt-4.1-mini` | `gpt-4.1-mini`, `gpt-4.1`, `gpt-4o-mini`, `o4-mini` | BYOK salvo apenas no `localStorage`. |
| **Anthropic (`anthropic`)** | `claude-sonnet-4-5` | `claude-sonnet-4-5`, `claude-haiku-4-5`, `claude-opus-4-5` | BYOK salvo apenas no `localStorage`. |
| **Google Gemini (`google`)** | `gemini-2.5-flash` | `gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.0-flash` | BYOK salvo apenas no `localStorage`. |
| **OpenRouter (`openrouter`)** | `openai/gpt-4.1-mini` | `openai/gpt-4.1-mini`, `anthropic/claude-sonnet-4.5`, `google/gemini-2.5-flash`, `meta-llama/llama-3.3-70b-instruct` | Acesso multi-provedor com 1 chave. |
| **Compatível OpenAI (`openai-compatible`)** | `llama3.2` | `llama3.2`, `qwen2.5-coder`, `deepseek-r1` | Ollama, LM Studio, Azure ou endpoint próprio. |
| **OpenCode Local (`opencode-local`)** | `opencode-active-session` | `opencode-active-session` | Conecta em `http://127.0.0.1:4096` (restrito a loopback). |

### Geração de Imagens Google (Opcional)
- O script `scripts/generate-google-avatars.mjs` está pronto para usar `google/gemini-3.1-flash-image` via Vercel AI Gateway caso a conta Vercel possua créditos/cartão cadastrados (em testes anteriores retornou HTTP 403 por exigir cartão no AI Gateway).
