import { cfScore, type ItemItemModel } from './collaborative';
import { dot } from './embeddings';
import { sparseCosine, tagVector, type TasteProfile } from './tasteProfile';
import type { Doc, FeatureName, ParsedQuery } from './types';
import { FEATURE_NAMES } from './types';

export interface FeatureContext {
  parsed: ParsedQuery;
  bm25: Map<string, number>;
  dense: Map<string, number>;
  vibe: Map<string, number>;
  rrf: Map<string, number>;
  maxBm25: number;
  profile?: TasteProfile;
  cf?: ItemItemModel;
  seedDocs: Doc[];
  seedVecs: Float32Array[];
  hateVec?: Float32Array | null;
  docVec: (id: string) => Float32Array | undefined;
  /** deterministic pseudo-random source for "surprise me" */
  noiseSeed: number;
}

const RRF_MAX = 2 / 61;

function hashRand(s: string, seed: number): number {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

export function computeFeatures(doc: Doc, ctx: FeatureContext): { vec: number[]; signals: Record<FeatureName, number> } {
  const p = ctx.parsed;
  const f = {} as Record<FeatureName, number>;

  f.rrf = (ctx.rrf.get(doc.id) ?? 0) / RRF_MAX;
  f.bm25 = ctx.maxBm25 > 0 ? (ctx.bm25.get(doc.id) ?? 0) / ctx.maxBm25 : 0;
  f.dense = ctx.dense.get(doc.id) ?? 0;
  f.denseVibe = ctx.vibe.get(doc.id) ?? 0;

  const dv = ctx.docVec(doc.id);
  f.tasteDense = ctx.profile?.denseVec && dv ? Math.max(0, dot(ctx.profile.denseVec, dv)) : 0;
  f.tasteTags = ctx.profile ? sparseCosine(ctx.profile.tagVec, tagVector(doc)) : 0;
  f.cf = ctx.cf && ctx.profile ? cfScore(ctx.cf, ctx.profile.weights, doc.id) * ctx.cf.confidence : 0;
  f.genreAffinity = ctx.profile?.genreAffinity.get(doc.collection) ?? 0;

  const hay = [...doc.moods, ...doc.themes, ...doc.subjects].join(' ').toLowerCase();
  f.moodMatch = p.moodTerms.length ? p.moodTerms.filter((m) => hay.includes(m)).length / p.moodTerms.length : 0;

  f.popularity = doc.popularity;
  f.alreadyEngaged = ctx.profile && (ctx.profile.engagedIds.has(doc.id) || ctx.profile.finishedIds.has(doc.id)) ? 1 : 0;

  if (ctx.seedDocs.length) {
    let sim = 0;
    const tv = tagVector(doc);
    ctx.seedDocs.forEach((s, i) => {
      const sv = ctx.seedVecs[i];
      const denseSim = sv && dv ? Math.max(0, dot(sv, dv)) : 0;
      const tagSim = sparseCosine(tagVector(s), tv);
      sim = Math.max(sim, 0.6 * denseSim + 0.4 * tagSim);
    });
    f.seedSimilarity = sim;
  } else f.seedSimilarity = 0;

  // Gate positive pacing/length boosts behind a minimum mood/genre/semantic fit
  // so short books in unrelated genres do not outrank genuine mood matches.
  const hasMoodOrGenreReq =
    p.moodTerms.length > 0 || (p.filters.collections?.length ?? 0) > 0 || ctx.seedDocs.length > 0;
  const genreMatch = p.filters.collections?.includes(doc.collection) ? 1 : 0;
  const relevanceGate =
    !hasMoodOrGenreReq ||
    f.moodMatch > 0 ||
    genreMatch > 0 ||
    f.seedSimilarity >= 0.35 ||
    f.dense >= 0.45 ||
    f.denseVibe >= 0.45;

  f.pacingMatch = p.filters.pacing
    ? doc.pacing === p.filters.pacing
      ? relevanceGate
        ? 1
        : 0
      : -1
    : 0;

  if ((p.filters.maxMinutes || p.shorter) && doc.minutes !== undefined && relevanceGate) {
    const cap = p.filters.maxMinutes ?? 600;
    f.shortness = 1 - Math.min(1, doc.minutes / cap);
  } else f.shortness = 0;

  f.authorMatch = p.authorIds.includes(doc.id) ? 1 : 0;
  f.titleMatch = p.lookupIds.includes(doc.id) ? 1 : 0;

  f.novelty =
    p.surprise || p.differentGenre
      ? ctx.profile
        ? 1 - (ctx.profile.genreAffinity.get(doc.collection) ?? 0)
        : hashRand(doc.id, ctx.noiseSeed)
      : 0;

  // Negative constraint penalty: dense similarity to hateVec + negative term hits
  const fullHay = `${hay} ${doc.synopsis.toLowerCase()}`;
  const negTagHits = p.negativeTerms.length
    ? p.negativeTerms.filter((t) => fullHay.includes(t)).length / p.negativeTerms.length
    : 0;
  const negDense = ctx.hateVec && dv ? Math.max(0, dot(ctx.hateVec, dv)) : 0;
  f.negativePenalty = Math.min(1, 0.5 * negDense + 0.8 * negTagHits);

  // Structural commitment fit: reading length + Flesch-Kincaid readability
  if (p.commitment && doc.minutes !== undefined) {
    const grade = doc.readabilityGrade ?? 9.5;
    if (p.commitment === 'quick') {
      const lenFit = doc.minutes <= 240 ? 1 : Math.max(0, 1 - (doc.minutes - 240) / 300);
      const easeFit = grade <= 10.5 ? 1 : 0.6;
      f.commitmentFit = 0.7 * lenFit + 0.3 * easeFit;
    } else if (p.commitment === 'epic') {
      f.commitmentFit = doc.minutes >= 480 ? 1 : doc.minutes / 480;
    } else {
      f.commitmentFit = doc.minutes >= 200 && doc.minutes <= 520 ? 1 : 0.5;
    }
  } else {
    f.commitmentFit = 0;
  }

  // Bayesian-smoothed online reader rating normalized to 0..1
  const rAvg = doc.onlineRating ?? 3.9;
  const rCnt = doc.onlineRatingCount ?? 0;
  const bayesRating = (rAvg * rCnt + 3.8 * 20) / (rCnt + 20);
  f.ratingPrior = Math.min(1, Math.max(0, (bayesRating - 3.0) / 2.0));

  return { vec: FEATURE_NAMES.map((n) => f[n]), signals: f };
}
