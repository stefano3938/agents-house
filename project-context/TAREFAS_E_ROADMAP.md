# Status do Projeto e Tarefas Faltantes até v1.0.0

**Versão atual:** `v0.3.1` (pré-1.0, em desenvolvimento ativo)  
**Critério para `v1.0.0`:** produto completo, estável e validado pelo autor para acesso aberto de usuários finais.

---

## Concluído até v0.3.1
- [x] Estrutura Next.js 16 + React 19 + TypeScript + Tailwind v4 + Motion AI (`motion@15.0.3`) + 12 skills locais.
- [x] Identidade visual arquitetônica em vermelho, branco e grafite (zero emojis, zero `lucide-react`, zero botões pill).
- [x] Logo PNG com fundo transparente (`public/brand-logo.png`), clicável em todas as telas para retornar à home.
- [x] Homepage sem scroll vertical inspirada no `halden-stories.html` com casa interativa ao vivo e régua animada de cômodos.
- [x] Tela de login split 50/50 inspirada no `vertex3d-login.html` com pedestal pixel art ao vivo (sem botão flutuante) e abas **Entrar** / **Criar conta** (Better Auth) + acesso rápido visitante.
- [x] Casa 16-bit estilo Overworld + 8 agentes animais em pixel art com 5 poses animadas realizando tarefas reais.
- [x] **Banco de dados Neon Postgres + Drizzle ORM** (`user`, `session`, `account`, `verification`, `houses`, `house_agents`, `provider_keys`, `cabinet_files`, `wardrobe_items`, `task_runs`).
- [x] **Cofre criptografado de chaves de API (`AES-256-GCM`) + Catálogo Atual (`/api/models`) + Llama no Backend (`backend-llama`):** modelos atualizados ao vivo (Gemini 4 / Helium / 3.8 Flash, GPT-6.3 Astra / 6.2 Sol, Claude 5.6, OpenRouter + `:free`) e motor Meta Llama no backend grátis para usuários (`GROQ_API_KEY` / Cloudflare AI / HF / Deep Infra / Ollama).
- [x] **Servidor MCP 100% Web persistente (`/api/mcp`)** com Bearer Token revogável por casa (`/api/mcp/token`), pronto para Antigravity, Codex e Cursor, com sincronização automática no canvas.
- [x] **Remoção do `opencode-local` e ponte stdio local**: produto 100% web com proteção SSRF HTTPS-only.
- [x] Importador ao vivo de 284 perfis de `msitarzewski/agency-agents` + criação por upload/colagem de `.md` + campo único de instrução ampliado para `48.000` caracteres.
- [x] Remoção completa de textos/abas de governança, LGPD e PII.

---

## Tarefas Faltantes para Chegar à v1.0.0

### Experiência Interativa da Casa & Pixel Art
- [ ] **Revisão e refinamento dos sprites dos 8 animais:** validar cada animal (`Orca`, `Raposa`, `Coruja`, `Lobo`, `Gato`, `Corvo`, `Urso`, `Polvo`) em todas as poses e adicionar balão de pensamento durante execução real e micro-diálogos RPG ao clicar nos móveis.
- [ ] **Movimentação direta (opcional estilo Overworld):** avaliar suporte a clicar em um ponto do chão para mover o agente selecionado ou caminhar com teclado/WASD na casa.
- [ ] **Suporte visual para 6–8 agentes simultâneos:** garantir espaçamento confortável nas mesas, camas e fila do Armário com a casa cheia (8/8).

### Agentes, Contexto e Streaming
- [ ] **Streaming em tempo real nas respostas de IA:** trocar `generateText` por `streamText` na aba **Delegar** para acompanhar a resposta ao vivo enquanto o animal digita na mesa.
- [ ] **Exportar agente para `.md`:** botão para baixar qualquer agente configurado como arquivo `.md` com frontmatter YAML reutilizável.
- [ ] **Upload de arquivos grandes / PDF / OAuth Google Drive:** integrar Vercel Blob + extração de texto de PDF/DOCX ou OAuth do Google Drive no Armário Drive.

### Polimento, Segurança e Lançamento (`v1.0.0`)
- [x] **Login com Google (OAuth via Better Auth):** botão "Continuar com Google" integrado ao banco Neon Postgres (`GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET`), além de e-mail/senha e modo visitante.
- [ ] **Responsividade completa mobile/tablet:** testar e polir home, login split, canvas e modal `agency-agents` em `375px`, `768px` e `1024px`.
- [ ] **CI automatizado e política de lançamento `v1.0.0`:** adicionar GitHub Actions + revisão final e publicar release `v1.0.0` somente após aprovação final do autor.
