// 100% Web MCP tool definitions for Agents House (backed by Neon Postgres).
// Served over Streamable HTTP JSON-RPC 2.0 at /api/mcp with per-house Bearer Token auth.

export const MCP_TOOLS = [
  {
    name: "list_house_agents",
    description:
      "Lista os agentes presentes na Agents House, seu status atual, animal e estatísticas.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "report_agent_status",
    description:
      "Atualiza o status e a ação atual de um agente da casa via MCP Web (Antigravity, Codex, Cursor ou outro cliente HTTP).",
    inputSchema: {
      type: "object",
      properties: {
        agentName: {
          type: "string",
          description: "Nome ou ID do agente na casa (ex.: Clara, Marina)",
        },
        status: {
          type: "string",
          enum: ["idle", "working", "reading_cabinet", "needs_input", "completed"],
        },
        action: {
          type: "string",
          description: "Resumo curto do que o agente está fazendo",
        },
      },
      required: ["agentName", "status", "action"],
      additionalProperties: false,
    },
  },
  {
    name: "read_cabinet_files",
    description:
      "Lê arquivos, notas e links armazenados no Armário (Drive da Casa) persistido no banco.",
    inputSchema: {
      type: "object",
      properties: {
        folder: { type: "string", description: "Filtro opcional por pasta" },
        query: { type: "string", description: "Busca opcional por nome ou conteúdo" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "save_to_cabinet",
    description:
      "Salva uma nota ou entrega Markdown/JSON no Armário (Drive da Casa) no banco de dados.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Nome do arquivo (ex.: Resumo_Sprint.md)" },
        folder: { type: "string", description: "Pasta de destino (ex.: Entregas, MCP, Processos)" },
        content: { type: "string", description: "Conteúdo textual ou Markdown" },
      },
      required: ["name", "content"],
      additionalProperties: false,
    },
  },
  {
    name: "delegate_house_task",
    description:
      "Registra uma tarefa delegada para um agente da casa e atualiza seu status ao vivo.",
    inputSchema: {
      type: "object",
      properties: {
        agentName: { type: "string", description: "Nome do agente destinatário" },
        title: { type: "string", description: "Título curto da tarefa" },
        prompt: { type: "string", description: "Instrução da tarefa" },
      },
      required: ["agentName", "title", "prompt"],
      additionalProperties: false,
    },
  },
] as const;
