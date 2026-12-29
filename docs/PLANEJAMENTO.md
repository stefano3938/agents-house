# Planejamento da Solução — Agents House (v0.3.1)

## 1. Cenário Organizacional e Problema de Negócio

Para fundamentar a solução em uma necessidade operacional concreta e verificável, o projeto adota um **cenário demonstrativo simulado para validação acadêmica** baseado no **Departamento de Atendimento e Operações Internas** (dados pré-carregados em `src/lib/house-presets.ts`, explicitamente identificados como simulados e não originários de empresa real):

| Indicador Operacional (Cenário Simulado Q4) | Valor Atual (Linha de Base) | Meta Projetada |
| --- | --- | --- |
| Volume mensal de chamados internos | 480 chamados/mês | 480 chamados/mês (absorção sem aumento de equipe) |
| Tempo médio de resposta | 6,4 horas | **4,16 horas** (redução de 35%) |
| Gargalo 1 | Triagem manual repetitiva de solicitações | Classificação assistida por agente especialista |
| Gargalo 2 | Documentos de procedimento espalhados em várias pastas | Centralização no **Armário Drive** reutilizável |
| Gargalo 3 | Falta de padronização na revisão final | Templates no **Guarda-Roupa** e cadeia multi-agente |

### Problema identificado
Equipes que usam chats de IA isolados enfrentam retrabalho na preparação de contexto (colando manuais a cada nova janela), baixa visibilidade sobre quem está executando qual entrega, ausência de padronização entre pesquisa, engenharia e redação, e dificuldade de integrar provedores em nuvem e clientes externos (MCP).

---

## 2. Proposta da Solução

O **Agents House (v0.3.1)** é uma aplicação 100% web que organiza agentes especialistas de IA em uma **casa interativa em pixel art 2D** (inspirada em `NosytLabs/agent-office` e `Overworld`), conectada a banco de dados relacional (**Neon Postgres + Drizzle ORM**), autenticação real (**Better Auth** com e-mail/senha e Google OAuth), **cofre criptografado AES-256-GCM** para chaves de API, **motor gratuito no backend via Groq** (`openai/gpt-oss-120b` com failover automático), **AI SDK 7 `ToolLoopAgent`** com ferramentas de pesquisa ao vivo e **servidor MCP Streamable HTTP**.

---

## 3. Requisitos Funcionais (Atualizados — v0.3.1)

| ID | Requisito Funcional | Estado Atual (v0.3.1) |
| --- | --- | --- |
| **RF01** | Página inicial interativa sem scroll vertical com demonstração viva da casa e navegação para login. | Implementado (`LandingScreen.tsx`) |
| **RF02** | Autenticação real (e-mail/senha e Google OAuth via Better Auth) persistida no Neon Postgres, mais modo visitante para avaliação rápida. | Implementado (`LoginScreen.tsx`, `src/lib/auth.ts`) |
| **RF03** | Montagem e gestão de 1 a 8 agentes especialistas com instruções de até 48.000 caracteres e importação via `agency-agents` ou arquivos `.md`. | Implementado (`HouseSetupWizard.tsx`, `AgentsManagerPanel.tsx`, `AgencyImportModal.tsx`) |
| **RF04** | Armário Drive para organizar pastas, notas Markdown/JSON, links do Google Drive e upload de arquivos de texto (até 24.000 caracteres por arquivo, com rejeição explícita de binários não suportados). | Implementado (`CabinetWardrobeModal.tsx`, `/api/cabinet`) |
| **RF05** | Guarda-Roupa de habilidades, personas e templates reutilizáveis aplicáveis aos agentes. | Implementado (`CabinetWardrobeModal.tsx`, `/api/wardrobe`) |
| **RF06** | Delegação individual e cadeia multi-agente sequencial com preservação de contexto (24.000 chars/doc e 12.000 chars entre etapas), registro de tokens/latência e ferramentas de pesquisa ao vivo (`ToolLoopAgent`). | Implementado (`TaskDelegationPanel.tsx`, `ai-runner.ts`, `agent-tools.ts`) |
| **RF07** | Cofre criptografado (`AES-256-GCM`) para chaves BYOK (Gemini 4/Helium, GPT-6, Claude 5.6, OpenRouter, HTTPS compatível) + motor gratuito no backend (Groq) + catálogo ao vivo (`/api/models`). | Implementado (`IntegrationsPanel.tsx`, `/api/keys`, `/api/models`, `backend-llama.ts`) |
| **RF08** | Servidor MCP 100% web (JSON-RPC 2.0 Streamable HTTP) persistido no Neon Postgres com Bearer Token revogável por casa (`/api/mcp` e `/api/mcp/token`). | Implementado (`/api/mcp`, `/api/mcp/token`) |
| **RF09** | Salvaguardas de uso responsável de IA: transparência do provedor/documentos antes do envio, orientação de revisão humana, regras anti-alucinação, detecção de contradições e mascaramento de dados pessoais sensíveis nas respostas. | Implementado (`TaskDelegationPanel.tsx`, `ai-runner.ts`, `tests/agent-quality.test.mjs`) |

