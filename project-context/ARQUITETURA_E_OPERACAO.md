# Arquitetura, Mapa de Arquivos e Operação

## 1. Stack Atual (`v0.5.0` · 100% Web)
- **Runtime / Framework:** Node.js 22+, Next.js 16.5.3 (App Router + Turbopack), React 19, TypeScript 5.8
- **Banco de Dados & ORM:** Neon Postgres (`@neondatabase/serverless`, provisionado na Vercel Marketplace em `iad1`) + `drizzle-orm` + `drizzle-kit`
- **Autenticação & Segurança:** `better-auth` (e-mail + senha com Drizzle adapter + cookies HTTP-only) + cofre próprio `AES-256-GCM` (`src/lib/crypto.ts`) para chaves de API e tokens MCP
- **Estilização e Animação:** Tailwind CSS v4 (`@theme inline`, `Space Grotesk`, `IBM Plex Sans`, `IBM Plex Mono`) + `motion@15.0.3` (`motion/react`)
- **IA e Validação:** Vercel AI SDK 7 (`ai`, `@ai-sdk/openai`, `@ai-sdk/anthropic`, `@ai-sdk/google`, `@ai-sdk/openai-compatible`) + `zod@4`
- **Observabilidade:** `@vercel/functions` (`metric()`)
- **Modo Visitante:** fallback opcional em `localStorage` + `IndexedDB` para acesso demonstrativo sem conta

## 2. Schema Relacional no Neon Postgres (`src/db/schema.ts`)
- **Better Auth:** `user` (com `organization`, `role`), `session`, `account`, `verification`
- **Domínio Agents House:**
  - `houses`: casa do usuário, provedor padrão, modelos JSON, `customBaseUrl`, hash/cifra/hint do Bearer Token MCP, `setupComplete`
  - `house_agents`: até 8 agentes por casa, `systemPrompt` (48.000 chars), `animalId`, status/ação atual e estatísticas
  - `provider_keys`: chaves de API criptografadas com `AES-256-GCM` + `keyHint` mascarado (único por `(house_id, provider)`)
  - `cabinet_files`: arquivos Markdown/JSON/notas/uploads/links Google Drive do Armário Drive
  - `wardrobe_items`: personas, templates e skills do Guarda-Roupa
  - `task_runs`: histórico de delegações individuais, cadeias multi-agente e tarefas registradas via MCP

## 3. Rotas de API Serverless (`100% Web`)
- `GET /api/health` — Saúde da aplicação, versão (`0.5.0`), status do banco Neon e auth.
- `GET|POST /api/auth/[...all]` — Endpoints Better Auth (`sign-up`, `sign-in`, `sign-out`, `get-session`, `ok`).
- `GET|PATCH|POST /api/house` — Carrega, atualiza ou conclui setup inicial da casa (criptografa chaves recebidas).
- `POST /api/agents` & `PATCH|DELETE /api/agents/[id]` — CRUD de agentes persistidos no Neon.
- `GET|PUT|DELETE /api/keys` — Cofre de chaves de API (`PUT` criptografa em AES-256-GCM; `GET` retorna apenas hints mascarados).
- `POST /api/cabinet` & `PATCH|DELETE /api/cabinet/[id]` — Persistência do Armário Drive no Neon (até 120.000 chars/arquivo).
- `POST /api/cabinet/extract` — Extração real no servidor de `.pdf` (`unpdf`), `.docx` (`mammoth`) e texto com métricas `metric()`.
- `POST /api/wardrobe` & `DELETE /api/wardrobe/[id]` — Persistência do Guarda-Roupa no Neon.
- `GET|POST /api/mcp/token` — Revela ou rotaciona o Bearer Token MCP (`ah_mcp_...`) da casa.
- `GET|POST /api/mcp` — Servidor MCP Streamable HTTP (JSON-RPC 2.0) autenticado por Bearer Token ou sessão Better Auth, gravando direto no Neon Postgres.
- `POST /api/agents/run` — Executa agente em JSON ou **Streaming SSE (`stream: true`)** com AI SDK 7 `ToolLoopAgent.stream()` + indexação inteligente `src/lib/cabinet-context.ts` (24k integral / até 120k indexado) + ferramentas ao vivo em `src/lib/agent-tools.ts` (`search_live_ai_models`, `search_live_web`, `fetch_public_url`, `search_house_cabinet`), data atual injetada, limite de 4.096 tokens, descriptografia automática da chave no Neon e persistência em `task_runs`.
- `POST /api/connections/test` — Testa chave salva no cofre ou chave digitada; bloqueia HTTP/IPs locais em endpoints compatíveis (SSRF guard).
- `GET /api/models` — Catálogo ao vivo de modelos atuais (Gemini 4/Helium, GPT-6, Claude 5.6, OpenRouter + `:free`), status do Google OAuth e status do Llama no Backend (`src/lib/backend-llama.ts`).
- `GET /api/agency-agents` — Catálogo ao vivo de `msitarzewski/agency-agents` + parser `.md`.

