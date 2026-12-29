# Planejamento da Solução (Agents House)

## 1. Problema Identificado

Equipes que adotam ferramentas de Inteligência Artificial trabalham de maneira fragmentada: cada colaborador abre conversas isoladas, copia manualmente documentos dispersos em várias pastas e perde visibilidade sobre quais agentes estão executando quais entregas.

Esse cenário gera três dores operacionais:
1. **Perda de tempo na preparação de contexto**, repetindo instruções e colando documentos em múltiplos chats sem reutilização.
2. **Baixa visibilidade visual** sobre quais tarefas estão sendo executadas pelos agentes de IA e quais já foram entregues.
3. **Falta de integração web** entre provedores de IA em nuvem (OpenAI, Anthropic, Gemini, OpenRouter) e clientes MCP (Google Antigravity, OpenAI Codex e Cursor).

---

## 2. Proposta da Solução

O **Agents House** oferece uma **casa visual interativa 100% web** (inspirada em [NosytLabs/agent-office](https://github.com/NosytLabs/agent-office) e Overworld) onde o usuário organiza sua equipe de agentes de IA:

- **Página Inicial Interativa (sem scroll):** exibe ao vivo a casa com agentes pixel art trabalhando, seletor de cômodos, ícones de **Agentes** no estilo Orca e o botão **Iniciar**.
- **Autenticação Real (Better Auth) + Neon Postgres:** permite criar conta, salvar casa, equipe de 1 a 8 agentes e chaves de API criptografadas com AES-256-GCM na nuvem (além do acesso rápido em modo visitante).
- **Armário Drive e Guarda-Roupa:** persistência em nuvem (Neon Postgres) com pastas, editor Markdown/JSON, upload de arquivos, links do Google Drive e biblioteca reutilizável de personas, templates e skills.
- **Delegação visual e MCP Web:** os agentes caminham entre o **Armário**, suas **Mesas de Trabalho**, a **Sala de Estar** e o **Dormitório**, integrados a provedores BYOK e ao servidor MCP Streamable HTTP (`/api/mcp`).