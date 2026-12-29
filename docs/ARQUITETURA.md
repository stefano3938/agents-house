# Arquitetura Técnica e Tecnologias Utilizadas

## 1. Diagrama Arquitetural (v0.5.0 · 100% Web)

```mermaid
flowchart LR
  subgraph Client["Navegador do Usuário"]
    UI["Next.js React UI + Motion + SSE Live Reader"]
    Canvas["Canvas 2D Pixel Art 16-bit (reage às ferramentas ao vivo)"]
    Guest["Modo Visitante (localStorage + IndexedDB)"]
    UI <--> Canvas
    UI <--> Guest
  end

  subgraph Server["Backend Next.js 16 (Vercel Functions)"]
    AuthAPI["GET/POST /api/auth/* — Better Auth (E-mail + Google OAuth)"]
    HouseAPI["CRUD /api/house, /agents, /cabinet, /wardrobe"]
    ExtractAPI["POST /api/cabinet/extract — unpdf (PDF) + mammoth (DOCX)"]
    KeysAPI["GET/PUT/DELETE /api/keys — AES-256-GCM"]
    RunAPI["POST /api/agents/run — ToolLoopAgent.stream() SSE + Indexador BM25"]
    McpAPI["GET/POST /api/mcp — Streamable HTTP + Bearer Token"]
    HealthAPI["GET /api/health & GET /api/models"]
  end

  subgraph Data["Banco de Dados e Provedores"]
    Neon[("Neon Postgres + Drizzle ORM")]
    Groq["Groq Cloud (openai/gpt-oss-120b · grátis no backend)"]
    CloudLLMs["OpenAI · Anthropic · Gemini · OpenRouter · HTTPS Compatível"]
    LiveWeb["Ferramentas ao vivo (AI Gateway, OpenRouter, HN, GitHub, arXiv)"]
  end

  UI --> AuthAPI
  UI --> HouseAPI
  UI --> ExtractAPI
  UI --> KeysAPI
  UI --> RunAPI
  UI --> McpAPI
  AuthAPI --> Neon
  HouseAPI --> Neon
  KeysAPI --> Neon
  RunAPI --> Neon
  McpAPI --> Neon
  RunAPI --> Groq
  RunAPI --> CloudLLMs
  RunAPI --> LiveWeb
```

## 2. Stack Tecnológica (v0.5.0)

- **Next.js 16 + React 19 + TypeScript 5:** App Router e rotas API serverless tipadas (Node.js 22+).
- **Neon Postgres + Drizzle ORM + Better Auth:** banco relacional serverless, autenticação e-mail/senha + Google OAuth e persistência de casas, agentes, Armário Drive, Guarda-Roupa e histórico (`task_runs`).
- **Cofre AES-256-GCM (`src/lib/crypto.ts`):** chaves de API e tokens MCP criptografados em repouso no banco.
- **Vercel AI SDK 7 (`ai`) + `@ai-sdk/*` + Zod v4:** `ToolLoopAgent` em modo JSON e **streaming SSE ao vivo (`stream()`)**, ferramentas de pesquisa ao vivo e indexador inteligente `src/lib/cabinet-context.ts`.
- **Extração de Documentos (`unpdf` + `mammoth`):** extração pura em JavaScript/Node de `.pdf` e `.docx` no servidor (`POST /api/cabinet/extract`, até 10 MB / 120.000 caracteres).
- **Tailwind CSS v4 + Motion (`motion/react`):** Design System arquitetônico em vermelho (`#C4252D`), branco (`#FFFFFF` / `#F7F4F2`) e grafite (`#1A1616`) sem emojis.
- **HTML5 Canvas 2D (`src/lib/house-renderer.ts` + `src/lib/pixel-animals.ts`):** casa 16-bit estilo Overworld com 8 animais em pixel art animado reagindo em tempo real às ferramentas.
- **`@vercel/functions` (`metric()`):** observabilidade de execuções, streaming, extração de arquivos, banco, chaves e MCP.
- **24 Skills Versionadas (`.agents/skills/`):** governança técnica de Design, Motion AI, AI SDK, Storage, Auth, Métricas, Deploy e Verificação salvas no repositório.
- **Blindagem de Execução & Rede (src/lib/run-safety.ts + src/lib/public-fetch.ts):** triagem heurística de instruções suspeitas (gents_house.task.blocked), limites de capacidade, rejeição de respostas vazias/truncadas e proteção SSRF em nível de socket com ipaddr.js + undici.
- **Casa Cheia & Revisão de Cadeias (src/lib/house-layout.ts + src/lib/chain-review.ts):** layout para 1–8 agentes com pathfinding no piso, verificação textual de repasses (minChars + equiredTerms) e estimativa de custo/tokens persistida em 	ask_runs.execution_details.
