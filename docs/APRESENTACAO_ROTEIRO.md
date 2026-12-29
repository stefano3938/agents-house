# Ação 5 — Roteiro de Apresentação Técnica (Agents House)

## 1. Apresentação do Problema Identificado (Passo 12)
- **Contexto organizacional:** equipes que adotam IA de forma descentralizada sofrem com perda de contexto documental, ausência de visibilidade sobre tarefas delegadas, retrabalho de prompts e exposição involuntária de dados pessoais (LGPD).
- **Objetivo do projeto:** criar uma plataforma visual, intuitiva, acessível e governada para centralizar a delegação de trabalho a múltiplos agentes de IA sem necessidade de infraestrutura complexa de banco de dados na v1.

## 2. Demonstração da Solução Desenvolvida (Passo 13)
Roteiro sugerido (5 a 7 minutos):
1. **Tela Inicial / Login Local (30s):** mostrar a identidade visual inspirada no `NosytLabs/agent-office`, o aviso de privacidade zero-BD e o login organizacional.
2. **Assistente de Criação da Casa (1 min):** escolher a planta (*Casa Estúdio / Sobrado / Loft*), definir a quantidade e papéis dos agentes (1 a 8) e exibir a tela de conexão de APIs + MCP.
3. **Casa Interativa 2D (1m30s):** clicar no **Armário (Drive da Casa)** mostrando pastas, edição Markdown, upload IndexedDB e vínculo do Google Drive; clicar no **Guarda-Roupa** aplicando uma Skill/Traje; demonstrar o modo **Editar Móveis**, luzes da casa e interações (café, planta, gato Pipoca).
4. **Delegação e Cadeia Multi-Agente (1m30s):** selecionar documentos do Armário e delegar uma tarefa (ou cadeia Pesquisador → Redator → Auditor Ético), mostrando o agente andando até o Armário e depois até sua Mesa de Trabalho com o monitor ativo, e salvando a entrega final de volta no Armário.
5. **Governança, Ética (LGPD) e Integração MCP (1m30s):** digitar um CPF/e-mail no Simulador LGPD mostrando o mascaramento automático, exportar a trilha de auditoria em CSV e testar ao vivo o endpoint `/api/mcp` com os snippets para Antigravity, OpenCode e Codex CLI.

## 3. Resultados Obtidos e Oportunidades de Evolução (Passo 14)

### Resultados Alcançados na v1
- Aplicação full-stack Next.js 16 + TypeScript + Vercel AI SDK 7 publicada em produção na Vercel e código aberto no GitHub.
- 100% funcional sem banco de dados (IndexedDB + `localStorage` + rotas serverless stateless).
- Suite automatizada de testes (`node:test`) cobrindo servidor MCP stdio, rotas HTTP, detecção de PII/LGPD e build de produção sem erros.
- Acessibilidade WCAG 2.1 AA (contraste, teclado, foco dourado, ARIA, `prefers-reduced-motion`).

### Oportunidades de Evolução (Roadmap v2+)
1. **Persistência colaborativa em nuvem:** migração opcional do armazenamento local para banco de dados gerenciado (ex.: Neon Postgres + pgvector para busca semântica RAG sobre o Armário) e autenticação corporativa (SSO / Clerk / Better Auth).
2. **Sincronização bidirecional nativa com Google Drive OAuth:** leitura e gravação direta de pastas Google Workspace via Vercel Connect / OAuth 2.0.
3. **Execução durável de longa duração:** adoção de workflows duráveis (Vercel Workflow SDK) para delegações de pesquisa que durem vários minutos com retomada automática.
4. **Streaming em tempo real e telemetria colaborativa multi-usuário:** múltiplos membros da equipe observando os mesmos agentes na casa via WebSockets/SSE.