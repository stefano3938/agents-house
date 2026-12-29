export type HouseLayoutId = "studio" | "sobrado" | "loft";
export type HouseTheme = "oak" | "slate";

export type RoomKind = "office" | "bedroom" | "living" | "hallway";

export interface RoomZone {
  id: string;
  name: string;
  kind: RoomKind;
  x: number;
  y: number;
  w: number;
  h: number;
}

export type FurnitureKind =
  | "desk"
  | "bed"
  | "sofa"
  | "wardrobe"
  | "cabinet"
  | "coffee"
  | "plant"
  | "whiteboard"
  | "lamp"
  | "bookshelf"
  | "cat_bed";

export interface FurnitureItem {
  id: string;
  kind: FurnitureKind;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  roomId: string;
  interactive: boolean;
  assignedAgentId?: string;
}

export type AgentRolePreset =
  | "researcher"
  | "writer"
  | "developer"
  | "analyst"
  | "auditor"
  | "manager"
  | "custom";

export type AgentStatus =
  | "idle"
  | "walking"
  | "working"
  | "reading_cabinet"
  | "needs_input"
  | "completed"
  | "error";

export type AIProviderId =
  | "simulation"
  | "openai"
  | "anthropic"
  | "google"
  | "openrouter"
  | "openai-compatible"
  | "opencode-local";

export interface AvatarPalette {
  shirt: string;
  hair: string;
  skin: string;
  accent: string;
  label: string;
}

export interface AgentStats {
  tasksRun: number;
  tokensReported: number | null;
  lastLatencyMs: number | null;
}

export interface AgentProfile {
  id: string;
  name: string;
  role: AgentRolePreset;
  roleLabel: string;
  description: string;
  systemPrompt: string;
  skills: string[];
  avatar: AvatarPalette;
  preferredDeskId?: string;
  preferredBedId?: string;
  providerOverride?: AIProviderId;
  modelOverride?: string;
  status: AgentStatus;
  currentAction: string;
  lastOutput?: string;
  stats: AgentStats;
  createdAt: string;
}

export type CabinetFileKind =
  | "markdown"
  | "note"
  | "json"
  | "upload"
  | "gdrive_link";

export interface CabinetFile {
  id: string;
  name: string;
  folder: string;
  kind: CabinetFileKind;
  mimeType: string;
  sizeBytes: number;
  content: string;
  externalUrl?: string;
  tags: string[];
  pinnedForContext: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export type WardrobeCategory = "persona" | "prompt_template" | "skill" | "outfit";

export interface WardrobeItem {
  id: string;
  name: string;
  category: WardrobeCategory;
  description: string;
  content: string;
  outfitPalette?: AvatarPalette;
  tags: string[];
  createdAt: string;
}

export interface PiiFinding {
  type: "cpf" | "cnpj" | "email" | "phone" | "credit_card" | "api_key";
  label: string;
  matchPreview: string;
  count: number;
}

export interface GovernanceCheckResult {
  passed: boolean;
  hasPii: boolean;
  findings: PiiFinding[];
  redactedApplied: boolean;
  warnings: string[];
}

export interface TaskRun {
  id: string;
  title: string;
  prompt: string;
  agentId: string;
  agentName: string;
  chainGroupId?: string;
  status: "running" | "needs_input" | "completed" | "error";
  mode: "real" | "simulation" | "opencode-local";
  provider: AIProviderId;
  model: string;
  attachedFileIds: string[];
  output: string;
  errorMessage?: string;
  governance: GovernanceCheckResult;
  tokensReported: number | null;
  latencyMs: number | null;
  createdAt: string;
  completedAt?: string;
  awaitingApproval?: boolean;
}

export interface GovernanceSettings {
  piiGuardEnabled: boolean;
  redactPiiAutomatically: boolean;
  humanApprovalForExternal: boolean;
  showAiTransparencyBadge: boolean;
  maxPromptChars: number;
  ethicalCharterAccepted: boolean;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  category: "task" | "governance" | "cabinet" | "mcp" | "connection" | "auth";
  severity: "info" | "warning" | "alert";
  actor: string;
  summary: string;
  details?: string;
}

export interface ProviderConfig {
  defaultProvider: AIProviderId;
  apiKeys: Partial<Record<AIProviderId, string>>;
  models: Record<AIProviderId, string>;
  customBaseUrl: string;
  opencodeServerUrl: string;
  opencodeSessionId: string;
}

export interface UserSession {
  name: string;
  email: string;
  organization: string;
  role: string;
  avatarColor: string;
  loggedInAt: string;
}

export interface HouseState {
  version: number;
  user: UserSession | null;
  houseName: string;
  layoutId: HouseLayoutId;
  theme: HouseTheme;
  lightsOn: boolean;
  pauseMotion: boolean;
  setupComplete: boolean;
  rooms: RoomZone[];
  furniture: FurnitureItem[];
  agents: AgentProfile[];
  tasks: TaskRun[];
  auditLog: AuditEntry[];
  governance: GovernanceSettings;
  providers: ProviderConfig;
}
