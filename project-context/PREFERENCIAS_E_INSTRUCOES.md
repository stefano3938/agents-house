# Preferências e Instruções Comuns do Usuário

Registro consolidado de todas as preferências visuais, de produto e de fluxo definidas pelo autor do projeto.

## 1. Identidade Visual e Design
- **Paleta fixa:** vermelho (`#C4252D`), branco (`#FFFFFF`), gesso claro (`#F7F4F2`) e grafite/obsidiana (`#1A1616`).
- **Geometria:** cantos retos e arquitetônicos (`2px–3px`); evitar botões excessivamente arredondados (`rounded-full`).
- **Zero emojis:** não inserir emojis em títulos, botões, labels, logs da UI ou documentação do produto.
- **Zero bibliotecas genéricas de ícones:** `lucide-react` foi removida; toda iconografia da UI fica em `src/components/HouseIcons.tsx` com traço geométrico próprio.
- **Logo:** arquivo PNG sem fundo (`public/brand-logo.png`), emblema arquitetônico autoral (não usar ícone genérico de casinha).
  - Não colocar subtítulo abaixo da logo no topo esquerdo.
  - Clicar na logo deve retornar para a página inicial (`home`) em todas as telas.
- **Sem personalização de ambiente:** não exibir seletores de cor, editor de móveis, troca de piso/tema ou botão de apagar/acender luzes.

## 2. Homepage (`LandingScreen.tsx`)
- **Zero scroll vertical em desktop:** layout travado na viewport (`h-screen w-screen overflow-hidden`).
- **Base de layout:** composição espacial em 3 zonas inspirada no arquivo `halden-stories.html` (introdução + CTA à esquerda, casa interativa no centro, seletor lateral de cômodos com régua vertical animada à direita).
- **Sem botão `Iniciar` no topo direito:** o botão `Iniciar` fica apenas na área principal esquerda e leva à tela de login.
- **Casa viva e interativa logo no início:** mostrar agentes já trabalhando na casa desde a home, permitindo interagir com cômodos, agentes, móveis e ícones imediatamente.
- **Galeria de agentes na home:** não escrever textos descritivos longos como "Personagens ilustrados disponíveis para sua equipe"; exibir apenas o rótulo **Agentes** com os 8 ícones no estilo Orca.
- **Sem grade de 3 cards no rodapé:** removidos definitivamente os blocos de recursos abaixo da dobra.

## 3. Tela de Login (`LoginScreen.tsx`)
- **Base de layout:** modelo split 50/50 inspirado em `vertex3d-login.html`, adaptado à identidade vermelho, branco e grafite do Agents House.
- **Sem elementos flutuantes desnecessários:** não adicionar botões flutuantes soltos (como o antigo botão `Entrar agora`) sobre a vitrine direita.
- **Autenticação e Banco de Dados Real (Neon Postgres + Better Auth):** abas **Entrar** e **Criar conta** integradas ao banco Neon Postgres (sem perder o acesso rápido de modo visitante com 3 agentes prontos). Produto **100% Web** (sem `opencode-local`).

## 4. Casa 2D e Agentes
- **Inspiração da casa:** `NosytLabs/agent-office` (base funcional) + `https://www.motionin.design/gallery/overworld` (estética 16-bit aconchegante com piso de tábuas, tapetes, janelas panorâmicas com nuvens e raios de sol, porta de entrada com jardim, quadro de cortiça, luminárias e tooltips RPG).
- **Agentes dentro da casa em pixel art:** todos os 8 animais (`Orca`, `Raposa`, `Coruja`, `Lobo`, `Gato`, `Corvo`, `Urso`, `Polvo`) são sprites pixel art animados (`src/lib/pixel-animals.ts`) executando a tarefa real (digitando no notebook na mesa, lendo pasta na gaveta aberta do Armário Drive, dormindo sob a coberta na cama, tomando café no sofá ou caminhando).
- **Ícones nos cards/seletores:** marcas escultóricas monocromáticas com detalhe vermelho inspiradas no estilo Orca (`public/agents/*.svg`).
- **Armário Drive e Guarda-Roupa:** Armário sincronizado no Neon Postgres (e `IndexedDB` no modo visitante) para notas, links do Google Drive e uploads com extração real de `.pdf`, `.docx` e texto até 120.000 chars com indexação inteligente; Guarda-Roupa armazena personas, templates e skills reutilizáveis.
- **Instrução do agente:** manter **um único input (`textarea`)** para instrução, com bastante capacidade de contexto (`48.000` caracteres), suporte a importação de perfis de `https://github.com/msitarzewski/agency-agents` e criação direta via upload/colagem de arquivo `.md` e exportação de qualquer agente para `.md`.

## 5. Conteúdo Removido (não reintroduzir)
- Não incluir seções, abas, textos ou badges sobre governança ética, LGPD, detecção de PII, aprovação humana obrigatória ou auditoria ética.

## 6. Fluxo de Trabalho e Versionamento
- **Idioma:** toda a interface, mensagens e documentação em português do Brasil.
- **Versionamento semântico pré-1.0:** manter versões `0.x.y` (atual `0.5.0`) enquanto o produto estiver em evolução; reservar `1.0.0` apenas para quando o projeto estiver pronto para uso final por usuários.
- **Deploy na Vercel:** validar sempre localmente primeiro (`npm run typecheck`, `npm run build`, `npm test` e inspeção visual em navegador) e publicar na Vercel somente quando solicitado/aprovado.
- **Memória versionada:** manter instruções, todas as **24 skills** (`.agents/skills/`), modelos e tarefas pendentes dentro do próprio repositório (sem esconder no `.gitignore`).

