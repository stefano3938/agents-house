#!/usr/bin/env node
/**
 * Agents House — Servidor MCP Local (stdio, JSON-RPC 2.0)
 * Permite conectar Antigravity, OpenCode e Codex CLI diretamente à Agents House.
 *
 * Uso direto (local JSON em ~/.agents-house/mcp-state.json):
 *   node mcp-server/index.mjs
 *
 * Uso conectado a uma instância web/local do Agents House:
 *   node mcp-server/index.mjs --url http://127.0.0.1:3000/api/mcp
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";

const args = process.argv.slice(2);
const urlIdx = args.indexOf("--url");
const remoteUrl = urlIdx !== -1 ? args[urlIdx + 1] : process.env.AGENTS_HOUSE_MCP_URL || "";

const stateDir = path.join(os.homedir(), ".agents-house");
const stateFile = path.join(stateDir, "mcp-state.json");

function loadLocalState() {
  try {
    if (fs.existsSync(stateFile)) {
      return JSON.parse(fs.readFileSync(stateFile, "utf8"));
    }
  } catch {
    // Fallback to clean state
  }
  const now = new Date().toISOString();
  return {
    agents: [
      {
        id: "mcp-local-default",
        name: "Agente Local",
        runtime: "stdio-mcp",
        status: "idle",
        room: "office",
        action: "Aguardando instruções via MCP",
        updatedAt: now,
      },
    ],
    cabinet: [
      {
        id: "mcp-local-readme",
        name: "Guia_Armario_MCP.md",
        folder: "MCP",
        content: "# Armário Local Agents House\nUse save_to_cabinet para guardar resumos e descobertas.",
        updatedAt: now,
        author: "Agents House",
      },
    ],
    tasks: [],
  };
}

function saveLocalState(state) {
  fs.mkdirSync(stateDir, { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(state, null, 2), "utf8");
}

const TOOLS = [
  {
    name: "list_house_agents",
    description: "Lista agentes registrados na Agents House com status e cômodo.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "report_agent_status",
    description: "Atualiza presença de OpenCode, Codex ou Antigravity na Agents House.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
        runtime: { type: "string" },
        status: { type: "string", enum: ["idle", "working", "needs_input", "completed", "error"] },
        room: { type: "string", enum: ["office", "bedroom", "living", "hallway"] },
        action: { type: "string" },
      },
      required: ["name", "status", "action"],
      additionalProperties: false,
    },
  },
  {
    name: "read_cabinet_files",
    description: "Lê notas e arquivos armazenados no Armário (Drive da Casa).",
    inputSchema: {
      type: "object",
      properties: { folder: { type: "string" } },
      additionalProperties: false,
    },
  },
  {
    name: "save_to_cabinet",
    description: "Salva um documento ou entrega no Armário (Drive da Casa).",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string" },
        folder: { type: "string" },
        content: { type: "string" },
        author: { type: "string" },
      },
      required: ["name", "content"],
      additionalProperties: false,
    },
  },
  {
    name: "delegate_house_task",
    description: "Cria uma tarefa delegada para um agente da casa.",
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
];

async function handleRpc(req) {
  if (remoteUrl) {
    const res = await fetch(remoteUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    });
    return await res.json();
  }

  const { id, method, params = {} } = req;

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {}, resources: {} },
        serverInfo: { name: "agents-house-mcp", version: "1.0.0" },
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  }

  if (method === "resources/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        resources: [
          { uri: "house://state", name: "Agents House Live State", mimeType: "application/json" },
          { uri: "house://cabinet/index", name: "Armário (Drive da Casa)", mimeType: "application/json" },
        ],
      },
    };
  }

  if (method === "resources/read") {
    const state = loadLocalState();
    const uri = params.uri || "house://state";
    const payload = uri === "house://cabinet/index" ? state.cabinet : state;
    return {
      jsonrpc: "2.0",
      id,
      result: {
        contents: [{ uri, mimeType: "application/json", text: JSON.stringify(payload, null, 2) }],
      },
    };
  }

  if (method === "tools/call") {
    const state = loadLocalState();
    const now = new Date().toISOString();
    const { name, arguments: toolArgs = {} } = params;

    if (name === "list_house_agents") {
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(state.agents, null, 2) }] },
      };
    }

    if (name === "report_agent_status") {
      const agentName = String(toolArgs.name || "Agente");
      const agentId = `mcp-${agentName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      const existing = state.agents.find((a) => a.id === agentId);
      const entry = {
        id: agentId,
        name: agentName,
        runtime: String(toolArgs.runtime || "mcp"),
        status: String(toolArgs.status || "working"),
        room: String(toolArgs.room || "office"),
        action: String(toolArgs.action || "Em atividade"),
        updatedAt: now,
      };
      if (existing) Object.assign(existing, entry);
      else state.agents.push(entry);
      saveLocalState(state);
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify({ ok: true, agent: entry }, null, 2) }] },
      };
    }

    if (name === "read_cabinet_files") {
      const folder = toolArgs.folder ? String(toolArgs.folder).toLowerCase() : null;
      const files = folder
        ? state.cabinet.filter((f) => String(f.folder).toLowerCase() === folder)
        : state.cabinet;
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(files, null, 2) }] },
      };
    }

    if (name === "save_to_cabinet") {
      const item = {
        id: `mcp-file-${Date.now()}`,
        name: String(toolArgs.name || "Nota_MCP.md"),
        folder: String(toolArgs.folder || "MCP"),
        content: String(toolArgs.content || ""),
        author: String(toolArgs.author || "Agente MCP"),
        updatedAt: now,
      };
      state.cabinet.unshift(item);
      saveLocalState(state);
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify({ ok: true, saved: item }, null, 2) }] },
      };
    }

    if (name === "delegate_house_task") {
      const task = {
        id: `mcp-task-${Date.now()}`,
        title: String(toolArgs.title || "Tarefa MCP"),
        prompt: String(toolArgs.prompt || ""),
        assignedTo: String(toolArgs.assignedTo || "Agente"),
        status: "pending",
        createdAt: now,
      };
      state.tasks.unshift(task);
      saveLocalState(state);
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify({ ok: true, task }, null, 2) }] },
      };
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Tool not found: ${name}` },
    };
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const req = JSON.parse(trimmed);
    if (req.id === undefined) return; // JSON-RPC notification
    const res = await handleRpc(req);
    process.stdout.write(`${JSON.stringify(res)}\n`);
  } catch (err) {
    process.stdout.write(
      `${JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: err instanceof Error ? err.message : "Parse error" },
      })}\n`
    );
  }
});
