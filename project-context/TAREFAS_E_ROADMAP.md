# Status do Projeto e Tarefas Faltantes até v1.0.0

**Versão atual:** `v0.5.0` (pré-1.0, em desenvolvimento ativo)  
**Critério para `v1.0.0`:** produto completo, estável e validado pelo autor para acesso aberto de usuários finais.

---

## Concluído até v0.4.0
- [x] Estrutura Next.js 16 + React 19 + TypeScript + Tailwind v4 + Motion AI (`motion@15.0.3`) + **24 skills versionadas** em `.agents/skills/`.
- [x] Identidade visual arquitetônica em vermelho, branco e grafite (zero emojis, zero `lucide-react`, zero botões pill).
- [x] Logo PNG com fundo transparente (`public/brand-logo.png`), clicável em todas as telas para retornar à home.
- [x] Homepage sem scroll vertical (`halden-stories.html`) + Login split 50/50 (`vertex3d-login.html`) com Better Auth (e-mail/senha + **Google OAuth** ativo) e modo visitante.
- [x] Casa 16-bit estilo Overworld + 8 agentes animais em pixel art reagindo ao vivo às ferramentas e ao streaming.
- [x] **Neon Postgres + Drizzle ORM** (10 tabelas) + **Cofre AES-256-GCM** + **Catálogo Atual (`/api/models`)** + **Motor Groq gratuito (`backend-llama`)** com failover automático.
- [x] **Servidor MCP 100% Web persistente (`/api/mcp`)** com Bearer Token revogável (`/api/mcp/token`), sem `opencode-local` e com proteção SSRF.
- [x] **Importador ao vivo `msitarzewski/agency-agents`** (284 perfis), criação por `.md`, campo único de `48.000` chars e **exportação de qualquer agente para `.md` com frontmatter YAML** (`v0.4.0`).
- [x] **Streaming SSE em tempo real (`ToolLoopAgent.stream()`)** na delegação com acompanhamento ao vivo de texto e ferramentas no painel e no canvas (`v0.4.0`).
- [x] **Upload e extração real de `.pdf` e `.docx` no Armário Drive (`POST /api/cabinet/extract`)** via `unpdf` e `mammoth` (até 10 MB / `120.000` chars) com rejeição explícita de binários não suportados (`v0.4.0`).
- [x] **Indexação inteligente por trechos relevantes (`src/lib/cabinet-context.ts`)**: preservação integral até `24.000` chars e seleção BM25/TF-IDF + busca por chunks até `120.000` chars (`v0.4.0`).
- [x] **Acessibilidade de modais** (focus-trap `Tab`/`Shift+Tab`, `Escape`, `aria-pressed`, `aria-live="polite"`) e 3 suítes de testes automatizados (E2E + Unitários v0.4.0 + 8/8 QA Real Groq).

---

## Fase 2 — v0.5.0 · Casa interativa e cadeias de agentes

- [x] Revisar os oito animais nas cinco poses e mostrar a atividade ao vivo em balões. Os móveis têm diálogos próprios.
- [x] Acomodar até oito agentes com camas menores e mesas individuais. Um clique no chão move o agente livre selecionado. Uma tarefa assume a prioridade.
- [x] Conferir a extensão e os termos obrigatórios de cada entrega intermediária. Exibir consumo e custo estimado por etapa, com subtotal da cadeia. Persistir os resultados no histórico.
- A verificação é textual. A avaliação semântica por um modelo revisor e a execução paralela de tarefas ficam fora desta versão.

## Tarefas pendentes até a v1.0.0

### Fase 3 — `v0.6.0`: Experiência Mobile, Armazenamento Avançado & CI/CD
- [ ] **Responsividade mobile/tablet aprofundada:** refinar layout do canvas, modais (`Armário Drive` e `agency-agents`) e login split em `375px`, `768px` e `1024px`.
- [ ] **Vercel Blob / OAuth Google Drive / pgvector opcional:** persistência de binários originais no Vercel Blob, importação autenticada do Google Drive e busca vetorial `pgvector` para bases extensas.
- [ ] **CI automatizado no GitHub Actions + Playwright:** rodar `typecheck`, `build`, testes automatizados e auditoria de teclado/navegador em todo push/PR.
- [ ] **Segurança para público aberto:** rate limiting distribuído persistente (Vercel Firewall / Redis / Neon), proteção anti-bot (BotID) nas rotas públicas e gestão de conta (recuperação de senha e exclusão de conta/dados).

### Fase 4 — `v1.0.0`: Release Oficial de Produção
- [ ] **Auditoria final e lançamento `v1.0.0`:** checklist Lighthouse (Performance + Acessibilidade), revisão de domínio/termos e publicação da tag `v1.0.0` somente após aprovação final do autor.