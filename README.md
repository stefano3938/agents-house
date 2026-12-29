# Agents House (v0.5.0 — em desenvolvimento)

**Aplicação web interativa em pixel art para criar, visualizar e delegar tarefas para agentes de IA dentro de uma casa — com streaming SSE em tempo real (`ToolLoopAgent.stream()`), extração real de PDF e DOCX no Armário Drive, indexação inteligente para documentos extensos (até 120.000 caracteres), exportação/importação de agentes em `.md`, banco Neon Postgres, Better Auth (e-mail/senha + Google OAuth), cofre AES-256-GCM e servidor MCP Web.**

- **Repositório (GitHub):** [https://github.com/stefano3938/agents-house](https://github.com/stefano3938/agents-house)
- **Produção (Vercel):** [https://agents-house.vercel.app](https://agents-house.vercel.app)
- **Documentação acadêmica da v0.4.0 (PDF):** [docs/stefano_morosini_desafiosprint08.pdf](docs/stefano_morosini_desafiosprint08.pdf)
- **Inspiração base:** [NosytLabs/agent-office](https://github.com/NosytLabs/agent-office) (MIT) · [Overworld](https://www.motionin.design/gallery/overworld) · [agency-agents](https://github.com/msitarzewski/agency-agents) (MIT)
- **Stack atual (v0.5.0 · 100% Web):** Next.js 16 (App Router) + React 19 + Neon Postgres (`@neondatabase/serverless`) + Drizzle ORM + Better Auth + Vercel AI SDK 7 (`ToolLoopAgent`) + `unpdf` + `mammoth` + Motion AI

---

## Novidades da v0.5.0

- **Casa para oito agentes.** As camas ficaram menores, com quatro ou oito lugares conforme a equipe. Selecione um agente livre, clique no chão para movê-lo e use **Voltar à cama** para retornar. Os móveis respondem ao clique e os balões acompanham as ferramentas durante a execução.
- **Verificação entre etapas.** Em **Delegar → Cadeia Multi-Agente**, abra **Verificação entre etapas**. Defina um mínimo de caracteres e até dez termos separados por ponto e vírgula, como `480; 4,16`. A cadeia para se uma entrega intermediária falhar na verificação ou ultrapassar 12.000 caracteres. O briefing e o resultado ficam disponíveis para revisão.
- **Consumo por agente.** O histórico mostra tokens, a estimativa em dólares de cada etapa e o subtotal. O cálculo usa tarifas públicas por token quando disponíveis. Consulte [a documentação de operação](project-context/ARQUITETURA_E_OPERACAO.md) para as limitações.
- **Banco existente.** Antes de iniciar a v0.5.0, aplique [a migração SQL](scripts/upgrade-v050.sql) uma vez por banco. Ela adiciona a coluna opcional de detalhes de execução. Bancos novos recebem a coluna pelo schema Drizzle.

## Novidades da v0.4.0

1. **Streaming SSE em Tempo Real na Delegação:** respostas exibidas ao vivo token por token (`ToolLoopAgent.stream()` + `streamText`) com indicador de ferramentas em execução sincronizado com o agente em pixel art na casa.
2. **Upload e Extração Real de `.pdf` e `.docx` no Armário Drive (`POST /api/cabinet/extract`):** leitura real no servidor via `unpdf` (PDF) e `mammoth` (DOCX) até 10 MB / `120.000` caracteres, com rejeição explícita de binários não suportados.
3. **Indexação Inteligente para Documentos Extensos (`src/lib/cabinet-context.ts`):** documentos até `24.000` caracteres entram 100% integrais no prompt; arquivos maiores (até `120.000` chars) passam por seleção automática BM25/TF-IDF dos trechos mais relevantes + busca por chunks na ferramenta `search_house_cabinet`.
4. **Exportação de Agentes para `.md`:** qualquer agente da casa pode ser baixado em Markdown com frontmatter YAML compatível com o importador `agency-agents`.
5. **24 Skills Versionadas no Repositório (`.agents/skills/`):** todas as skills de Design, Motion AI, Vercel AI SDK, Neon/Storage, Auth, Custom Metrics, Deploy, Verification e GitHub salvas dentro do projeto.

---

## Como Executar Localmente e Validar

1. Copie `.env.example` para `.env.local` (ou rode `vercel env pull .env.local`) e configure `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APP_ENCRYPTION_KEY`, `GROQ_API_KEY`, `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`.
2. Execute:

```bash
npm install
npm run db:push     # Aplica o schema Drizzle no Neon Postgres
npm run dev         # http://localhost:3000
npm run typecheck   # TypeScript estrito
npm run build       # Build de produção Next.js 16
npm test            # Suítes automatizadas: E2E (Neon, Auth, SSE, PDF/DOCX, MCP), unitários v0.4.0 e v0.5.0, QA real Groq
```

---

## Memória do Projeto, Skills e Roadmap (Versionados)

- [Guia para Agentes (`AGENTS.md`)](AGENTS.md)
- [Preferências e Instruções do Usuário](project-context/PREFERENCIAS_E_INSTRUCOES.md)
- [Skills (24 versionadas), Modelos e Referências](project-context/SKILLS_E_MODELOS.md)
- [Arquitetura e Operação](project-context/ARQUITETURA_E_OPERACAO.md)
- [Tarefas Faltantes até v1.0.0](project-context/TAREFAS_E_ROADMAP.md)
- [Planejamento da Solução](docs/PLANEJAMENTO.md)
- [Roteiro de Apresentação](docs/APRESENTACAO_ROTEIRO.md)
- [Guia de Integrações APIs e MCP Web](docs/INTEGRACOES_MCP.md)
- 24 Skills versionadas em `.agents/skills/*/SKILL.md`