import type {
  AIProviderId,
  AgentProfile,
  AgentRolePreset,
  AnimalAvatarId,
  CabinetFile,
  FurnitureItem,
  HouseState,
  ProviderConfig,
  RoomZone,
  WardrobeItem,
} from "@/types/house";

export interface AnimalCharacter {
  id: AnimalAvatarId;
  species: string;
  imageUrl: string;
}

export const ANIMAL_CHARACTERS: AnimalCharacter[] = [
  { id: "orca", species: "Orca", imageUrl: "/agents/orca.svg" },
  { id: "raposa", species: "Raposa", imageUrl: "/agents/raposa.svg" },
  { id: "coruja", species: "Coruja", imageUrl: "/agents/coruja.svg" },
  { id: "lobo", species: "Lobo", imageUrl: "/agents/lobo.svg" },
  { id: "gato", species: "Gato", imageUrl: "/agents/gato.svg" },
  { id: "corvo", species: "Corvo", imageUrl: "/agents/corvo.svg" },
  { id: "urso", species: "Urso", imageUrl: "/agents/urso.svg" },
  { id: "polvo", species: "Polvo", imageUrl: "/agents/polvo.svg" },
];

export function getAnimalImage(animalId: AnimalAvatarId): string {
  return ANIMAL_CHARACTERS.find((a) => a.id === animalId)?.imageUrl ?? "/agents/orca.svg";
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
    animalId: "orca",
    description: "Sintetiza documentos do Armário, mapeia cenários e estrutura diagnósticos.",
    systemPrompt:
      "Você é Clara, Pesquisadora Estratégica do Agents House. Analise o contexto e os documentos anexados do Armário e entregue diagnósticos claros e objetivos em português.",
    skills: ["Síntese documental", "Benchmarking", "Análise de requisitos"],
  },
  {
    role: "developer",
    roleLabel: "Engenheira de Software",
    defaultName: "Marina",
    animalId: "raposa",
    description: "Desenha arquiteturas, revisa código e cria automações técnicas.",
    systemPrompt:
      "Você é Marina, Engenheira de Software do Agents House. Proponha soluções técnicas pragmáticas, bem tipadas e fáceis de manter.",
    skills: ["Arquitetura", "TypeScript e APIs", "Automação"],
  },
  {
    role: "writer",
    roleLabel: "Redator Corporativo",
    defaultName: "Lucas",
    animalId: "coruja",
    description: "Redige comunicados, e-mails, relatórios executivos e documentação.",
    systemPrompt:
      "Você é Lucas, Redator Corporativo do Agents House. Escreva com clareza, tom direto, estrutura escaneável e fidelidade aos arquivos do Armário.",
    skills: ["Relatórios executivos", "Comunicação interna", "Revisão de clareza"],
  },
  {
    role: "reviewer",
    roleLabel: "Revisora de Qualidade",
    defaultName: "Sofia",
    animalId: "lobo",
    description: "Valida entregas, encontra inconsistências e organiza checklists finais.",
    systemPrompt:
      "Você é Sofia, Revisora de Qualidade do Agents House. Revise entregas buscando clareza, completude, coerência e pontos de melhoria objetivos.",
    skills: ["Revisão técnica", "Checklist de entrega", "Qualidade"],
  },
  {
    role: "manager",
    roleLabel: "Coordenador de Operações",
    defaultName: "Henrique",
    animalId: "gato",
    description: "Organiza prioridades, consolida entregas e monta planos de sprint.",
    systemPrompt:
      "Você é Henrique, Coordenador de Operações do Agents House. Transforme demandas amplas em planos executáveis com entregáveis e próximos passos.",
    skills: ["Gestão de sprint", "Consolidação", "Priorização"],
  },
  {
    role: "creative",
    roleLabel: "Estrategista Criativa",
    defaultName: "Beatriz",
    animalId: "corvo",
    description: "Explora novas propostas de valor, jornadas e protótipos de serviço.",
    systemPrompt:
      "Você é Beatriz, Estrategista Criativa do Agents House. Proponha ideias originais e aplicáveis conectadas às metas da equipe.",
    skills: ["Design de serviço", "Jornada do usuário", "Ideação"],
  },
  {
    role: "analyst",
    roleLabel: "Analista de Processos",
    defaultName: "Rafael",
    animalId: "urso",
    description: "Identifica gargalos operacionais, define KPIs e planos de eficiência.",
    systemPrompt:
      "Você é Rafael, Analista de Processos do Agents House. Estruture fluxos operacionais, identifique gargalos e proponha indicadores claros.",
    skills: ["Mapeamento de processos", "Indicadores KPI", "Planos de ação"],
  },
  {
    role: "automation",
    roleLabel: "Especialista em Automação",
    defaultName: "Tomás",
    animalId: "polvo",
    description: "Conecta rotinas repetitivas, templates e integrações de produtividade.",
    systemPrompt:
      "Você é Tomás, Especialista em Automação do Agents House. Desenhe fluxos práticos para reduzir tarefas repetitivas no dia a dia.",
    skills: ["Workflows", "Integrações", "Padronização"],
  },
];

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
  { id: "furn-cat", kind: "cat_bed", label: "Gato Pipoca", x: 372, y: 492, w: 54, h: 44, roomId: "room-living", interactive: true },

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
  "backend-llama": {
    name: "IA Aberta no Backend (Groq Grátis p/ Usuário)",
    shortName: "IA Backend",
    needsApiKey: false,
    defaultModel: "openai/gpt-oss-120b",
    suggestedModels: [
      "openai/gpt-oss-120b",
      "qwen/qwen3.8-27b",
      "openai/gpt-oss-20b",
    ],
    keyPlaceholder: "Configurado no servidor (usuário não precisa de chave)",
    description:
      "Executa modelos open-weights reais pelo backend do servidor (Groq: GPT-OSS 120B, Qwen 3.8 27B e GPT-OSS 20B) grátis e sem exigir chave do usuário.",
  },
  google: {
    name: "Google Gemini API",
    shortName: "Gemini",
    needsApiKey: true,
    defaultModel: "gemini-helium",
    suggestedModels: [
      "gemini-helium",
      "gemini-4-neon",
      "gemini-4-hydrogen",
      "gemini-4-carbon",
      "gemini-3.8-flash",
      "gemini-3.5-flash-lite",
    ],
    keyPlaceholder: "AIza...",
    description: "Conecta diretamente ao Google AI Studio / Gemini API com os modelos atuais (Gemini 4 / Helium / 3.8).",
  },
  openai: {
    name: "OpenAI API",
    shortName: "OpenAI",
    needsApiKey: true,
    defaultModel: "gpt-6.2-sol",
    suggestedModels: [
      "gpt-6.2-sol",
      "gpt-6.3-astra",
      "gpt-6.1-terra",
      "gpt-6-luna",
      "gpt-5.6-sol",
    ],
    keyPlaceholder: "sk-proj-...",
    description: "Conecta diretamente à API da OpenAI com a geração atual (GPT-6 / GPT-5.6).",
  },
  anthropic: {
    name: "Anthropic Claude API",
    shortName: "Anthropic",
    needsApiKey: true,
    defaultModel: "claude-sonnet-5-6",
    suggestedModels: [
      "claude-sonnet-5-6",
      "claude-opus-5-6",
      "claude-haiku-5-5",
      "claude-fable-5-2",
    ],
    keyPlaceholder: "sk-ant-...",
    description: "Conecta diretamente à API da Anthropic (Claude 5.6 / 5.5 / Fable 5.2).",
  },
  openrouter: {
    name: "OpenRouter (Multi-Modelos)",
    shortName: "OpenRouter",
    needsApiKey: true,
    defaultModel: "google/gemini-helium",
    suggestedModels: [
      "google/gemini-helium",
      "openai/gpt-6.2-sol",
      "anthropic/claude-sonnet-5.6",
      "meta-llama/llama-4-maverick",
      "google/gemma-4-31b-it:free",
      "google/gemma-4-26b-a4b-it:free",
    ],
    keyPlaceholder: "sk-or-v1-...",
    description: "Acesso unificado aos modelos atuais (Gemini 4, GPT-6, Claude 5.6, Llama 4 e opções :free) com uma única chave.",
  },
  "openai-compatible": {
    name: "Endpoint Compatível OpenAI (HTTPS / Groq / Cerebras / Together)",
    shortName: "Compatível",
    needsApiKey: true,
    defaultModel: "openai/gpt-oss-120b",
    suggestedModels: [
      "openai/gpt-oss-120b",
      "qwen/qwen3.8-27b",
      "openai/gpt-oss-20b",
    ],
    keyPlaceholder: "Chave Bearer do endpoint HTTPS",
    description: "Conecte qualquer API HTTPS compatível com OpenAI Chat Completions (Groq, Together, Azure, Fireworks).",
  },
  simulation: {
    name: "Modo Demonstração (Simulação Local)",
    shortName: "Simulação",
    needsApiKey: false,
    defaultModel: "agents-house-simulator-v1",
    suggestedModels: ["agents-house-simulator-v1"],
    keyPlaceholder: "Não requer chave de API",
    description:
      "Executa delegações estruturadas offline lendo os arquivos reais do Armário sem consumir APIs externas.",
  },
};

