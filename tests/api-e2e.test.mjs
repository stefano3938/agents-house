import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const PORT = 3421;
const BASE = `http://127.0.0.1:${PORT}`;

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("Next.js server did not become ready in time");
}

test("End-to-end HTTP, AI Runner, Security Headers, and MCP API", async (t) => {
  const server = spawn(
    process.execPath,
    ["./node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(PORT)],
    { stdio: "pipe" }
  );
  t.after(() => server.kill());
  await waitForServer(`${BASE}/api/health`);

  const homeRes = await fetch(`${BASE}/`);
  assert.equal(homeRes.status, 200);
  assert.equal(homeRes.headers.get("x-content-type-options"), "nosniff");
  assert.equal(homeRes.headers.get("x-frame-options"), "SAMEORIGIN");
  const html = await homeRes.text();
  assert.ok(html.includes('lang="pt-BR"'));

  const runRes = await fetch(`${BASE}/api/agents/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      agentName: "Clara",
      agentRoleLabel: "Pesquisadora Estratégica",
      systemPrompt: "Analise processos.",
      skills: ["Síntese documental"],
      prompt: "Resumir os pontos principais do manual.",
      provider: "simulation",
      model: "agents-house-simulator-v1",
      attachedDocs: [
        {
          name: "Manual_de_Processos.md",
          folder: "Processos",
          content: "Fluxo padrão de atendimento.",
        },
      ],
    }),
  });
  assert.equal(runRes.status, 200);
  const runData = await runRes.json();
  assert.equal(runData.ok, true);
  assert.equal(runData.mode, "simulation");
  assert.ok(runData.output.includes("Manual_de_Processos.md"));

  const ssrfRes = await fetch(`${BASE}/api/connections/test`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      provider: "opencode-local",
      opencodeServerUrl: "http://evil.example.com:4096",
    }),
  });
  assert.equal(ssrfRes.status, 400);

  const mcpRes = await fetch(`${BASE}/api/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 10, method: "tools/list", params: {} }),
  });
  const mcpList = await mcpRes.json();
  assert.equal(mcpList.jsonrpc, "2.0");
  assert.ok(mcpList.result.tools.some((tool) => tool.name === "save_to_cabinet"));

  // Agency-agents catalog + path traversal protection + live .md import
  const catRes = await fetch(`${BASE}/api/agency-agents`);
  assert.equal(catRes.status, 200);
  const catData = await catRes.json();
  assert.equal(catData.ok, true);
  assert.ok(Array.isArray(catData.agents) && catData.agents.length >= 20);

  const badPathRes = await fetch(`${BASE}/api/agency-agents?path=../../etc/passwd`);
  assert.equal(badPathRes.status, 400);

  const importRes = await fetch(`${BASE}/api/agency-agents?path=engineering/engineering-ai-engineer.md`);
  assert.equal(importRes.status, 200);
  const importData = await importRes.json();
  assert.equal(importData.ok, true);
  assert.ok(importData.parsed.systemPrompt.length > 500);

  // Verify expanded context (>10,000 chars) works cleanly in /api/agents/run
  const longCtxRes = await fetch(`${BASE}/api/agents/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      agentName: importData.parsed.name,
      agentRoleLabel: importData.parsed.roleLabel,
      systemPrompt: "Contexto detalhado. ".repeat(650),
      skills: importData.parsed.skills,
      prompt: "Teste de contexto estendido.",
      provider: "simulation",
      model: "agents-house-simulator-v1",
      attachedDocs: [],
    }),
  });
  assert.equal(longCtxRes.status, 200);
  const longCtxData = await longCtxRes.json();
  assert.equal(longCtxData.ok, true);
});
