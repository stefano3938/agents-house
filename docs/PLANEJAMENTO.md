# Planejamento da Solução — Agents House (v0.5.0)

## 1. Cenário Organizacional e Problema de Negócio

Para fundamentar a solução em uma necessidade operacional concreta e verificável, o projeto adota um **cenário demonstrativo simulado para validação acadêmica** baseado no **Departamento de Atendimento e Operações Internas** (dados pré-carregados em `src/lib/house-presets.ts`, explicitamente identificados como simulados e não originários de empresa real):

| Indicador Operacional (Cenário Simulado Q4) | Valor Atual (Linha de Base) | Meta Projetada |
| --- | --- | --- |
| Volume mensal de chamados internos | 480 chamados/mês | 480 chamados/mês (absorção sem aumento de equipe) |
| Tempo médio de resposta | 6,4 horas | **4,16 horas** (redução de 35%) |
| Gargalo 1 | Triagem manual repetitiva de solicitações | Classificação assistida por agente especialista |
| Gargalo 2 | Documentos de procedimento espalhados em várias pastas | Centralização no **Armário Drive** (Markdown, PDF, DOCX e links) |
| Gargalo 3 | Falta de padronização na revisão final | Templates no **Guarda-Roupa** e cadeia multi-agente |

### Problema identificado
Equipes que utilizam chats de IA isolados enfrentam retrabalho na preparação de contexto (copiando manuais e relatórios PDF/DOCX a cada janela), baixa visibilidade sobre quem executa cada entrega, respostas desatualizadas por falta de pesquisa ao vivo e ausência de padronização entre pesquisa, engenharia e redação.

---

## 2. Proposta da Solução

O **Agents House (v0.5.0)** é uma aplicação 100% web que organiza agentes especialistas de IA em uma **casa interativa em pixel art 2D** (inspirada em `NosytLabs/agent-office` e `Overworld`), conectada a banco relacional (**Neon Postgres + Drizzle ORM**), autenticação real (**Better Auth** com e-mail/senha e Google OAuth), **cofre criptografado AES-256-GCM**, **motor gratuito no backend via Groq** (`openai/gpt-oss-120b` com failover automático), **AI SDK 7 `ToolLoopAgent.stream()`** com **streaming SSE em tempo real** e ferramentas de pesquisa ao vivo, **extração real de PDF e DOCX** com **indexação inteligente por trechos relevantes (até 120.000 chars)**, **exportação/importação `.md`** e **servidor MCP Streamable HTTP**.

---

## 3. Requisitos Funcionais (Atualizados — v0.5.0)

| ID | Requisito Funcional | Estado Atual (v0.5.0) |
| --- | --- | --- |
| **RF01** | Página inicial interativa sem scroll vertical com demonstração viva da casa e navegação para login. | Implementado (`LandingScreen.tsx`) |
| **RF02** | Autenticação real (e-mail/senha e Google OAuth via Better Auth) persistida no Neon Postgres, mais modo visitante para avaliação rápida. | Implementado (`LoginScreen.tsx`, `src/lib/auth.ts`) |
| **RF03** | Montagem e gestão de 1 a 8 agentes especialistas com instruções de até 48.000 caracteres, importação via `agency-agents`/`.md` e **exportação para `.md` com frontmatter YAML**. | Implementado (`AgentsManagerPanel.tsx`, `AgencyImportModal.tsx`, `agent-markdown.ts`) |
| **RF04** | Armário Drive para pastas, notas Markdown/JSON, links do Google Drive e **upload com extração real de `.pdf` (`unpdf`), `.docx` (`mammoth`) e arquivos textuais** (até 10 MB / 120.000 chars), rejeitando binários não suportados. | Implementado (`CabinetWardrobeModal.tsx`, `/api/cabinet`, `/api/cabinet/extract`) |
| **RF05** | Guarda-Roupa de habilidades, personas e templates reutilizáveis aplicáveis aos agentes. | Implementado (`CabinetWardrobeModal.tsx`, `/api/wardrobe`) |
| **RF06** | Delegação individual e cadeia multi-agente sequencial com **streaming SSE ao vivo (`ToolLoopAgent.stream()`)**, preservação integral até 24.000 chars e **indexação inteligente BM25/TF-IDF** para documentos de até 120.000 chars, além de pesquisa ao vivo. | Implementado (`TaskDelegationPanel.tsx`, `ai-runner.ts`, `cabinet-context.ts`, `agent-tools.ts`) |
| **RF07** | Cofre criptografado (`AES-256-GCM`) para chaves BYOK (Gemini 4/Helium, GPT-6, Claude 5.6, OpenRouter, HTTPS compatível) + motor gratuito no backend (Groq) + catálogo ao vivo (`/api/models`). | Implementado (`IntegrationsPanel.tsx`, `/api/keys`, `/api/models`, `backend-llama.ts`) |
| **RF08** | Servidor MCP 100% web (JSON-RPC 2.0 Streamable HTTP) persistido no Neon Postgres com Bearer Token revogável por casa (`/api/mcp` e `/api/mcp/token`). | Implementado (`/api/mcp`, `/api/mcp/token`) |
| **RF09** | Salvaguardas de uso responsável de IA: transparência do provedor/documentos antes do envio, orientação de revisão humana, regras anti-alucinação, detecção de contradições e mascaramento de dados pessoais sensíveis nas respostas. | Implementado (`TaskDelegationPanel.tsx`, `ai-runner.ts`, `tests/agent-quality.test.mjs`) |

---

## 4. Requisitos Não Funcionais (Mensuráveis)

