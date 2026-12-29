export const MAX_DIRECT_DOC_CHARS = 24000;
export const MAX_STORED_DOC_CHARS = 120000;
const CHUNK_SIZE = 1800;
const CHUNK_OVERLAP = 220;

const STOPWORDS = new Set([
  "a", "o", "as", "os", "um", "uma", "uns", "umas", "de", "da", "do", "das", "dos",
  "em", "no", "na", "nos", "nas", "por", "para", "com", "sem", "sob", "sobre",
  "que", "qual", "quais", "como", "quando", "onde", "porque", "se", "mas", "ou",
  "e", "ao", "aos", "pela", "pelo", "pelas", "pelos", "este", "esta", "isso",
  "the", "and", "for", "with", "from", "that", "this", "are", "was", "were",
  "have", "has", "had", "not", "but", "into", "about", "what", "which", "your",
]);

function normalizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function tokenizeQuery(query: string): string[] {
  const norm = normalizeText(query);
  const raw = norm.match(/[a-z0-9][a-z0-9._%-]{1,}/g) ?? [];
  const unique = new Set<string>();
  for (const token of raw) {
    if (token.length < 2) continue;
    if (STOPWORDS.has(token)) continue;
    unique.add(token);
  }
  return Array.from(unique);
}

export interface DocumentChunk {
  index: number;
  start: number;
  end: number;
  text: string;
}

export function splitIntoChunks(
  content: string,
  chunkSize: number = CHUNK_SIZE,
  overlap: number = CHUNK_OVERLAP
): DocumentChunk[] {
  const clean = content.trim();
  if (!clean) return [];
  if (clean.length <= chunkSize) {
    return [{ index: 0, start: 0, end: clean.length, text: clean }];
  }

  const chunks: DocumentChunk[] = [];
  let cursor = 0;
  let idx = 0;

  while (cursor < clean.length) {
    let end = Math.min(cursor + chunkSize, clean.length);
    if (end < clean.length) {
      // Prefer breaking on paragraph or line boundary inside the last 25% of the window
      const minBreak = cursor + Math.floor(chunkSize * 0.72);
      const paraBreak = clean.lastIndexOf("\n\n", end);
      const lineBreak = clean.lastIndexOf("\n", end);
      const spaceBreak = clean.lastIndexOf(" ", end);
      if (paraBreak >= minBreak) {
        end = paraBreak + 2;
      } else if (lineBreak >= minBreak) {
        end = lineBreak + 1;
      } else if (spaceBreak >= minBreak) {
        end = spaceBreak + 1;
      }
    }

    const slice = clean.slice(cursor, end).trim();
    if (slice) {
      chunks.push({ index: idx, start: cursor, end, text: slice });
      idx += 1;
    }

    if (end >= clean.length) break;
    const nextCursor = Math.max(cursor + 1, end - overlap);
    cursor = nextCursor;
  }

  return chunks;
}

function scoreChunksAgainstQuery(
  chunks: DocumentChunk[],
  query: string
): Array<{ chunk: DocumentChunk; score: number }> {
  const tokens = tokenizeQuery(query);
  const normalizedQuery = normalizeText(query).trim();

  if (tokens.length === 0) {
    return chunks.map((chunk, i) => ({ chunk, score: i === 0 ? 10 : 1 / (i + 1) }));
  }

  const normalizedChunks = chunks.map((c) => normalizeText(c.text));
  const docCount = chunks.length;

  // Document frequency per query token (BM25/IDF intuition)
  const df = new Map<string, number>();
  for (const token of tokens) {
    let count = 0;
    for (const nc of normalizedChunks) {
      if (nc.includes(token)) count += 1;
    }
    df.set(token, count);
  }

  return chunks.map((chunk, i) => {
    const nc = normalizedChunks[i];
    let score = 0;
    let matchedDistinct = 0;

    if (normalizedQuery.length >= 6 && nc.includes(normalizedQuery)) {
      score += 18;
    }

    for (const token of tokens) {
      let pos = 0;
      let tf = 0;
      while (tf < 8) {
        const found = nc.indexOf(token, pos);
        if (found === -1) break;
        tf += 1;
        pos = found + token.length;
      }
      if (tf > 0) {
        matchedDistinct += 1;
        const freq = df.get(token) ?? 1;
        const idf = Math.log(1 + (docCount - freq + 0.5) / (freq + 0.5)) + 0.6;
        // Boost numbers, IDs, codes, and longer technical words
        const specificity = /\d|[_-]/.test(token) ? 1.8 : token.length >= 7 ? 1.25 : 1;
        score += (1 + Math.log(tf)) * idf * specificity;
      }
    }

    // Coverage bonus when multiple distinct terms co-occur in the same chunk
    if (matchedDistinct > 1) {
      score += matchedDistinct * 1.4;
    }

    return { chunk, score };
  });
}

