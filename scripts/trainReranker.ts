import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildDocVectors, MODEL_ID } from '../src/recommender/embeddings.ts';
import { buildItemItemModel } from '../src/recommender/collaborative.ts';
import { initEngine } from '../src/recommender/engine.ts';
import { RERANKER_FILE, scoreVec, sigmoid, type RerankerModel } from '../src/recommender/reranker.ts';
import {
  buildTrainingExample,
  generateSyntheticSamples,
  syntheticPopulation,
  type TrainingExample,
} from '../src/recommender/synthetic.ts';
import { FEATURE_NAMES } from '../src/recommender/types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const N_FEATURES = FEATURE_NAMES.length;

interface Pair {
  better: number[];
  worse: number[];
  w: number;
}

function ndcgAt(k: number, ranking: Array<{ rel: number }>, idealRels: number[]): number {
  const gain = (r: number) => Math.pow(2, r) - 1;
  const dcg = ranking.slice(0, k).reduce((s, x, i) => s + gain(x.rel) / Math.log2(i + 2), 0);
  const ideal = [...idealRels].sort((a, b) => b - a).slice(0, k).reduce((s, r, i) => s + gain(r) / Math.log2(i + 2), 0);
  return ideal > 0 ? dcg / ideal : 1;
}

function pairsFrom(ex: TrainingExample, weight = 1): Pair[] {
  const out: Pair[] = [];
  const items = ex.items;
  for (let i = 0; i < items.length; i++) {
    for (let j = 0; j < items.length; j++) {
      if (items[i].rel > items[j].rel) {
        out.push({ better: items[i].vec, worse: items[j].vec, w: weight * (items[i].rel - items[j].rel) });
      }
    }
  }
  return out;
}

/** Pairwise logistic (RankNet-style) training of a linear scorer. */
function trainPairwise(pairs: Pair[], epochs = 40, lr0 = 0.08, l2 = 1e-2): number[] {
  const w = new Array(N_FEATURES).fill(0);
  // light prior so the model starts from a sensible direction rather than zeros
  const idx = (n: string) => FEATURE_NAMES.indexOf(n as (typeof FEATURE_NAMES)[number]);
  w[idx('dense')] = 1;
  w[idx('denseVibe')] = 1;
  w[idx('bm25')] = 0.5;
  w[idx('tasteDense')] = 0.5;
  w[idx('cf')] = 0.5;
  const order = pairs.map((_, i) => i);
  let seed = 12345;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let epoch = 0; epoch < epochs; epoch++) {
    const lr = lr0 / (1 + epoch * 0.15);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (const oi of order) {
      const p = pairs[oi];
      let diff = 0;
      for (let f = 0; f < N_FEATURES; f++) diff += w[f] * (p.better[f] - p.worse[f]);
      const g = -p.w / (1 + Math.exp(diff)); // d loss / d diff
      for (let f = 0; f < N_FEATURES; f++) w[f] -= lr * g * (p.better[f] - p.worse[f]);
    }
    // Apply L2 weight decay once per epoch (not per pair) so sparse features are preserved
    for (let f = 0; f < N_FEATURES; f++) w[f] *= 1 - lr * l2;
  }
  return w;
}

/** Platt scaling so sigmoid(score) is a usable absolute "good match" probability. */
function calibrate(w: number[], examples: TrainingExample[]): { scale: number; bias: number } {
  let a = 1;
  let b = 0;
  const pts: Array<{ s: number; y: number }> = [];
  for (const ex of examples) for (const it of ex.items) pts.push({ s: scoreVec({ weights: w, bias: 0 } as RerankerModel, it.vec), y: it.rel >= 2 ? 1 : 0 });
  for (let epoch = 0; epoch < 300; epoch++) {
    let ga = 0;
    let gb = 0;
    for (const { s, y } of pts) {
      const p = sigmoid(a * s + b);
      ga += (p - y) * s;
      gb += p - y;
    }
    a -= (0.05 * ga) / pts.length;
    b -= (0.5 * gb) / pts.length;
  }
  return { scale: a, bias: b };
}

function evaluate(
  label: string,
  examples: TrainingExample[],
  samplesRel: Array<number[]>,
  scorer: (vec: number[]) => number
): { overall: number; byKind: Record<string, number> } {
  const byKind: Record<string, number[]> = {};
  examples.forEach((ex, i) => {
    const ranking = [...ex.items].sort((x, y) => scorer(y.vec) - scorer(x.vec));
    const v = ndcgAt(5, ranking, samplesRel[i]);
    (byKind[ex.kind] ??= []).push(v);
  });
  const all = Object.values(byKind).flat();
  const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
  const out = { overall: mean(all), byKind: Object.fromEntries(Object.entries(byKind).map(([k, v]) => [k, mean(v)])) };
  console.log(`${label.padEnd(18)} NDCG@5 = ${out.overall.toFixed(3)}   ` + Object.entries(out.byKind).map(([k, v]) => `${k}:${v.toFixed(2)}`).join('  '));
  return out;
}

function readJsonl<T>(file: string): T[] {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as T);
}

