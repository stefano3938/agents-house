import { NextResponse } from "next/server";
import { and, asc, desc, eq } from "drizzle-orm";
import { metric } from "@vercel/functions";
import { cabinetFiles, getDb, houseAgents, taskRuns } from "@/db";
import { getAuthenticatedContext } from "@/lib/api-auth";
import { findHouseByMcpToken, newId } from "@/lib/house-db";
import { MCP_TOOLS } from "@/lib/mcp-store";

async function resolveMcpHouse(request: Request) {
  const authHeader = request.headers.get("authorization") || "";
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  if (bearerMatch?.[1]) {
    const house = await findHouseByMcpToken(bearerMatch[1]);
    if (house) return { house, authVia: "bearer" as const };
    return null;
  }

  const { searchParams } = new URL(request.url);
  const queryToken = searchParams.get("token");
  if (queryToken) {
    const house = await findHouseByMcpToken(queryToken);
    if (house) return { house, authVia: "query_token" as const };
    return null;
  }

  const ctx = await getAuthenticatedContext();
  if (ctx?.house) {
    return { house: ctx.house, authVia: "session" as const };
  }

  return null;
}

async function runDbMcpTool(
  houseId: string,
  name: string,
  args: Record<string, unknown>
): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
  const db = getDb();

  switch (name) {
    case "list_house_agents": {
      const agents = await db
        .select({
          id: houseAgents.id,
          name: houseAgents.name,
          roleLabel: houseAgents.roleLabel,
          animalId: houseAgents.animalId,
          status: houseAgents.status,
          currentAction: houseAgents.currentAction,
          tasksRun: houseAgents.tasksRun,
        })
        .from(houseAgents)
        .where(eq(houseAgents.houseId, houseId))
        .orderBy(asc(houseAgents.sortOrder));

      return { content: [{ type: "text", text: JSON.stringify({ agents }, null, 2) }] };
    }

    case "report_agent_status": {
      const agentName = String(args.agentName ?? args.name ?? args.assignedTo ?? "").trim();
      const status = String(args.status ?? "working").trim();
      const action = String(args.action ?? "Atualizado via MCP Web").trim();
      const allowed = new Set(["idle", "working", "reading_cabinet", "needs_input", "completed"]);

      if (!agentName) {
        return { isError: true, content: [{ type: "text", text: "Informe agentName." }] };
      }

      const validStatus = allowed.has(status) ? status : "working";
      const all = await db.select().from(houseAgents).where(eq(houseAgents.houseId, houseId));
      const match = all.find(
        (a) => a.name.toLowerCase() === agentName.toLowerCase() || a.id === agentName
      );

      if (!match) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Agente "${agentName}" não encontrado. Disponíveis: ${all.map((a) => a.name).join(", ") || "nenhum"}.`,
            },
          ],
        };
      }

      await db
        .update(houseAgents)
        .set({
          status: validStatus,
          currentAction: action.slice(0, 160),
          updatedAt: new Date(),
        })
        .where(and(eq(houseAgents.id, match.id), eq(houseAgents.houseId, houseId)));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { ok: true, agentId: match.id, name: match.name, status: validStatus, currentAction: action },
              null,
              2
            ),
          },
        ],
      };
    }

    case "read_cabinet_files": {
      const folder = args.folder ? String(args.folder).trim().toLowerCase() : "";
      const query = args.query ? String(args.query).trim().toLowerCase() : "";
      const files = await db
        .select({
          id: cabinetFiles.id,
          name: cabinetFiles.name,
          folder: cabinetFiles.folder,
          content: cabinetFiles.content,
          externalUrl: cabinetFiles.externalUrl,
          updatedAt: cabinetFiles.updatedAt,
        })
        .from(cabinetFiles)
        .where(eq(cabinetFiles.houseId, houseId))
        .orderBy(desc(cabinetFiles.updatedAt));

      const filtered = files.filter((f) => {
        if (folder && f.folder.toLowerCase() !== folder) return false;
        if (query && !f.name.toLowerCase().includes(query) && !f.content.toLowerCase().includes(query)) {
          return false;
        }
        return true;
      });

      return { content: [{ type: "text", text: JSON.stringify({ files: filtered }, null, 2) }] };
    }

    case "save_to_cabinet": {
      const fileName = String(args.name ?? "").trim();
      const folder = String(args.folder ?? "MCP").trim() || "MCP";
      const content = String(args.content ?? "");
      if (!fileName || !content) {
        return { isError: true, content: [{ type: "text", text: "Parâmetros obrigatórios: name e content." }] };
      }

      const now = new Date();
      const id = newId("file");
      const sizeBytes = Buffer.byteLength(content, "utf8");
      await db.insert(cabinetFiles).values({
        id,
        houseId,
        name: fileName.slice(0, 160),
        folder: folder.slice(0, 80),
        kind: fileName.endsWith(".json") ? "json" : "markdown",
        mimeType: fileName.endsWith(".json") ? "application/json" : "text/markdown",
        sizeBytes,
        content: content.slice(0, 120000),
        tagsJson: ["mcp"],
        pinnedForContext: true,
        createdBy: "Cliente MCP",
        createdAt: now,
        updatedAt: now,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ ok: true, id, name: fileName, folder, sizeBytes, storage: "neon-postgres" }, null, 2),
          },
        ],
      };
    }

    case "delegate_house_task": {
      const agentName = String(args.agentName ?? args.name ?? args.assignedTo ?? "").trim();
      const title = String(args.title ?? "").trim();
      const prompt = String(args.prompt ?? "").trim();
      if (!agentName || !title || !prompt) {
        return { isError: true, content: [{ type: "text", text: "Parâmetros obrigatórios: agentName, title e prompt." }] };
      }

      const allAgents = await db.select().from(houseAgents).where(eq(houseAgents.houseId, houseId));
      const target =
        allAgents.find((a) => a.name.toLowerCase() === agentName.toLowerCase()) ?? allAgents[0];

      const now = new Date();
      const taskId = newId("task");
      await db.insert(taskRuns).values({
        id: taskId,
        houseId,
        agentId: target?.id ?? "mcp-agent",
        agentName: target?.name ?? agentName,
        title: title.slice(0, 120),
        prompt: prompt.slice(0, 12000),
        status: "completed",
        mode: "simulation",
        provider: "simulation",
        model: "mcp-web-dispatch",
        attachedFileIdsJson: [],
        output: `Tarefa registrada via MCP Web para ${target?.name ?? agentName}: ${title}`,
        createdAt: now,
        completedAt: now,
      });

      if (target) {
        await db
          .update(houseAgents)
          .set({
            status: "working",
            currentAction: `Via MCP: ${title.slice(0, 100)}`,
            tasksRun: target.tasksRun + 1,
            updatedAt: now,
          })
          .where(eq(houseAgents.id, target.id));
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ ok: true, taskId, agentName: target?.name ?? agentName, title, storage: "neon-postgres" }, null, 2),
          },
        ],
      };
    }

    default:
      return { isError: true, content: [{ type: "text", text: `Ferramenta MCP desconhecida: ${name}` }] };
  }
}

export async function GET(request: Request) {
  const auth = await resolveMcpHouse(request);
  if (!auth) {
    return NextResponse.json({
      protocol: "Model Context Protocol (JSON-RPC 2.0 Streamable HTTP)",
      serverInfo: { name: "agents-house-mcp", version: "0.3.0" },
      authRequired: true,
      authHeader: "Authorization: Bearer <token-mcp-da-casa>",
      storageMode: "neon-postgres",
      tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
    });
  }

  const db = getDb();
  const [agents, files, tasks] = await Promise.all([
    db.select({ id: houseAgents.id, name: houseAgents.name, status: houseAgents.status, currentAction: houseAgents.currentAction }).from(houseAgents).where(eq(houseAgents.houseId, auth.house.id)),
    db.select({ id: cabinetFiles.id, name: cabinetFiles.name, folder: cabinetFiles.folder }).from(cabinetFiles).where(eq(cabinetFiles.houseId, auth.house.id)),
    db.select({ id: taskRuns.id, title: taskRuns.title, agentName: taskRuns.agentName, status: taskRuns.status }).from(taskRuns).where(eq(taskRuns.houseId, auth.house.id)).orderBy(desc(taskRuns.createdAt)).limit(10),
  ]);

  return NextResponse.json({
    protocol: "Model Context Protocol (JSON-RPC 2.0 Streamable HTTP)",
    serverInfo: { name: "agents-house-mcp", version: "0.3.0" },
    storageMode: "neon-postgres",
    houseName: auth.house.name,
    authenticatedVia: auth.authVia,
    tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
    liveSnapshot: {
      agentsCount: agents.length,
      cabinetFilesCount: files.length,
      recentTasksCount: tasks.length,
      agents,
      cabinet: files,
      tasks,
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
          serverInfo: { name: "agents-house-mcp", version: "0.3.0" },
        },
      });
    }

    if (rpcMethod === "notifications/initialized" || rpcMethod === "ping") {
      metric("agents_house.mcp.requests", 1, { method: rpcMethod, outcome: "success" });
      return NextResponse.json({ jsonrpc: "2.0", id, result: {} });
    }

    if (rpcMethod === "tools/list") {
      metric("agents_house.mcp.requests", 1, { method: "tools_list", outcome: "success" });
      return NextResponse.json({ jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } });
    }

    if (rpcMethod === "resources/list") {
      metric("agents_house.mcp.requests", 1, { method: "resources_list", outcome: "success" });
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          resources: [
            { uri: "house://state", name: "Agents House Live State", mimeType: "application/json" },
            { uri: "house://cabinet/index", name: "Armário Drive da Casa", mimeType: "application/json" },
          ],
        },
      });
    }

    const auth = await resolveMcpHouse(request);
    if (!auth) {
      metric("agents_house.mcp.requests", 1, { method: rpcMethod, outcome: "unauthorized" });
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          error: {
            code: -32001,
            message: "Token MCP ausente ou inválido. Envie Authorization: Bearer <token-da-sua-casa>.",
          },
        },
        { status: 401 }
      );
    }

    if (rpcMethod === "resources/read") {
      const db = getDb();
      const uri = String(body.params?.uri ?? "house://state");
      const data =
        uri === "house://cabinet/index"
          ? await db.select().from(cabinetFiles).where(eq(cabinetFiles.houseId, auth.house.id))
          : {
              houseName: auth.house.name,
              agents: await db.select().from(houseAgents).where(eq(houseAgents.houseId, auth.house.id)),
            };
      metric("agents_house.mcp.requests", 1, { method: "resources_read", outcome: "success" });
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(data, null, 2) }] },
      });
    }

    if (rpcMethod === "tools/call") {
      const toolName = String(body.params?.name ?? "");
      const toolArgs = (body.params?.arguments ?? {}) as Record<string, unknown>;
      const result = await runDbMcpTool(auth.house.id, toolName, toolArgs);
      metric("agents_house.mcp.requests", 1, { method: "tools_call", outcome: result.isError ? "error" : "success" });
      metric("agents_house.mcp.duration_ms", performance.now() - startedAt, { method: "tools_call" });
      return NextResponse.json({ jsonrpc: "2.0", id, result });
    }

    return NextResponse.json(
      { jsonrpc: "2.0", id, error: { code: -32601, message: `Método MCP não suportado: ${rpcMethod}` } },
      { status: 400 }
    );
  } catch (error) {
    metric("agents_house.mcp.requests", 1, { method: rpcMethod, outcome: "error" });
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: error instanceof Error ? error.message : "Erro ao processar JSON-RPC MCP." },
      },
      { status: 400 }
    );
  }
}
