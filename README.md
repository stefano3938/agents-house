# Agents House (v0.2.0 — em desenvolvimento)

**Ambiente visual interativo em pixel art para criar, visualizar e delegar tarefas para agentes de IA dentro de uma casa — com identidade em vermelho e branco, 8 agentes animais em pixel art executando tarefas reais, Armário Drive local, Guarda-Roupa e importação direta de perfis do [msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents) ou arquivos `.md`.**

- **Repositório (GitHub):** [https://github.com/stefano3938/agents-house](https://github.com/stefano3938/agents-house)
- **Inspiração base:** [NosytLabs/agent-office](https://github.com/NosytLabs/agent-office) (MIT) · [Overworld](https://www.motionin.design/gallery/overworld) · [agency-agents](https://github.com/msitarzewski/agency-agents) (MIT)
- **Arquitetura atual (pré-1.0):** Zero banco de dados (`localStorage` + `IndexedDB` + Next.js App Router stateless)

---

## Novidades da v0.2.0

1. **Homepage sem scroll (estilo editorial):** casa interativa ao vivo com agentes trabalhando, seletor lateral de cômodos com régua animada em `Motion`, ícones de **Agentes** no estilo Orca e botão **Iniciar**.
2. **Nova Logo PNG sem fundo:** emblema geométrico autoral **A/H** em grafite e vermelho (`public/brand-logo.png`), clicável em todas as telas para retornar à home.
3. **Tela de Login Split 50/50:** formulário enxuto na esquerda (branco/vermelho) e vitrine interativa na direita (grafite/vermelho) com um agente em pixel art trabalhando ao vivo no pedestal.
4. **Casa 16-bit estilo Overworld + 8 Animais em Pixel Art trabalhando:** Orca, Raposa, Coruja, Lobo, Gato, Corvo, Urso e Polvo com 5 poses animadas reais (digitando no notebook, abrindo gaveta do Armário Drive e lendo pasta, dormindo sob a coberta no dormitório, aguardando no sofá com café e caminhando entre cômodos).
5. **Importação de `agency-agents` e arquivos `.md` + Contexto Estendido (48.000 caracteres):** importe perfis completos do repositório `msitarzewski/agency-agents` ou qualquer arquivo `.md` direto para o único campo de **Instrução e contexto do agente**.

---

## Como Executar Localmente e Validar

```bash
npm install
npm run dev         # http://localhost:3000
npm run typecheck   # TypeScript estrito
npm run build       # Build de produção Next.js 16
npm test            # Testes E2E HTTP, importação agency-agents e MCP stdio
npm run mcp         # Servidor MCP local (stdio)
```

---

## Memória do Projeto, Skills e Roadmap (Versionados)

- [Guia para Agentes (`AGENTS.md`)](AGENTS.md)
- [Preferências e Instruções do Usuário](project-context/PREFERENCIAS_E_INSTRUCOES.md)
- [Skills, Modelos e Referências](project-context/SKILLS_E_MODELOS.md)
- [Arquitetura e Operação](project-context/ARQUITETURA_E_OPERACAO.md)
- [Tarefas Faltantes até v1.0.0](project-context/TAREFAS_E_ROADMAP.md)
- Skills locais versionadas em `.agents/skills/`
