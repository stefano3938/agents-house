# AGENTS.md — Agents House

Guia oficial do repositório **Agents House** para qualquer agente de IA (Antigravity, Codex, Cursor, Claude Code ou colaboradores).

- **Repositório:** https://github.com/stefano3938/agents-house
- **Produção (Vercel):** https://agents-house.vercel.app
- **Pasta local:** `C:\Users\Aluno\Documents\agents-house`
- **Versão atual:** `0.5.0` (**pré-1.0** — só subir para `1.0.0` quando o usuário aprovar que está pronto para usuários finais)

## Documentação viva do projeto (versionada no Git)

Leia estes arquivos antes de propor mudanças grandes:
- [Preferências e Instruções do Usuário](project-context/PREFERENCIAS_E_INSTRUCOES.md)
- [Skills Instaladas, Referências e Modelos de IA](project-context/SKILLS_E_MODELOS.md)
- [Arquitetura, Arquivos e Operação](project-context/ARQUITETURA_E_OPERACAO.md)
- [Tarefas Concluídas e Faltantes até v1.0.0](project-context/TAREFAS_E_ROADMAP.md)
- 24 skills locais versionadas em `.agents/skills/*/SKILL.md` (Design, Motion AI, Vercel AI SDK, Neon/Storage, Auth, Custom Metrics, Deploy, Verification, GitHub)

## Regras inegociáveis

1. **Identidade visual:** paleta arquitetônica em **vermelho telhado (`#C4252D`)**, **branco/gesso (`#FFFFFF` / `#F7F4F2`)** e **grafite (`#1A1616`)** com cantos retos (`2px–3px`). **Nunca** usar botões pill excessivamente arredondados (`rounded-full`), **nunca** adicionar seletores de cor ou customização de ambiente/móveis pelo usuário.
2. **Zero emojis e zero ícones genéricos:** não usar `lucide-react` nem emojis na UI. Usar apenas ícones SVG geométricos autorais em `src/components/HouseIcons.tsx`.
3. **Logo:** usar sempre o PNG transparente autoral `public/brand-logo.png` (emblema geométrico A/H, sem casa genérica e sem fundo vermelho quadrado atrás). Clicar na logo deve voltar à página inicial em todas as telas, sem subtítulo abaixo dela.
4. **Homepage sem scroll vertical:** manter `h-screen w-screen overflow-hidden` em desktop, inspirada em `halden-stories.html`, sem botão `Iniciar` no canto superior direito, sem blocos inferiores extras, com a casa interativa ao vivo no centro e rótulo simples **Agentes** acima dos 8 ícones estilo Orca.
5. **Agentes dentro da casa em pixel art real:** dentro do `HouseCanvas`, os 8 animais (Orca, Raposa, Coruja, Lobo, Gato, Corvo, Urso, Polvo) devem ser renderizados como personagens pixel art 16-bit (`src/lib/pixel-animals.ts`) executando tarefas reais (digitando no notebook, lendo pasta no Armário aberto, dormindo sob a coberta, aguardando com café, caminhando), nunca imagens quadradas coladas no chão.
6. **100% Web + Persistência Real:** o produto roda exclusivamente na web (sem `opencode-local` ou scripts stdio locais). Contas reais usam **Neon Postgres + Drizzle ORM + Better Auth**, chaves de API criptografadas com **AES-256-GCM** e servidor **MCP Streamable HTTP** autenticado por Bearer Token por casa (`/api/mcp`). Manter a opção de modo visitante para demonstração rápida.
7. **Único campo de instrução com contexto amplo:** manter apenas **1 campo** (`Instrução e contexto do agente`, até `48.000` caracteres) com suporte a importação de perfis de `msitarzewski/agency-agents` e upload de arquivos `.md`.
8. **Sem blocos jurídicos/governança na UI:** não reintroduzir textos ou abas sobre governança, LGPD, PII, aprovação humana ou auditoria ética.
9. **Versionamento e Deploy:** manter semver `0.x.y` até aprovação para `1.0.0`. Sempre validar `npm run build`, `npm run typecheck` e `npm test` localmente antes de versionar ou publicar.
10. **Segurança:** nunca versionar nem expor `.env.local`, `.env.development.local`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `APP_ENCRYPTION_KEY`, `VERCEL_OIDC_TOKEN` ou chaves de API de usuários em texto puro.
