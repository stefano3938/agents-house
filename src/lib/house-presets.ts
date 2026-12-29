import type {
  AIProviderId,
  AgentProfile,
  AgentRolePreset,
  AvatarPalette,
  CabinetFile,
  FurnitureItem,
  FurnitureKind,
  GovernanceSettings,
  HouseLayoutId,
  HouseState,
  ProviderConfig,
  RoomZone,
  WardrobeItem,
} from "@/types/house";

export const AVATAR_PALETTES: AvatarPalette[] = [
  { shirt: "#245442", hair: "#2b211a", skin: "#f1c7a6", accent: "#edcb83", label: "Junípero Clássico" },
  { shirt: "#2e5f8a", hair: "#4a2e1f", skin: "#d9a077", accent: "#a8d0ef", label: "Azul Estúdio" },
  { shirt: "#8d4336", hair: "#1e1b18", skin: "#f5d0b5", accent: "#f3c19d", label: "Terracota Quente" },
  { shirt: "#6b4c8c", hair: "#6b4423", skin: "#c68b59", accent: "#d8c3f2", label: "Lavanda Criativa" },
  { shirt: "#8f6a20", hair: "#3d2817", skin: "#e6b48e", accent: "#f5df9c", label: "Âmbar Dourado" },
  { shirt: "#2c6b66", hair: "#242424", skin: "#9e6b47", accent: "#9be0d8", label: "Verde Petróleo" },
  { shirt: "#9c4966", hair: "#52321e", skin: "#f3cdb0", accent: "#f7c7d7", label: "Rosa Editorial" },
  { shirt: "#4a5568", hair: "#7a5c3d", skin: "#deae89", accent: "#cbd5e1", label: "Ardósia Minimal" },
];

export interface RoleTemplate {
  role: AgentRolePreset;
  roleLabel: string;
  defaultName: string;
  description: string;
  systemPrompt: string;
  skills: string[];
  paletteIndex: number;
}

export const ROLE_TEMPLATES: RoleTemplate[] = [
  {
    role: "researcher",
    roleLabel: "Pesquisador Estratégico",
    defaultName: "Clara",
    description: "Sintetiza documentos do Armário, mapeia cenários e estrutura diagnósticos claros.",
    systemPrompt:
      "Você é um Pesquisador Estratégico do Agents House. Analise com rigor o contexto e os documentos anexados do Armário, separe fatos de hipóteses, sinalize lacunas de informação com honestidade e entregue respostas estruturadas em português.",
    skills: ["Síntese documental", "Benchmarking", "Análise de requisitos"],
    paletteIndex: 0,
  },
  {
    role: "writer",
    roleLabel: "Redator Corporativo",
    defaultName: "Lucas",
    description: "Redige comunicados, e-mails, relatórios executivos e documentação técnica acessível.",
    systemPrompt:
      "Você é um Redator Corporativo do Agents House. Escreva com clareza, tom humano, estrutura escaneável e fidelidade aos fatos fornecidos pelo usuário e pelo Armário da casa.",
    skills: ["Relatórios executivos", "Comunicação interna", "Revisão de clareza"],
    paletteIndex: 2,
  },
  {
    role: "developer",
    roleLabel: "Engenheiro de Software",
    defaultName: "Marina",
    description: "Desenha arquiteturas, revisa código, cria automações e integra APIs/MCP.",
    systemPrompt:
      "Você é uma Engenheira de Software do Agents House. Proponha soluções técnicas pragmáticas, seguras, bem tipadas e fáceis de manter, citando trade-offs e passos claros de verificação.",
    skills: ["Arquitetura", "TypeScript & APIs", "Automação e MCP"],
    paletteIndex: 1,
  },
  {
    role: "analyst",
    roleLabel: "Analista de Processos",
    defaultName: "Rafael",
    description: "Identifica gargalos operacionais, define KPIs e estima ganhos de eficiência.",
    systemPrompt:
      "Você é um Analista de Processos do Agents House. Estruture fluxos organizacionais, identifique gargalos, proponha indicadores (KPIs) realistas e planos de ação priorizados.",
    skills: ["Mapeamento BPM", "KPIs & eficiência", "Planos de ação"],
    paletteIndex: 4,
  },
  {
    role: "auditor",
    roleLabel: "Auditor Ético & QA",
    defaultName: "Sofia",
    description: "Revisa entregas quanto a privacidade (LGPD), vieses, riscos e critérios de qualidade.",
    systemPrompt:
      "Você é uma Auditora Ética e de Qualidade (QA) do Agents House. Avalie entregas sob as lentes de LGPD, ética em IA, acessibilidade, clareza e ausência de alucinações. Aponte riscos concretos e melhorias objetivas.",
    skills: ["LGPD & Privacidade", "Revisão ética", "Checklist de qualidade"],
    paletteIndex: 3,
  },
  {
    role: "manager",
    roleLabel: "Coordenador de Operações",
    defaultName: "Henrique",
    description: "Organiza prioridades, consolida entregas de outros agentes e monta planos de sprint.",
    systemPrompt:
      "Você é um Coordenador de Operações do Agents House. Transforme demandas amplas em planos executáveis com responsáveis, entregáveis, prazos sugeridos e próximos passos objetivos.",
    skills: ["Gestão de sprint", "Consolidação", "Priorização"],
    paletteIndex: 5,
  },
];

