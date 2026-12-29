import type {
  AIProviderId,
  AgentProfile,
  CabinetFile,
  HouseState,
  ProviderConfig,
  WardrobeItem,
} from "@/types/house";

export interface CloudHouseBundle {
  house: HouseState;
  cabinet: CabinetFile[];
  wardrobe: WardrobeItem[];
}

export async function fetchCloudHouse(): Promise<CloudHouseBundle | null> {
  try {
    const res = await fetch("/api/house", { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok: boolean } & Partial<CloudHouseBundle>;
    if (!data.ok || !data.house || !data.cabinet || !data.wardrobe) return null;
    return { house: data.house, cabinet: data.cabinet, wardrobe: data.wardrobe };
  } catch {
    return null;
  }
}

export async function setupCloudHouse(payload: {
  houseName: string;
  agents: AgentProfile[];
  providers: ProviderConfig;
}): Promise<CloudHouseBundle | null> {
  const res = await fetch("/api/house", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      houseName: payload.houseName,
      defaultProvider: payload.providers.defaultProvider,
      models: payload.providers.models,
      customBaseUrl: payload.providers.customBaseUrl,
      apiKeys: payload.providers.apiKeys,
      agents: payload.agents.map((a) => ({
        id: a.id,
        name: a.name,
        role: a.role,
        roleLabel: a.roleLabel,
        description: a.description,
        systemPrompt: a.systemPrompt,
        skills: a.skills,
        animalId: a.animalId,
        preferredDeskId: a.preferredDeskId,
        preferredBedId: a.preferredBedId,
      })),
    }),
  });
  const data = (await res.json()) as { ok: boolean } & Partial<CloudHouseBundle>;
  if (!res.ok || !data.ok || !data.house || !data.cabinet || !data.wardrobe) return null;
  return { house: data.house, cabinet: data.cabinet, wardrobe: data.wardrobe };
}

export async function patchCloudHouse(patch: {
  houseName?: string;
  defaultProvider?: AIProviderId;
  models?: Record<string, string>;
  customBaseUrl?: string;
  pauseMotion?: boolean;
  setupComplete?: boolean;
}): Promise<void> {
  await fetch("/api/house", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  }).catch(() => {});
}

export async function createCloudAgent(agent: AgentProfile): Promise<AgentProfile | null> {
  try {
    const res = await fetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: agent.name,
        role: agent.role,
        roleLabel: agent.roleLabel,
        description: agent.description,
        systemPrompt: agent.systemPrompt,
        skills: agent.skills,
        animalId: agent.animalId,
        preferredDeskId: agent.preferredDeskId,
        preferredBedId: agent.preferredBedId,
      }),
    });
    const data = (await res.json()) as { ok: boolean; agent?: AgentProfile };
    if (!res.ok || !data.ok || !data.agent) return null;
    return data.agent;
  } catch {
    return null;
  }
}

export async function patchCloudAgent(
  id: string,
  patch: Partial<AgentProfile>
): Promise<void> {
  await fetch(`/api/agents/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: patch.name,
      roleLabel: patch.roleLabel,
      description: patch.description,
      systemPrompt: patch.systemPrompt,
      skills: patch.skills,
      animalId: patch.animalId,
      preferredDeskId: patch.preferredDeskId,
      preferredBedId: patch.preferredBedId,
      status: patch.status,
      currentAction: patch.currentAction,
    }),
  }).catch(() => {});
}

export async function deleteCloudAgent(id: string): Promise<void> {
  await fetch(`/api/agents/${encodeURIComponent(id)}`, {
    method: "DELETE",
  }).catch(() => {});
}

export async function saveCloudApiKey(
  provider: AIProviderId,
  apiKey: string
): Promise<{ ok: boolean; keyHint?: string; error?: string }> {
  try {
    const res = await fetch("/api/keys", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, apiKey }),
    });
    const data = (await res.json()) as { ok: boolean; keyHint?: string; error?: string };
    return data;
  } catch {
    return { ok: false, error: "Erro de rede ao salvar chave no banco." };
  }
}

export async function deleteCloudApiKey(provider: AIProviderId): Promise<boolean> {
  try {
    const res = await fetch(`/api/keys?provider=${encodeURIComponent(provider)}`, {
      method: "DELETE",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function syncCabinetDiff(
  prev: CabinetFile[],
  next: CabinetFile[]
): Promise<CabinetFile[]> {
  const prevMap = new Map(prev.map((f) => [f.id, f]));
  const nextMap = new Map(next.map((f) => [f.id, f]));
  const idReplacements = new Map<string, CabinetFile>();

  for (const oldFile of prev) {
    if (!nextMap.has(oldFile.id)) {
      await fetch(`/api/cabinet/${encodeURIComponent(oldFile.id)}`, {
        method: "DELETE",
      }).catch(() => {});
    }
  }

  for (const item of next) {
    const existing = prevMap.get(item.id);
    if (!existing) {
      const res = await fetch("/api/cabinet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: item.name,
          folder: item.folder,
          kind: item.kind,
          mimeType: item.mimeType,
          sizeBytes: item.sizeBytes,
          content: item.content,
          externalUrl: item.externalUrl,
          tags: item.tags,
          pinnedForContext: item.pinnedForContext,
          createdBy: item.createdBy,
        }),
      }).catch(() => null);
      if (res?.ok) {
        const data = (await res.json()) as { ok: boolean; file?: CabinetFile };
        if (data.ok && data.file) {
          idReplacements.set(item.id, data.file);
        }
      }
    } else if (
      existing.pinnedForContext !== item.pinnedForContext ||
      existing.name !== item.name ||
      existing.folder !== item.folder ||
      existing.content !== item.content
    ) {
      await fetch(`/api/cabinet/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: item.name,
          folder: item.folder,
          content: item.content,
          pinnedForContext: item.pinnedForContext,
        }),
      }).catch(() => {});
    }
  }

  if (idReplacements.size === 0) return next;
  return next.map((f) => idReplacements.get(f.id) ?? f);
}

export async function syncWardrobeDiff(
  prev: WardrobeItem[],
  next: WardrobeItem[]
): Promise<WardrobeItem[]> {
  const prevMap = new Map(prev.map((w) => [w.id, w]));
  const nextMap = new Map(next.map((w) => [w.id, w]));
  const idReplacements = new Map<string, WardrobeItem>();

  for (const oldItem of prev) {
    if (!nextMap.has(oldItem.id)) {
      await fetch(`/api/wardrobe/${encodeURIComponent(oldItem.id)}`, {
        method: "DELETE",
      }).catch(() => {});
    }
  }

  for (const item of next) {
    if (!prevMap.has(item.id)) {
      const res = await fetch("/api/wardrobe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: item.name,
          category: item.category,
          description: item.description,
          content: item.content,
          tags: item.tags,
        }),
      }).catch(() => null);
      if (res?.ok) {
        const data = (await res.json()) as { ok: boolean; item?: WardrobeItem };
        if (data.ok && data.item) {
          idReplacements.set(item.id, data.item);
        }
      }
    }
  }

  if (idReplacements.size === 0) return next;
  return next.map((w) => idReplacements.get(w.id) ?? w);
}
