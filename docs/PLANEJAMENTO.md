# Ação 1 — Planejamento da Solução (Agents House)

## 1. Problema de Negócio Identificado (Passo 1)

Organizações de pequeno e médio porte — bem como equipes multidisciplinares de operações, atendimento e tecnologia — adotam ferramentas de Inteligência Artificial de maneira fragmentada: cada colaborador abre conversas isoladas, copia manualmente procedimentos dispersos em pastas diferentes e perde o histórico de decisões, revisões e critérios éticos aplicados.

Esse cenário gera quatro dores operacionais mensuráveis:
1. **Perda de tempo na triagem e preparação de contexto**, repetindo instruções e colando documentos em múltiplos chats sem reutilização.
2. **Baixa visibilidade gerencial** sobre quais atividades estão sendo delegadas a agentes de IA, quais dependem de validação humana e quais já foram concluídas.
3. **Risco de privacidade e governança (LGPD)** pelo envio acidental de dados pessoais (CPF, e-mail, telefone) ou chaves de API para modelos externos sem filtro preventivo nem trilha de auditoria.
4. **Falta de interoperabilidade** entre agentes web (OpenAI, Anthropic, Gemini) e agentes locais de engenharia (OpenCode, Codex CLI e Google Antigravity).

---

## 2. Proposta da Solução (Passo 3)

O **Agents House** resolve esse problema oferecendo uma **casa visual interativa em 2D** (inspirada no projeto open-source [NosytLabs/agent-office](https://github.com/NosytLabs/agent-office), licença MIT) onde a equipe projeta seu próprio espaço de trabalho digital:

- **Login local e Assistente de Montagem:** o usuário acessa com seu perfil organizacional, escolhe a planta da casa (*Casa Estúdio*, *Sobrado Completo* ou *Loft Colaborativo*), define quantos (1 a 8) e quais agentes especialistas compõem o time e conecta sua API de IA preferida.
- **Visualização espacial e delegação clara:** cada agente caminha entre o **Armário (Drive da Casa)** (para ler documentos), sua **Mesa de Trabalho** (ao executar tarefas), a **Sala de Estar** (com halo dourado quando aguarda aprovação humana — *Human-in-the-Loop*) e sua **Cama** (ao descansar ocioso).
- **Armário (Drive da Casa) e Guarda-Roupa:** armazenamento local sem banco de dados na v1 (`IndexedDB` + `localStorage`) com pastas, editor Markdown/JSON, upload de arquivos reais, vínculos do Google Drive e biblioteca reutilizável de personas, skills e trajes.
- **Governança, Ética e Interoperabilidade MCP:** detector automático de PII/LGPD com anonimização pré-envio, trilha de auditoria exportável (CSV/JSON), integração local com `opencode serve` e servidor **Model Context Protocol (MCP)** (`/api/mcp` + `mcp-server/index.mjs`) compatível com **Antigravity, OpenCode e Codex CLI**.

---

## 3. Requisitos Funcionais (RF) e Não Funcionais (RNF) (Passo 2)

### Requisitos Funcionais
| Código | Requisito | Critério de Verificação |
| --- | --- | --- |
| **RF01** | Tela inicial de Login local (sem BD na v1) com opção de demonstração rápida | Usuário informa nome/organização e avança para montagem ou casa demo |
| **RF02** | Assistente de criação da casa (planta, acabamento, quantidade e papéis de 1 a 8 agentes) | Casa renderizada com cômodos, móveis e agentes escolhidos |
| **RF03** | Mapa 2D interativo com mesas, camas, salas, guarda-roupa, armário e objetos clicáveis | Agentes se movem conforme o estado real e móveis respondem a cliques |
| **RF04** | Editor de móveis da casa (adicionar e remover mesas, camas, plantas, armários, etc.) | Alterações persistem em `localStorage` |
| **RF05** | Armário (Drive da Casa) com pastas, notas, upload de arquivos e links do Google Drive | Arquivos salvos em `IndexedDB` e selecionáveis como contexto nas tarefas |
| **RF06** | Guarda-Roupa com personas, templates de prompt, skills e trajes aplicáveis | Aplicação com 1 clique atualiza instruções ou aparência do agente |
| **RF07** | Delegação de tarefas para 1 agente ou cadeia multi-agente sequencial | Agente consulta o Armário, trabalha na mesa e entrega resultado estruturado |
| **RF08** | Conexão BYOK de APIs de IA (OpenAI, Anthropic, Gemini, OpenRouter, Compatível) + Simulação | Rota `/api/agents/run` e `/api/connections/test` validadas |
| **RF09** | Integração com OpenCode local (`opencode serve`) e servidor MCP (`/api/mcp` + stdio) | Antigravity, OpenCode e Codex podem listar ferramentas, reportar status e salvar no Armário |
| **RF10** | Guardrails de Governança e Ética (detector PII/LGPD, Human-in-the-Loop, auditoria CSV/JSON) | CPF/e-mail/chaves detectados e anonimizados antes de chamadas externas |

### Requisitos Não Funcionais
| Código | Categoria | Especificação |
| --- | --- | --- |
| **RNF01** | Arquitetura Zero-DB (v1) | Nenhum banco de dados remoto na v1; persistência local no navegador (`localStorage` + `IndexedDB`) e APIs stateless |
| **RNF02** | Segurança | Chaves de API nunca armazenadas em servidor nem registradas em logs; cabeçalhos `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` e validação loopback no OpenCode |
| **RNF03** | Privacidade (LGPD) | Detecção automática de CPF, CNPJ, e-mail, telefone, cartão e chaves de API com anonimização opcional antes do envio |
| **RNF04** | Acessibilidade (WCAG 2.1 AA) | Link "Pular para conteúdo", contraste ≥ 4.5:1, foco visível (`3px solid #a16c24`), rótulos ARIA, regiões `aria-live="polite"`, suporte a `prefers-reduced-motion` e pausa manual de animações |
| **RNF05** | Honestidade e Transparência | Selo de origem IA, Modo Simulação claramente identificado e métricas ausentes exibidas como "Não reportado" |
| **RNF06** | Desempenho e Implantação | Build otimizado Next.js App Router, Canvas HiDPI responsivo e deploy contínuo na Vercel com métricas `@vercel/functions` |

---

## 4. Planejamento das Atividades

| Etapa | Atividade | Entregável |
| --- | --- | --- |
| **Etapa 1** | Pesquisa do repositório base (`NosytLabs/agent-office`), definição do problema e RF/RNF | `docs/PLANEJAMENTO.md` |
| **Etapa 2** | Arquitetura Next.js + Vercel AI SDK 7 + Zero-DB Storage + MCP JSON-RPC 2.0 | `docs/ARQUITETURA.md`, `src/lib/*`, `src/app/api/*` |
| **Etapa 3** | Interface editorial acessível, Canvas 2D interativo, Armário Drive, Guarda-Roupa e Governança | `src/components/*` |
| **Etapa 4** | Testes automatizados (MCP stdio + endpoints HTTP + TypeScript + build) | `tests/*` |
| **Etapa 5** | Publicação no GitHub (`stefano3938/agents-house`) e deploy em produção na Vercel | URLs públicas verificadas |
| **Etapa 6** | Evidências visuais, documentação técnica em PDF e roteiro de apresentação | `docs/*` e PDF final |
