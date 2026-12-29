import { tool } from "ai";
import { z } from "zod";
import type { AttachedContextDoc } from "@/lib/ai-runner";

export interface ResearchSource {
  title: string;
  url: string;
  publishedAt?: string;
}

export interface AgentToolTracker {
  toolsUsed: string[];
  sources: ResearchSource[];
}

function recordTool(tracker: AgentToolTracker, name: string, sources: ResearchSource[] = []) {
  if (!tracker.toolsUsed.includes(name)) {
    tracker.toolsUsed.push(name);
  }
  for (const s of sources) {
    if (s.url && !tracker.sources.some((x) => x.url === s.url)) {
      tracker.sources.push(s);
    }
  }
}

export function isPublicHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function formatPricePerMillion(raw?: string | number): string {
  const num = typeof raw === "string" ? Number(raw) : typeof raw === "number" ? raw : NaN;
  if (!Number.isFinite(num) || num < 0) return "n/d";
  if (num === 0) return "Grátis ($0)";
  const perM = num * 1_000_000;
  return `$${perM < 0.01 ? perM.toFixed(4) : perM.toFixed(2)}/1M`;
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function createHouseAgentTools(
  attachedDocs: AttachedContextDoc[],
  tracker: AgentToolTracker
) {
  return {
    search_live_ai_models: tool({
      description:
        "Consulta os catálogos ao vivo de modelos de IA ativos hoje (OpenRouter, Vercel AI Gateway e Hugging Face Trending), retornando nomes, criadores, data de lançamento, janela de contexto, preços por 1M tokens e tags. USE SEMPRE que a tarefa pedir pesquisa, comparação ou recomendação de modelos de IA.",
      inputSchema: z.object({
        category: z
          .string()
          .optional()
          .describe("Categoria opcional: all, flagship, coding, reasoning, open-source, cost-effective ou multimodal"),
        providerFilter: z
          .string()
          .optional()
          .describe("Filtro opcional por criador: openai, google, anthropic, meta, qwen, deepseek, mistral, xai"),
      }),
      execute: async ({ category: rawCategory, providerFilter }) => {
        const category = (rawCategory || "all").toLowerCase();
        const today = new Date().toISOString().slice(0, 10);
        const filter = providerFilter?.trim().toLowerCase() || "";

        const [gwRes, orRes, hfRes] = await Promise.all([
          fetch("https://ai-gateway.vercel.sh/v1/models", { signal: AbortSignal.timeout(6000) })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch("https://openrouter.ai/api/v1/models", { signal: AbortSignal.timeout(6000) })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          fetch("https://huggingface.co/api/models?sort=trendingScore&direction=-1&limit=10", {
            signal: AbortSignal.timeout(5000),
          })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ]);

        const orRows = (
          (orRes?.data as Array<{
            id: string;
            name?: string;
            created?: number;
            context_length?: number;
            pricing?: { prompt?: string; completion?: string };
            description?: string;
          }>) ?? []
        ).filter((m) => !/:batch|:nitro|:floor|embed|tts|whisper|image|video|audio|guard/i.test(m.id));

        const gwMap = new Map<
          string,
          { tags?: string[]; context_window?: number; max_tokens?: number; pricing?: { input?: string; output?: string } }
        >();
        for (const m of (gwRes?.data as Array<{
          id: string;
          tags?: string[];
          context_window?: number;
          max_tokens?: number;
          pricing?: { input?: string; output?: string };
        }>) ?? []) {
          gwMap.set(m.id, m);
        }

        const isOpenWeight = (id: string) =>
          /^(meta-llama|qwen|deepseek|mistralai|google\/gemma|openai\/gpt-oss|nvidia|z-ai|zai-org|moonshotai|minimax)/i.test(
            id
          );

        const majorPrefixes =
          /^(openai\/gpt-(6|5\.6|5\.5|5\.4|oss)|google\/(gemini-(helium|4-|3\.8|3\.5)|gemma-4)|anthropic\/claude-(opus|sonnet|haiku|fable)-(5|4\.6)|meta-llama\/llama-(4|3\.3)|meta\/muse|qwen\/qwen(4|3)|deepseek\/|x-ai\/grok|mistralai\/)/i;

        let candidates = orRows.filter((m) => {
          if (filter && !m.id.toLowerCase().includes(filter)) return false;
          if (category === "open-source") return isOpenWeight(m.id);
          if (category === "cost-effective") {
            const p = Number(m.pricing?.prompt ?? 1);
            return m.id.endsWith(":free") || (Number.isFinite(p) && p * 1_000_000 <= 0.8);
          }
          return majorPrefixes.test(m.id);
        });

        if (category === "reasoning") {
          const rList = candidates.filter((m) => {
            const tags = gwMap.get(m.id)?.tags ?? [];
            return tags.includes("reasoning") || /astra|neon|opus|fable|thinking|r1|reasoning|pro/i.test(m.id);
          });
          if (rList.length > 0) candidates = rList;
        } else if (category === "coding") {
          const cList = candidates.filter((m) =>
            /astra|sol|codex|opus|sonnet|helium|neon|qwen|deepseek|devstral|coder/i.test(m.id)
          );
          if (cList.length > 0) candidates = cList;
        } else if (category === "multimodal") {
          const mList = candidates.filter((m) => {
            const tags = gwMap.get(m.id)?.tags ?? [];
            return tags.includes("vision") || /gemini|gpt-6|claude|omni|vl/i.test(m.id);
          });
          if (mList.length > 0) candidates = mList;
        }

        // Sort newest first while ensuring diversity across top creators
        candidates.sort((a, b) => (b.created ?? 0) - (a.created ?? 0));

        const picked: typeof candidates = [];
        const perCreator = new Map<string, number>();
        for (const m of candidates) {
          const creator = m.id.split("/")[0] || "other";
          const count = perCreator.get(creator) ?? 0;
          if (count >= 3 && !filter) continue;
          perCreator.set(creator, count + 1);
          picked.push(m);
          if (picked.length >= 12) break;
        }

        const formattedModels = picked.map((m) => {
          const gw = gwMap.get(m.id);
          return {
            id: m.id,
            name: m.name || m.id,
            releasedAt: m.created ? new Date(m.created * 1000).toISOString().slice(0, 10) : "ativo",
            type: isOpenWeight(m.id) ? "Open-Weights" : "Comercial (API)",
            contextTokens: m.context_length ?? gw?.context_window ?? null,
            inputPrice: formatPricePerMillion(m.pricing?.prompt ?? gw?.pricing?.input),
            outputPrice: formatPricePerMillion(m.pricing?.completion ?? gw?.pricing?.output),
            tags: gw?.tags?.slice(0, 5) ?? [],
            summary: (m.description || "").replace(/\s+/g, " ").slice(0, 100),
          };
        });

        const hfTrending = Array.isArray(hfRes)
          ? (hfRes as Array<{ id: string; likes?: number; downloads?: number; pipeline_tag?: string }>)
              .slice(0, 6)
              .map((m) => ({
                id: m.id,
                task: m.pipeline_tag || "text-generation",
                likes: m.likes ?? 0,
                downloads: m.downloads ?? 0,
                url: `https://huggingface.co/${m.id}`,
              }))
          : [];

        recordTool(tracker, "search_live_ai_models", [
          { title: "OpenRouter Live Models Catalog", url: "https://openrouter.ai/models", publishedAt: today },
          { title: "Vercel AI Gateway Live Catalog", url: "https://ai-gateway.vercel.sh/v1/models", publishedAt: today },
          ...(hfTrending.length > 0
            ? [{ title: "Hugging Face Trending Models", url: "https://huggingface.co/models?sort=trending", publishedAt: today }]
            : []),
        ]);

        return {
          checkedDate: today,
          totalCatalogSize: { openRouter: orRows.length, vercelGateway: gwMap.size },
          activeModels: formattedModels,
          huggingFaceTrendingOpenWeights: hfTrending,
        };
      },
    }),

    search_live_web: tool({
      description:
        "Faz pesquisa ao vivo na web e em bases públicas recentes (Tavily se configurado, além de Hacker News, GitHub, arXiv e Wikipédia). Use para notícias recentes, benchmarks, artigos, ferramentas, bibliotecas e fatos atualizados.",
      inputSchema: z.object({
        query: z.string().min(2).max(240).describe("Termo de busca objetivo (preferencialmente com ano atual se for assunto recente)"),
        focus: z
          .string()
          .optional()
          .describe("Foco opcional: general, news, code ou papers"),
      }),
      execute: async ({ query, focus: rawFocus }) => {
        const focus = (rawFocus || "general").toLowerCase();
        const today = new Date().toISOString().slice(0, 10);
        const results: Array<{ source: string; title: string; date?: string; snippet: string; url: string }> = [];

        // 1. Optional Tavily Search API (if configured in server env)
        if (process.env.TAVILY_API_KEY?.trim()) {
          try {
            const tRes = await fetch("https://api.tavily.com/search", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                api_key: process.env.TAVILY_API_KEY.trim(),
                query,
                search_depth: "basic",
                max_results: 6,
                include_answer: false,
              }),
              signal: AbortSignal.timeout(7000),
            });
            if (tRes.ok) {
              const tJson = (await tRes.json()) as {
                results?: Array<{ title: string; url: string; content: string; published_date?: string }>;
              };
              for (const item of tJson.results ?? []) {
                results.push({
                  source: "Tavily Web",
                  title: item.title,
                  date: item.published_date?.slice(0, 10),
                  snippet: (item.content || "").slice(0, 200),
                  url: item.url,
                });
              }
            }
          } catch {}
        }

        // 2. Built-in open, sanctioned public APIs (zero CAPTCHA, zero key required)
        const tasks: Array<Promise<void>> = [];

        if (results.length < 4 && (focus === "general" || focus === "news")) {
          tasks.push(
            fetch(
              `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=5`,
              { signal: AbortSignal.timeout(5000) }
            )
              .then((r) => (r.ok ? r.json() : null))
              .then((j: { hits?: Array<{ title?: string; url?: string; objectID?: string; created_at?: string; points?: number }> } | null) => {
                for (const h of j?.hits ?? []) {
                  if (!h.title) continue;
                  results.push({
                    source: "Hacker News",
                    title: h.title,
                    date: h.created_at?.slice(0, 10),
                    snippet: `Discussão técnica (${h.points ?? 0} pontos) publicada em ${h.created_at?.slice(0, 10) ?? "recente"}.`,
                    url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
                  });
                }
              })
              .catch(() => {})
          );
        }

        if (results.length < 4 && (focus === "general" || focus === "code")) {
          tasks.push(
            fetch(
              `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&per_page=4`,
              {
                headers: { Accept: "application/vnd.github+json", "User-Agent": "agents-house-research" },
                signal: AbortSignal.timeout(5000),
              }
            )
              .then((r) => (r.ok ? r.json() : null))
              .then(
                (
                  j: {
                    items?: Array<{
                      full_name: string;
                      description?: string;
                      stargazers_count?: number;
                      updated_at?: string;
                      html_url: string;
                    }>;
                  } | null
                ) => {
                  for (const repo of j?.items ?? []) {
                    results.push({
                      source: "GitHub",
                      title: `${repo.full_name} (${repo.stargazers_count ?? 0} stars)`,
                      date: repo.updated_at?.slice(0, 10),
                      snippet: (repo.description || "Repositório open-source.").slice(0, 160),
                      url: repo.html_url,
                    });
                  }
                }
              )
              .catch(() => {})
          );
        }

        if (focus === "papers") {
          tasks.push(
            fetch(
              `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&sortBy=submittedDate&sortOrder=descending&max_results=4`,
              { signal: AbortSignal.timeout(5500) }
            )
              .then((r) => (r.ok ? r.text() : ""))
              .then((xml) => {
                const entries = xml.split("<entry>").slice(1, 5);
                for (const entry of entries) {
                  const title = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.replace(/\s+/g, " ").trim();
                  const summary = entry.match(/<summary>([\s\S]*?)<\/summary>/)?.[1]?.replace(/\s+/g, " ").trim();
                  const id = entry.match(/<id>([\s\S]*?)<\/id>/)?.[1]?.trim();
                  const pub = entry.match(/<published>([\s\S]*?)<\/published>/)?.[1]?.slice(0, 10);
                  if (title && id) {
                    results.push({
                      source: "arXiv",
                      title,
                      date: pub,
                      snippet: (summary || "").slice(0, 180),
                      url: id,
                    });
                  }
                }
              })
              .catch(() => {})
          );
        }

        if (results.length < 4) {
          tasks.push(
            fetch(
              `https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&srlimit=3`,
              { signal: AbortSignal.timeout(4500) }
            )
              .then((r) => (r.ok ? r.json() : null))
              .then(
                (
                  j: {
                    query?: { search?: Array<{ title: string; snippet?: string; timestamp?: string }> };
                  } | null
                ) => {
                  for (const item of j?.query?.search ?? []) {
                    results.push({
                      source: "Wikipedia PT",
                      title: item.title,
                      date: item.timestamp?.slice(0, 10),
                      snippet: stripHtmlToText(item.snippet || "").slice(0, 160),
                      url: `https://pt.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, "_"))}`,
                    });
                  }
                }
              )
              .catch(() => {})
          );
        }

        await Promise.all(tasks);

        const topResults = results.slice(0, 6);
        recordTool(
          tracker,
          "search_live_web",
          topResults.slice(0, 6).map((r) => ({ title: r.title, url: r.url, publishedAt: r.date }))
        );

        return {
          checkedDate: today,
          query,
          engine: process.env.TAVILY_API_KEY?.trim() ? "Tavily + Fontes Abertas" : "Fontes Abertas Ao Vivo (HN, GitHub, arXiv, Wikipedia)",
          results: topResults,
        };
      },
    }),

    fetch_public_url: tool({
      description:
        "Lê o conteúdo textual resumido de uma página HTTPS pública (documentação, artigo ou JSON) para aprofundar uma pesquisa.",
      inputSchema: z.object({
        url: z.string().url().describe("URL HTTPS pública válida"),
      }),
      execute: async ({ url }) => {
        if (!isPublicHttpsUrl(url)) {
          return { error: "Apenas URLs HTTPS públicas são permitidas." };
        }
        try {
          const res = await fetch(url, {
            headers: { "User-Agent": "AgentsHouseResearch/0.3" },
            signal: AbortSignal.timeout(6000),
          });
          if (!res.ok) {
            return { error: `Página retornou HTTP ${res.status}.` };
          }
          const raw = await res.text();
          const text = stripHtmlToText(raw).slice(0, 4200);
          recordTool(tracker, "fetch_public_url", [{ title: url, url }]);
          return { url, excerpt: text };
        } catch (err) {
          return { error: err instanceof Error ? err.message : "Erro ao ler URL." };
        }
      },
    }),

    search_house_cabinet: tool({
      description:
        "Consulta os documentos anexados do Armário (Drive da Casa) para cruzar requisitos internos com a pesquisa.",
      inputSchema: z.object({
        keyword: z.string().optional().describe("Palavra-chave opcional para filtrar documentos"),
      }),
      execute: async ({ keyword }) => {
        recordTool(tracker, "search_house_cabinet");
        const q = keyword?.trim().toLowerCase() || "";
        const matched = q
          ? attachedDocs.filter(
              (d) =>
                d.name.toLowerCase().includes(q) ||
                d.folder.toLowerCase().includes(q) ||
                d.content.toLowerCase().includes(q)
            )
          : attachedDocs;
        return {
          totalAttached: attachedDocs.length,
          documents: matched.map((d) => ({
            folder: d.folder,
            name: d.name,
            externalUrl: d.externalUrl,
            content: d.content.slice(0, 3000),
          })),
        };
      },
    }),
  };
}