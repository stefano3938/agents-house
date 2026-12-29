# Guia de Integrações — APIs de IA, OpenCode, Codex e Antigravity (MCP)

O **Agents House** suporta três modos de integração complementares, sem exigir banco de dados na v1:

## 1. Provedores de IA em Nuvem e Compatíveis (BYOK)

Na tela **Assistente** ou na aba **APIs / MCP**, conecte sua própria chave (armazenada apenas no navegador):
- **OpenAI API** (`gpt-4.1-mini`, `gpt-4.1`, `o4-mini`, etc.)
- **Anthropic Claude API** (`claude-sonnet-4-5`, `claude-haiku-4-5`, etc.)
- **Google Gemini API** (`gemini-2.5-flash`, `gemini-2.5-pro`, etc.)
- **OpenRouter** (acesso unificado multi-provedor)
- **Endpoint Compatível OpenAI** (Ollama, LM Studio, Azure OpenAI ou gateway privado)
- **Modo Demonstração (Simulação Local)** — funciona imediatamente sem chave externa, lendo os arquivos reais do Armário.

## 2. Integração com OpenCode Local (`opencode serve`)

Inspirada no *OpenCode Session Handoff* do repositório [NosytLabs/agent-office](https://github.com/NosytLabs/agent-office):

1. Inicie o servidor HTTP local do OpenCode na sua máquina:
   ```powershell
   opencode serve --port 4096
   ```
2. No Agents House, acesse **APIs / MCP**, escolha **OpenCode Local (`opencode serve`)**, informe `http://127.0.0.1:4096` e clique em **Testar Conexão**.
3. Ao delegar uma tarefa, o Agents House consulta `/global/health`, cria ou reutiliza a sessão pareada e entrega o prompt em `POST /session/<id>/prompt_async`.
4. Por segurança, o servidor rejeita qualquer URL fora de loopback (`127.0.0.1`, `localhost` ou `[::1]`) e nunca aprova permissões de terminal automaticamente.

## 3. Servidor MCP do Agents House (Antigravity, OpenCode e Codex CLI)

O **Agents House** expõe ferramentas e recursos no padrão **Model Context Protocol (JSON-RPC 2.0)** por dois transportes:
- **Streamable HTTP (nuvem/local):** `POST /api/mcp` e `GET /api/mcp`
- **Stdio local (CLI):** `node mcp-server/index.mjs` (ou `npm run mcp`)

### Ferramentas MCP Disponíveis
| Ferramenta | Finalidade |
| --- | --- |
| `list_house_agents` | Lista os agentes presentes na casa, cômodo e status atual |
| `report_agent_status` | Permite que Antigravity, OpenCode ou Codex reportem atividade visual na casa |
| `read_cabinet_files` | Lê notas e documentos do Armário compartilhado |
| `save_to_cabinet` | Salva entregas, análises e resumos no Armário da casa |
| `delegate_house_task` | Registra novas delegações na fila da casa |

### Como conectar no Google Antigravity
Adicione em `~/.gemini/config/mcp_config.json` (ou via **Plugins → MCP Servers → + Custom**):
```json
{
  "mcpServers": {
    "agents-house": {
      "serverUrl": "https://SEU-DEPLOY.vercel.app/api/mcp"
    }
  }
}
```

### Como conectar no OpenCode CLI
```bash
opencode mcp add agents-house --url https://SEU-DEPLOY.vercel.app/api/mcp
```

### Como conectar no OpenAI Codex CLI
```bash
codex mcp add agents-house --url https://SEU-DEPLOY.vercel.app/api/mcp
```
Ou localmente via stdio em `~/.codex/config.toml`:
```toml
[mcp_servers.agents_house]
command = "node"
args = ["C:/Users/Aluno/Documents/agents-house/mcp-server/index.mjs"]
```