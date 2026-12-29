import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { executeMcpTool, getMcpState, MCP_TOOLS } from "@/lib/mcp-store";

export async function GET() {
  const state = getMcpState();
  return NextResponse.json({
    protocol: "Model Context Protocol (JSON-RPC 2.0 Streamable HTTP)",
    serverInfo: {
      name: "agents-house-mcp",
      version: "1.0.0",
    },
    compatibility: ["Antigravity", "OpenCode", "Codex CLI", "Qualquer cliente MCP HTTP"],
    storageMode: "in-memory (v1 sem banco de dados)",
    tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
    liveSnapshot: {
      agentsCount: state.agents.length,
      cabinetNotesCount: state.cabinet.length,
      tasksCount: state.tasks.length,
      agents: state.agents,
      cabinet: state.cabinet,
      tasks: state.tasks,
    },
  });
}

export async function POST(request: Request) {
  const startedAt = performance.now();
  let rpcMethod = "unknown";

  try {
    const body = (await request.json()) as {
      jsonrpc?: string;
      id?: string | number | null;
      method?: string;
      params?: Record<string, unknown>;
    };

    const id = body.id ?? null;
    rpcMethod = body.method ?? "unknown";

    if (rpcMethod === "initialize") {
      metric("agents_house.mcp.requests", 1, { method: "initialize", outcome: "success" });
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {}, resources: {} },
          serverInfo: { name: "agents-house-mcp", version: "1.0.0" },
        },
      });
    }

    if (rpcMethod === "notifications/initialized" || rpcMethod === "ping") {
      metric("agents_house.mcp.requests", 1, { method: rpcMethod, outcome: "success" });
      return NextResponse.json({ jsonrpc: "2.0", id, result: {} });
    }

    if (rpcMethod === "tools/list") {
      metric("agents_house.mcp.requests", 1, { method: "tools_list", outcome: "success" });
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: { tools: MCP_TOOLS },
      });
    }

    if (rpcMethod === "resources/list") {
      metric("agents_house.mcp.requests", 1, { method: "resources_list", outcome: "success" });
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          resources: [
            {
              uri: "house://state",
              name: "Agents House Live State",
              mimeType: "application/json",
            },
            {
              uri: "house://cabinet/index",
              name: "Armário (Drive Compartilhado MCP)",
              mimeType: "application/json",
            },
          ],
        },
      });
    }

    if (rpcMethod === "resources/read") {
      const state = getMcpState();
      const uri = String(body.params?.uri ?? "house://state");
      const data = uri === "house://cabinet/index" ? state.cabinet : state;
      metric("agents_house.mcp.requests", 1, { method: "resources_read", outcome: "success" });
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text: JSON.stringify(data, null, 2),
            },
          ],
        },
      });
    }

    if (rpcMethod === "tools/call") {
      const toolName = String(body.params?.name ?? "");
      const toolArgs = (body.params?.arguments ?? {}) as Record<string, unknown>;
      const result = executeMcpTool(toolName, toolArgs);
      metric("agents_house.mcp.requests", 1, {
        method: "tools_call",
        outcome: result.isError ? "error" : "success",
      });
      metric("agents_house.mcp.duration_ms", performance.now() - startedAt, {
        method: "tools_call",
      });
      return NextResponse.json({ jsonrpc: "2.0", id, result });
    }

    metric("agents_house.mcp.requests", 1, { method: "unsupported", outcome: "error" });
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Método MCP não suportado: ${rpcMethod}` },
      },
      { status: 400 }
    );
  } catch (error) {
    metric("agents_house.mcp.requests", 1, { method: rpcMethod, outcome: "error" });
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message: error instanceof Error ? error.message : "Erro ao processar JSON-RPC MCP.",
        },
      },
      { status: 400 }
    );
  }
}