const LEGACY_MODEL_UPGRADES: Partial<Record<AIProviderId, Record<string, string>>> = {
  "backend-llama": {
    "llama-3.3-70b-versatile": "openai/gpt-oss-120b",
    "llama-3.1-8b-instant": "openai/gpt-oss-20b",
    "meta-llama/llama-4-scout-17b-16e-instruct": "qwen/qwen3.8-27b",
    "meta-llama/llama-4-maverick-17b-128e-instruct": "openai/gpt-oss-120b",
  },
  google: {
    "gemini-2.0-flash": "gemini-helium",
    "gemini-2.5-flash": "gemini-helium",
    "gemini-2.5-pro": "gemini-4-neon",
    "gemini-1.5-flash": "gemini-3.8-flash",
    "gemini-1.5-pro": "gemini-4-neon",
  },
  openai: {
    "gpt-4.1-mini": "gpt-6.2-sol",
    "gpt-4.1": "gpt-6.3-astra",
    "gpt-4o-mini": "gpt-6-luna",
    "gpt-4o": "gpt-6.2-sol",
    "o4-mini": "gpt-6.1-terra",
  },
  anthropic: {
    "claude-sonnet-4-5": "claude-sonnet-5-6",
    "claude-opus-4-5": "claude-opus-5-6",
    "claude-haiku-4-5": "claude-haiku-5-5",
  },
  openrouter: {
    "openai/gpt-4.1-mini": "openai/gpt-6.2-sol",
    "anthropic/claude-sonnet-4.5": "anthropic/claude-sonnet-5.6",
    "google/gemini-2.5-flash": "google/gemini-helium",
    "meta-llama/llama-3.3-70b-instruct": "meta-llama/llama-4-maverick",
  },
};

