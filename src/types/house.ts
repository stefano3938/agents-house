export type AnimalAvatarId =
  | "orca"
  | "raposa"
  | "coruja"
  | "lobo"
  | "gato"
  | "corvo"
  | "urso"
  | "polvo";

export type RoomKind = "office" | "bedroom" | "living" | "archive";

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
}

export type AgentRolePreset =
  | "researcher"
  | "writer"
  | "developer"
  | "analyst"
  | "reviewer"
  | "manager"
  | "creative"
  | "automation";

export type AgentStatus =
  | "idle"
  | "walking"
  | "working"
  | "reading_cabinet"
  | "needs_input"
  | "completed"
  | "error";

export type AIProviderId =
  | "backend-llama"
  | "simulation"
  | "openai"
  | "anthropic"
  | "google"
  | "openrouter"
  | "openai-compatible";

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
  animalId: AnimalAvatarId;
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

export type WardrobeCategory = "persona" | "prompt_template" | "skill";

export interface WardrobeItem {
  id: string;
  name: string;
  category: WardrobeCategory;
  description: string;
  content: string;
  tags: string[];
  createdAt: string;
}

export interface TaskRun {
  id: string;
  title: string;
  prompt: string;
  agentId: string;
  agentName: string;
  chainGroupId?: string;
  details?: import("@/lib/chain-review").ExecutionDetails;
  status: "running" | "completed" | "error";
  mode: "real" | "simulation";
  provider: AIProviderId;
  model: string;
  attachedFileIds: string[];
  output: string;
  errorMessage?: string;
  tokensReported: number | null;
  latencyMs: number | null;
  toolsUsed?: string[];
  sources?: Array<{ title: string; url: string; publishedAt?: string }>;
  createdAt: string;
  completedAt?: string;
}

export interface ProviderConfig {
  defaultProvider: AIProviderId;
  /** Used only for guest mode or unsaved input before encrypting into Postgres */
  apiKeys: Partial<Record<AIProviderId, string>>;
  /** Masked key hints saved encrypted in Neon Postgres (e.g. "sk-p••••4a9f") */
  savedKeyHints?: Partial<Record<AIProviderId, string>>;
  models: Record<AIProviderId, string>;
  customBaseUrl: string;
}

export interface McpConnectionInfo {
  hasToken: boolean;
  tokenHint: string | null;
  revealedToken?: string;
}

export interface UserSession {
  id?: string;
  name: string;
  email: string;
  organization: string;
  role: string;
  loggedInAt: string;
  mode: "cloud" | "guest";
}

export interface HouseState {
  version: number;
  houseId?: string;
  user: UserSession | null;
  houseName: string;
  pauseMotion: boolean;
  setupComplete: boolean;
  rooms: RoomZone[];
  furniture: FurnitureItem[];
  agents: AgentProfile[];
  tasks: TaskRun[];
  providers: ProviderConfig;
  mcp?: McpConnectionInfo;
}
