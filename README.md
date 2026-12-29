# Agents House

**Ambiente visual interativo em 2D para criar, organizar e delegar tarefas a agentes de IA dentro de uma casa viva — com Armário (Drive local), Guarda-Roupa de skills, Governança Ética (LGPD) e servidor MCP para Antigravity, OpenCode e Codex CLI.**

- **Aplicação publicada (Vercel):** [https://agents-house.vercel.app](https://agents-house.vercel.app)
- **Repositório (GitHub):** [https://github.com/stefano3938/agents-house](https://github.com/stefano3938/agents-house)
- **Base de inspiração:** [NosytLabs/agent-office](https://github.com/NosytLabs/agent-office) (Licença MIT)
- **Arquitetura v1:** Zero banco de dados (`localStorage` + `IndexedDB` + Vercel Functions stateless)

![Tela principal da Agents House](docs/evidencias/02-casa-interativa-delegacao.png)

---

## 1. Problema de Negócio e Solução

Equipes organizacionais frequentemente utilizam IA de maneira dispersa em abas isoladas, sem visibilidade sobre tarefas delegadas, sem reutilização estruturada de documentos internos e sob risco de envio involuntário de dados pessoais (LGPD) ou credenciais para APIs externas.

O **Agents House** centraliza a orquestração de agentes em uma **planta interativa de casa**:
- **Login inicial (local na v1)** levando ao **Assistente de Montagem da Casa** (*Casa Estúdio*, *Sobrado Completo* ou *Loft Colaborativo*).
- **Escolha flexível da equipe (1 a 8 agentes):** Pesquisador Estratégico, Redator Corporativo, Engenheiro de Software, Analista de Processos, Auditor Ético & QA, Coordenador de Operações ou perfis personalizados.
- **Cômodos e móveis interativos:** Escritório com mesas e monitores animados, Quartos com camas (onde agentes descansam), Sala de Estar com café, plantas, luminária e o gato Pipoca, **Guarda-Roupa** (personas, templates de prompt, skills e trajes) e **Armário (Drive da Casa)** (pastas, notas Markdown/JSON, upload de arquivos em `IndexedDB` e links do Google Drive).
- **Delegação individual ou Cadeia Multi-Agente:** o agente consulta visualmente o Armário quando há documentos anexados, caminha até sua Mesa de Trabalho durante a execução e aguarda aprovação humana na Sala quando o modo *Human-in-the-Loop* está ativo.
- **Governança, Ética e Privacidade (LGPD):** detector de PII e chaves de API no cliente e no servidor com anonimização automática, métricas honestas ("Não reportado" quando ausentes), selo de origem IA e trilha de auditoria exportável em CSV/JSON.

---

## 2. Arquitetura da Solução

```mermaid
flowchart LR
  subgraph Browser["Navegador (Zero-DB v1)"]
    UI["Next.js React UI"]
    Canvas["Canvas 2D Interativo"]
    Local["localStorage + IndexedDB\n(Armário Drive & Guarda-Roupa)"]
    UI <--> Canvas
    UI <--> Local
  end

  subgraph Server["Vercel Functions (Stateless)"]
    Run["POST /api/agents/run\nZod + Guarda LGPD + AI SDK 7"]
    Test["POST /api/connections/test"]
    Mcp["GET/POST /api/mcp\nJSON-RPC 2.0 MCP Server"]
    Health["GET /api/health"]
  end

  subgraph AI["Provedores & Runtimes"]
    Cloud["OpenAI · Anthropic · Gemini\nOpenRouter · Compatível"]
    OC["OpenCode Local\n(opencode serve loopback)"]
    Sim["Modo Demonstração Transparente"]
  end

  subgraph Clients["Clientes MCP Externos"]
    AG["Google Antigravity"]
    OCC["OpenCode CLI"]
    CDX["OpenAI Codex CLI"]
  end

  UI --> Run
  UI --> Test
  UI --> Mcp
  Run --> Cloud
  Run --> OC
  Run --> Sim
  AG --> Mcp
  OCC --> Mcp
  CDX --> Mcp
```

Documentação detalhada em [`docs/`](docs/):
- [Planejamento, Problema de Negócio e RF/RNF](docs/PLANEJAMENTO.md)
- [Arquitetura Técnica e Segurança](docs/ARQUITETURA.md)
- [Governança, Ética, Acessibilidade (WCAG 2.1 AA) e Referências ABNT](docs/GOVERNANCA_ETICA_ACESSIBILIDADE.md)
- [Guia de Integrações: APIs, OpenCode, Codex e Antigravity (MCP)](docs/INTEGRACOES_MCP.md)
- [Roteiro de Apresentação Técnica](docs/APRESENTACAO_ROTEIRO.md)
- [Relatório Técnico Completo (PDF — Desafio Sprint 08)](docs/seunomecompleto_desafiosprint08.pdf)

---

## 3. Evidências Visuais (Aplicação Publicada)

| Login Inicial & Privacidade Zero-DB | Armário (Drive Local da Casa) |
| :---: | :---: |
| ![Login](docs/evidencias/01-login-inicial.png) | ![Armário Drive](docs/evidencias/03-armario-drive-casa.png) |

| Integrações (APIs BYOK, OpenCode e MCP) | Governança, Ética e Detector LGPD |
| :---: | :---: |
| ![Integrações MCP](docs/evidencias/04-integracoes-apis-mcp.png) | ![Governança LGPD](docs/evidencias/05-governanca-etica-lgpd.png) |

---

## 4. Integração com OpenCode, Codex e Antigravity (MCP)

O Agents House expõe um servidor **Model Context Protocol (MCP)** em `https://agents-house.vercel.app/api/mcp` (Streamable HTTP) e também inclui um servidor local stdio em `mcp-server/index.mjs`.

- **Google Antigravity (`~/.gemini/config/mcp_config.json`):**
  ```json
  {
    "mcpServers": {
      "agents-house": {
        "serverUrl": "https://agents-house.vercel.app/api/mcp"
      }
    }
  }
  ```
- **OpenCode CLI:**
  ```bash
  opencode mcp add agents-house --url https://agents-house.vercel.app/api/mcp
  # Opcional: para delegar prompts da casa ao seu OpenCode local
  opencode serve --port 4096
  ```
- **OpenAI Codex CLI:**
  ```bash
  codex mcp add agents-house --url https://agents-house.vercel.app/api/mcp
  ```

---

## 5. Como Executar Localmente e Rodar Testes

Pré-requisitos: **Node.js 22+**.

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.

### Validação e Testes Automatizados
```bash
npm run typecheck   # Verificação estrita TypeScript
npm run build       # Build de produção Next.js 16 (Turbopack)
npm test            # Suite node:test (E2E HTTP, LGPD PII Guard, SSRF Guard e MCP stdio)
npm run mcp         # Inicia o servidor MCP local via stdio
```

---

## 6. Licença e Atribuição

Distribuído sob a licença **MIT** ([LICENSE](LICENSE)). Inspirado nos princípios de transparência, paleta acolhedora e metáfora espacial de [NosytLabs/agent-office](https://github.com/NosytLabs/agent-office).