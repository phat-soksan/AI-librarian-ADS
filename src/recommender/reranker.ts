import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MODEL_ID } from './embeddings';
import { sparseCosine, tagVector } from './tasteProfile';
import type { Candidate, Doc } from './types';
import { FEATURE_NAMES } from './types';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const RERANKER_FILE = path.join(__dirname, 'model', 'reranker.json');

export interface RerankerModel {
  featureNames: string[];
  weights: number[];
  bias: number;
  trainedAt?: string;
  embeddingModel?: string;
  metrics?: Record<string, number>;
  trainingSamples?: { synthetic: number; online: number };
}

/** Sensible priors used until `npm run train:reranker` has produced a model. */
export const DEFAULT_RERANKER: RerankerModel = {
  featureNames: [...FEATURE_NAMES],
  weights: [
    2.0, // rrf
    1.5, // bm25
    3.0, // dense
    3.0, // denseVibe
    2.0, // tasteDense
    1.5, // tasteTags
    2.0, // cf
    1.0, // genreAffinity
    1.5, // moodMatch
    1.2, // pacingMatch
    0.8, // shortness
    0.3, // popularity
    -2.0, // alreadyEngaged
    3.0, // seedSimilarity
    2.5, // authorMatch
    4.0, // titleMatch
    1.2, // novelty
    -3.0, // negativePenalty
    1.5, // commitmentFit
    1.2, // ratingPrior
  ],
  bias: -2.5,
};

let cached: RerankerModel | null = null;

export function loadReranker(force = false): RerankerModel {
  if (cached && !force) return cached;
  try {
    if (fs.existsSync(RERANKER_FILE)) {
      const m = JSON.parse(fs.readFileSync(RERANKER_FILE, 'utf8')) as RerankerModel;
      if (m.weights.length === FEATURE_NAMES.length) {
        if (m.embeddingModel && m.embeddingModel !== MODEL_ID) {
          console.warn(
            `[recommender] reranker.json was trained for ${m.embeddingModel}, expected ${MODEL_ID}. Falling back to DEFAULT_RERANKER.`
          );
          cached = DEFAULT_RERANKER;
          return cached;
        }
        cached = m;
        return m;
      }
    }
  } catch {
    // fall through to default
  }
  cached = DEFAULT_RERANKER;
  return cached;
}

export function scoreVec(model: RerankerModel, vec: number[]): number {
  let s = model.bias;
  for (let i = 0; i < vec.length; i++) s += model.weights[i] * vec[i];
  return s;
}

export const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));

export function rerank(model: RerankerModel, candidates: Array<{ doc: Doc; vec: number[]; signals: Record<string, number> }>): Candidate[] {
  return candidates
    .map((c) => {
      const score = scoreVec(model, c.vec);
      return { doc: c.doc, features: c.vec, score, prob: sigmoid(score), signals: c.signals };
    })
    .sort((a, b) => b.score - a.score);
}

/** Maximal Marginal Relevance: balance relevance against similarity to already selected picks. */
export function selectDiverse(ranked: Candidate[], k: number, lambda = 0.7): Candidate[] {
  if (ranked.length <= k) return ranked;
  const selected: Candidate[] = [];
  const pool = [...ranked];
  const maxScore = ranked[0].score;
  const minScore = ranked[ranked.length - 1].score;
  const range = maxScore - minScore || 1;
  const tags = new Map(ranked.map((c) => [c.doc.id, tagVector(c.doc)]));
  while (selected.length < k && pool.length) {
    let best = 0;
    let bestVal = -Infinity;
    pool.forEach((c, i) => {
      const rel = (c.score - minScore) / range;
      const redundancy = selected.length
        ? Math.max(...selected.map((s) => sparseCosine(tags.get(c.doc.id)!, tags.get(s.doc.id)!)))
        : 0;
      const val = lambda * rel - (1 - lambda) * redundancy;
      if (val > bestVal) {
        bestVal = val;
        best = i;
      }
    });
    selected.push(pool.splice(best, 1)[0]);
  }
  return selected;
}
