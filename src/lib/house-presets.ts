import type {
  AIProviderId,
  AgentProfile,
  AgentRolePreset,
  AnimalAvatarId,
  CabinetFile,
  FurnitureItem,
  GovernanceSettings,
  HouseState,
  ProviderConfig,
  RoomZone,
  WardrobeItem,
} from "@/types/house";

export interface AnimalCharacter {
  id: AnimalAvatarId;
  species: string;
  imageUrl: string;
  summary: string;
}

export const ANIMAL_CHARACTERS: AnimalCharacter[] = [
  { id: "raposa", species: "Raposa", imageUrl: "/agents/raposa.svg", summary: "Observadora e investigativa" },
  { id: "coruja", species: "Coruja", imageUrl: "/agents/coruja.svg", summary: "Precisa na escrita e revisão" },
  { id: "guaxinim", species: "Guaxinim", imageUrl: "/agents/guaxinim.svg", summary: "Construtor técnico e curioso" },
  { id: "urso", species: "Urso", imageUrl: "/agents/urso.svg", summary: "Sereno e analítico em processos" },
  { id: "lobo", species: "Lobo", imageUrl: "/agents/lobo.svg", summary: "Vigilante em ética e qualidade" },
  { id: "gato", species: "Gato", imageUrl: "/agents/gato.svg", summary: "Ágil na coordenação de equipes" },
  { id: "coelho", species: "Coelho", imageUrl: "/agents/coelho.svg", summary: "Rápido na criação e ideação" },
  { id: "panda", species: "Panda", imageUrl: "/agents/panda.svg", summary: "Metódico em automações" },
];

export function getAnimalImage(animalId: AnimalAvatarId): string {
  return ANIMAL_CHARACTERS.find((a) => a.id === animalId)?.imageUrl ?? "/agents/raposa.svg";
}

export interface RoleTemplate {
  role: AgentRolePreset;
  roleLabel: string;
  defaultName: string;
  animalId: AnimalAvatarId;
  description: string;
  systemPrompt: string;
  skills: string[];
}