export interface SmartDocumentExcerptResult {
  text: string;
  indexed: boolean;
  totalChars: number;
  totalChunks: number;
  selectedChunks: number;
}

/**
 * Keeps documents up to 24.000 chars 100% verbatim.
 * For long PDFs/DOCX/reports (> 24.000 chars, up to 120.000 chars), performs pure-TS
 * TF-IDF/BM25 chunk selection so critical rules anywhere in the file reach the LLM cleanly.
 */
export function buildSmartDocumentExcerpt(
  content: string,
  query: string,
  budgetChars: number = MAX_DIRECT_DOC_CHARS
): SmartDocumentExcerptResult {
  const clean = content.trim();
  if (clean.length <= budgetChars) {
    return {
      text: clean,
      indexed: false,
      totalChars: clean.length,
      totalChunks: 1,
      selectedChunks: 1,
    };
  }

  const chunks = splitIntoChunks(clean);
  const scored = scoreChunksAgainstQuery(chunks, query);

  const chosen = new Set<number>();
  let usedChars = 0;

  // Always preserve chunk 0 (document header/overview) and last chunk (conclusions/final rules) if space allows
  const first = chunks[0];
  if (first) {
    chosen.add(first.index);
    usedChars += first.text.length + 64;
  }

  // Pick highest-scoring chunks across the entire document
  const ranked = [...scored].sort((a, b) => b.score - a.score || a.chunk.index - b.chunk.index);
  for (const item of ranked) {
    if (chosen.has(item.chunk.index)) continue;
    const cost = item.chunk.text.length + 64;
    if (usedChars + cost > budgetChars - 240) continue;
    chosen.add(item.chunk.index);
    usedChars += cost;
  }

  const ordered = chunks.filter((c) => chosen.has(c.index));
  const body = ordered
    .map(
      (c) =>
        `[Trecho ${c.index + 1}/${chunks.length} · chars ${c.start + 1}-${c.end}]\n${c.text}`
    )
    .join("\n\n---\n\n");

  const footer = `\n\n[Indexação inteligente ativa: exibidos ${ordered.length}/${chunks.length} trechos mais relevantes de ${clean.length.toLocaleString("pt-BR")} caracteres totais. Use a ferramenta search_house_cabinet para consultar termos adicionais no documento completo.]`;

  return {
    text: `${body}${footer}`,
    indexed: true,
    totalChars: clean.length,
    totalChunks: chunks.length,
    selectedChunks: ordered.length,
  };
}

export function searchDocumentChunks(
  content: string,
  keyword: string,
  maxSnippets: number = 4
): Array<{ chunkIndex: number; totalChunks: number; score: number; snippet: string }> {
  const chunks = splitIntoChunks(content);
  if (chunks.length === 0) return [];
  const scored = scoreChunksAgainstQuery(chunks, keyword);
  const top = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.chunk.index - b.chunk.index)
    .slice(0, maxSnippets);

  const finalList = top.length > 0 ? top : scored.slice(0, Math.min(2, scored.length));
  return finalList.map((item) => ({
    chunkIndex: item.chunk.index + 1,
    totalChunks: chunks.length,
    score: Number(item.score.toFixed(2)),
    snippet: item.chunk.text,
  }));
}