async function main() {
  await buildDocVectors();
  initEngine();

  const trainSamples = generateSyntheticSamples(1400, 101);
  const testSamples = generateSyntheticSamples(400, 202);
  const testQueries = new Set(testSamples.map((s) => s.query));
  const filteredTrain = trainSamples.filter((s) => !testQueries.has(s.query));

  const cf = buildItemItemModel(syntheticPopulation(60, 303));
  console.log(`Bootstrap: ${filteredTrain.length} train / ${testSamples.length} test synthetic queries, simulated CF confidence ${cf.confidence.toFixed(2)}`);

  const trainEx: TrainingExample[] = [];
  for (const s of filteredTrain) trainEx.push(await buildTrainingExample(s, cf));
  const testEx: TrainingExample[] = [];
  for (const s of testSamples) testEx.push(await buildTrainingExample(s, cf));
  const testIdeal = testSamples.map((s) => [...s.relevance.entries()].filter(([id]) => !s.excluded.has(id)).map(([, r]) => r));

  let pairs: Pair[] = trainEx.flatMap((e) => pairsFrom(e));
  const syntheticPairs = pairs.length;

  // ---- phase 2: online learning from real impressions + events (if present) --------
  interface ImpressionLog { ts: number; patronId?: string; picks: Array<{ id: string; features: number[] }> }
  interface EventLog { patronId: string; bookId: string; type: string; ts: number }
  const impressions = readJsonl<ImpressionLog>(path.join(DATA_DIR, 'impressions.jsonl'));
  const events = readJsonl<EventLog>(path.join(DATA_DIR, 'events.jsonl'));
  let onlinePairs = 0;
  const POSITIVE = new Set(['save', 'borrow', 'progress', 'finish']);
  for (const imp of impressions) {
    if (!imp.patronId) continue;
    const engaged = new Set(events.filter((e) => e.patronId === imp.patronId && e.ts >= imp.ts && POSITIVE.has(e.type)).map((e) => e.bookId));
    const pos = imp.picks.filter((p) => engaged.has(p.id) && p.features.length === N_FEATURES);
    const neg = imp.picks.filter((p) => !engaged.has(p.id) && p.features.length === N_FEATURES);
    for (const a of pos) for (const b of neg) {
      pairs.push({ better: a.features, worse: b.features, w: 2 });
      onlinePairs++;
    }
  }
  console.log(`Training pairs: ${syntheticPairs} synthetic + ${onlinePairs} online (from ${impressions.length} impressions)`);

  const raw = trainPairwise(pairs);
  const { scale, bias } = calibrate(raw, trainEx);
  const weights = raw.map((x) => x * scale);
  // cap the collaborative weight: it was learned from a simulated population only
  const cfIdx = FEATURE_NAMES.indexOf('cf');
  if (onlinePairs === 0) weights[cfIdx] = Math.min(weights[cfIdx], 2.0);
  const negIdx = FEATURE_NAMES.indexOf('negativePenalty');
  if (negIdx >= 0 && Math.abs(weights[negIdx]) < 0.01) weights[negIdx] = -3.0;
  // Keep ratingPrior as a gentle tiebreaker rather than letting it swamp retrieval relevance
  const ratIdx = FEATURE_NAMES.indexOf('ratingPrior');
  if (ratIdx >= 0) weights[ratIdx] = Math.min(Math.max(weights[ratIdx], 0.05), 0.2);

  const model: RerankerModel = {
    featureNames: [...FEATURE_NAMES],
    weights: weights.map((x) => Math.round(x * 1000) / 1000),
    bias: Math.round(bias * 1000) / 1000,
    trainedAt: new Date().toISOString(),
    embeddingModel: MODEL_ID,
    trainingSamples: { synthetic: syntheticPairs, online: onlinePairs },
  };

  console.log('\nHeld-out evaluation (synthetic test queries):');
  const idx = (n: string) => FEATURE_NAMES.indexOf(n as (typeof FEATURE_NAMES)[number]);
  evaluate('BM25 only', testEx, testIdeal, (v) => v[idx('bm25')]);
  evaluate('Dense only', testEx, testIdeal, (v) => v[idx('dense')]);
  evaluate('RRF only', testEx, testIdeal, (v) => v[idx('rrf')]);
  const hybrid = evaluate('Hybrid + reranker', testEx, testIdeal, (v) => scoreVec(model, v));

  // top-1 / recall style sanity metrics
  let hit = 0;
  testEx.forEach((ex) => {
    const top = [...ex.items].sort((a, b) => scoreVec(model, b.vec) - scoreVec(model, a.vec)).slice(0, 5);
    if (top.some((t) => t.rel >= 2)) hit++;
  });
  model.metrics = { ndcg5: Math.round(hybrid.overall * 1000) / 1000, hitRate5: Math.round((hit / testEx.length) * 1000) / 1000 };
  console.log(`Hit-rate@5 (a clearly relevant book in the top 5): ${model.metrics.hitRate5}`);

  console.log('\nLearned weights:');
  FEATURE_NAMES.forEach((n, i) => console.log(`  ${n.padEnd(15)} ${model.weights[i].toFixed(3)}`));
  console.log(`  bias            ${model.bias}`);

  fs.mkdirSync(path.dirname(RERANKER_FILE), { recursive: true });
  fs.writeFileSync(RERANKER_FILE, JSON.stringify(model, null, 2));
  console.log(`\nSaved ${RERANKER_FILE}`);
}

main();
