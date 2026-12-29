# Roteiro de Apresentação Técnica (Agents House)

## 1. Problema e Proposta
- Equipes que utilizam IA em chats isolados perdem contexto documental e visibilidade sobre tarefas delegadas.
- O Agents House organiza a equipe de IA dentro de uma casa interativa 2D 100% web com banco Neon Postgres, autenticação Better Auth, Armário Drive, Guarda-Roupa de habilidades, cofre AES-256-GCM de chaves de API e servidor MCP HTTP.

## 2. Demonstração da Solução
1. **Página Inicial Interativa:** explorar a casa ao vivo sem scroll vertical, interagir com cômodos e ícones de agentes e clicar em **Iniciar**.
2. **Login e Montagem da Equipe:** criar conta real (Better Auth + Neon Postgres), montar 1 a 8 agentes (incluindo importação do `agency-agents` ou `.md`) e salvar chave de API criptografada.
3. **Armário Drive e Guarda-Roupa:** abrir o Armário (pastas, notas Markdown, uploads, links do Google Drive) e aplicar uma skill do Guarda-Roupa.
4. **Delegação e Cadeia Multi-Agente:** anexar arquivos do Armário, delegar tarefa e acompanhar os animais pixel art trabalhando e gravando a entrega no banco.
5. **Conexões (BYOK + MCP Web):** demonstrar dica mascarada da chave AES-256, revelar Bearer Token MCP da casa e testar `/api/mcp` ao vivo.