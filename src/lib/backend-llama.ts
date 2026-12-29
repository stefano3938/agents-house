export interface BackendLlamaConfig {
  engine: string;
  baseURL: string;
  apiKey: string;
  defaultModel: string;
  availableModels: string[];
  extraHeaders?: Record<string, string>;
}

export interface BackendLlamaStatus {
  configured: boolean;
  engine: string;
  defaultModel: string;
  availableModels: string[];
  setupHint: string;
}

const GROQ_VERIFIED_OPEN_MODELS = [
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-20b",
];

const DEPRECATED_GROQ_MODELS = new Set([
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
  "llama3-70b-8192",
  "llama3-8b-8192",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "meta-llama/llama-4-maverick-17b-128e-instruct",
]);

/**
 * Resolves a server-side open-weights LLM inference backend using server-only env vars.
 * End users never supply an API key for this provider.
 */
export function getBackendLlamaConfig(): BackendLlamaConfig | null {
  // 1. Custom OpenAI-compatible open-weights backend (vLLM, Ollama Cloud, Cerebras, Together, etc.)
  if (process.env.BACKEND_LLAMA_BASE_URL?.trim()) {
    const baseURL = process.env.BACKEND_LLAMA_BASE_URL.trim().replace(/\/$/, "");
    const model = process.env.BACKEND_LLAMA_MODEL?.trim() || GROQ_VERIFIED_OPEN_MODELS[0];
    return {
      engine: "Backend Open-Weights Custom",
      baseURL,
      apiKey: process.env.BACKEND_LLAMA_API_KEY?.trim() || "local-backend",
      defaultModel: model,
      availableModels: Array.from(new Set([model, ...GROQ_VERIFIED_OPEN_MODELS])),
    };
  }

  // 2. Groq Cloud (fast open-weights inference — verified live active models)
  if (process.env.GROQ_API_KEY?.trim()) {
    const model = process.env.BACKEND_LLAMA_MODEL?.trim() || GROQ_VERIFIED_OPEN_MODELS[0];
    return {
      engine: "Groq Cloud (Backend Grátis)",
      baseURL: "https://api.groq.com/openai/v1",
      apiKey: process.env.GROQ_API_KEY.trim(),
      defaultModel: model,
      availableModels: GROQ_VERIFIED_OPEN_MODELS,
    };
  }

  // 3. Cloudflare Workers AI
  if (process.env.CLOUDFLARE_ACCOUNT_ID?.trim() && process.env.CLOUDFLARE_API_TOKEN?.trim()) {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID.trim();
    const model =
      process.env.BACKEND_LLAMA_MODEL?.trim() || "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
    return {
      engine: "Cloudflare Workers AI",
      baseURL: `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1`,
      apiKey: process.env.CLOUDFLARE_API_TOKEN.trim(),
      defaultModel: model,
      availableModels: [
        "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        "@cf/meta/llama-4-scout-17b-16e-instruct",
      ],
    };
  }

  // 4. Hugging Face Inference Router
  if (process.env.HF_TOKEN?.trim()) {
    const model = process.env.BACKEND_LLAMA_MODEL?.trim() || "meta-llama/Llama-3.3-70B-Instruct";
    return {
      engine: "Hugging Face Router",
      baseURL: "https://router.huggingface.co/v1",
      apiKey: process.env.HF_TOKEN.trim(),
      defaultModel: model,
      availableModels: [
        "meta-llama/Llama-3.3-70B-Instruct",
        "meta-llama/Llama-4-Scout-17B-16E-Instruct",
      ],
    };
  }

  // 5. Deep Infra
  if (process.env.DEEPINFRA_API_KEY?.trim()) {
    const model =
      process.env.BACKEND_LLAMA_MODEL?.trim() || "meta-llama/Llama-4-Scout-17B-16E-Instruct";
    return {
      engine: "Deep Infra",
      baseURL: "https://api.deepinfra.com/v1/openai",
      apiKey: process.env.DEEPINFRA_API_KEY.trim(),
      defaultModel: model,
      availableModels: [
        "meta-llama/Llama-4-Scout-17B-16E-Instruct",
        "meta-llama/Llama-4-Maverick-17B-128E-Instruct",
      ],
    };
  }

  // 6. OpenRouter server-side free open-weights fallback
  if (process.env.OPENROUTER_API_KEY?.trim()) {
    const model = process.env.BACKEND_LLAMA_MODEL?.trim() || "google/gemma-4-31b-it:free";
    return {
      engine: "OpenRouter Free (Backend)",
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY.trim(),
      defaultModel: model,
      availableModels: ["google/gemma-4-31b-it:free", "google/gemma-4-26b-a4b-it:free"],
      extraHeaders: {
        "HTTP-Referer": "https://agents-house.vercel.app",
        "X-Title": "Agents House",
      },
    };
  }

  // 7. Server-configured Ollama host
  if (process.env.OLLAMA_HOST?.trim()) {
    const host = process.env.OLLAMA_HOST.trim().replace(/\/$/, "");
    const baseURL = host.endsWith("/v1") ? host : `${host}/v1`;
    const model = process.env.BACKEND_LLAMA_MODEL?.trim() || "llama3.2";
    return {
      engine: "Ollama (Backend)",
      baseURL,
      apiKey: "ollama",
      defaultModel: model,
      availableModels: [model, "llama3.2", "llama3.3", "qwen3:8b"],
    };
  }

  return null;
}

export function resolveBackendLlamaModel(requestedModel: string | undefined, cfg: BackendLlamaConfig): string {
  const clean = (requestedModel || "").trim();
  if (!clean) return cfg.defaultModel;
  // Auto-upgrade deprecated Groq Llama IDs so calls never 404 on Groq
  if (cfg.baseURL.includes("api.groq.com") && DEPRECATED_GROQ_MODELS.has(clean)) {
    return cfg.defaultModel;
  }
  return clean;
}

export function getBackendLlamaStatus(): BackendLlamaStatus {
  const cfg = getBackendLlamaConfig();
  if (cfg) {
    return {
      configured: true,
      engine: cfg.engine,
      defaultModel: cfg.defaultModel,
      availableModels: cfg.availableModels,
      setupHint: `Ativo via ${cfg.engine} (modelo padrão: ${cfg.defaultModel}). Usuários podem testar IA real sem chave própria.`,
    };
  }
  return {
    configured: false,
    engine: "Não configurado",
    defaultModel: GROQ_VERIFIED_OPEN_MODELS[0],
    availableModels: GROQ_VERIFIED_OPEN_MODELS,
    setupHint:
      "Adicione GROQ_API_KEY, CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID, HF_TOKEN ou OLLAMA_HOST nas variáveis do servidor para liberar modelos abertos grátis para todos os usuários.",
  };
}

// Lightweight sliding-window rate limiter for free server-side open-weights usage (25 req/hour per key)
const RATE_WINDOW_MS = 60 * 60 * 1000;
const RATE_MAX_REQUESTS = 25;
const rateBuckets = new Map<string, number[]>();

export function checkBackendLlamaRateLimit(bucketKey: string): {
  allowed: boolean;
  remaining: number;
} {
  const now = Date.now();
  const prev = rateBuckets.get(bucketKey) ?? [];
  const active = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (active.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(bucketKey, active);
    return { allowed: false, remaining: 0 };
  }
  active.push(now);
  rateBuckets.set(bucketKey, active);
  return { allowed: true, remaining: RATE_MAX_REQUESTS - active.length };
}