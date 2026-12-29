# Governança, Ética em IA, Qualidade e Acessibilidade

## 1. Princípios Éticos Aplicados

O projeto **Agents House** adota quatro pilares de governança alinhados às boas práticas internacionais (NIST AI RMF, UNESCO e LGPD — Lei nº 13.709/2018):

1. **Transparência e Honestidade Operacional:**
   - Toda entrega produzida por agente exibe identificação clara de origem (`IA Real`, `OpenCode Local` ou `Simulação IA`).
   - Quando um provedor não retorna contagem de tokens ou custo, a interface exibe explicitamente **"Não reportado"** em vez de exibir zero artificial.
2. **Privacidade por Design (LGPD):**
   - A v1 opera sem banco de dados remoto: dados organizacionais do Armário (Drive da Casa) e chaves de API permanecem no dispositivo do usuário.
   - O módulo `src/lib/governance.ts` inspeciona cada prompt antes do envio externo, alertando e anonimizando automaticamente CPF, CNPJ, e-mail, telefone, número de cartão e chaves de API (`sk-...`, `AIza...`, `gho_...`).
3. **Supervisão Humana (Human-in-the-Loop):**
   - O modo de aprovação humana posiciona o agente na Sala de Estar com halo dourado ("Aguardando entrada"), exigindo confirmação explícita do responsável antes da conclusão formal da entrega.
   - Na integração `opencode-local`, o Agents House nunca aprova permissões de shell automaticamente — a aprovação permanece sob controle humano no terminal do OpenCode.
4. **Rastreabilidade e Prestação de Contas:**
   - Todas as ações relevantes (login, delegações, alertas de PII, testes de conexão e alterações no Armário) alimentam uma trilha de auditoria local exportável em **CSV** e **JSON** (o backup JSON omite chaves de API por padrão).

## 2. Matriz de Riscos e Mitigações

| Risco | Impacto | Mitigação Implementada no Agents House |
| --- | --- | --- |
| Vazamento acidental de CPF/e-mail ou chave de API em prompt | Alto | `inspectPromptGovernance()` no cliente e no servidor + anonimização automática opcional |
| Alucinação ou erro factual em entrega organizacional | Médio/Alto | Ancoragem em documentos reais do Armário + selo de origem IA + opção Human-in-the-Loop |
| Uso indevido da rota local para SSRF | Alto | `isAllowedLoopbackOrigin()` restringe `opencode-local` a `127.0.0.1` / `localhost` / `[::1]` |
| Dependência de chave paga para demonstração/avaliação | Médio | Modo Demonstração honesto e claramente sinalizado, consumindo os documentos reais do Armário |

## 3. Acessibilidade Digital (WCAG 2.1 Nível AA)

- **Navegação por teclado:** link oculto visível no foco `"Pular para o conteúdo principal"`, foco de alta visibilidade (`3px solid #a16c24`, offset `3px`) em todos os controles interativos, alvos mínimos de toque/clique (`min-height: 44px` nos controles primários).
- **Contraste cromático:** paleta baseada em papel claro (`#faf9f3` / `#fffef9`) e texto verde-junípero escuro (`#18372d`, contraste > 12:1), com textos secundários `#526357` (> 5.8:1).
- **Semântica e Leitores de Tela:** landmarks `<header>`, `<main>`, `<aside>`, `role="tablist"`, `role="dialog"`, `aria-modal="true"`, `aria-live="polite"` para notificações e `aria-label` descritivo no Canvas 2D + barra de ações equivalentes por teclado.
- **Conforto Vestibular:** suporte automático a `@media (prefers-reduced-motion: reduce)` no CSS e no loop `requestAnimationFrame` do Canvas, além de botão explícito **Pausar/Retomar** animações.

## 4. Referências Bibliográficas (Normas ABNT)

BRASIL. **Lei nº 13.709, de 14 de agosto de 2018**. Lei Geral de Proteção de Dados Pessoais (LGPD). Brasília, DF: Presidência da República, 2018. Disponível em: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm. Acesso em: 28 dez. 2026.

MODEL CONTEXT PROTOCOL. **Model Context Protocol Specification**. Anthropic / Open Source Contributors, 2024–2026. Disponível em: https://modelcontextprotocol.io/. Acesso em: 28 dez. 2026.

NIST — NATIONAL INSTITUTE OF STANDARDS AND TECHNOLOGY. **Artificial Intelligence Risk Management Framework (AI RMF 1.0)**. Gaithersburg: NIST, 2023. Disponível em: https://www.nist.gov/itl/ai-risk-management-framework. Acesso em: 28 dez. 2026.

NOSYTLABS. **Agent Office**: a local AI agent dashboard for Hermes, OpenCode, Claude Code, Codex, and Gemini CLI. GitHub, 2026. Licença MIT. Disponível em: https://github.com/NosytLabs/agent-office. Acesso em: 28 dez. 2026.

VERCEL. **AI SDK Documentation**. San Francisco: Vercel Inc., 2026. Disponível em: https://ai-sdk.dev/docs. Acesso em: 28 dez. 2026.

W3C — WORLD WIDE WEB CONSORTIUM. **Web Content Accessibility Guidelines (WCAG) 2.1**. W3C Recommendation, 2018. Disponível em: https://www.w3.org/TR/WCAG21/. Acesso em: 28 dez. 2026.
