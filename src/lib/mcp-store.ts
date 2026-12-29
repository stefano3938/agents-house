// In-memory MCP registry (v1 zero-database architecture).
// Allows Antigravity, OpenCode, and Codex CLI to inspect and update
// live agent presence, tasks, and shared cabinet notes over Streamable HTTP MCP.

export interface McpAgentPresence {
  id: string;
  name: string;
  runtime: string;
  status: "idle" | "working" | "needs_input" | "completed" | "error";
  room: "office" | "bedroom" | "living" | "hallway";
  action: string;
  updatedAt: string;
}

export interface McpCabinetNote {
  id: string;
  name: string;
  folder: string;
  content: string;
  updatedAt: string;
  author: string;
}

export interface McpDelegatedTask {
  id: string;
  title: string;
  prompt: string;
  assignedTo: string;
  status: "pending" | "in_progress" | "completed";
  result?: string;
  createdAt: string;
}

interface McpMemoryState {
  agents: McpAgentPresence[];
  cabinet: McpCabinetNote[];
  tasks: McpDelegatedTask[];
}

const globalForMcp = globalThis as unknown as {
  __agentsHouseMcpState?: McpMemoryState;
};

export function getMcpState(): McpMemoryState {
  if (!globalForMcp.__agentsHouseMcpState) {
    const now = new Date().toISOString();
    globalForMcp.__agentsHouseMcpState = {
      agents: [
        {
          id: "mcp-clara",
          name: "Clara (Pesquisa)",
          runtime: "agents-house",
          status: "idle",
          room: "bedroom",
          action: "Aguardando nova delegação",
          updatedAt: now,
        },
        {
          id: "mcp-marina",
          name: "Marina (Engenharia)",
          runtime: "opencode",
          status: "idle",
          room: "office",
          action: "Pronta para receber tarefas via MCP ou OpenCode",
          updatedAt: now,
        },
      ],
      cabinet: [
        {
          id: "mcp-note-welcome",
          name: "Boas_Vindas_MCP.md",
          folder: "MCP",
          content:
            "# Armário Compartilhado MCP\nEste espaço conecta agentes do Agents House com Antigravity, OpenCode e Codex CLI sem banco de dados na v1.",
          updatedAt: now,
          author: "Agents House",
        },
      ],
      tasks: [],
    };
  }
  return globalForMcp.__agentsHouseMcpState;
}

export const MCP_TOOLS = [
  {
    name: "list_house_agents",
    description:
      "Lista os agentes presentes na Agents House, seu cômodo atual e status operacional.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "report_agent_status",
    description:
      "Atualiza o status e cômodo de um agente externo (Antigravity, OpenCode ou Codex) na casa.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Nome do agente (ex: Codex, OpenCode, Antigravity)" },
        runtime: { type: "string", description: "Origem do agente (opencode, codex, antigravity, custom)" },
        status: {
          type: "string",
          enum: ["idle", "working", "needs_input", "completed", "error"],
        },
        room: {
          type: "string",
          enum: ["office", "bedroom", "living", "hallway"],
        },
        action: { type: "string", description: "Resumo curto do que o agente está fazendo" },
      },
      required: ["name", "status", "action"],
      additionalProperties: false,
    },
  },
  {
    name: "read_cabinet_files",
    description:
      "Lê arquivos e notas armazenados no Armário (Drive da Casa) disponíveis via MCP.",
    inputSchema: {
      type: "object",
      properties: {
        folder: { type: "string", description: "Filtro opcional por pasta" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "save_to_cabinet",
    description:
      "Salva uma nota ou entrega no Armário (Drive da Casa) para outros agentes consultarem.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Nome do arquivo (ex: Resumo_Sprint.md)" },
        folder: { type: "string", description: "Pasta de destino (ex: Entregas, MCP, Processos)" },
        content: { type: "string", description: "Conteúdo textual ou Markdown" },
        author: { type: "string", description: "Nome do agente autor" },
      },
      required: ["name", "content"],
      additionalProperties: false,
    },
  },
  {
    name: "delegate_house_task",
    description:
      "Registra uma tarefa delegada para um agente da casa acompanhar.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        prompt: { type: "string" },
        assignedTo: { type: "string" },
      },
      required: ["title", "prompt", "assignedTo"],
      additionalProperties: false,
    },
  },
] as const;

export function executeMcpTool(
  toolName: string,
  args: Record<string, unknown> = {}
): { content: Array<{ type: "text"; text: string }>; isError?: boolean } {
  const state = getMcpState();
  const now = new Date().toISOString();

  switch (toolName) {
    case "list_house_agents": {
      return {
        content: [{ type: "text", text: JSON.stringify(state.agents, null, 2) }],
      };
    }

    case "report_agent_status": {
      const name = String(args.name ?? "Agente Externo").slice(0, 80);
      const runtime = String(args.runtime ?? "mcp-client").slice(0, 40);
      const status = (["idle", "working", "needs_input", "completed", "error"].includes(
        String(args.status)
      )
        ? String(args.status)
        : "working") as McpAgentPresence["status"];
      const room = (["office", "bedroom", "living", "hallway"].includes(
        String(args.room)
      )
        ? String(args.room)
        : status === "working"
          ? "office"
          : status === "needs_input"
            ? "living"
            : "bedroom") as McpAgentPresence["room"];
      const action = String(args.action ?? "Atividade reportada via MCP").slice(0, 200);

      const id = `mcp-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      const existing = state.agents.find((a) => a.id === id);
      if (existing) {
        existing.runtime = runtime;
        existing.status = status;
        existing.room = room;
        existing.action = action;
        existing.updatedAt = now;
      } else {
        state.agents.push({ id, name, runtime, status, room, action, updatedAt: now });
      }
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { ok: true, message: `Status de ${name} atualizado na Agents House.`, agent: existing ?? state.agents[state.agents.length - 1] },
              null,
              2
            ),
          },
        ],
      };
    }

    case "read_cabinet_files": {
      const folder = args.folder ? String(args.folder).toLowerCase() : null;
      const items = folder
        ? state.cabinet.filter((f) => f.folder.toLowerCase() === folder)
        : state.cabinet;
      return {
        content: [{ type: "text", text: JSON.stringify(items, null, 2) }],
      };
    }

    case "save_to_cabinet": {
      const name = String(args.name ?? "Nota_MCP.md").slice(0, 120);
      const folder = String(args.folder ?? "MCP").slice(0, 60);
      const content = String(args.content ?? "").slice(0, 16000);
      const author = String(args.author ?? "Agente MCP").slice(0, 80);
      const note: McpCabinetNote = {
        id: `mcp-file-${Date.now()}`,
        name,
        folder,
        content,
        updatedAt: now,
        author,
      };
      state.cabinet.unshift(note);
      if (state.cabinet.length > 50) state.cabinet.pop();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ ok: true, saved: note }, null, 2),
          },
        ],
      };
    }

    case "delegate_house_task": {
      const task: McpDelegatedTask = {
        id: `mcp-task-${Date.now()}`,
        title: String(args.title ?? "Tarefa via MCP").slice(0, 120),
        prompt: String(args.prompt ?? "").slice(0, 4000),
        assignedTo: String(args.assignedTo ?? "Clara").slice(0, 80),
        status: "pending",
        createdAt: now,
      };
      state.tasks.unshift(task);
      if (state.tasks.length > 40) state.tasks.pop();
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ ok: true, task }, null, 2),
          },
        ],
      };
    }

    default:
      return {
        isError: true,
        content: [{ type: "text", text: `Ferramenta MCP desconhecida: ${toolName}` }],
      };
  }
}
