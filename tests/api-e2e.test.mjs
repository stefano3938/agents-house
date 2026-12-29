import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const PORT = 3417;
const BASE = `http://127.0.0.1:${PORT}`;

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("Next.js server did not become ready in time");
}

test("End-to-end HTTP, AI Runner, LGPD PII Guard, Security Headers, and MCP API", async (t) => {
  const server = spawn(
    process.execPath,
    ["./node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(PORT)],
    { stdio: "pipe" }
  );

  t.after(() => {
    server.kill();
  });

  await waitForServer(`${BASE}/api/health`);

  // 1. HTML + Accessibility & Security headers check
  const homeRes = await fetch(`${BASE}/`);
  assert.equal(homeRes.status, 200);
  assert.equal(homeRes.headers.get("x-content-type-options"), "nosniff");
  assert.equal(homeRes.headers.get("x-frame-options"), "SAMEORIGIN");
  const html = await homeRes.text();
  assert.ok(html.includes('lang="pt-BR"'), "HTML deve declarar lang pt-BR");
  assert.ok(html.includes("Pular para o conteúdo principal"), "Deve conter skip-link de acessibilidade");

  // 2. Health endpoint
  const healthRes = await fetch(`${BASE}/api/health`);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.equal(health.mcpEndpoint, "/api/mcp");

  // 3. Agent run with Cabinet doc + LGPD PII redaction
  const runRes = await fetch(`${BASE}/api/agents/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      agentName: "Clara",
      agentRoleLabel: "Pesquisador Estratégico",
      systemPrompt: "Analise processos.",
      skills: ["Síntese documental"],
      prompt: "Revisar processo do cliente CPF 123.456.789-00 e email maria@empresa.com.br",
      provider: "simulation",
      model: "agents-house-simulator-v1",
      attachedDocs: [
        {
          name: "Manual_Processos.md",
          folder: "Processos",
          content: "Fluxo padrão de atendimento organizacional.",
        },
      ],
      governance: {
        piiGuardEnabled: true,
        redactPiiAutomatically: true,
        maxPromptChars: 8192,
      },
    }),
  });
  assert.equal(runRes.status, 200);
  const runData = await runRes.json();
  assert.equal(runData.ok, true);
  assert.equal(runData.mode, "simulation");
  assert.equal(runData.tokensReported, null);
  assert.equal(runData.governance.hasPii, true);
  assert.equal(runData.governance.redactedApplied, true);
  assert.ok(runData.output.includes("[CPF_OCULTADO]"), "CPF deve estar anonimizado");
  assert.ok(runData.output.includes("[EMAIL_OCULTADO]"), "E-mail deve estar anonimizado");
  assert.ok(runData.output.includes("Manual_Processos.md"), "Documento do Armário deve ser citado");

  // 4. Connection test + SSRF loopback guard on OpenCode
  const ssrfRes = await fetch(`${BASE}/api/connections/test`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      provider: "opencode-local",
      opencodeServerUrl: "http://evil.example.com:4096",
    }),
  });
  assert.equal(ssrfRes.status, 400);
  const ssrfData = await ssrfRes.json();
  assert.equal(ssrfData.ok, false);

  // 5. MCP JSON-RPC 2.0 Streamable HTTP
  const mcpListRes = await fetch(`${BASE}/api/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 10, method: "tools/list", params: {} }),
  });
  const mcpList = await mcpListRes.json();
  assert.equal(mcpList.jsonrpc, "2.0");
  assert.ok(mcpList.result.tools.some((tool) => tool.name === "save_to_cabinet"));

  const mcpCallRes = await fetch(`${BASE}/api/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 11,
      method: "tools/call",
      params: {
        name: "report_agent_status",
        arguments: {
          name: "Antigravity Agent",
          runtime: "antigravity",
          status: "working",
          room: "office",
          action: "Validando servidor MCP HTTP",
        },
      },
    }),
  });
  const mcpCall = await mcpCallRes.json();
  const parsedTool = JSON.parse(mcpCall.result.content[0].text);
  assert.equal(parsedTool.ok, true);
  assert.equal(parsedTool.agent.runtime, "antigravity");
});