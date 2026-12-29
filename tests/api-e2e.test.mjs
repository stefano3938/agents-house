import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env.development.local", override: true });

const PORT = 3421;
const BASE = `http://127.0.0.1:${PORT}`;

async function waitForServer(url, timeoutMs = 20000) {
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

function extractCookieHeader(res) {
  const setCookies =
    typeof res.headers.getSetCookie === "function"
      ? res.headers.getSetCookie()
      : [res.headers.get("set-cookie")].filter(Boolean);
  return setCookies
    .map((c) => c.split(";")[0])
    .filter(Boolean)
    .join("; ");
}

test("End-to-end HTTP, Neon Postgres, Better Auth SignUp+SignIn, Current Models, Backend Llama, AES-256 Keys, Web MCP & Agent Tasks", async (t) => {
  // Start a lightweight OpenAI-compatible mock Llama server to verify real backend-llama AI SDK path end-to-end
  const mockLlama = http.createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      const parsed = JSON.parse(body || "{}");
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          id: "chatcmpl-llama-test",
          object: "chat.completion",
          created: Math.floor(Date.now() / 1000),
          model: parsed.model || "openai/gpt-oss-120b",
          choices: [
            {
              index: 0,
              message: {
                role: "assistant",
                content:
                  "## Entrega via Llama Backend\nPlano validado pelo motor Meta Llama no servidor com sucesso.",
              },
              finish_reason: "stop",
            },
          ],
          usage: { prompt_tokens: 42, completion_tokens: 18, total_tokens: 60 },
        })
      );
    });
  });

  await new Promise((resolve) => mockLlama.listen(0, "127.0.0.1", resolve));
  const mockLlamaAddr = mockLlama.address();
  const mockLlamaUrl = `http://127.0.0.1:${mockLlamaAddr.port}/v1`;

  const serverEnv = {
    ...process.env,
    BETTER_AUTH_URL: BASE,
    BACKEND_LLAMA_BASE_URL: mockLlamaUrl,
    BACKEND_LLAMA_API_KEY: "test-backend-llama-token",
    BACKEND_LLAMA_MODEL: "openai/gpt-oss-120b",
  };

  const server = spawn(
    process.execPath,
    ["./node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(PORT)],
    { stdio: "pipe", env: serverEnv }
  );
  const testEmail = `e2e_${Date.now()}_${Math.random().toString(36).slice(2, 6)}@agents-house.test`;

  t.after(async () => {
    server.kill();
    mockLlama.close();
    if (process.env.DATABASE_URL) {
      try {
        const sql = neon(process.env.DATABASE_URL);
        await sql`DELETE FROM "user" WHERE email = ${testEmail}`;
      } catch {}
    }
  });

  await waitForServer(`${BASE}/api/health`);

  // 1. Health, Live Models Catalog & Security headers
  const healthRes = await fetch(`${BASE}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);
  assert.equal(health.database, "neon-postgres");
  assert.equal(health.backendLlama.configured, true);

  const modelsRes = await fetch(`${BASE}/api/models`);
  assert.equal(modelsRes.status, 200);
  const modelsData = await modelsRes.json();
  assert.equal(modelsData.ok, true);
  assert.ok(modelsData.catalog.google.includes("gemini-helium"));
  assert.ok(!modelsData.catalog.google.includes("gemini-2.0-flash"));
  assert.ok(!modelsData.catalog.google.includes("gemini-2.5-flash"));
  assert.ok(modelsData.catalog.openai.includes("gpt-6.2-sol"));
  assert.ok(modelsData.catalog.anthropic.includes("claude-sonnet-5-6"));
  assert.ok(modelsData.catalog.openrouter.some((m) => m.includes("gemini-helium")));
  assert.equal(typeof modelsData.auth.googleEnabled, "boolean");

  const homeRes = await fetch(`${BASE}/`);
  assert.equal(homeRes.status, 200);
  assert.equal(homeRes.headers.get("x-content-type-options"), "nosniff");
  assert.equal(homeRes.headers.get("x-frame-options"), "SAMEORIGIN");

  // 2. Better Auth health + Sign Up + Sign In roundtrip against Neon Postgres
  const authOk = await fetch(`${BASE}/api/auth/ok`);
  assert.equal(authOk.status, 200);

  const signUpRes = await fetch(`${BASE}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({
      name: "Teste E2E",
      email: testEmail,
      password: "Password123!",
      organization: "Equipe E2E",
      role: "Coordenador",
    }),
  });
  assert.equal(signUpRes.status, 200, "Sign-up should succeed");

  const signInRes = await fetch(`${BASE}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE },
    body: JSON.stringify({
      email: testEmail,
      password: "Password123!",
    }),
  });
  assert.equal(signInRes.status, 200, "Sign-in should succeed with DB credentials");
  const cookie = extractCookieHeader(signInRes);
  assert.ok(cookie.length > 10, "Session cookie should be issued on sign-in");

  // 3. SSRF protection on openai-compatible
  const ssrfRes = await fetch(`${BASE}/api/connections/test`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      provider: "openai-compatible",
      customBaseUrl: "http://127.0.0.1:8080/v1",
      apiKey: "sk-test-fake-key-1234",
    }),
  });
  assert.equal(ssrfRes.status, 400);

  // 4. House Setup in Neon Postgres
  const setupRes = await fetch(`${BASE}/api/house`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ quickDemo: true, houseName: "Casa E2E Neon" }),
  });
  assert.equal(setupRes.status, 200);
  const setupData = await setupRes.json();
  assert.equal(setupData.house.agents.length, 3);

  // 5. Real Backend Llama task execution (no user API key!) & DB persistence
  const llamaRunRes = await fetch(`${BASE}/api/agents/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({
      agentId: setupData.house.agents[0].id,
      title: "Plano via Llama Backend",
      agentName: setupData.house.agents[0].name,
      agentRoleLabel: setupData.house.agents[0].roleLabel,
      systemPrompt: "Você é especialista em operações.",
      skills: ["Planejamento"],
      prompt: "Crie um checklist rápido de 3 passos.",
      provider: "backend-llama",
      model: "openai/gpt-oss-120b",
      attachedDocs: [{ name: "Manual.md", folder: "Processos", content: "Fluxo padrão." }],
    }),
  });
  assert.equal(llamaRunRes.status, 200);
  const llamaRun = await llamaRunRes.json();
  assert.equal(llamaRun.ok, true);
  assert.equal(llamaRun.mode, "real");
  assert.equal(llamaRun.provider, "backend-llama");
  assert.equal(llamaRun.tokensReported, 60);
  assert.ok(llamaRun.output.includes("Llama Backend"));

  // 6. Multi-agent chain step 2 (simulation) + Encrypted API Key Vault + Web MCP
  const step2Res = await fetch(`${BASE}/api/agents/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({
      agentId: setupData.house.agents[1].id,
      title: "[Etapa 2/2] Revisão da entrega",
      chainGroupId: "chain-e2e",
      agentName: setupData.house.agents[1].name,
      agentRoleLabel: setupData.house.agents[1].roleLabel,
      systemPrompt: "Revise e refine a proposta.",
      skills: ["Redação"],
      prompt: "Transforme em comunicado executivo.",
      provider: "simulation",
      model: "agents-house-simulator-v1",
      attachedDocs: [],
      previousAgentOutput: llamaRun.output,
    }),
  });
  assert.equal(step2Res.status, 200);
  const step2 = await step2Res.json();
  assert.ok(step2.output.includes("Cadeia Multi-Agente"));

  const rawSecret = "sk-proj-e2e-super-secret-value-9988";
  const putKeyRes = await fetch(`${BASE}/api/keys`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ provider: "openai", apiKey: rawSecret }),
  });
  assert.equal(putKeyRes.status, 200);
  const putKeyData = await putKeyRes.json();
  assert.ok(putKeyData.keyHint.endsWith("9988"));
  assert.ok(!JSON.stringify(putKeyData).includes(rawSecret));

  const tokenRes = await fetch(`${BASE}/api/mcp/token`, { headers: { Cookie: cookie } });
  const tokenData = await tokenRes.json();
  assert.ok(tokenData.token.startsWith("ah_mcp_"));

  const mcpSaveRes = await fetch(`${BASE}/api/mcp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${tokenData.token}`,
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 20,
      method: "tools/call",
      params: {
        name: "save_to_cabinet",
        arguments: {
          name: "Nota_MCP_E2E.md",
          folder: "MCP",
          content: "# Validacao MCP Web",
        },
      },
    }),
  });
  assert.equal(mcpSaveRes.status, 200);

  const reloadedRes = await fetch(`${BASE}/api/house`, { headers: { Cookie: cookie } });
  const reloaded = await reloadedRes.json();
  assert.ok(reloaded.cabinet.some((f) => f.name === "Nota_MCP_E2E.md"));
  assert.ok(reloaded.house.tasks.some((task) => task.title === "Plano via Llama Backend"));
  assert.ok(reloaded.house.tasks.some((task) => task.title.includes("[Etapa 2/2]")));

  // 7. Agency-agents catalog + path traversal protection
  const catRes = await fetch(`${BASE}/api/agency-agents`);
  assert.equal(catRes.status, 200);
  const badPathRes = await fetch(`${BASE}/api/agency-agents?path=../../etc/passwd`);
  assert.equal(badPathRes.status, 400);
});