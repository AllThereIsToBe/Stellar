/**
 * RAG (Retrieval-Augmented Generation) Pipeline.
 * Handles text chunking, BM25 keyword search, vector similarity search,
 * and hybrid retrieval with reciprocal rank fusion.
 */

import type { MaterialChunk, Citation, MaterialId } from "@stellar/core";

/* ── Text Chunking ───────────────────────────────────── */

export interface ChunkOptions {
  /** Maximum characters per chunk (default: 1200) */
  readonly maxChars: number;
  /** Overlap characters between chunks (default: 200) */
  readonly overlap: number;
}

const DEFAULT_CHUNK_OPTIONS: ChunkOptions = { maxChars: 1200, overlap: 200 };

/**
 * Split a long text into overlapping chunks for indexing.
 * Tries to break at sentence boundaries when possible.
 */
export function chunkText(
  text: string,
  options: Partial<ChunkOptions> = {}
): readonly string[] {
  const { maxChars, overlap } = { ...DEFAULT_CHUNK_OPTIONS, ...options };
  const chunks: string[] = [];

  if (text.length <= maxChars) {
    return [text.trim()].filter(Boolean);
  }

  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + maxChars, text.length);

    /* Try to break at a sentence boundary (. ! ? followed by space/newline) */
    if (end < text.length) {
      const segment = text.slice(start, end);
      const lastSentence = Math.max(
        segment.lastIndexOf(". "),
        segment.lastIndexOf(".\n"),
        segment.lastIndexOf("! "),
        segment.lastIndexOf("? ")
      );
      if (lastSentence > maxChars * 0.5) {
        end = start + lastSentence + 1;
      }
    }

    const chunk = text.slice(start, end).trim();
    if (chunk) chunks.push(chunk);

    start = end - overlap;
    if (start >= text.length) break;
  }

  return chunks;
}

/* ── Tokenization & BM25 ────────────────────────────── */

/** Simple word tokenizer — lowercase, strip punctuation, remove stopwords */
export function tokenize(text: string): readonly string[] {
  const STOP_WORDS = new Set([
    "the", "a", "an", "is", "are", "was", "were", "be", "been", "being",
    "have", "has", "had", "do", "does", "did", "will", "would", "could",
    "should", "may", "might", "shall", "can", "need", "dare", "ought",
    "used", "to", "of", "in", "for", "on", "with", "at", "by", "from",
    "as", "into", "through", "during", "before", "after", "above", "below",
    "between", "out", "off", "over", "under", "again", "further", "then",
    "once", "here", "there", "when", "where", "why", "how", "all", "each",
    "every", "both", "few", "more", "most", "other", "some", "such", "no",
    "nor", "not", "only", "own", "same", "so", "than", "too", "very",
    "just", "because", "but", "and", "or", "if", "while", "that", "this",
    "it", "its", "he", "she", "we", "they", "i", "you", "my", "your",
    "his", "her", "our", "their", "what", "which", "who", "whom",
  ]);

  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

/** Extract the most frequent keywords from a text */
export function extractKeywords(text: string, limit: number = 20): readonly string[] {
  const tokens = tokenize(text);
  const freq = new Map<string, number>();

  for (const token of tokens) {
    freq.set(token, (freq.get(token) ?? 0) + 1);
  }

  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
}

/**
 * BM25 scoring for a query against a set of chunks.
 * @param query - The search query
 * @param chunks - Indexed chunks with keywords
 * @param k1 - Term frequency saturation (default 1.5)
 * @param b - Length normalization (default 0.75)
 */
export function bm25Search(
  query: string,
  chunks: readonly MaterialChunk[],
  k1: number = 1.5,
  b: number = 0.75
): readonly { chunk: MaterialChunk; score: number }[] {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0 || chunks.length === 0) return [];

  /* Compute average document length */
  const avgDl = chunks.reduce((sum, c) => sum + c.keywords.length, 0) / chunks.length;

  /* IDF: log((N - n + 0.5) / (n + 0.5)) for each query term */
  const idf = new Map<string, number>();
  for (const term of queryTokens) {
    const n = chunks.filter((c) => c.keywords.includes(term)).length;
    idf.set(term, Math.log((chunks.length - n + 0.5) / (n + 0.5) + 1));
  }

  /* Score each chunk */
  const scored = chunks.map((chunk) => {
    let score = 0;
    const dl = chunk.keywords.length;

    for (const term of queryTokens) {
      const tf = chunk.keywords.filter((k) => k === term).length;
      const idfVal = idf.get(term) ?? 0;
      score += idfVal * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (dl / avgDl))));
    }

    return { chunk, score };
  });

  return scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
}