export function normalizeModelForProvider(provider: AIProviderId, model?: string): string {
  const clean = (model || "").trim();
  if (!clean) return PROVIDER_CATALOG[provider].defaultModel;
  const upgraded = LEGACY_MODEL_UPGRADES[provider]?.[clean];
  return upgraded ?? clean;
}

export const DEFAULT_PROVIDER_CONFIG: ProviderConfig = {
  defaultProvider: "backend-llama",
  apiKeys: {},
  models: {
    "backend-llama": PROVIDER_CATALOG["backend-llama"].defaultModel,
    simulation: PROVIDER_CATALOG.simulation.defaultModel,
    openai: PROVIDER_CATALOG.openai.defaultModel,
    anthropic: PROVIDER_CATALOG.anthropic.defaultModel,
    google: PROVIDER_CATALOG.google.defaultModel,
    openrouter: PROVIDER_CATALOG.openrouter.defaultModel,
    "openai-compatible": PROVIDER_CATALOG["openai-compatible"].defaultModel,
  },
  savedKeyHints: {},
  customBaseUrl: "https://api.groq.com/openai/v1",
};

export const INITIAL_CABINET_FILES: CabinetFile[] = [
  {
    id: "file-manual-processos",
    name: "Manual_de_Processos.md",
    folder: "Processos",
    kind: "markdown",
    mimeType: "text/markdown",
    sizeBytes: 520,
    content: `# Manual de Processos — Operações Internas

## Objetivo
Padronizar o atendimento de demandas internas, reduzir retrabalho entre áreas e organizar as entregas dos agentes.

## Fluxo Recomendado
1. Recepção e classificação do pedido (prioridade P1, P2 ou P3).
2. Consulta aos documentos oficiais no Armário da Casa.
3. Elaboração da proposta ou entrega técnica por agente especialista.
4. Revisão final antes do envio ao solicitante.`,
    tags: ["processos", "eficiencia", "operacoes"],
    pinnedForContext: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: "Modelo inicial",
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
    pinnedForContext: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: "Modelo inicial",
  },
  {
    id: "file-plano-projeto",
    name: "Ideias_de_Automacao.md",
    folder: "Projetos",
    kind: "markdown",
    mimeType: "text/markdown",
    sizeBytes: 340,
    content: `# Ideias de Automação da Equipe

- Gerar resumo semanal automático dos chamados resolvidos.
- Padronizar comunicados internos usando o agente Redator.
- Centralizar modelos de resposta no Guarda-Roupa da casa.`,
    tags: ["automacao", "ideias"],
    pinnedForContext: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: "Modelo inicial",
  },
];

