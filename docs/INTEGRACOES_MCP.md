# Guia de Integrações — Chaves de API Criptografadas e Servidor MCP Web

O **Agents House (v0.3.0)** roda **100% na web**, sem exigir binários locais ou servidores loopback.

## 1. Cofre Criptografado de Chaves de API (BYOK · AES-256-GCM)

Na montagem da casa ou na aba **Conexões**, cadastre suas chaves dos provedores suportados:
- **OpenAI API** (`gpt-4.1-mini`, `gpt-4.1`, `gpt-4o-mini`, `o4-mini`)
- **Anthropic Claude API** (`claude-sonnet-4-5`, `claude-haiku-4-5`, `claude-opus-4-5`)
- **Google Gemini API** (`gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.0-flash`)
- **OpenRouter** (acesso unificado multi-provedor)
- **Endpoint HTTPS Compatível OpenAI** (Groq, Azure OpenAI, Together ou gateway HTTPS próprio — bloqueia HTTP e IPs privados/localhost)
- **Modo Demonstração (Simulação)** — funciona imediatamente sem chave externa, lendo os arquivos reais do Armário.

**Segurança:** em contas autenticadas (Better Auth + Neon Postgres), cada chave é criptografada com **AES-256-GCM** no servidor (`src/lib/crypto.ts`) antes de ser gravada na tabela `provider_keys`. O navegador recebe apenas a dica mascarada (ex.: `sk-p••••4a9f`), e as rotas `/api/agents/run` e `/api/connections/test` descriptografam a chave apenas em memória durante a chamada ao provedor.

## 2. Servidor MCP 100% Web (Streamable HTTP + Bearer Token)

O **Agents House** expõe um servidor **Model Context Protocol (JSON-RPC 2.0 Streamable HTTP)** persistido diretamente no **Neon Postgres**:
- **Endpoint HTTPS:** `https://agents-house.vercel.app/api/mcp`
- **Autenticação:** cabeçalho `Authorization: Bearer <token-mcp-da-sua-casa>` (gerado automaticamente por casa e rotacionável a qualquer momento na aba **Conexões** via `/api/mcp/token`).

### Ferramentas MCP Disponíveis
| Ferramenta | Finalidade |
| --- | --- |
| `list_house_agents` | Lista os agentes presentes na casa, animal, status atual e total de tarefas |
| `report_agent_status` | Atualiza ao vivo o status e a ação de um agente na casa no Neon Postgres |
| `read_cabinet_files` | Lê notas e documentos do Armário Drive persistido da casa |
| `save_to_cabinet` | Salva entregas, análises e resumos diretamente no Armário Drive da casa |
| `delegate_house_task` | Registra uma tarefa delegada no histórico (`task_runs`) e move o agente para trabalho |

### Como conectar no Google Antigravity
Adicione em `mcp_config.json` (ou via **Plugins → MCP Servers → + Custom**):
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
