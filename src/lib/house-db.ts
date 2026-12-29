import crypto from "node:crypto";
import { and, asc, desc, eq } from "drizzle-orm";
import {
  cabinetFiles,
  getDb,
  houseAgents,
  houses,
  providerKeys,
  taskRuns,
  wardrobeItems,
} from "@/db";
import { getBackendLlamaConfig } from "@/lib/backend-llama";
import {
  decryptSecret,
  encryptSecret,
  generateMcpToken,
  hashToken,
  maskSecretHint,
} from "@/lib/crypto";
import {
  DEFAULT_PROVIDER_CONFIG,
  INITIAL_CABINET_FILES,
  INITIAL_WARDROBE_ITEMS,
  SIGNATURE_HOUSE_FURNITURE,
  SIGNATURE_HOUSE_ROOMS,
  normalizeModelForProvider,
} from "@/lib/house-presets";
import type {
  AIProviderId,
  AgentProfile,
  AgentRolePreset,
  AgentStatus,
  AnimalAvatarId,
  CabinetFile,
  CabinetFileKind,
  HouseState,
  TaskRun,
  UserSession,
  WardrobeCategory,
  WardrobeItem,
} from "@/types/house";

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

export async function ensureHouseForUser(params: {
  userId: string;
  userName: string;
  organization: string;
}) {
  const db = getDb();
  const existing = await db
    .select()
    .from(houses)
    .where(eq(houses.userId, params.userId))
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  const houseId = newId("house");
  const rawToken = generateMcpToken();
  const now = new Date();
  const defaultHouseName = params.organization.toLowerCase().startsWith("casa")
    ? params.organization
    : `Casa de ${params.organization || params.userName}`;

  const [created] = await db
    .insert(houses)
    .values({
      id: houseId,
      userId: params.userId,
      name: defaultHouseName,
      defaultProvider: getBackendLlamaConfig() ? "backend-llama" : "simulation",
      modelsJson: { ...DEFAULT_PROVIDER_CONFIG.models },
      customBaseUrl: DEFAULT_PROVIDER_CONFIG.customBaseUrl,
      mcpTokenHash: hashToken(rawToken),
      mcpTokenEncrypted: encryptSecret(rawToken),
      mcpTokenHint: maskSecretHint(rawToken),
      pauseMotion: false,
      setupComplete: false,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  // Seed initial starter Armário Drive files and Guarda-Roupa skills for the new house
  await db.insert(cabinetFiles).values(
    INITIAL_CABINET_FILES.map((f) => ({
      id: newId("file"),
      houseId,
      name: f.name,
      folder: f.folder,
      kind: f.kind,
      mimeType: f.mimeType,
      sizeBytes: f.sizeBytes,
      content: f.content,
      externalUrl: f.externalUrl ?? null,
      tagsJson: f.tags,
      pinnedForContext: f.pinnedForContext,
      createdBy: f.createdBy,
      createdAt: now,
      updatedAt: now,
    }))
  );

  await db.insert(wardrobeItems).values(
    INITIAL_WARDROBE_ITEMS.map((w) => ({
      id: newId("wardrobe"),
      houseId,
      name: w.name,
      category: w.category,
      description: w.description,
      content: w.content,
      tagsJson: w.tags,
      createdAt: now,
    }))
  );

  return created;
}

export async function loadFullHouseBundle(userSession: UserSession & { id: string }): Promise<{
  house: HouseState;
  cabinet: CabinetFile[];
  wardrobe: WardrobeItem[];
}> {
  const db = getDb();
  const houseRow = await ensureHouseForUser({
    userId: userSession.id,
    userName: userSession.name,
    organization: userSession.organization,
  });

  const [agentRows, keyRows, fileRows, wardrobeRows, taskRows] = await Promise.all([
    db
      .select()
      .from(houseAgents)
      .where(eq(houseAgents.houseId, houseRow.id))
      .orderBy(asc(houseAgents.sortOrder), asc(houseAgents.createdAt)),
    db
      .select({
        provider: providerKeys.provider,
        keyHint: providerKeys.keyHint,
      })
      .from(providerKeys)
      .where(eq(providerKeys.houseId, houseRow.id)),
    db
      .select()
      .from(cabinetFiles)
      .where(eq(cabinetFiles.houseId, houseRow.id))
      .orderBy(desc(cabinetFiles.updatedAt)),
    db
      .select()
      .from(wardrobeItems)
      .where(eq(wardrobeItems.houseId, houseRow.id))
      .orderBy(desc(wardrobeItems.createdAt)),
    db
      .select()
      .from(taskRuns)
      .where(eq(taskRuns.houseId, houseRow.id))
      .orderBy(desc(taskRuns.createdAt))
      .limit(40),
  ]);

  const savedKeyHints: Partial<Record<AIProviderId, string>> = {};
  for (const kr of keyRows) {
    savedKeyHints[kr.provider as AIProviderId] = kr.keyHint;
  }

  const agents: AgentProfile[] = agentRows.map((a) => ({
    id: a.id,
    name: a.name,
    role: a.role as AgentRolePreset,
    roleLabel: a.roleLabel,
    description: a.description,
    systemPrompt: a.systemPrompt,
    skills: Array.isArray(a.skillsJson) ? a.skillsJson : [],
    animalId: a.animalId as AnimalAvatarId,
    preferredDeskId: a.preferredDeskId ?? undefined,
    preferredBedId: a.preferredBedId ?? undefined,
    providerOverride: (a.providerOverride as AIProviderId | null) ?? undefined,
    modelOverride: a.modelOverride ?? undefined,
    status: a.status as AgentStatus,
    currentAction: a.currentAction,
    lastOutput: a.lastOutput ?? undefined,
    stats: {
      tasksRun: a.tasksRun,
      tokensReported: a.tokensReported ?? null,
      lastLatencyMs: a.lastLatencyMs ?? null,
    },
    createdAt: a.createdAt.toISOString(),
  }));

  const cabinet: CabinetFile[] = fileRows.map((f) => ({
    id: f.id,
    name: f.name,
    folder: f.folder,
    kind: f.kind as CabinetFileKind,
    mimeType: f.mimeType,
    sizeBytes: f.sizeBytes,
    content: f.content,
    externalUrl: f.externalUrl ?? undefined,
    tags: Array.isArray(f.tagsJson) ? f.tagsJson : [],
    pinnedForContext: f.pinnedForContext,
    createdBy: f.createdBy,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  }));

  const wardrobe: WardrobeItem[] = wardrobeRows.map((w) => ({
    id: w.id,
    name: w.name,
    category: w.category as WardrobeCategory,
    description: w.description,
    content: w.content,
    tags: Array.isArray(w.tagsJson) ? w.tagsJson : [],
    createdAt: w.createdAt.toISOString(),
  }));

  const tasks: TaskRun[] = taskRows.map((t) => ({
    id: t.id,
    title: t.title,
    prompt: t.prompt,
    agentId: t.agentId,
    agentName: t.agentName,
    chainGroupId: t.chainGroupId ?? undefined,
    details: t.details ?? undefined,
    status: t.status as TaskRun["status"],
    mode: t.mode === "real" ? "real" : "simulation",
    provider: t.provider as AIProviderId,
    model: t.model,
    attachedFileIds: Array.isArray(t.attachedFileIdsJson) ? t.attachedFileIdsJson : [],
    output: t.output,
    errorMessage: t.errorMessage ?? undefined,
    tokensReported: t.tokensReported ?? null,
    latencyMs: t.latencyMs ?? null,
    createdAt: t.createdAt.toISOString(),
    completedAt: t.completedAt?.toISOString(),
  }));

  const rawModels = {
    ...DEFAULT_PROVIDER_CONFIG.models,
    ...(houseRow.modelsJson ?? {}),
  };
  const mergedModels: Record<AIProviderId, string> = {
    "backend-llama": normalizeModelForProvider("backend-llama", rawModels["backend-llama"]),
    simulation: normalizeModelForProvider("simulation", rawModels.simulation),
    google: normalizeModelForProvider("google", rawModels.google),
    openai: normalizeModelForProvider("openai", rawModels.openai),
    anthropic: normalizeModelForProvider("anthropic", rawModels.anthropic),
    openrouter: normalizeModelForProvider("openrouter", rawModels.openrouter),
    "openai-compatible": normalizeModelForProvider("openai-compatible", rawModels["openai-compatible"]),
  };

  const house: HouseState = {
    version: 4,
    houseId: houseRow.id,
    user: userSession,
    houseName: houseRow.name,
    pauseMotion: houseRow.pauseMotion,
    setupComplete: houseRow.setupComplete,
    rooms: SIGNATURE_HOUSE_ROOMS.map((r) => ({ ...r })),
    furniture: SIGNATURE_HOUSE_FURNITURE.map((f) => ({ ...f })),
    agents,
    tasks,
    providers: {
      defaultProvider: (houseRow.defaultProvider as AIProviderId) || "simulation",
      apiKeys: {},
      savedKeyHints,
      models: mergedModels,
      customBaseUrl: houseRow.customBaseUrl || DEFAULT_PROVIDER_CONFIG.customBaseUrl,
    },
    mcp: {
      hasToken: Boolean(houseRow.mcpTokenHash),
      tokenHint: houseRow.mcpTokenHint ?? null,
    },
  };

  return { house, cabinet, wardrobe };
}

export async function saveProviderKeyForHouse(
  houseId: string,
  provider: AIProviderId,
  rawApiKey: string
): Promise<{ provider: AIProviderId; keyHint: string }> {
  const db = getDb();
  const trimmed = rawApiKey.trim();
  const encryptedKey = encryptSecret(trimmed);
  const keyHint = maskSecretHint(trimmed);
  const now = new Date();

  await db
    .insert(providerKeys)
    .values({
      id: newId("pkey"),
      houseId,
      provider,
      encryptedKey,
      keyHint,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [providerKeys.houseId, providerKeys.provider],
      set: {
        encryptedKey,
        keyHint,
        updatedAt: now,
      },
    });

  return { provider, keyHint };
}

export async function deleteProviderKeyForHouse(
  houseId: string,
  provider: AIProviderId
): Promise<void> {
  const db = getDb();
  await db
    .delete(providerKeys)
    .where(and(eq(providerKeys.houseId, houseId), eq(providerKeys.provider, provider)));
}

export async function getDecryptedProviderKey(
  houseId: string,
  provider: AIProviderId
): Promise<string | undefined> {
  const db = getDb();
  const rows = await db
    .select({ encryptedKey: providerKeys.encryptedKey })
    .from(providerKeys)
    .where(and(eq(providerKeys.houseId, houseId), eq(providerKeys.provider, provider)))
    .limit(1);

  if (!rows[0]) return undefined;
  return decryptSecret(rows[0].encryptedKey);
}

export async function getOrRotateMcpToken(
  houseId: string,
  rotate: boolean
): Promise<{ token: string; tokenHint: string }> {
  const db = getDb();
  const rows = await db
    .select({
      mcpTokenEncrypted: houses.mcpTokenEncrypted,
      mcpTokenHint: houses.mcpTokenHint,
    })
    .from(houses)
    .where(eq(houses.id, houseId))
    .limit(1);

  const current = rows[0];
  if (!rotate && current?.mcpTokenEncrypted) {
    return {
      token: decryptSecret(current.mcpTokenEncrypted),
      tokenHint: current.mcpTokenHint || "ah_m••••",
    };
  }

  const freshToken = generateMcpToken();
  const hint = maskSecretHint(freshToken);
  await db
    .update(houses)
    .set({
      mcpTokenHash: hashToken(freshToken),
      mcpTokenEncrypted: encryptSecret(freshToken),
      mcpTokenHint: hint,
      updatedAt: new Date(),
    })
    .where(eq(houses.id, houseId));

  return { token: freshToken, tokenHint: hint };
}

export async function findHouseByMcpToken(rawToken: string) {
  const clean = rawToken.trim();
  if (!clean) return null;
  const db = getDb();
  const hashed = hashToken(clean);
  const rows = await db
    .select()
    .from(houses)
    .where(eq(houses.mcpTokenHash, hashed))
    .limit(1);
  return rows[0] ?? null;
}