export const ROLE_TEMPLATES: RoleTemplate[] = [
  {
    role: "researcher",
    roleLabel: "Pesquisadora Estratégica",
    defaultName: "Clara",
    animalId: "raposa",
    description: "Sintetiza documentos do Armário, mapeia cenários e estrutura diagnósticos.",
    systemPrompt:
      "Você é Clara, Pesquisadora Estratégica do Agents House. Analise com rigor o contexto e os documentos anexados do Armário, separe fatos de hipóteses, sinalize lacunas com honestidade e entregue respostas estruturadas em português.",
    skills: ["Síntese documental", "Benchmarking", "Análise de requisitos"],
  },
  {
    role: "writer",
    roleLabel: "Redator Corporativo",
    defaultName: "Lucas",
    animalId: "coruja",
    description: "Redige comunicados, e-mails, relatórios executivos e documentação técnica.",
    systemPrompt:
      "Você é Lucas, Redator Corporativo do Agents House. Escreva com clareza, tom direto, estrutura escaneável e fidelidade aos fatos fornecidos pelo usuário e pelo Armário da casa.",
    skills: ["Relatórios executivos", "Comunicação interna", "Revisão de clareza"],
  },
  {
    role: "developer",
    roleLabel: "Engenheira de Software",
    defaultName: "Marina",
    animalId: "guaxinim",
    description: "Desenha arquiteturas, revisa código, cria automações e integra APIs e MCP.",
    systemPrompt:
      "Você é Marina, Engenheira de Software do Agents House. Proponha soluções técnicas pragmáticas, seguras, bem tipadas e fáceis de manter, citando trade-offs e passos claros de verificação.",
    skills: ["Arquitetura", "TypeScript e APIs", "Automação e MCP"],
  },
  {
    role: "analyst",
    roleLabel: "Analista de Processos",
    defaultName: "Rafael",
    animalId: "urso",
    description: "Identifica gargalos operacionais, define KPIs e estima ganhos de eficiência.",
    systemPrompt:
      "Você é Rafael, Analista de Processos do Agents House. Estruture fluxos organizacionais, identifique gargalos, proponha indicadores (KPIs) realistas e planos de ação priorizados.",
    skills: ["Mapeamento de processos", "Indicadores KPI", "Planos de ação"],
  },
  {
    role: "auditor",
    roleLabel: "Auditora Ética e QA",
    defaultName: "Sofia",
    animalId: "lobo",
    description: "Revisa entregas quanto a privacidade (LGPD), vieses, riscos e critérios de qualidade.",
    systemPrompt:
      "Você é Sofia, Auditora Ética e de Qualidade (QA) do Agents House. Avalie entregas sob as lentes de LGPD, ética em IA, acessibilidade, clareza e ausência de alucinações.",
    skills: ["LGPD e Privacidade", "Revisão ética", "Checklist de qualidade"],
  },
  {
    role: "manager",
    roleLabel: "Coordenador de Operações",
    defaultName: "Henrique",
    animalId: "gato",
    description: "Organiza prioridades, consolida entregas de outros agentes e monta planos de sprint.",
    systemPrompt:
      "Você é Henrique, Coordenador de Operações do Agents House. Transforme demandas amplas em planos executáveis com responsáveis, entregáveis e próximos passos objetivos.",
    skills: ["Gestão de sprint", "Consolidação", "Priorização"],
  },
  {
    role: "creative",
    roleLabel: "Estrategista Criativa",
    defaultName: "Beatriz",
    animalId: "coelho",
    description: "Explora novas propostas de valor, jornadas de usuário e protótipos de serviço.",
    systemPrompt:
      "Você é Beatriz, Estrategista Criativa do Agents House. Proponha soluções originais centradas nas pessoas, sempre conectadas às metas reais da organização.",
    skills: ["Design de serviço", "Jornada do usuário", "Ideação"],
  },
  {
    role: "automation",
    roleLabel: "Especialista em Automação",
    defaultName: "Tomás",
    animalId: "panda",
    description: "Conecta rotinas repetitivas, templates e integrações de produtividade.",
    systemPrompt:
      "Você é Tomás, Especialista em Automação do Agents House. Identifique tarefas repetitivas e desenhe fluxos confiáveis com pontos claros de controle humano.",
    skills: ["Workflows", "Integrações", "Padronização"],
  },
];

// Single signature architectural house floorplan (960 x 600 logical coordinates)
// Inspired by NosytLabs/agent-office's unified pixel-art interior cutaway
export const SIGNATURE_HOUSE_ROOMS: RoomZone[] = [
  { id: "room-office", name: "Estúdio de Trabalho", kind: "office", x: 36, y: 126, w: 574, h: 224 },
  { id: "room-bedroom", name: "Dormitório", kind: "bedroom", x: 610, y: 126, w: 314, h: 224 },
  { id: "room-living", name: "Sala de Estar", kind: "living", x: 36, y: 350, w: 504, h: 214 },
  { id: "room-archive", name: "Guarda-Roupa e Armário", kind: "archive", x: 540, y: 350, w: 384, h: 214 },
];

