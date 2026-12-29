import type { CabinetFile, HouseState, WardrobeItem } from "@/types/house";
import {
  INITIAL_CABINET_FILES,
  INITIAL_WARDROBE_ITEMS,
  createInitialHouseState,
  normalizeModelForProvider,
} from "./house-presets";

const HOUSE_STORAGE_KEY = "agents_house_state_v3";
const CABINET_FALLBACK_KEY = "agents_house_cabinet_fallback_v3";
const WARDROBE_FALLBACK_KEY = "agents_house_wardrobe_fallback_v3";
const IDB_NAME = "agents_house_drive_db_v3";
const IDB_VERSION = 1;
const STORE_CABINET = "cabinet_files";
const STORE_WARDROBE = "wardrobe_items";

function openDriveDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_CABINET)) {
          db.createObjectStore(STORE_CABINET, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_WARDROBE)) {
          db.createObjectStore(STORE_WARDROBE, { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[] | null> {
  const db = await openDriveDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbReplaceAll<T extends { id: string }>(
  storeName: string,
  items: T[]
): Promise<boolean> {
  const db = await openDriveDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export function loadHouseState(): HouseState {
  if (typeof window === "undefined") return createInitialHouseState();
  try {
    const raw = window.localStorage.getItem(HOUSE_STORAGE_KEY);
    if (!raw) return createInitialHouseState();
    const parsed = JSON.parse(raw) as Partial<HouseState>;
    if (parsed.providers?.apiKeys && Object.keys(parsed.providers.apiKeys).length) {
      parsed.providers.apiKeys = {};
      window.localStorage.setItem(HOUSE_STORAGE_KEY, JSON.stringify(parsed));
    }
    const base = createInitialHouseState();
    return {
      ...base,
      ...parsed,
      providers: {
        ...base.providers,
        ...(parsed.providers ?? {}),
        apiKeys: {},
        models: {
          "backend-llama": normalizeModelForProvider("backend-llama", parsed.providers?.models?.["backend-llama"]),
          simulation: normalizeModelForProvider("simulation", parsed.providers?.models?.simulation),
          google: normalizeModelForProvider("google", parsed.providers?.models?.google),
          openai: normalizeModelForProvider("openai", parsed.providers?.models?.openai),
          anthropic: normalizeModelForProvider("anthropic", parsed.providers?.models?.anthropic),
          openrouter: normalizeModelForProvider("openrouter", parsed.providers?.models?.openrouter),
          "openai-compatible": normalizeModelForProvider("openai-compatible", parsed.providers?.models?.["openai-compatible"]),
        },
      },
    };
  } catch {
    return createInitialHouseState();
  }
}

export function saveHouseState(state: HouseState): void {
  if (typeof window === "undefined") return;
  try {
    const providers = { ...state.providers, apiKeys: {} };
    window.localStorage.setItem(HOUSE_STORAGE_KEY, JSON.stringify({ ...state, providers, mcp: undefined }));
  } catch {}
}

export function clearHouseState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(HOUSE_STORAGE_KEY);
  } catch {}
}

export async function loadCabinetFiles(): Promise<CabinetFile[]> {
  const idbFiles = await idbGetAll<CabinetFile>(STORE_CABINET);
  if (idbFiles && idbFiles.length > 0) return idbFiles;
  if (typeof window !== "undefined") {
    try {
      const fallback = window.localStorage.getItem(CABINET_FALLBACK_KEY);
      if (fallback) {
        const parsed = JSON.parse(fallback) as CabinetFile[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
  }
  await saveCabinetFiles(INITIAL_CABINET_FILES);
  return INITIAL_CABINET_FILES;
}

export async function saveCabinetFiles(files: CabinetFile[]): Promise<void> {
  await idbReplaceAll(STORE_CABINET, files);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CABINET_FALLBACK_KEY, JSON.stringify(files));
    } catch {}
  }
}

export async function loadWardrobeItems(): Promise<WardrobeItem[]> {
  const idbItems = await idbGetAll<WardrobeItem>(STORE_WARDROBE);
  if (idbItems && idbItems.length > 0) return idbItems;
  if (typeof window !== "undefined") {
    try {
      const fallback = window.localStorage.getItem(WARDROBE_FALLBACK_KEY);
      if (fallback) {
        const parsed = JSON.parse(fallback) as WardrobeItem[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
  }
  await saveWardrobeItems(INITIAL_WARDROBE_ITEMS);
  return INITIAL_WARDROBE_ITEMS;
}

export async function saveWardrobeItems(items: WardrobeItem[]): Promise<void> {
  await idbReplaceAll(STORE_WARDROBE, items);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(WARDROBE_FALLBACK_KEY, JSON.stringify(items));
    } catch {}
  }
}