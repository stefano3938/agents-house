# Ação 4 — Arquitetura Técnica e Tecnologias Utilizadas

## 1. Diagrama Arquitetural da Solução (Passo 9)

```mermaid
flowchart LR
  subgraph Client["Navegador do Usuário (v1 Zero-DB)"]
    UI["Next.js React UI\nLogin · Assistente · Painéis"]
    Canvas["Canvas 2D Interativo\nEscritório · Quartos · Sala\nArmário · Guarda-Roupa"]
    LS["localStorage\nSessão · Planta · Agentes\nChaves BYOK · Auditoria"]
    IDB["IndexedDB\nArmário (Drive Local)\nGuarda-Roupa (Skills)"]
    UI <--> Canvas
    UI <--> LS
    UI <--> IDB
  end

  subgraph Vercel["Vercel Functions (Stateless App Router)"]
    RunAPI["POST /api/agents/run\nZod + Guarda PII/LGPD\nVercel AI SDK 7"]
    TestAPI["POST /api/connections/test\nValidação de API / OpenCode"]
    McpAPI["GET/POST /api/mcp\nServidor MCP JSON-RPC 2.0"]
    HealthAPI["GET /api/health"]
    Metrics["@vercel/functions\nmetric() Observabilidade"]
    RunAPI --> Metrics
    TestAPI --> Metrics
    McpAPI --> Metrics
  end

  subgraph Providers["Provedores de IA & Runtimes"]
    CloudLLMs["OpenAI · Anthropic\nGoogle Gemini · OpenRouter\nCompatível OpenAI"]
    OpenCode["OpenCode Local\nopencode serve (loopback)"]
    Sim["Modo Simulação Transparente\n(sem chave externa)"]
  end

  subgraph ExternalMCP["Clientes MCP Externos"]
    Antigravity["Google Antigravity\nmcp_config.json"]
    OpenCodeCLI["OpenCode CLI\nopencode mcp add"]
    CodexCLI["OpenAI Codex CLI\ncodex mcp add"]
    Stdio["mcp-server/index.mjs\nPonte MCP Local (stdio)"]
  end

  UI -->|"HTTPS (sem persistência em BD)"| RunAPI
  UI --> TestAPI
  UI --> McpAPI
  RunAPI --> CloudLLMs
  RunAPI --> OpenCode
  RunAPI --> Sim
  Antigravity --> McpAPI
  OpenCodeCLI --> McpAPI
  CodexCLI --> McpAPI
  Antigravity -.-> Stdio
  OpenCodeCLI -.-> Stdio
  CodexCLI -.-> Stdio
```

---

## 2. Stack Tecnológica e Justificativa (Passo 10)

| Camada | Tecnologia | Versão / Papel | Justificativa Técnica |
| --- | --- | --- | --- |
| **Framework Full-Stack** | Next.js (App Router) + React + TypeScript | Next 16 / React 19 / TS 5 | Tipagem estrita ponta a ponta, rotas API serverless integradas e deploy nativo na Vercel |
| **Estilização e Design System** | Tailwind CSS v4 + Tokens CSS | Paleta Paper / Juniper / Gold | Inspirada no `DESIGN.md` do `NosytLabs/agent-office`, com alto contraste WCAG AA e suporte a `prefers-reduced-motion` |
| **Motor Visual da Casa** | HTML5 Canvas 2D (HiDPI) | `src/lib/house-renderer.ts` | Renderização fluida em 60 fps sem dependências pesadas de engine 3D, interatividade direta por clique |
| **Orquestração de IA** | Vercel AI SDK (`ai`) + provedores `@ai-sdk/*` | AI SDK 7 (`generateText`) | Interface unificada para OpenAI, Anthropic, Google Gemini, OpenRouter e endpoints compatíveis |
| **Validação de Contratos** | Zod | v4 | Validação rigorosa de payloads nas APIs, prevenindo entradas malformadas e excessos de tamanho |
| **Persistência Local (Zero-DB v1)** | IndexedDB + `localStorage` | `src/lib/storage.ts` | Cumpre integralmente a arquitetura sem banco de dados na v1, com fallback seguro e exportação JSON |
| **Interoperabilidade de Agentes** | Model Context Protocol (MCP) | JSON-RPC 2.0 HTTP (`/api/mcp`) + stdio (`mcp-server/index.mjs`) | Permite que Antigravity, OpenCode e Codex leiam/gravem no Armário e atualizem status na casa |
| **Observabilidade** | `@vercel/functions` (`metric()`) | v4 | Instrumentação leve de volume e latência das execuções de agentes, testes de conexão e chamadas MCP |
| **Testes Automatizados** | `node:test` + `assert/strict` | Node.js 22 nativo | Testes rápidos, sem bloat de framework externo, validando MCP stdio, governança e endpoints |

---

## 3. Fluxo de Segurança e Privacidade (Zero-DB v1)

1. **Isolamento de credenciais:** as chaves de API inseridas pelo usuário ficam restritas ao `localStorage` do navegador e trafegam exclusivamente via HTTPS no corpo da requisição para `/api/agents/run`, que é **stateless** e jamais persiste ou imprime chaves em log.
2. **Proteção de loopback no OpenCode:** seguindo as boas práticas de segurança do `NosytLabs/agent-office`, o conector `opencode-local` recusa qualquer host que não seja `127.0.0.1`, `localhost` ou `[::1]`, mitigando riscos de SSRF.
3. **Pré-verificação LGPD:** toda delegação passa por `inspectPromptGovernance()` no cliente (feedback visual imediato) e novamente no servidor (defesa em profundidade), detectando e opcionalmente mascarando CPF, CNPJ, e-mails, telefones, cartões e chaves de API vazadas.
4. **Cabeçalhos HTTP defensivos:** configurados em `next.config.ts` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy` e `poweredByHeader: false`).