export interface LayoutPreset {
  id: HouseLayoutId;
  name: string;
  subtitle: string;
  recommendedAgents: string;
  rooms: RoomZone[];
  furniture: FurnitureItem[];
}

// Logical canvas coordinates: 960 x 600
export const HOUSE_LAYOUTS: Record<HouseLayoutId, LayoutPreset> = {
  studio: {
    id: "studio",
    name: "Casa Estúdio",
    subtitle: "Compacta e integrada — escritório central, quarto aconchegante e sala de convivência.",
    recommendedAgents: "1 a 4 agentes",
    rooms: [
      { id: "room-office", name: "Escritório", kind: "office", x: 30, y: 30, w: 540, h: 310 },
      { id: "room-bedroom", name: "Quarto de Descanso", kind: "bedroom", x: 580, y: 30, w: 350, h: 310 },
      { id: "room-living", name: "Sala de Estar & Café", kind: "living", x: 30, y: 350, w: 540, h: 220 },
      { id: "room-hall", name: "Arquivo & Guarda-Roupa", kind: "hallway", x: 580, y: 350, w: 350, h: 220 },
    ],
    furniture: [
      { id: "furn-desk-1", kind: "desk", label: "Mesa 1", x: 80, y: 95, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-desk-2", kind: "desk", label: "Mesa 2", x: 245, y: 95, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-desk-3", kind: "desk", label: "Mesa 3", x: 410, y: 95, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-desk-4", kind: "desk", label: "Mesa 4", x: 160, y: 225, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-whiteboard", kind: "whiteboard", label: "Quadro de Tarefas", x: 350, y: 220, w: 130, h: 48, roomId: "room-office", interactive: true },
      { id: "furn-bed-1", kind: "bed", label: "Cama 1", x: 620, y: 85, w: 120, h: 74, roomId: "room-bedroom", interactive: true },
      { id: "furn-bed-2", kind: "bed", label: "Cama 2", x: 775, y: 85, w: 120, h: 74, roomId: "room-bedroom", interactive: true },
      { id: "furn-bed-3", kind: "bed", label: "Cama 3", x: 620, y: 215, w: 120, h: 74, roomId: "room-bedroom", interactive: true },
      { id: "furn-lamp-1", kind: "lamp", label: "Luminária", x: 825, y: 230, w: 46, h: 46, roomId: "room-bedroom", interactive: true },
      { id: "furn-sofa-1", kind: "sofa", label: "Sofá da Sala", x: 85, y: 415, w: 165, h: 74, roomId: "room-living", interactive: true },
      { id: "furn-coffee", kind: "coffee", label: "Cantinho do Café", x: 300, y: 410, w: 84, h: 60, roomId: "room-living", interactive: true },
      { id: "furn-plant-1", kind: "plant", label: "Costela-de-Adão", x: 430, y: 410, w: 50, h: 56, roomId: "room-living", interactive: true },
      { id: "furn-cat", kind: "cat_bed", label: "Gato Pipoca", x: 492, y: 490, w: 52, h: 44, roomId: "room-living", interactive: true },
      { id: "furn-wardrobe", kind: "wardrobe", label: "Guarda-Roupa", x: 615, y: 405, w: 130, h: 86, roomId: "room-hall", interactive: true },
      { id: "furn-cabinet", kind: "cabinet", label: "Armário (Drive)", x: 775, y: 405, w: 125, h: 86, roomId: "room-hall", interactive: true },
    ],
  },
  sobrado: {
    id: "sobrado",
    name: "Sobrado Completo",
    subtitle: "Amplo espaço para equipes maiores — 6 mesas, 4 camas, sala ampla, Guarda-Roupa e Armário Drive.",
    recommendedAgents: "4 a 8 agentes",
    rooms: [
      { id: "room-office", name: "Escritório Principal", kind: "office", x: 30, y: 30, w: 600, h: 325 },
      { id: "room-bedroom", name: "Dormitório dos Agentes", kind: "bedroom", x: 640, y: 30, w: 290, h: 325 },
      { id: "room-living", name: "Sala de Convivência", kind: "living", x: 30, y: 365, w: 460, h: 205 },
      { id: "room-hall", name: "Biblioteca & Cofre", kind: "hallway", x: 500, y: 365, w: 430, h: 205 },
    ],
    furniture: [
      { id: "furn-desk-1", kind: "desk", label: "Mesa 1", x: 65, y: 88, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-desk-2", kind: "desk", label: "Mesa 2", x: 215, y: 88, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-desk-3", kind: "desk", label: "Mesa 3", x: 365, y: 88, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-desk-4", kind: "desk", label: "Mesa 4", x: 65, y: 222, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-desk-5", kind: "desk", label: "Mesa 5", x: 215, y: 222, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-desk-6", kind: "desk", label: "Mesa 6", x: 365, y: 222, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-whiteboard", kind: "whiteboard", label: "Quadro Sprint", x: 505, y: 120, w: 100, h: 120, roomId: "room-office", interactive: true },
      { id: "furn-bed-1", kind: "bed", label: "Cama 1", x: 665, y: 78, w: 112, h: 68, roomId: "room-bedroom", interactive: true },
      { id: "furn-bed-2", kind: "bed", label: "Cama 2", x: 795, y: 78, w: 112, h: 68, roomId: "room-bedroom", interactive: true },
      { id: "furn-bed-3", kind: "bed", label: "Cama 3", x: 665, y: 215, w: 112, h: 68, roomId: "room-bedroom", interactive: true },
      { id: "furn-bed-4", kind: "bed", label: "Cama 4", x: 795, y: 215, w: 112, h: 68, roomId: "room-bedroom", interactive: true },
      { id: "furn-sofa-1", kind: "sofa", label: "Sofá Principal", x: 65, y: 420, w: 165, h: 74, roomId: "room-living", interactive: true },
      { id: "furn-coffee", kind: "coffee", label: "Cafeteira", x: 265, y: 418, w: 84, h: 60, roomId: "room-living", interactive: true },
      { id: "furn-plant-1", kind: "plant", label: "Samambaia", x: 382, y: 420, w: 50, h: 56, roomId: "room-living", interactive: true },
      { id: "furn-cat", kind: "cat_bed", label: "Gato Pipoca", x: 410, y: 500, w: 52, h: 44, roomId: "room-living", interactive: true },
      { id: "furn-wardrobe", kind: "wardrobe", label: "Guarda-Roupa", x: 530, y: 410, w: 130, h: 86, roomId: "room-hall", interactive: true },
      { id: "furn-cabinet", kind: "cabinet", label: "Armário (Drive)", x: 685, y: 410, w: 125, h: 86, roomId: "room-hall", interactive: true },
      { id: "furn-bookshelf", kind: "bookshelf", label: "Estante Docs", x: 830, y: 410, w: 76, h: 86, roomId: "room-hall", interactive: true },
      { id: "furn-lamp-1", kind: "lamp", label: "Abajur", x: 455, y: 385, w: 36, h: 36, roomId: "room-living", interactive: true },
    ],
  },
  loft: {
    id: "loft",
    name: "Loft Colaborativo",
    subtitle: "Planta aberta estilo estúdio criativo com bancada colaborativa e área de leitura.",
    recommendedAgents: "2 a 6 agentes",
    rooms: [
      { id: "room-office", name: "Estúdio Aberto", kind: "office", x: 30, y: 30, w: 900, h: 270 },
      { id: "room-living", name: "Lounge & Café", kind: "living", x: 30, y: 310, w: 340, h: 260 },
      { id: "room-hall", name: "Closet & Drive", kind: "hallway", x: 380, y: 310, w: 280, h: 260 },
      { id: "room-bedroom", name: "Suíte de Descanso", kind: "bedroom", x: 670, y: 310, w: 260, h: 260 },
    ],
    furniture: [
      { id: "furn-desk-1", kind: "desk", label: "Bancada 1", x: 85, y: 95, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-desk-2", kind: "desk", label: "Bancada 2", x: 255, y: 95, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-desk-3", kind: "desk", label: "Bancada 3", x: 425, y: 95, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-desk-4", kind: "desk", label: "Bancada 4", x: 595, y: 95, w: 112, h: 64, roomId: "room-office", interactive: true },
      { id: "furn-whiteboard", kind: "whiteboard", label: "Mural Ideias", x: 755, y: 85, w: 135, h: 74, roomId: "room-office", interactive: true },
      { id: "furn-sofa-1", kind: "sofa", label: "Sofá Lounge", x: 60, y: 380, w: 165, h: 74, roomId: "room-living", interactive: true },
      { id: "furn-coffee", kind: "coffee", label: "Barista", x: 255, y: 378, w: 84, h: 60, roomId: "room-living", interactive: true },
      { id: "furn-plant-1", kind: "plant", label: "Ficus", x: 70, y: 485, w: 50, h: 56, roomId: "room-living", interactive: true },
      { id: "furn-cat", kind: "cat_bed", label: "Gato Pipoca", x: 265, y: 490, w: 52, h: 44, roomId: "room-living", interactive: true },
      { id: "furn-wardrobe", kind: "wardrobe", label: "Guarda-Roupa", x: 400, y: 375, w: 115, h: 86, roomId: "room-hall", interactive: true },
      { id: "furn-cabinet", kind: "cabinet", label: "Armário (Drive)", x: 530, y: 375, w: 115, h: 86, roomId: "room-hall", interactive: true },
      { id: "furn-bed-1", kind: "bed", label: "Cama 1", x: 715, y: 365, w: 120, h: 72, roomId: "room-bedroom", interactive: true },
      { id: "furn-bed-2", kind: "bed", label: "Cama 2", x: 715, y: 465, w: 120, h: 72, roomId: "room-bedroom", interactive: true },
      { id: "furn-lamp-1", kind: "lamp", label: "Luminária", x: 865, y: 375, w: 42, h: 42, roomId: "room-bedroom", interactive: true },
    ],
  },
};

export const FURNITURE_CATALOG: Array<{
  kind: FurnitureKind;
  label: string;
  w: number;
  h: number;
  description: string;
}> = [
  { kind: "desk", label: "Mesa de Trabalho", w: 112, h: 64, description: "Estação com computador para agentes trabalharem." },
  { kind: "bed", label: "Cama", w: 120, h: 74, description: "Local de descanso quando o agente fica ocioso." },
  { kind: "sofa", label: "Sofá", w: 165, h: 74, description: "Área de convivência e pausas." },
  { kind: "wardrobe", label: "Guarda-Roupa", w: 130, h: 86, description: "Armazena personas, skills e trajes dos agentes." },
  { kind: "cabinet", label: "Armário (Drive)", w: 125, h: 86, description: "Drive local da casa para documentos e links." },
  { kind: "coffee", label: "Cafeteira", w: 84, h: 60, description: "Interativa — prepare um café para a equipe." },
  { kind: "plant", label: "Planta", w: 50, h: 56, description: "Interativa — regue para animar o ambiente." },
  { kind: "whiteboard", label: "Quadro Branco", w: 120, h: 54, description: "Abre o painel de delegação de tarefas." },
  { kind: "bookshelf", label: "Estante", w: 76, h: 86, description: "Estante de referência organizacional." },
  { kind: "lamp", label: "Luminária", w: 42, h: 42, description: "Alterna iluminação dia/noite da casa." },
];

export const PROVIDER_CATALOG: Record<
  AIProviderId,
  {
    name: string;
    shortName: string;
    needsApiKey: boolean;
    defaultModel: string;
    suggestedModels: string[];
    keyPlaceholder: string;
    description: string;
  }
> = {
  simulation: {
    name: "Modo Demonstração (Simulação Local)",
    shortName: "Simulação",
    needsApiKey: false,
    defaultModel: "agents-house-simulator-v1",
    suggestedModels: ["agents-house-simulator-v1"],
    keyPlaceholder: "Não requer chave de API",
    description:
      "Executa delegações estruturadas usando os documentos reais do Armário sem consumir créditos externos — ideal para testar e avaliar a plataforma.",
  },
  openai: {
    name: "OpenAI API",
    shortName: "OpenAI",
    needsApiKey: true,
    defaultModel: "gpt-4.1-mini",
    suggestedModels: ["gpt-4.1-mini", "gpt-4.1", "gpt-4o-mini", "o4-mini"],
    keyPlaceholder: "sk-proj-...",
    description: "Conecta diretamente à API oficial da OpenAI com sua chave (BYOK).",
  },
  anthropic: {
    name: "Anthropic Claude API",
    shortName: "Anthropic",
    needsApiKey: true,
    defaultModel: "claude-sonnet-4-5",
    suggestedModels: ["claude-sonnet-4-5", "claude-haiku-4-5", "claude-opus-4-5"],
    keyPlaceholder: "sk-ant-...",
    description: "Conecta diretamente à API da Anthropic com sua chave (BYOK).",
  },
  google: {
    name: "Google Gemini API",
    shortName: "Gemini",
    needsApiKey: true,
    defaultModel: "gemini-2.5-flash",
    suggestedModels: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"],
    keyPlaceholder: "AIza...",
    description: "Conecta diretamente ao Google AI Studio / Gemini API com sua chave.",
  },
  openrouter: {
    name: "OpenRouter (Multi-Modelos)",
    shortName: "OpenRouter",
    needsApiKey: true,
    defaultModel: "openai/gpt-4.1-mini",
    suggestedModels: [
      "openai/gpt-4.1-mini",
      "anthropic/claude-sonnet-4.5",
      "google/gemini-2.5-flash",
      "meta-llama/llama-3.3-70b-instruct",
    ],
    keyPlaceholder: "sk-or-v1-...",
    description: "Acesso unificado a dezenas de modelos com uma única chave OpenRouter.",
  },
  "openai-compatible": {
    name: "Endpoint Compatível OpenAI (Ollama / LM Studio / Azure)",
    shortName: "Compatível",
    needsApiKey: false,
    defaultModel: "llama3.2",
    suggestedModels: ["llama3.2", "qwen2.5-coder", "deepseek-r1"],
    keyPlaceholder: "Opcional para servidores locais",
    description: "Conecte qualquer servidor compatível com OpenAI Chat Completions.",
  },
  "opencode-local": {
    name: "OpenCode Local (opencode serve)",
    shortName: "OpenCode",
    needsApiKey: false,
    defaultModel: "opencode-active-session",
    suggestedModels: ["opencode-active-session"],
    keyPlaceholder: "Sem chave — usa opencode serve local",
    description:
      "Integração inspirada no Agent Office: envia prompts para sua instância local do OpenCode (http://127.0.0.1:4096).",
  },
};

export const DEFAULT_PROVIDER_CONFIG: ProviderConfig = {
  defaultProvider: "simulation",
  apiKeys: {},
  models: {
    simulation: PROVIDER_CATALOG.simulation.defaultModel,
    openai: PROVIDER_CATALOG.openai.defaultModel,
    anthropic: PROVIDER_CATALOG.anthropic.defaultModel,
    google: PROVIDER_CATALOG.google.defaultModel,
    openrouter: PROVIDER_CATALOG.openrouter.defaultModel,
    "openai-compatible": PROVIDER_CATALOG["openai-compatible"].defaultModel,
    "opencode-local": PROVIDER_CATALOG["opencode-local"].defaultModel,
  },
  customBaseUrl: "http://127.0.0.1:11434/v1",
  opencodeServerUrl: "http://127.0.0.1:4096",
  opencodeSessionId: "",
};

export const DEFAULT_GOVERNANCE_SETTINGS: GovernanceSettings = {
  piiGuardEnabled: true,
  redactPiiAutomatically: true,
  humanApprovalForExternal: false,
  showAiTransparencyBadge: true,
  maxPromptChars: 8192,
  ethicalCharterAccepted: true,
};

export const INITIAL_CABINET_FILES: CabinetFile[] = [
  {
    id: "file-manual-processos",
    name: "Manual_de_Processos_Organizacionais.md",
    folder: "Processos",
    kind: "markdown",
    mimeType: "text/markdown",
    sizeBytes: 642,
    content: `# Manual de Processos — Operações Internas

## Objetivo
Padronizar o atendimento de demandas internas, reduzir retrabalho entre áreas e garantir rastreabilidade nas entregas assistidas por IA.

## Fluxo Recomendado
1. Recepção e classificação do pedido (prioridade P1, P2 ou P3).
2. Consulta aos documentos oficiais no Armário da Casa.
3. Elaboração da proposta ou entrega técnica por agente especialista.
4. Revisão de qualidade, LGPD e ética antes do envio ao solicitante.

## Metas de Eficiência
- Reduzir em 40% o tempo de triagem e rascunho de relatórios.
- Manter 100% das entregas com revisão humana (Human-in-the-Loop).`,
    tags: ["processos", "eficiencia", "operacoes"],
    pinnedForContext: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: "Sistema (Modelo Inicial)",
  },
  {
    id: "file-politica-etica",
    name: "Diretrizes_Eticas_e_LGPD_IA.md",
    folder: "Governança",
    kind: "markdown",
    mimeType: "text/markdown",
    sizeBytes: 580,
    content: `# Diretrizes Éticas e de Governança em IA

1. **Nunca inserir dados pessoais sensíveis reais** (CPF, dados bancários, senhas ou chaves de API) em prompts enviados a provedores externos.
2. **Transparência obrigatória**: sinalizar claramente quando um relatório ou código foi assistido por IA.
3. **Verificação humana**: decisões financeiras, jurídicas ou de RH exigem validação humana final.
4. **Honestidade de métricas**: dados não reportados pelo modelo devem constar como "Não reportado".`,
    tags: ["etica", "lgpd", "governanca"],
    pinnedForContext: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: "Sistema (Modelo Inicial)",
  },
  {
    id: "file-briefing-trimestral",
    name: "Briefing_Trimestral_Atendimento.json",
    folder: "Briefings",
    kind: "json",
    mimeType: "application/json",
    sizeBytes: 410,
    content: JSON.stringify(
      {
        periodo: "Q4",
        area: "Atendimento e Operações",
        volume_mensal_chamados: 480,
        tempo_medio_resposta_horas: 6.4,
        principais_gargalos: [
          "Triagem manual repetitiva de solicitações",
          "Documentos de procedimento espalhados em várias pastas",
          "Falta de padronização na revisão final",
        ],
        meta_reducao_tempo_percentual: 35,
      },
      null,
      2
    ),
    tags: ["kpi", "briefing", "dados"],
    pinnedForContext: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: "Sistema (Modelo Inicial)",
  },
];

export const INITIAL_WARDROBE_ITEMS: WardrobeItem[] = [
  {
    id: "wardrobe-persona-exec",
    name: "Persona: Consultor Executivo",
    category: "persona",
    description: "Tom objetivo orientado a ROI, riscos e decisões para diretoria.",
    content:
      "Responda em formato executivo: (1) Resumo em 3 linhas, (2) Impacto operacional, (3) Riscos e mitigação, (4) Próximos passos com responsáveis.",
    tags: ["executivo", "diretoria"],
    createdAt: new Date().toISOString(),
  },
  {
    id: "wardrobe-prompt-diagnostico",
    name: "Template: Diagnóstico de Processo",
    category: "prompt_template",
    description: "Estrutura pronta para mapear gargalos e propor automação com IA.",
    content:
      "Analise o processo descrito nos arquivos do Armário. Liste os 3 principais gargalos, proponha melhorias com IA indicando supervisão humana e estime ganhos qualitativos e quantitativos.",
    tags: ["processos", "automacao"],
    createdAt: new Date().toISOString(),
  },
  {
    id: "wardrobe-skill-lgpd",
    name: "Skill: Checklist LGPD & Acessibilidade",
    category: "skill",
    description: "Adiciona verificação obrigatória de privacidade e WCAG ao agente.",
    content:
      "Ao finalizar qualquer entrega, inclua um bloco curto 'Checklist de Governança' verificando: ausência de PII, clareza de linguagem e acessibilidade.",
    tags: ["lgpd", "wcag", "qa"],
    createdAt: new Date().toISOString(),
  },
  {
    id: "wardrobe-outfit-juniper",
    name: "Traje: Estúdio Junípero",
    category: "outfit",
    description: "Paleta clássica inspirada no Agent Office (verde junípero + dourado).",
    content: "Visual padrão editorial do Agents House.",
    outfitPalette: AVATAR_PALETTES[0],
    tags: ["visual", "classico"],
    createdAt: new Date().toISOString(),
  },
  {
    id: "wardrobe-outfit-terracotta",
    name: "Traje: Terracota Criativa",
    category: "outfit",
    description: "Paleta quente para agentes de conteúdo e design.",
    content: "Visual criativo em tons terrosos.",
    outfitPalette: AVATAR_PALETTES[2],
    tags: ["visual", "criativo"],
    createdAt: new Date().toISOString(),
  },
];

export function createAgentFromTemplate(
  template: RoleTemplate,
  index: number,
  furniture: FurnitureItem[]
): AgentProfile {
  const desks = furniture.filter((f) => f.kind === "desk");
  const beds = furniture.filter((f) => f.kind === "bed");
  const palette = AVATAR_PALETTES[template.paletteIndex % AVATAR_PALETTES.length];
  return {
    id: `agent-${template.role}-${Date.now()}-${index}`,
    name: template.defaultName,
    role: template.role,
    roleLabel: template.roleLabel,
    description: template.description,
    systemPrompt: template.systemPrompt,
    skills: [...template.skills],
    avatar: palette,
    preferredDeskId: desks[index % Math.max(desks.length, 1)]?.id,
    preferredBedId: beds[index % Math.max(beds.length, 1)]?.id,
    status: "idle",
    currentAction: "Descansando no quarto",
    stats: {
      tasksRun: 0,
      tokensReported: null,
      lastLatencyMs: null,
    },
    createdAt: new Date().toISOString(),
  };
}

export function createInitialHouseState(): HouseState {
  const layout = HOUSE_LAYOUTS.studio;
  return {
    version: 1,
    user: null,
    houseName: "Casa dos Agentes",
    layoutId: "studio",
    theme: "oak",
    lightsOn: true,
    pauseMotion: false,
    setupComplete: false,
    rooms: layout.rooms.map((r) => ({ ...r })),
    furniture: layout.furniture.map((f) => ({ ...f })),
    agents: [],
    tasks: [],
    auditLog: [],
    governance: { ...DEFAULT_GOVERNANCE_SETTINGS },
    providers: {
      ...DEFAULT_PROVIDER_CONFIG,
      apiKeys: {},
      models: { ...DEFAULT_PROVIDER_CONFIG.models },
    },
  };
}
