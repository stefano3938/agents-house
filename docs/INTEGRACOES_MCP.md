# Guia de Integrações — Chaves de API Criptografadas, Motor Groq e Servidor MCP Web

O **Agents House (v0.4.0)** roda **100% na web**, sem exigir binários locais ou servidores loopback.

## 1. Motor Gratuito no Backend + Cofre Criptografado de Chaves de API (BYOK · AES-256-GCM)

Na montagem da casa ou na aba **Conexões**, você pode usar o motor gratuito já ativo ou cadastrar suas chaves próprias (catálogo atualizado ao vivo via `GET /api/models`):
- **IA Aberta no Backend (Groq Cloud — Grátis):** `openai/gpt-oss-120b` (padrão), `openai/gpt-oss-20b`, `qwen/qwen3.8-27b` com failover automático e streaming SSE sem precisar de chave própria.
- **Google Gemini API:** `gemini-helium`, `gemini-4-neon`, `gemini-4-hydrogen`, `gemini-4-carbon`, `gemini-3.8-flash`
- **OpenAI API:** `gpt-6.2-sol`, `gpt-6.3-astra`, `gpt-6.1-terra`, `gpt-6-luna`, `gpt-5.6-sol`
- **Anthropic Claude API:** `claude-sonnet-5-6`, `claude-opus-5-6`, `claude-haiku-5-5`, `claude-fable-5-2`
- **OpenRouter:** acesso multi-provedor com modelos atuais e opções `:free` (`google/gemma-4-31b-it:free`)
- **Endpoint HTTPS Compatível OpenAI:** Groq, Azure OpenAI, Together ou gateway HTTPS público (proteção SSRF bloqueia HTTP e IPs privados/localhost)
- **Modo Demonstração (Simulação):** funciona offline com streaming progressivo e leitura real dos arquivos do Armário.

**Segurança:** em contas autenticadas (Better Auth + Neon Postgres), cada chave é criptografada com **AES-256-GCM** no servidor (`src/lib/crypto.ts`) antes de ser gravada na tabela `provider_keys`. O navegador recebe apenas a dica mascarada (ex.: `sk-p••••4a9f`), e as rotas `/api/agents/run` e `/api/connections/test` descriptografam a chave apenas em memória durante a chamada ao provedor.

## 2. Servidor MCP 100% Web (Streamable HTTP + Bearer Token)

O **Agents House** expõe um servidor **Model Context Protocol (JSON-RPC 2.0 Streamable HTTP)** persistido diretamente no **Neon Postgres**:
- **Endpoint HTTPS:** `https://agents-house.vercel.app/api/mcp`
- **Autenticação:** cabeçalho `Authorization: Bearer <token-mcp-da-sua-casa>` (gerado automaticamente por casa e rotacionável a qualquer momento na aba **Conexões** via `/api/mcp/token`). Nunca exiba seu token em apresentações públicas.

### Ferramentas MCP Disponíveis
| Ferramenta | Finalidade |
| --- | --- |
| `list_house_agents` | Lista os agentes presentes na casa, animal, status atual e total de tarefas |
| `report_agent_status` | Atualiza ao vivo o status e a ação de um agente na casa no Neon Postgres |
| `read_cabinet_files` | Lê notas e documentos (incluindo PDFs/DOCX extraídos) do Armário Drive persistido da casa |
| `save_to_cabinet` | Salva entregas, análises e resumos diretamente no Armário Drive da casa |
| `delegate_house_task` | Registra uma tarefa delegada no histórico (`task_runs`) e move o agente para trabalho |

### Como conectar no Google Antigravity
Adicione em `mcp_config.json` (ou via **Plugins -> MCP Servers -> + Custom**):
```json
{
  "mcpServers": {
    "agents-house": {
      "serverUrl": "https://agents-house.vercel.app/api/mcp",
      "headers": {
        "Authorization": "Bearer SEU_TOKEN_MCP"
      }
    }
  }
}
```

### Como conectar no OpenAI Codex
```bash
codex mcp add agents-house \
  --url "https://agents-house.vercel.app/api/mcp" \
  --header "Authorization: Bearer SEU_TOKEN_MCP"
```

### Como conectar no Cursor / Clientes MCP HTTP
```json
{
  "mcpServers": {
    "agents-house": {
      "url": "https://agents-house.vercel.app/api/mcp",
      "transport": "streamable-http",
      "headers": {
        "Authorization": "Bearer SEU_TOKEN_MCP"
      }
    }
  }
}
```