| ID | Categoria | Requisito | Critério de Validação |
| --- | --- | --- | --- |
| **RNF01** | Segurança | Chaves de API e tokens MCP armazenados cifrados em repouso com AES-256-GCM; nunca retornados em texto puro em listagens. | Verificado em `tests/api-e2e.test.mjs` (`PUT/GET /api/keys`). |
| **RNF02** | Segurança | Proteção SSRF bloqueando HTTP e endereços internos/privados em endpoints compatíveis e `fetch_public_url`. | Verificado com retorno HTTP 400 em `tests/api-e2e.test.mjs`. |
| **RNF03** | Desempenho | Carregamento inicial da Home abaixo de 2,5 s em desktop, extração PDF/DOCX abaixo de 1 s e primeiros tokens via streaming SSE abaixo de 2 s no motor Groq. | Medido via Chrome CDP, `tests/api-e2e.test.mjs` e `tests/agent-quality.test.mjs`. |
| **RNF04** | Acessibilidade | Navegação por teclado sem escape de foco em modais (`Tab`/`Shift+Tab` + `Escape`), `aria-pressed` em seletores, `aria-live="polite"` no streaming, `lang="pt-BR"`, skip link e `prefers-reduced-motion`. | Validado via Chrome CDP (`verify-academic-audit.mjs`). |
| **RNF05** | Confiabilidade | Persistência relacional em nuvem (Neon Postgres) com integridade referencial (`ON DELETE CASCADE`) e failover automático de modelos no backend Groq. | Validado em E2E e testes de qualidade 8/8. |
| **RNF06** | Compatibilidade | Layout responsivo sem estouro horizontal em Desktop (1440px), Laptop (1024px), Tablet (768px) e Mobile (375px). | Validado via Chrome CDP nas 4 resoluções. |
| **RNF07** | Observabilidade | Métricas estruturadas de execução, streaming, extração PDF/DOCX, banco, chaves e MCP via `@vercel/functions` (`metric()`) e healthcheck em `/api/health`. | Validado em produção (`0` erros nos logs Vercel). |

---

## 5. Planejamento de Atividades, Cronograma e Gestão de Riscos

| Etapa | Atividade | Entregável Principal | Dependências | Critério de Conclusão |
| --- | --- | --- | --- | --- |
| **Etapa 1** | Levantamento do problema, requisitos e design system | `PLANEJAMENTO.md`, tokens CSS vermelho/branco/grafite, `HouseIcons.tsx` | Escopo do desafio | Identidade visual fechada e requisitos documentados |
| **Etapa 2** | Protótipo interativo 2D e importação de agentes (`v0.2.0`) | Casa Overworld, 8 animais pixel art, Home sem scroll, Login split, importador `agency-agents` / `.md` | Etapa 1 | `next build` aprovado e inspeção visual sem erros |
| **Etapa 3** | Banco Neon Postgres, Auth, Cofre AES-256 e MCP Web (`v0.3.0`) | Schema Drizzle (10 tabelas), Better Auth + Google OAuth, `/api/keys`, `/api/mcp`, motor Groq, `/api/models` | Etapa 2 | `drizzle-kit push` aplicado e `api-e2e.test.mjs` 100% aprovado |
| **Etapa 4** | Pesquisa ao vivo (`ToolLoopAgent`), correções de QA e acessibilidade (`v0.3.1`) | `agent-tools.ts`, limites 24k harmonizados, focus-trap/Escape, correções de delegação, `agent-quality.test.mjs` (8/8) | Etapa 3 | 8/8 casos de qualidade aprovados + auditoria Chrome CDP limpa |
| **Etapa 5** | Streaming SSE, extração PDF/DOCX, indexação inteligente, exportação `.md` e 24 skills versionadas (`v0.5.0`) | `streamHouseAgent`, `/api/cabinet/extract`, `cabinet-context.ts`, `serializeAgentToMarkdown`, `.agents/skills/` (24 skills) | Etapa 4 | `typecheck`, `build` e 3 suítes de testes (`api-e2e`, `v040-features`, `agent-quality`) 100% verdes |
| **Etapa 6** | Casa cheia (8 agentes), clique-para-mover, revisão de repasse/custos e blindagem de segurança (0.5.0) | house-layout.ts, chain-review.ts, ExecutionSummary.tsx, un-safety.ts, public-fetch.ts, migração upgrade-v050.sql, 13 testes | Etapa 5 | 13/13 testes aprovados + 8 agentes sem sobreposição + migração aplicada no Neon |
| **Etapa 7** | Deploy em produção, documentação PDF final e roteiro de apresentação | `https://agents-house.vercel.app`, `docs/stefano_morosini_desafiosprint08.pdf`, `APRESENTACAO_ROTEIRO.md` | Etapa 5 | Produção respondendo HTTP 200 sem erros nos logs e PDF validado |

### Riscos Identificados e Mitigações
- **Alucinação ou desatualização de modelos de IA:** mitigado com `ToolLoopAgent` + ferramentas ao vivo (`search_live_ai_models`, `search_live_web`), injeção da data atual e regras anti-alucinação validadas em `CT-03`, `CT-04` e `CT-08`.
- **Limites de taxa (OTPM/TPM) na camada gratuita Groq:** mitigado com failover automático entre `openai/gpt-oss-120b`, `openai/gpt-oss-20b` e `qwen/qwen3.8-27b`, além de rate limit de 25 req/h por casa/IP.
- **Exposição acidental de chaves de API ou tokens:** mitigado com criptografia `AES-256-GCM` no servidor, dicas mascaradas na interface e remoção de instruções que revelam tokens em apresentações.
- **Truncamento silencioso ou PDFs/DOCX inacessíveis:** mitigado com extração real no servidor (`/api/cabinet/extract`), preservação integral até 24.000 caracteres e indexação inteligente BM25/TF-IDF + busca por chunks até 120.000 caracteres (`tests/v040-features.test.mjs`).