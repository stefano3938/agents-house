# Arquitetura Técnica e Tecnologias Utilizadas

## 1. Diagrama Arquitetural (v0.3.0 · 100% Web)

```mermaid
flowchart LR
  subgraph Client["Navegador do Usuário"]
    UI["Next.js React UI + Motion"]
    Canvas["Canvas 2D Pixel Art 16-bit"]
    Guest["Modo Visitante (localStorage + IndexedDB)"]
    UI <--> Canvas
    UI <--> Guest
  end

  subgraph Server["Backend Next.js 16 (Vercel Functions)"]
    AuthAPI["GET/POST /api/auth/* — Better Auth"]
    HouseAPI["CRUD /api/house, /agents, /cabinet, /wardrobe"]
    KeysAPI["GET/PUT/DELETE /api/keys — AES-256-GCM"]
    RunAPI["POST /api/agents/run — Zod + Vercel AI SDK 7"]
    McpAPI["GET/POST /api/mcp — Streamable HTTP + Bearer Token"]
    HealthAPI["GET /api/health"]
  end

  subgraph Data["Banco de Dados e Provedores"]
    Neon[("Neon Postgres + Drizzle ORM")]
    CloudLLMs["OpenAI · Anthropic · Gemini · OpenRouter · HTTPS Compatível"]
    Sim["Modo Demonstração"]
  end

  UI --> AuthAPI
  UI --> HouseAPI
  UI --> KeysAPI
  UI --> RunAPI
  UI --> McpAPI
  AuthAPI --> Neon
  HouseAPI --> Neon
  KeysAPI --> Neon
  RunAPI --> Neon
  McpAPI --> Neon
  RunAPI --> CloudLLMs
  RunAPI --> Sim
```

## 2. Stack Tecnológica

- **Next.js 16 + React 19 + TypeScript 5:** App Router e rotas API tipadas.
- **Neon Postgres + Drizzle ORM + Better Auth:** banco relacional serverless, sessões autenticadas e persistência de casas, agentes, Armário Drive, Guarda-Roupa e histórico.
- **Cofre AES-256-GCM (`src/lib/crypto.ts`):** chaves de API e tokens MCP criptografados em repouso no banco.
- **Tailwind CSS v4 + Motion (`motion/react`):** Design System arquitetônico em vermelho (`#C4252D`) e branco (`#FFFFFF` / `#F7F4F2`).
- **HTML5 Canvas 2D (`src/lib/house-renderer.ts` + `src/lib/pixel-animals.ts`):** casa 16-bit estilo Overworld com 8 animais em pixel art animado.
- **Vercel AI SDK 7 (`ai`) + `@ai-sdk/*` + Zod v4:** orquestração multi-provedor e validação estrita.
- **`@vercel/functions` (`metric()`):** observabilidade de execuções, banco, chaves e MCP.