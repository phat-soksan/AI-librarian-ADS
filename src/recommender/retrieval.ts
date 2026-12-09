import { Bm25Index } from './bm25';
import { dot } from './embeddings';
import type { Doc, ParsedQuery } from './types';

export function applyFilters(pool: Doc[], f: ParsedQuery['filters'], excludeIds: Set<string>): Doc[] {
  return pool.filter((d) => {
    if (excludeIds.has(d.id)) return false;
    if (f.collections?.length && !f.collections.includes(d.collection)) return false;
    if (f.excludeCollections?.includes(d.collection)) return false;
    if (f.fiction !== undefined && d.fiction !== f.fiction) return false;
    if (f.pacing && d.pacing !== f.pacing) return false;
    if (f.era && d.era && d.era !== f.era) return false;
    if (d.minutes !== undefined) {
      if (f.maxMinutes !== undefined && d.minutes > f.maxMinutes) return false;
      if (f.minMinutes !== undefined && d.minutes < f.minMinutes) return false;
    }
    return true;
  });
}

export interface RetrievalResult {
  candidates: Doc[];
  bm25: Map<string, number>; // raw BM25
  dense: Map<string, number>; // raw cosine vs. full blurb embedding
  vibe: Map<string, number>; // raw cosine vs. mood/theme/subject embedding
  rrf: Map<string, number>;
  hasTextSignal: boolean;
}

const RRF_K = 60;
const TOP_K = 30;

/**
 * Stage 1: hybrid retrieval. BM25 (lexical, exact) + dense kNN (semantic), fused with
 * Reciprocal Rank Fusion so neither score scale needs calibration.
 */
export function retrieve(
  pool: Doc[],
  filtered: Doc[],
  index: Bm25Index,
  bm25Query: string,
  queryVec: Float32Array | null,
  docVec: (id: string) => Float32Array | undefined,
  vibeVec: (id: string) => Float32Array | undefined = () => undefined
): RetrievalResult {
  const allowed = new Set(filtered.map((d) => d.id));
  const rawBm25 = index.score(bm25Query);
  const bm25 = new Map<string, number>();
  pool.forEach((d, i) => {
    if (allowed.has(d.id)) bm25.set(d.id, rawBm25[i]);
  });

  const dense = new Map<string, number>();
  const vibe = new Map<string, number>();
  const blended = new Map<string, number>();
  if (queryVec) {
    for (const d of filtered) {
      const v = docVec(d.id);
      const vv = vibeVec(d.id);
      if (v) dense.set(d.id, dot(queryVec, v));
      if (vv) vibe.set(d.id, dot(queryVec, vv));
      if (v || vv) blended.set(d.id, ((dense.get(d.id) ?? 0) + (vibe.get(d.id) ?? 0)) / ((v ? 1 : 0) + (vv ? 1 : 0)));
    }
  }

  const lexRank = [...bm25.entries()].filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).slice(0, TOP_K);
  const denseRank = [...blended.entries()].sort((a, b) => b[1] - a[1]).slice(0, TOP_K);
  const rrf = new Map<string, number>();
  lexRank.forEach(([id], r) => rrf.set(id, (rrf.get(id) ?? 0) + 1 / (RRF_K + r + 1)));
  denseRank.forEach(([id], r) => rrf.set(id, (rrf.get(id) ?? 0) + 1 / (RRF_K + r + 1)));

  const hasTextSignal = rrf.size > 0;
  const candidates = hasTextSignal ? filtered.filter((d) => rrf.has(d.id)) : filtered;
  return { candidates, bm25, dense, vibe, rrf, hasTextSignal };
}