/* ── Vector Similarity ───────────────────────────────── */

/** Cosine similarity between two vectors */
export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i]! * b[i]!;
    normA += a[i]! * a[i]!;
    normB += b[i]! * b[i]!;
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator === 0 ? 0 : dotProduct / denominator;
}

/**
 * Vector similarity search against chunks with embeddings.
 * @param queryEmbedding - The embedding of the search query
 * @param chunks - Chunks with embeddings
 * @param topK - Number of results to return
 */
export function vectorSearch(
  queryEmbedding: readonly number[],
  chunks: readonly MaterialChunk[],
  topK: number = 10
): readonly { chunk: MaterialChunk; score: number }[] {
  const withEmbeddings = chunks.filter((c) => c.embedding && c.embedding.length > 0);

  return withEmbeddings
    .map((chunk) => ({
      chunk,
      score: cosineSimilarity(queryEmbedding, chunk.embedding!),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

/* ── Hybrid Retrieval (RRF) ──────────────────────────── */

/**
 * Reciprocal Rank Fusion — merge BM25 and vector results.
 * RRF score = sum(1 / (k + rank)) across all result lists.
 * @param resultLists - Multiple ranked result lists to fuse
 * @param k - Smoothing constant (default 60)
 * @param topK - Number of results to return
 */
export function reciprocalRankFusion(
  resultLists: readonly (readonly { chunk: MaterialChunk; score: number }[])[],
  k: number = 60,
  topK: number = 10
): readonly { chunk: MaterialChunk; score: number }[] {
  const scores = new Map<string, { chunk: MaterialChunk; score: number }>();

  for (const results of resultLists) {
    for (let rank = 0; rank < results.length; rank++) {
      const result = results[rank]!;
      const id = result.chunk.id;
      const rrfScore = 1 / (k + rank + 1);

      const existing = scores.get(id);
      if (existing) {
        existing.score += rrfScore;
      } else {
        scores.set(id, { chunk: result.chunk, score: rrfScore });
      }
    }
  }

  return [...scores.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

/**
 * Full hybrid retrieval: BM25 + vector search + RRF merge.
 * Falls back to BM25-only if no embeddings are available.
 */
export function hybridSearch(
  query: string,
  chunks: readonly MaterialChunk[],
  queryEmbedding?: readonly number[],
  topK: number = 8
): readonly { chunk: MaterialChunk; score: number }[] {
  const bm25Results = bm25Search(query, chunks).slice(0, 20);

  if (queryEmbedding && chunks.some((c) => c.embedding?.length)) {
    const vectorResults = vectorSearch(queryEmbedding, chunks, 20);
    return reciprocalRankFusion([bm25Results, vectorResults], 60, topK);
  }

  return bm25Results.slice(0, topK);
}

/* ── Context Assembly ────────────────────────────────── */

/**
 * Build the context string to inject into the AI prompt,
 * with source citations for each retrieved chunk.
 */
export function assembleContext(
  results: readonly { chunk: MaterialChunk; score: number }[],
  materialNames: ReadonlyMap<MaterialId, string>
): { contextText: string; citations: Citation[] } {
  const citations: Citation[] = [];
  const contextParts: string[] = [];

  for (const { chunk, score } of results) {
    const name = materialNames.get(chunk.materialId) ?? "Unknown";
    const citationIndex = citations.length + 1;

    contextParts.push(
      `[Source ${citationIndex}: ${name}, chunk ${chunk.chunkIndex}]\n${chunk.text}`
    );

    citations.push({
      materialId: chunk.materialId,
      materialName: name,
      chunkIndex: chunk.chunkIndex,
      excerpt: chunk.text.slice(0, 200),
      relevanceScore: score,
    });
  }

  return {
    contextText: contextParts.join("\n\n---\n\n"),
    citations,
  };
}
