import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";

function runMcpRequests(requests) {
  return new Promise((resolve, reject) => {
    const script = path.resolve(process.cwd(), "mcp-server/index.mjs");
    const child = spawn(process.execPath, [script], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    const responses = [];
    let buffer = "";

    child.stdout.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (line.trim()) responses.push(JSON.parse(line));
      }
      if (responses.length >= requests.length) {
        child.kill();
        resolve(responses);
      }
    });

    child.on("error", reject);
    setTimeout(() => {
      child.kill();
      reject(new Error("MCP stdio test timed out"));
    }, 6000);

    for (const req of requests) {
      child.stdin.write(`${JSON.stringify(req)}\n`);
    }
  });
}

test("MCP stdio server responds to initialize, tools/list, and tools/call", async () => {
  const responses = await runMcpRequests([
    { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
    { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
    {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "report_agent_status",
        arguments: {
          name: "OpenCode Test",
          runtime: "opencode",
          status: "working",
          room: "office",
          action: "Executando teste automatizado MCP",
        },
      },
    },
    {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "save_to_cabinet",
        arguments: {
          name: "Teste_MCP.md",
          folder: "Testes",
          content: "Validado via node:test",
          author: "Suite Automatizada",
        },
      },
    },
    {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: { name: "read_cabinet_files", arguments: { folder: "Testes" } },
    },
  ]);

  assert.equal(responses[0].result.serverInfo.name, "agents-house-mcp");
  assert.ok(Array.isArray(responses[1].result.tools));
  assert.ok(responses[1].result.tools.length >= 5);

  const reportPayload = JSON.parse(responses[2].result.content[0].text);
  assert.equal(reportPayload.ok, true);
  assert.equal(reportPayload.agent.runtime, "opencode");

  const savePayload = JSON.parse(responses[3].result.content[0].text);
  assert.equal(savePayload.ok, true);

  const readPayload = JSON.parse(responses[4].result.content[0].text);
  assert.ok(readPayload.some((f) => f.name === "Teste_MCP.md"));
});
