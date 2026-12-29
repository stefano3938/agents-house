# Agents House

**Ambiente visual interativo para criar, visualizar e delegar tarefas para agentes de IA dentro de uma casa — com identidade arquitetônica em vermelho e branco, personagens animais ilustrados, Armário (Drive local), Guarda-Roupa de habilidades, Governança Ética (LGPD) e servidor MCP para Antigravity, OpenCode e Codex CLI.**

- **Aplicação publicada (Vercel):** [https://agents-house.vercel.app](https://agents-house.vercel.app)
- **Repositório (GitHub):** [https://github.com/stefano3938/agents-house](https://github.com/stefano3938/agents-house)
- **Inspiração base:** [NosytLabs/agent-office](https://github.com/NosytLabs/agent-office) (Licença MIT)
- **Arquitetura v1:** Zero banco de dados (`localStorage` + `IndexedDB` + Vercel Functions stateless)

![Casa Interativa Agents House](docs/evidencias/03-casa-interativa-delegacao.png)

---

## 1. Fluxo da Experiência

1. **Página Inicial (`/`):** apresentação arquitetônica em vermelho e branco com a galeria dos 8 personagens animais ilustrados e o botão **Iniciar**, que leva à página de login.
2. **Login Local:** acesso direto sem banco de dados na v1 (perfil salvo no navegador) ou entrada rápida em demonstração com 3 agentes.
3. **Montagem da Equipe:** escolha quantos (1 a 8) e quais agentes especialistas compõem a casa, selecionando o personagem ilustrado (Raposa, Coruja, Guaxinim, Urso, Lobo, Gato, Coelho ou Panda) e conectando sua API de IA.
4. **Casa Interativa 2D:** arte autoral estilo pixel-art estúdio inspirada no `agent-office` com telhado vermelho, piso em tábuas de madeira, mesas de trabalho com monitores animados, dormitório com camas, sala de estar, **Guarda-Roupa** e **Armário (Drive local)**.

---

## 2. Evidências Visuais (Aplicação Publicada)

| Página Inicial (Botão Iniciar) | Login Local |
| :---: | :---: |
| ![Página Inicial](docs/evidencias/01-pagina-inicial.png) | ![Login Local](docs/evidencias/02-login-local.png) |

| Armário (Drive Local da Casa) | Integrações (APIs BYOK, OpenCode e MCP) |
| :---: | :---: |
| ![Armário Drive](docs/evidencias/04-armario-drive-casa.png) | ![Integrações MCP](docs/evidencias/05-integracoes-apis-mcp.png) |

---

## 3. Design System e Identidade Visual

- **Design System em 3 camadas (Primitive → Semantic → Component):** paleta arquitetônica em **vermelho telhado (`#C4252D`)** e **branco gesso (`#FFFFFF` / `#F7F4F2`)** com tipografia `Space Grotesk` + `IBM Plex Sans`.
- **Ícones autorais exclusivos (`src/components/HouseIcons.tsx`):** biblioteca própria em SVG geométrico com cantos vivos, sem ícones genéricos e sem emojis.
- **Personagens ilustrados (`public/agents/*.svg`):** 8 ilustrações autorais em alta definição (e script opcional `scripts/generate-google-avatars.mjs` preparado para regeneração via `google/gemini-3.1-flash-image` caso o usuário adicione chave Google/créditos AI Gateway).

---

## 4. Documentação do Desafio Sprint 08

- [Planejamento, Problema de Negócio e RF/RNF](docs/PLANEJAMENTO.md)
- [Arquitetura Técnica e Segurança](docs/ARQUITETURA.md)
- [Governança, Ética, Acessibilidade (WCAG 2.1 AA) e Referências ABNT](docs/GOVERNANCA_ETICA_ACESSIBILIDADE.md)
- [Guia de Integrações: APIs, OpenCode, Codex e Antigravity (MCP)](docs/INTEGRACOES_MCP.md)
- [Roteiro de Apresentação Técnica](docs/APRESENTACAO_ROTEIRO.md)
- [Relatório Técnico Completo (PDF)](docs/seunomecompleto_desafiosprint08.pdf)

---

## 5. Como Executar Localmente e Validar

```bash
npm install
npm run dev         # http://localhost:3000
npm run typecheck   # TypeScript estrito
npm run build       # Build de produção Next.js 16
npm test            # Testes E2E HTTP, LGPD PII Guard e MCP stdio
npm run mcp         # Servidor MCP local (stdio)
```