export const SIGNATURE_HOUSE_FURNITURE: FurnitureItem[] = [
  { id: "furn-desk-1", kind: "desk", label: "Mesa 1", x: 96, y: 162, w: 112, h: 62, roomId: "room-office", interactive: true },
  { id: "furn-desk-2", kind: "desk", label: "Mesa 2", x: 266, y: 162, w: 112, h: 62, roomId: "room-office", interactive: true },
  { id: "furn-desk-3", kind: "desk", label: "Mesa 3", x: 436, y: 162, w: 112, h: 62, roomId: "room-office", interactive: true },
  { id: "furn-desk-4", kind: "desk", label: "Mesa 4", x: 180, y: 268, w: 112, h: 62, roomId: "room-office", interactive: true },
  { id: "furn-desk-5", kind: "desk", label: "Mesa 5", x: 360, y: 268, w: 112, h: 62, roomId: "room-office", interactive: true },

  { id: "furn-bed-1", kind: "bed", label: "Cama 1", x: 642, y: 158, w: 112, h: 68, roomId: "room-bedroom", interactive: true },
  { id: "furn-bed-2", kind: "bed", label: "Cama 2", x: 782, y: 158, w: 112, h: 68, roomId: "room-bedroom", interactive: true },
  { id: "furn-bed-3", kind: "bed", label: "Cama 3", x: 642, y: 262, w: 112, h: 68, roomId: "room-bedroom", interactive: true },
  { id: "furn-bed-4", kind: "bed", label: "Cama 4", x: 782, y: 262, w: 112, h: 68, roomId: "room-bedroom", interactive: true },

  { id: "furn-sofa-1", kind: "sofa", label: "Sofá da Sala", x: 84, y: 416, w: 164, h: 72, roomId: "room-living", interactive: true },
  { id: "furn-coffee", kind: "coffee", label: "Mesa de Café", x: 288, y: 422, w: 86, h: 58, roomId: "room-living", interactive: true },
  { id: "furn-plant-1", kind: "plant", label: "Planta de Sala", x: 426, y: 410, w: 48, h: 56, roomId: "room-living", interactive: true },
  { id: "furn-cat", kind: "cat_bed", label: "Gato Pipoca", x: 426, y: 492, w: 54, h: 44, roomId: "room-living", interactive: true },

  { id: "furn-wardrobe", kind: "wardrobe", label: "Guarda-Roupa", x: 568, y: 396, w: 122, h: 92, roomId: "room-archive", interactive: true },
  { id: "furn-cabinet", kind: "cabinet", label: "Armário (Drive)", x: 710, y: 396, w: 112, h: 92, roomId: "room-archive", interactive: true },
  { id: "furn-bookshelf", kind: "bookshelf", label: "Estante", x: 838, y: 396, w: 66, h: 92, roomId: "room-archive", interactive: true },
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
      "Executa delegações estruturadas lendo os arquivos reais do Armário sem consumir créditos externos.",
  },
  openai: {
    name: "OpenAI API",
    shortName: "OpenAI",
    needsApiKey: true,
    defaultModel: "gpt-4.1-mini",
    suggestedModels: ["gpt-4.1-mini", "gpt-4.1", "gpt-4o-mini", "o4-mini"],
    keyPlaceholder: "sk-proj-...",
    description: "Conecta diretamente à API oficial da OpenAI com sua chave.",
  },
  anthropic: {
    name: "Anthropic Claude API",
    shortName: "Anthropic",
    needsApiKey: true,
    defaultModel: "claude-sonnet-4-5",
    suggestedModels: ["claude-sonnet-4-5", "claude-haiku-4-5", "claude-opus-4-5"],
    keyPlaceholder: "sk-ant-...",
    description: "Conecta diretamente à API da Anthropic com sua chave.",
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
    description: "Acesso unificado a dezenas de modelos com uma única chave.",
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
      "Envia prompts para sua instância local do OpenCode (http://127.0.0.1:4096).",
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
    description: "Tom objetivo orientado a impacto operacional, riscos e decisões para diretoria.",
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
    name: "Skill: Checklist LGPD e Acessibilidade",
    category: "skill",
    description: "Adiciona verificação obrigatória de privacidade e acessibilidade ao agente.",
    content:
      "Ao finalizar qualquer entrega, inclua um bloco curto 'Checklist de Governança' verificando ausência de PII, clareza de linguagem e acessibilidade.",
    tags: ["lgpd", "wcag", "qa"],
    createdAt: new Date().toISOString(),
  },
];

export function createAgentFromTemplate(
  template: RoleTemplate,
  index: number,
  furniture: FurnitureItem[] = SIGNATURE_HOUSE_FURNITURE
): AgentProfile {
  const desks = furniture.filter((f) => f.kind === "desk");
  const beds = furniture.filter((f) => f.kind === "bed");
  return {
    id: `agent-${template.role}-${Date.now()}-${index}`,
    name: template.defaultName,
    role: template.role,
    roleLabel: template.roleLabel,
    description: template.description,
    systemPrompt: template.systemPrompt,
    skills: [...template.skills],
    animalId: template.animalId,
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
  return {
    version: 2,
    user: null,
    houseName: "Agents House",
    pauseMotion: false,
    setupComplete: false,
    rooms: SIGNATURE_HOUSE_ROOMS.map((r) => ({ ...r })),
    furniture: SIGNATURE_HOUSE_FURNITURE.map((f) => ({ ...f })),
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