## 4. Mudanças da v0.5.0

- Em bancos já existentes, aplicar [a migração aditiva](../scripts/upgrade-v050.sql) antes de colocar o novo código em execução. A coluna JSONB opcional `task_runs.execution_details` guarda a verificação da entrega, tokens de entrada e saída, custo estimado em dólares e fonte da tarifa. Registros anteriores continuam legíveis.
- A rota de execução aceita `handoff` com `minChars` e `requiredTerms` nas etapas intermediárias. A resposta JSON e o evento SSE `done` trazem `details`. A verificação em `src/lib/chain-review.ts` compara texto sem diferenciar acentos e maiúsculas. O cliente só inicia a próxima etapa se receber uma verificação sem pendências. A última etapa não exige repasse.
- O custo é uma referência baseada nas tarifas por token do catálogo do OpenRouter ou Vercel AI Gateway com cache de uma hora. Sem correspondência exata, o custo fica indisponível. A estimativa não inclui descontos, cache de tokens nem operações acessórias. Simulação e motor incluído têm custo zero para o usuário.
- O módulo `src/lib/house-layout.ts` distribui os lugares e calcula trajetos no piso. O deslocamento manual vale enquanto o canvas estiver aberto e o agente estiver livre. Preserva-se a preferência de mesa e cama quando disponível.

### Verificação antes da publicação

- `tests/run-safety.test.mjs` verifica instruções suspeitas, ferramentas ausentes, limites de rede e classificação de erros sem enviar os exemplos a modelos externos.
- `tests/api-e2e.test.mjs` usa conta temporária no Neon e um provedor de teste para validar autenticação, rotação do token MCP, erros no streaming e ausência de entregas falsas no histórico.
- No modo visitante, as chaves ficam em memória e precisam ser informadas novamente após recarregar. O MCP aceita sessão autenticada ou o cabeçalho Bearer. Não envie tokens em URLs.
- O servidor seleciona as ferramentas para cada briefing. A busca no Armário fica restrita aos anexos, a leitura de páginas aceita links HTTPS explícitos do briefing e a pesquisa pública usa termos presentes no pedido. Endereços personalizados devem usar HTTPS na porta padrão, sem credenciais nem redirecionamentos.
- O app produz texto, planos e exemplos de código. Não dispõe de um executor de código ou de uma infraestrutura para treinamento de modelos. Na cadeia, a entrega validada de uma etapa alimenta a seguinte. Uma falha interrompe os repasses.
- A triagem de instruções é heurística e pode errar. Acompanhar bloqueios com a métrica `agents_house.task.blocked` e revisar os casos antes de ampliar permissões. Reexecutar `npm run typecheck`, `npm run build`, `npm test` e `npm audit` antes de publicar.

## 5. Comandos e Notas do Ambiente Windows
```powershell
npm run db:push     # Aplica schema Drizzle no Neon Postgres
npm run dev         # Servidor local http://localhost:3000
npm run typecheck   # tsc --noEmit
npm run build       # Build Next.js 16
npm test            # E2E completo + suíte de QA de qualidade dos agentes (tests/agent-quality.test.mjs)
npx vercel deploy --prod --yes   # Deploy em produção
```
- **Nota Windows (UTF-8 sem BOM):** ao gravar arquivos por scripts no PowerShell 5.1, evitar BOM em JSON/TS.
- **Nota GitHub nesta máquina:** quando `git.exe` não estiver no PATH, usar o launcher oficial `gh.cmd` via API REST Git (`blobs`/`trees`/`commits`/`refs`).
