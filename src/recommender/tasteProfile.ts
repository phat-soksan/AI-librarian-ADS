import { DOC_BY_ID } from './docs';
import { getDocVector, normalize } from './embeddings';
import type { Doc, Interaction } from './types';
import { INTERACTION_WEIGHT } from './types';

const HALF_LIFE_DAYS = 60;
const DAY_MS = 86_400_000;

export function docTags(d: Doc): string[] {
  return [
    `c:${d.collection}`,
    `p:${d.pacing}`,
    d.era ? `e:${d.era}` : '',
    `f:${d.fiction}`,
    ...d.subjects.map((s) => `s:${s.toLowerCase()}`),
    ...d.moods.map((s) => `m:${s.toLowerCase()}`),
    ...d.themes.map((s) => `t:${s.toLowerCase()}`),
  ].filter(Boolean);
}

export function sparseCosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const [, v] of a) na += v * v;
  for (const [, v] of b) nb += v * v;
  const [small, large] = a.size < b.size ? [a, b] : [b, a];
  for (const [k, v] of small) {
    const o = large.get(k);
    if (o) dot += v * o;
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

export function tagVector(d: Doc): Map<string, number> {
  return new Map(docTags(d).map((t) => [t, 1]));
}

export interface TasteProfile {
  /** aggregated per-book engagement weight (decayed) */
  weights: Map<string, number>;
  denseVec?: Float32Array;
  tagVec: Map<string, number>;
  genreAffinity: Map<string, number>; // collection -> 0..1
  engagedIds: Set<string>; // anything saved/borrowed/progressed/finished
  finishedIds: Set<string>;
  dislikedIds: Set<string>;
  size: number;
}

export function ratingToWeight(rating: number): number {
  const r = Math.min(5, Math.max(1, Math.round(rating)));
  if (r === 5) return 7;
  if (r === 4) return 5;
  if (r === 3) return 2;
  if (r === 2) return -1;
  return -4;
}

/** Collapse raw interaction events into one weight per book. */
export function aggregateWeights(events: Interaction[], now = Date.now()): Map<string, number> {
  const byBook = new Map<string, number>();
  for (const e of events) {
    let w = INTERACTION_WEIGHT[e.type];
    if (e.type === 'progress') w = INTERACTION_WEIGHT.progress * Math.min(1, Math.max(0, e.progress ?? 0.25));
    if (e.type === 'rate' && typeof e.rating === 'number') w = ratingToWeight(e.rating);
    const age = Math.max(0, now - e.ts) / DAY_MS;
    const decay = Math.pow(0.5, age / HALF_LIFE_DAYS);
    const prev = byBook.get(e.bookId) ?? 0;
    const cur = w * decay;
    if (e.type === 'dislike' || (e.type === 'rate' && cur < 0)) {
      byBook.set(e.bookId, Math.min(prev, cur));
    } else if (e.type === 'rate') {
      byBook.set(e.bookId, Math.max(prev, cur));
    } else {
      byBook.set(e.bookId, Math.max(prev, cur));
    }
  }
  return byBook;
}

export function buildTasteProfile(events: Interaction[], now = Date.now()): TasteProfile | undefined {
  if (events.length === 0) return undefined;
  const weights = aggregateWeights(events, now);
  const tagVec = new Map<string, number>();
  const genre = new Map<string, number>();
  let dense: Float32Array | undefined;
  let genreTotal = 0;
  const engaged = new Set<string>();
  const finished = new Set<string>();
  const disliked = new Set<string>();

  for (const [bookId, w] of weights) {
    const doc = DOC_BY_ID.get(bookId);
    if (!doc) continue;
    if (w < 0) {
      disliked.add(bookId);
      continue;
    }
    if (w > 1.2) engaged.add(bookId);
    for (const t of docTags(doc)) tagVec.set(t, (tagVec.get(t) ?? 0) + w);
    genre.set(doc.collection, (genre.get(doc.collection) ?? 0) + w);
    genreTotal += w;
    const v = getDocVector(bookId);
    if (v) {
      if (!dense) dense = new Float32Array(v.length);
      for (let i = 0; i < v.length; i++) dense[i] += v[i] * w;
    }
  }
  for (const e of events) {
    if (e.type === 'finish' || (e.type === 'progress' && (e.progress ?? 0) >= 0.9)) finished.add(e.bookId);
  }
  if (genreTotal > 0) for (const [k, v] of genre) genre.set(k, v / genreTotal);
  return {
    weights,
    denseVec: dense ? normalize(dense) : undefined,
    tagVec,
    genreAffinity: genre,
    engagedIds: engaged,
    finishedIds: finished,
    dislikedIds: disliked,
    size: weights.size,
  };
}

/** Top (collection, mood) affinities for human-readable "because you like..." copy. */
export function topTasteTags(p: TasteProfile, prefix: 'm:' | 't:' | 's:', n = 3): string[] {
  return [...p.tagVec.entries()]
    .filter(([k]) => k.startsWith(prefix))
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k]) => k.slice(2));
}