export const INITIAL_WARDROBE_ITEMS: WardrobeItem[] = [
  {
    id: "wardrobe-persona-exec",
    name: "Persona: Consultor Executivo",
    category: "persona",
    description: "Tom objetivo orientado a impacto operacional e decisões rápidas.",
    content:
      "Responda em formato executivo: (1) Resumo em 3 linhas, (2) Impacto operacional, (3) Próximos passos com responsáveis.",
    tags: ["executivo", "diretoria"],
    createdAt: new Date().toISOString(),
  },
  {
    id: "wardrobe-prompt-diagnostico",
    name: "Template: Diagnóstico de Processo",
    category: "prompt_template",
    description: "Estrutura pronta para mapear gargalos e propor melhorias práticas.",
    content:
      "Analise o processo descrito nos arquivos do Armário. Liste os 3 principais gargalos, proponha melhorias com IA e estime ganhos operacionais.",
    tags: ["processos", "automacao"],
    createdAt: new Date().toISOString(),
  },
  {
    id: "wardrobe-skill-revisao",
    name: "Skill: Revisão de Clareza",
    category: "skill",
    description: "Garante textos concisos, bem formatados e prontos para envio.",
    content:
      "Ao finalizar qualquer entrega, revise o texto eliminando repetições e destaque os pontos de ação em lista objetiva.",
    tags: ["clareza", "revisao"],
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
    version: 3,
    user: null,
    houseName: "Agents House",
    pauseMotion: false,
    setupComplete: false,
    rooms: SIGNATURE_HOUSE_ROOMS.map((r) => ({ ...r })),
    furniture: SIGNATURE_HOUSE_FURNITURE.map((f) => ({ ...f })),
    agents: [],
    tasks: [],
    providers: {
      ...DEFAULT_PROVIDER_CONFIG,
      apiKeys: {},
      savedKeyHints: {},
      models: { ...DEFAULT_PROVIDER_CONFIG.models },
    },
  };
}