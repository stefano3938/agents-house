import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { isGoogleOAuthConfigured } from "@/lib/auth";
import { getAuthenticatedContext } from "@/lib/api-auth";
import { getBackendLlamaStatus } from "@/lib/backend-llama";
import { getDecryptedProviderKey } from "@/lib/house-db";
import { PROVIDER_CATALOG } from "@/lib/house-presets";
import type { AIProviderId } from "@/types/house";

interface CachedCatalog {
  fetchedAt: number;
  models: Partial<Record<AIProviderId, string[]>>;
}

let liveCache: CachedCatalog | null = null;
const CACHE_TTL_MS = 60 * 60 * 1000;

async function fetchPublicLiveCatalog(): Promise<Partial<Record<AIProviderId, string[]>>> {
  if (liveCache && Date.now() - liveCache.fetchedAt < CACHE_TTL_MS) {
    return liveCache.models;
  }

  const models: Partial<Record<AIProviderId, string[]>> = {
    google: [...PROVIDER_CATALOG.google.suggestedModels],
    openai: [...PROVIDER_CATALOG.openai.suggestedModels],
    anthropic: [...PROVIDER_CATALOG.anthropic.suggestedModels],
    openrouter: [...PROVIDER_CATALOG.openrouter.suggestedModels],
    "openai-compatible": [...PROVIDER_CATALOG["openai-compatible"].suggestedModels],
  };

  try {
    const [gwRes, orRes] = await Promise.all([
      fetch("https://ai-gateway.vercel.sh/v1/models", { signal: AbortSignal.timeout(4500) }).catch(
        () => null
      ),
      fetch("https://openrouter.ai/api/v1/models", { signal: AbortSignal.timeout(4500) }).catch(
        () => null
      ),
    ]);

    if (gwRes?.ok) {
      const gwJson = (await gwRes.json()) as { data?: Array<{ id: string; type?: string }> };
      const rows = (gwJson.data ?? []).filter(
        (m) =>
          m.type === "language" &&
          !/batch|tts|transcribe|image|video|realtime|guard|live|fast/.test(m.id)
      );

      const googleLive = rows
        .filter((m) => m.id.startsWith("google/gemini-"))
        .map((m) => m.id.replace("google/", ""))
        .filter((id) => !/^gemini-2\./.test(id))
        .reverse();
      if (googleLive.length > 0) {
        models.google = Array.from(
          new Set([...PROVIDER_CATALOG.google.suggestedModels, ...googleLive])
        ).slice(0, 8);
      }

      const openaiLive = rows
        .filter((m) => m.id.startsWith("openai/gpt-"))
        .map((m) => m.id.replace("openai/", ""))
        .filter((id) => /^gpt-(6|5\.6|5\.5|5\.4)/.test(id))
        .reverse();
      if (openaiLive.length > 0) {
        models.openai = Array.from(
          new Set([...PROVIDER_CATALOG.openai.suggestedModels, ...openaiLive])
        ).slice(0, 8);
      }

      const anthropicLive = rows
        .filter((m) => m.id.startsWith("anthropic/claude-"))
        .map((m) => m.id.replace("anthropic/", "").replace(/\./g, "-"))
        .filter((id) => /-(5-6|5-5|5-2|4-6)$/.test(id))
        .reverse();
      if (anthropicLive.length > 0) {
        models.anthropic = Array.from(
          new Set([...PROVIDER_CATALOG.anthropic.suggestedModels, ...anthropicLive])
        ).slice(0, 6);
      }
    }

    if (orRes?.ok) {
      const orJson = (await orRes.json()) as { data?: Array<{ id: string }> };
      const orIds = (orJson.data ?? [])
        .map((m) => m.id)
        .filter((id) => !/:batch|:nitro|:floor/.test(id));
      const freeModels = orIds.filter((id) => id.endsWith(":free") && /gemma|llama|nemotron|glm/i.test(id));
      const topPaid = orIds.filter((id) =>
        /^(google\/gemini-(helium|4-|3\.8)|openai\/gpt-6|anthropic\/claude-(sonnet|opus)-5\.6|meta-llama\/llama-4)/.test(
          id
        )
      );
      if (topPaid.length > 0 || freeModels.length > 0) {
        models.openrouter = Array.from(
          new Set([...PROVIDER_CATALOG.openrouter.suggestedModels, ...topPaid.slice(0, 5), ...freeModels.slice(0, 3)])
        ).slice(0, 10);
      }
    }
  } catch {
    // Graceful fallback to verified defaults in PROVIDER_CATALOG
  }

  liveCache = { fetchedAt: Date.now(), models };
  return models;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const refresh = searchParams.get("refresh") === "1";
  const providerParam = searchParams.get("provider") as AIProviderId | null;

  if (refresh) liveCache = null;

  const catalog = await fetchPublicLiveCatalog();
  const backendLlama = getBackendLlamaStatus();
  catalog["backend-llama"] = [...backendLlama.availableModels];
  if (process.env.GROQ_API_KEY?.trim() && !process.env.BACKEND_LLAMA_BASE_URL?.trim()) {
    try {
      const gq = await fetch("https://api.groq.com/openai/v1/models", {
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY.trim()}` },
        signal: AbortSignal.timeout(4000),
      });
      if (gq.ok) {
        const gqData = (await gq.json()) as { data?: Array<{ id: string; active?: boolean }> };
        const liveGroq = (gqData.data ?? [])
          .filter((m) => m.active !== false && !/whisper|guard|orpheus|safeguard|tts/i.test(m.id))
          .map((m) => m.id);
        if (liveGroq.length > 0) {
          catalog["backend-llama"] = Array.from(new Set([...backendLlama.availableModels, ...liveGroq]));
        }
      }
    } catch {}
  }
  catalog.simulation = PROVIDER_CATALOG.simulation.suggestedModels;

  // Optional direct discovery using authenticated user's saved encrypted key
  if (refresh && providerParam && (providerParam === "google" || providerParam === "openai")) {
    const authCtx = await getAuthenticatedContext();
    if (authCtx) {
      const key = await getDecryptedProviderKey(authCtx.house.id, providerParam);
      if (key) {
        try {
          if (providerParam === "google") {
            const gRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
              { signal: AbortSignal.timeout(5000) }
            );
            if (gRes.ok) {
              const gData = (await gRes.json()) as {
                models?: Array<{ name: string; supportedGenerationMethods?: string[] }>;
              };
              const active = (gData.models ?? [])
                .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
                .map((m) => m.name.replace(/^models\//, ""))
                .filter((id) => /^gemini-/.test(id) && !/embedding|tts|image|live|1\.5|2\.0/.test(id))
                .reverse();
              if (active.length > 0) {
                catalog.google = Array.from(new Set(active)).slice(0, 10);
              }
            }
          } else if (providerParam === "openai") {
            const oRes = await fetch("https://api.openai.com/v1/models", {
              headers: { Authorization: `Bearer ${key}` },
              signal: AbortSignal.timeout(5000),
            });
            if (oRes.ok) {
              const oData = (await oRes.json()) as { data?: Array<{ id: string }> };
              const active = (oData.data ?? [])
                .map((m) => m.id)
                .filter((id) => /^gpt-(6|5|4\.1)/.test(id) && !/audio|realtime|transcribe|tts|image|search|202\d/.test(id))
                .sort()
                .reverse();
              if (active.length > 0) {
                catalog.openai = Array.from(new Set(active)).slice(0, 10);
              }
            }
          }
        } catch {
          // Keep public catalog fallback
        }
      }
    }
  }

  metric("agents_house.models.catalog", 1, { refresh: String(refresh) });

  return NextResponse.json({
    ok: true,
    auth: {
      googleEnabled: isGoogleOAuthConfigured(),
    },
    backendLlama,
    catalog,
  });
}