---

## 4. Requisitos Não Funcionais (Mensuráveis)

| ID | Categoria | Requisito | Critério de Validação |
| --- | --- | --- | --- |
| **RNF01** | Segurança | Chaves de API e tokens MCP armazenados cifrados em repouso com AES-256-GCM; nunca retornados em texto puro em listagens. | Verificado em `tests/api-e2e.test.mjs` (`PUT/GET /api/keys`). |
| **RNF02** | Segurança | Proteção SSRF bloqueando HTTP e endereços internos/privados em endpoints compatíveis e `fetch_public_url`. | Verificado com retorno HTTP 400 em `tests/api-e2e.test.mjs`. |
| **RNF03** | Desempenho | Carregamento inicial da Home abaixo de 2,5 s em desktop e resposta de IA em backend Groq abaixo de 5 s em tarefas diretas. | Medido via Chrome CDP e `qa-results-v031.json`. |
| **RNF04** | Acessibilidade | Navegação por teclado sem escape de foco em modais (`Tab`/`Shift+Tab` + `Escape`), `aria-pressed` em seletores, `lang="pt-BR"`, link "Pular para conteúdo principal" e suporte a `prefers-reduced-motion`. | Validado via Chrome CDP (`verify-academic-audit.mjs`). |
| **RNF05** | Confiabilidade | Persistência relacional em nuvem (Neon Postgres) com integridade referencial (`ON DELETE CASCADE`) e failover automático de modelos no backend Groq em caso de limite de taxa. | Validado em E2E e testes de qualidade 8/8. |
| **RNF06** | Compatibilidade | Layout responsivo sem estouro horizontal em Desktop (1440px), Laptop (1024px), Tablet (768px) e Mobile (375px). | Validado via Chrome CDP nas 4 resoluções. |
| **RNF07** | Observabilidade | Métricas estruturadas de execução, latência, banco, chaves e MCP via `@vercel/functions` (`metric()`) e healthcheck em `/api/health`. | Validado em produção (`0` erros nos logs Vercel). |

---

## 5. Planejamento de Atividades, Cronograma e Gestão de Riscos

| Etapa | Atividade | Entregável Principal | Dependências | Critério de Conclusão |
| --- | --- | --- | --- | --- |
| **Etapa 1** | Levantamento do problema, requisitos e design system | `PLANEJAMENTO.md`, tokens CSS vermelho/branco/grafite, `HouseIcons.tsx` | Escopo do desafio | Identidade visual fechada e requisitos documentados |
| **Etapa 2** | Protótipo interativo 2D e importação de agentes (`v0.2.0`) | Casa Overworld, 8 animais pixel art, Home sem scroll, Login split, importador `agency-agents` / `.md` | Etapa 1 | `next build` aprovado e inspeção visual sem erros |
| **Etapa 3** | Banco Neon Postgres, Auth, Cofre AES-256 e MCP Web (`v0.3.0`) | Schema Drizzle (10 tabelas), Better Auth + Google OAuth, `/api/keys`, `/api/mcp`, motor Groq, `/api/models` | Etapa 2 | `drizzle-kit push` aplicado e `api-e2e.test.mjs` 100% aprovado |
| **Etapa 4** | Pesquisa ao vivo (`ToolLoopAgent`), correções de QA e acessibilidade (`v0.3.1`) | `agent-tools.ts`, limites 24k harmonizados, focus-trap/Escape, correções de delegação, `agent-quality.test.mjs` (8/8) | Etapa 3 | 8/8 casos de qualidade aprovados + auditoria Chrome CDP limpa |
| **Etapa 5** | Deploy em produção, documentação PDF e roteiro final | `https://agents-house.vercel.app`, `docs/stefano_morosini_desafiosprint08.pdf`, `APRESENTACAO_ROTEIRO.md` | Etapa 4 | Produção respondendo HTTP 200 sem erros nos logs e PDF validado |

### Riscos Identificados e Mitigações
- **Alucinação ou desatualização de modelos de IA:** mitigado com `ToolLoopAgent` + ferramentas ao vivo (`search_live_ai_models`, `search_live_web`), injeção da data atual e regras anti-alucinação validadas em `CT-03`, `CT-04` e `CT-08`.
- **Limites de taxa (OTPM/TPM) na camada gratuita Groq:** mitigado com failover automático entre `openai/gpt-oss-120b`, `openai/gpt-oss-20b` e `qwen/qwen3.8-27b`, além de rate limit de 25 req/h por casa/IP.
- **Exposição acidental de chaves de API ou tokens:** mitigado com criptografia `AES-256-GCM` no servidor, dicas mascaradas na interface e remoção de instruções que revelam tokens em apresentações.
- **Truncamento silencioso de documentos extensos:** mitigado harmonizando o limite em 24.000 caracteres entre upload, API e contexto do modelo (validado em `CT-05`).