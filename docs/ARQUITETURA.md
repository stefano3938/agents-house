# Arquitetura Técnica e Tecnologias Utilizadas

## 1. Diagrama Arquitetural

```mermaid
flowchart LR
  subgraph Client["Navegador do Usuário (v1 Zero-DB)"]
    UI["Next.js React UI + Motion"]
    Canvas["Canvas 2D Interativo"]
    LS["localStorage: Sessão, Agentes e Chaves BYOK"]
    IDB["IndexedDB: Armário Drive e Guarda-Roupa"]
    UI <--> Canvas
    UI <--> LS
    UI <--> IDB
  end

  subgraph Server["Rotas Serverless Next.js (Stateless)"]
    RunAPI["POST /api/agents/run — Zod + Vercel AI SDK 7"]
    TestAPI["POST /api/connections/test"]
    McpAPI["GET/POST /api/mcp — JSON-RPC 2.0"]
    HealthAPI["GET /api/health"]
  end

  subgraph Providers["Provedores de IA"]
    CloudLLMs["OpenAI · Anthropic · Gemini · OpenRouter"]
    OpenCode["OpenCode Local (loopback)"]
    Sim["Modo Demonstração Local"]
  end

  UI --> RunAPI
  UI --> TestAPI
  UI --> McpAPI
  RunAPI --> CloudLLMs
  RunAPI --> OpenCode
  RunAPI --> Sim
```

## 2. Stack Tecnológica

- **Next.js 16 + React 19 + TypeScript 5:** App Router e rotas API tipadas.
- **Tailwind CSS v4 + Motion (`motion/react`):** Design System arquitetônico em vermelho (`#C4252D`) e branco (`#FFFFFF` / `#F7F4F2`) com cantos vivos e animações físicas leves.
- **HTML5 Canvas 2D (`src/lib/house-renderer.ts`):** planta pixel-art estúdio com agentes ilustrados no estilo Orca.
- **Vercel AI SDK 7 (`ai`) + `@ai-sdk/*` + Zod v4:** orquestração unificada de provedores e validação estrita de entrada.
- **IndexedDB + `localStorage`:** armazenamento zero-DB na v1.
- **`@vercel/functions` (`metric()`):** observabilidade de execuções e latência.
