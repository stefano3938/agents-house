# Status do Projeto e Tarefas Faltantes até v1.0.0

**Versão atual:** `v0.2.0` (pré-1.0, em desenvolvimento ativo)  
**Critério para `v1.0.0`:** produto completo, estável e validado pelo autor para acesso aberto de usuários finais.

---

## Concluído até v0.2.0
- [x] Estrutura Next.js 16 + React 19 + TypeScript + Tailwind v4 + Motion AI (`motion@15.0.3`) + 12 skills locais.
- [x] Identidade visual arquitetônica em vermelho, branco e grafite (zero emojis, zero `lucide-react`, zero botões pill).
- [x] Nova logo PNG com fundo transparente (`public/brand-logo.png`), clicável em todas as telas para retornar à home.
- [x] Homepage sem scroll vertical inspirada no `halden-stories.html` com casa interativa ao vivo e régua animada de cômodos.
- [x] Tela de login split 50/50 inspirada no `vertex3d-login.html` com pedestal pixel art ao vivo (sem botão flutuante).
- [x] Casa 16-bit estilo Overworld + 8 agentes animais em pixel art com 5 poses animadas realizando tarefas reais.
- [x] Armário Drive local (`IndexedDB`) com pastas, notas Markdown, uploads e links Google Drive + Guarda-Roupa de skills.
- [x] Delegação individual e cadeia multi-agente + conexões BYOK (OpenAI, Anthropic, Gemini, OpenRouter, Compatível, OpenCode) + MCP.
- [x] Importador ao vivo de 284 perfis de `msitarzewski/agency-agents` + criação por upload/colagem de `.md` + campo único de instrução ampliado para `48.000` caracteres.
- [x] Remoção completa de textos/abas de governança, LGPD e PII.
- [x] Versionamento em `v0.2.0` no GitHub e deploy funcional na Vercel (`https://agents-house.vercel.app`).

---

## Tarefas Faltantes para Chegar à v1.0.0

### Experiência Interativa da Casa & Pixel Art
- [ ] **Revisão e refinamento dos sprites dos 8 animais:** validar com o usuário cada animal (`Orca`, `Raposa`, `Coruja`, `Lobo`, `Gato`, `Corvo`, `Urso`, `Polvo`) em todas as poses e adicionar animações extras (ex.: balão de pensamento durante execução real, interação ao clicar nos móveis com abertura direta ou micro-diálogo RPG estilo Overworld).
- [ ] **Movimentação/interação direta (opcional estilo Overworld):** avaliar suporte a clicar em um ponto do chão para mover o agente selecionado ou caminhar com teclado/WASD na casa.
- [ ] **Suporte visual para 6–8 agentes simultâneos:** garantir espaçamento confortável nas mesas, camas e fila do Armário quando a casa estiver cheia (8/8 agentes).

### Agentes, Contexto e Arquivos `.md`
- [ ] **Exportar agente para `.md`:** botão para baixar qualquer agente configurado da casa como arquivo `.md` com frontmatter YAML reutilizável.
- [ ] **Streaming em tempo real nas respostas de IA:** trocar `generateText` por `streamText` na aba **Delegar** para o usuário acompanhar a entrega sendo escrita ao vivo enquanto o animal digita na mesa.
- [ ] **Sincronização real com Google Drive (OAuth) ou importação de PDF/DOCX:** hoje o Armário lê arquivos de texto/Markdown/JSON/CSV e salva links do Google Drive; na v1.0 avaliar extração real de texto de PDFs e OAuth com Google Drive.

### Contas, Persistência e Produção Real (`v1.0.0`)
- [ ] **Autenticação real e persistência em nuvem (se desejado para v1.0):** avaliar banco de dados gerenciado (ex.: Neon Postgres + autenticação real via Clerk ou Better Auth) para usuários salvarem suas casas e acessarem de qualquer dispositivo, mantendo a opção de modo local/visitante.
- [ ] **Responsividade completa mobile/tablet:** testar e polir a home, o login split, o canvas da casa e o modal `agency-agents` em telas pequenas (`375px`, `768px`, `1024px`).
- [ ] **Testes E2E automatizados de navegador + monitoramento:** adicionar checagens contínuas em CI e configurar log drains / alertas na Vercel antes de cortar a tag `v1.0.0`.
- [ ] **Política de lançamento `v1.0.0`:** revisar `README.md`, atualizar `package.json` + `/api/health` + `/api/mcp` para `1.0.0` e publicar release oficial somente após aprovação final do autor.
