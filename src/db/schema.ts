import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ==================== Better Auth Core Tables ====================

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  organization: text("organization").notNull().default("Minha Equipe"),
  role: text("role").notNull().default("Coordenador"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ==================== Agents House Domain Tables ====================

export const houses = pgTable("houses", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull().default("Agents House"),
  defaultProvider: text("default_provider").notNull().default("simulation"),
  modelsJson: jsonb("models_json").$type<Record<string, string>>().notNull().default({}),
  customBaseUrl: text("custom_base_url").notNull().default("https://api.openai.com/v1"),
  mcpTokenHash: text("mcp_token_hash"),
  mcpTokenEncrypted: text("mcp_token_encrypted"),
  mcpTokenHint: text("mcp_token_hint"),
  pauseMotion: boolean("pause_motion").notNull().default(false),
  setupComplete: boolean("setup_complete").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const houseAgents = pgTable("house_agents", {
  id: text("id").primaryKey(),
  houseId: text("house_id")
    .notNull()
    .references(() => houses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  role: text("role").notNull().default("researcher"),
  roleLabel: text("role_label").notNull(),
  description: text("description").notNull().default(""),
  systemPrompt: text("system_prompt").notNull().default(""),
  skillsJson: jsonb("skills_json").$type<string[]>().notNull().default([]),
  animalId: text("animal_id").notNull().default("orca"),
  preferredDeskId: text("preferred_desk_id"),
  preferredBedId: text("preferred_bed_id"),
  providerOverride: text("provider_override"),
  modelOverride: text("model_override"),
  status: text("status").notNull().default("idle"),
  currentAction: text("current_action").notNull().default("Descansando no dormitório"),
  lastOutput: text("last_output"),
  tasksRun: integer("tasks_run").notNull().default(0),
  tokensReported: integer("tokens_reported"),
  lastLatencyMs: integer("last_latency_ms"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const providerKeys = pgTable(
  "provider_keys",
  {
    id: text("id").primaryKey(),
    houseId: text("house_id")
      .notNull()
      .references(() => houses.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    encryptedKey: text("encrypted_key").notNull(),
    keyHint: text("key_hint").notNull(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("provider_keys_house_provider_idx").on(table.houseId, table.provider)]
);

export const cabinetFiles = pgTable("cabinet_files", {
  id: text("id").primaryKey(),
  houseId: text("house_id")
    .notNull()
    .references(() => houses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  folder: text("folder").notNull().default("Geral"),
  kind: text("kind").notNull().default("markdown"),
  mimeType: text("mime_type").notNull().default("text/markdown"),
  sizeBytes: integer("size_bytes").notNull().default(0),
  content: text("content").notNull().default(""),
  externalUrl: text("external_url"),
  tagsJson: jsonb("tags_json").$type<string[]>().notNull().default([]),
  pinnedForContext: boolean("pinned_for_context").notNull().default(true),
  createdBy: text("created_by").notNull().default("Usuário"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const wardrobeItems = pgTable("wardrobe_items", {
  id: text("id").primaryKey(),
  houseId: text("house_id")
    .notNull()
    .references(() => houses.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  category: text("category").notNull().default("skill"),
  description: text("description").notNull().default(""),
  content: text("content").notNull(),
  tagsJson: jsonb("tags_json").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const taskRuns = pgTable("task_runs", {
  id: text("id").primaryKey(),
  houseId: text("house_id")
    .notNull()
    .references(() => houses.id, { onDelete: "cascade" }),
  agentId: text("agent_id").notNull(),
  agentName: text("agent_name").notNull(),
  title: text("title").notNull(),
  prompt: text("prompt").notNull(),
  chainGroupId: text("chain_group_id"),
  details: jsonb("execution_details").$type<import("@/lib/chain-review").ExecutionDetails>(),
  status: text("status").notNull().default("completed"),
  mode: text("mode").notNull().default("simulation"),
  provider: text("provider").notNull().default("simulation"),
  model: text("model").notNull().default("agents-house-simulator-v1"),
  attachedFileIdsJson: jsonb("attached_file_ids_json").$type<string[]>().notNull().default([]),
  output: text("output").notNull().default(""),
  errorMessage: text("error_message"),
  tokensReported: integer("tokens_reported"),
  latencyMs: integer("latency_ms"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});
