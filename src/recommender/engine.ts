import { Bm25Index } from './bm25';
import { buildItemItemModel, EMPTY_CF, type ItemItemModel } from './collaborative';
import { ALL_DOCS, DOC_BY_ID, EXTERNAL_DOCS, LOCAL_DOCS } from './docs';
import { embedQuery, getDocVector, getDocVibeVector, loadDocVectorsFromDisk, normalize } from './embeddings';
import {
  composeRecommendationReply,
  detailReply,
  DISCOVERY_STEPS,
  followUpOptions,
  reasonFor,
  toPick,
  type Pick,
} from './explain';
import { computeFeatures, type FeatureContext } from './features';
import { mergeParsed, parseQuery } from './queryParser';
import { applyFilters, retrieve } from './retrieval';
import { loadReranker, rerank, selectDiverse, type RerankerModel } from './reranker';
import { buildTasteProfile, sparseCosine, tagVector, topTasteTags, type TasteProfile } from './tasteProfile';
import type { Candidate, Doc, Interaction, ParsedQuery } from './types';

/** Below this reranker probability the best local match is considered a poor fit for the taste. */
export const LOCAL_CONFIDENCE_MIN = 0.032;

export interface HistoryTurn {
  role: 'user' | 'librarian';
  content: string;
  source?: string;
}

export interface EngineInput {
  message: string;
  history: HistoryTurn[];
  lastRecommendedIds?: string[];
  patronEvents?: Interaction[];
  allEvents?: Interaction[];
  limit?: number;
}

export interface EngineResult {
  intent: 'recommend' | 'general';
  reply: string;
  suggestedOptions: string[];
  localPicks: Pick[];
  externalPicks: Pick[];
  /** ask the server to also query Open Library / Google Books */
  needsLiveExternal: boolean;
  liveExternalQuery?: string;
  kind: 'question' | 'recommendation' | 'detail' | 'general';
  impression?: Array<{ id: string; features: number[] }>;
  debug?: Record<string, unknown>;
}

let localIndex: Bm25Index | null = null;
let externalIndex: Bm25Index | null = null;
let vectorsLoaded = false;

export function initEngine() {
  if (!vectorsLoaded) {
    vectorsLoaded = loadDocVectorsFromDisk();
    if (!vectorsLoaded) console.warn('[recommender] No cached document vectors found; run `npm run setup:models`.');
  }
  localIndex ??= new Bm25Index(LOCAL_DOCS);
  externalIndex ??= new Bm25Index(EXTERNAL_DOCS);
}

let cfCache: { key: string; model: ItemItemModel } | null = null;
function cfModelFor(allEvents?: Interaction[]): ItemItemModel {
  if (!allEvents || allEvents.length === 0) return EMPTY_CF;
  const key = `${allEvents.length}:${allEvents[allEvents.length - 1].ts}`;
  if (cfCache?.key === key) return cfCache.model;
  const model = buildItemItemModel(allEvents);
  cfCache = { key, model };
  return model;
}

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

interface RankOptions {
  pool: Doc[];
  index: Bm25Index;
  parsed: ParsedQuery;
  profile?: TasteProfile;
  cf?: ItemItemModel;
  excludeIds: Set<string>;
  seedDocs: Doc[];
  model: RerankerModel;
  k: number;
  noiseSeed: number;
  diversity?: number;
}

export interface GatherOutput {
  scored: Array<{ doc: Doc; vec: number[]; signals: Record<string, number> }>;
  filteredCount: number;
  relaxed: string[];
  seedVecs: Float32Array[];
}

export interface RankOutput {
  ranked: Candidate[];
  picks: Candidate[];
  filteredCount: number;
  relaxed: string[];
  seedVecs: Float32Array[];
}

/** Stages 0-1: hard filters -> BM25 + dense retrieval -> RRF -> feature extraction. */
export async function gatherCandidates(o: Omit<RankOptions, 'model' | 'k' | 'diversity'>): Promise<GatherOutput> {
  initEngine();
  const relaxed: string[] = [];
  let filters = { ...o.parsed.filters };
  let filtered = applyFilters(o.pool, filters, o.excludeIds);

  // relax constraints gradually if nothing (or too little) matches
  const relaxSteps: Array<[keyof ParsedQuery['filters'], string]> = [
    ['pacing', 'pacing'],
    ['era', 'era'],
    ['maxMinutes', 'length'],
    ['minMinutes', 'length'],
    ['collections', 'genre'],
    ['fiction', 'fiction vs non-fiction'],
  ];
  for (const [key, label] of relaxSteps) {
    if (filtered.length >= 3) break;
    if (filters[key] === undefined) continue;
    filters = { ...filters, [key]: undefined };
    filtered = applyFilters(o.pool, filters, o.excludeIds);
    if (!relaxed.includes(label)) relaxed.push(label);
  }

  const seedVecs = o.seedDocs.map((s) => getDocVector(s.id)).filter((v): v is Float32Array => Boolean(v));
  const text = o.parsed.freeText.trim();
  const seedText = o.seedDocs.flatMap((s) => [...s.subjects, ...s.moods, ...s.themes]).join(' ');
  const bm25Query = `${text} ${seedText}`.trim();

  let queryVec: Float32Array | null = null;
  if (text) {
    queryVec = await embedQuery(text);
  }
  if (seedVecs.length) {
    const mean = new Float32Array(seedVecs[0].length);
    seedVecs.forEach((v) => v.forEach((x, i) => (mean[i] += x / seedVecs.length)));
    if (queryVec) {
      const mixed = new Float32Array(queryVec.length);
      for (let i = 0; i < mixed.length; i++) mixed[i] = 0.6 * queryVec[i] + 0.4 * mean[i];
      queryVec = normalize(mixed);
    } else queryVec = normalize(mean);
  } else if (o.profile?.denseVec) {
    if (!queryVec) {
      queryVec = o.profile.denseVec;
    } else {
      const profileWeight = o.parsed.signalCount === 0 ? 0.85 : 0.25;
      const queryWeight = 1 - profileWeight;
      const mixed = new Float32Array(queryVec.length);
      for (let i = 0; i < mixed.length; i++) {
        mixed[i] = queryWeight * queryVec[i] + profileWeight * o.profile.denseVec[i];
      }
      queryVec = normalize(mixed);
    }
  }

  let hateVec: Float32Array | null = null;
  if (o.parsed.negativeText.trim()) {
    hateVec = await embedQuery(o.parsed.negativeText.trim());
    if (hateVec && queryVec) {
      const subtracted = new Float32Array(queryVec.length);
      for (let i = 0; i < subtracted.length; i++) {
        subtracted[i] = queryVec[i] - 0.5 * hateVec[i];
      }
      queryVec = normalize(subtracted);
    }
  }

  const r = retrieve(o.pool, filtered, o.index, bm25Query, queryVec, getDocVector, getDocVibeVector);
  const maxBm25 = Math.max(0, ...r.candidates.map((d) => r.bm25.get(d.id) ?? 0));
  const ctx: FeatureContext = {
    parsed: o.parsed,
    bm25: r.bm25,
    dense: r.dense,
    vibe: r.vibe,
    rrf: r.rrf,
    maxBm25,
    profile: o.profile,
    cf: o.cf,
    seedDocs: o.seedDocs,
    seedVecs,
    hateVec,
    docVec: getDocVector,
    noiseSeed: o.noiseSeed,
  };
  const scored = r.candidates.map((doc) => {
    const { vec, signals } = computeFeatures(doc, ctx);
    return { doc, vec, signals: signals as unknown as Record<string, number> };
  });
  return { scored, filteredCount: filtered.length, relaxed, seedVecs };
}

/** Stages 0-2 plus MMR: adds the learned reranker and diversity selection. */
export async function rankPool(o: RankOptions): Promise<RankOutput> {
  const g = await gatherCandidates(o);
  const ranked = rerank(o.model, g.scored);
  const picks = selectDiverse(ranked, o.k, o.diversity ?? 0.7);
  return { ranked, picks, filteredCount: g.filteredCount, relaxed: g.relaxed, seedVecs: g.seedVecs };
}

function lastDiscoveryState(history: HistoryTurn[]): boolean {
  const lastBot = [...history].reverse().find((t) => t.role === 'librarian');
  if (!lastBot) return false;
  if (lastBot.source) return lastBot.source === 'local-hybrid';
  return /Athenaeum stacks|reference desk|your taste|\bmood\b.*\bbook\b|external titles/i.test(lastBot.content);
}

/** Re-parse the recent user turns of the current discovery thread and merge them. */
function accumulateParsed(input: EngineInput, current: ParsedQuery, inDiscovery: boolean): { parsed: ParsedQuery; discoveryTurns: number } {
  let parsed = current;
  let turns = 1;
  if (!inDiscovery) return { parsed, discoveryTurns: turns };
  const priorUsers: HistoryTurn[] = [];
  for (let i = input.history.length - 1; i >= 0 && priorUsers.length < 4; i--) {
    const t = input.history[i];
    if (t.role === 'librarian') {
      if (t.source && t.source !== 'local-hybrid') break;
      continue;
    }
    priorUsers.unshift(t);
  }
  let acc: ParsedQuery | null = null;
  for (const u of priorUsers) {
    const p = parseQuery(u.content, { inDiscovery: true });
    if (p.intent !== 'recommend') {
      acc = null; // a non-book turn resets the thread
      continue;
    }
    acc = acc ? mergeParsed(acc, p) : p;
    turns++;
  }
  if (acc) parsed = mergeParsed(acc, current);
  else turns = 1;
  return { parsed, discoveryTurns: turns };
}

export async function recommend(input: EngineInput): Promise<EngineResult> {
  initEngine();
  const inDiscovery = lastDiscoveryState(input.history);
  const current = parseQuery(input.message, { inDiscovery });

  if (current.intent === 'general') {
    return { intent: 'general', reply: '', suggestedOptions: [], localPicks: [], externalPicks: [], needsLiveExternal: false, kind: 'general' };
  }

  const lastIds = input.lastRecommendedIds ?? [];

  // "Tell me more about the first pick" -> details about a previously recommended book
  if (current.tellMeMore && lastIds.length) {
    const lower = input.message.toLowerCase();
    const idx = /second/.test(lower) ? 1 : /third/.test(lower) ? 2 : 0;
    const body = detailReply(lastIds[Math.min(idx, lastIds.length - 1)]);
    if (body) {
      return {
        intent: 'recommend',
        reply: body,
        suggestedOptions: ['Something shorter', 'Something lighter', 'Try a different genre', 'Surprise me'],
        localPicks: [],
        externalPicks: [],
        needsLiveExternal: false,
        kind: 'detail',
      };
    }
  }

  const { parsed, discoveryTurns } = accumulateParsed(input, current, inDiscovery);
  const profile = buildTasteProfile(input.patronEvents ?? []);
  const hasHistory = (profile?.size ?? 0) >= 2;

  // --- 5-step guided discovery (with fast-path for direct specific requests) ---
  const hasAnchor =
    parsed.seedIds.length + parsed.lookupIds.length + parsed.authorIds.length > 0 ||
    Boolean(parsed.anchorText);
  const isDirectSpecificOnTurn1 =
    discoveryTurns === 1 && (current.signalCount >= 2 || hasAnchor || current.externalRequested || current.surprise);

  // Detect if we are already inside the 5-step wizard
  const lastBotContent = [...input.history].reverse().find((t) => t.role === 'librarian')?.content ?? '';
  const stepIndexFromBot = DISCOVERY_STEPS.findIndex((s) => lastBotContent.includes(s.text.slice(0, 28)));
  const inWizard = stepIndexFromBot >= 0;

  if (!isDirectSpecificOnTurn1 && !current.surprise && !current.externalRequested) {
    if (discoveryTurns === 1 && !hasHistory && current.signalCount < 2) {
      const step = DISCOVERY_STEPS[0];
      return {
        intent: 'recommend',
        reply: step.text,
        suggestedOptions: [...step.options],
        localPicks: [],
        externalPicks: [],
        needsLiveExternal: false,
        kind: 'question',
      };
    }
    if (inWizard && stepIndexFromBot + 1 < DISCOVERY_STEPS.length) {
      const nextStep = DISCOVERY_STEPS[stepIndexFromBot + 1];
      return {
        intent: 'recommend',
        reply: nextStep.text,
        suggestedOptions: [...nextStep.options],
        localPicks: [],
        externalPicks: [],
        needsLiveExternal: false,
        kind: 'question',
      };
    }
  }

  // --- exclusions -----------------------------------------------------------------
  const exclude = new Set<string>([...parsed.seedIds]);
  profile?.finishedIds.forEach((id) => exclude.add(id));
  profile?.dislikedIds.forEach((id) => exclude.add(id));
  if (inDiscovery) lastIds.forEach((id) => exclude.add(id)); // never repeat a pick within a thread
  if (parsed.differentGenre && lastIds.length) {
    const lastCollections = new Set(lastIds.map((id) => DOC_BY_ID.get(id)?.collection).filter(Boolean));
    parsed.filters = {
      ...parsed.filters,
      collections: undefined,
      excludeCollections: [...new Set([...(parsed.filters.excludeCollections ?? []), ...(lastCollections as Set<Doc['collection']>)])],
    };
  }
  if (/\bshorter\b/.test(input.message.toLowerCase()) && lastIds.length) {
    const lastMins = lastIds.map((id) => DOC_BY_ID.get(id)?.minutes).filter((m): m is number => Boolean(m));
    if (lastMins.length && !parsed.filters.maxMinutes) parsed.filters.maxMinutes = Math.max(60, Math.round(Math.min(...lastMins) * 0.9));
  }

  const seedDocs = parsed.seedIds.map((id) => DOC_BY_ID.get(id)).filter((d): d is Doc => Boolean(d));
  const model = loadReranker();
  const cf = cfModelFor(input.allEvents);
  const k = input.limit ?? 3;
  const noiseSeed = hashStr(input.message);

  const common = { parsed, profile, cf, seedDocs, model, k, noiseSeed };
  const localRank = await rankPool({ ...common, pool: LOCAL_DOCS, index: localIndex!, excludeIds: exclude });

  // lookups: an explicitly requested title that we hold always leads the list
  let localPicks = localRank.picks;
  const lookupPicks = localRank.ranked.filter((c) => parsed.lookupIds.includes(c.doc.id));
  if (lookupPicks.length) localPicks = [...lookupPicks, ...localPicks.filter((c) => !parsed.lookupIds.includes(c.doc.id))].slice(0, k);

  const best = localPicks[0]?.prob ?? 0;
  const weakLocal = localPicks.length === 0 || best < LOCAL_CONFIDENCE_MIN || localRank.relaxed.includes('genre');
  const wantsExternal = parsed.externalRequested || weakLocal;

  let externalCands: Candidate[] = [];
  let externalRelaxed: string[] = [];
  if (wantsExternal) {
    const extExclude = new Set(exclude);
    const extRank = await rankPool({ ...common, pool: EXTERNAL_DOCS, index: externalIndex!, excludeIds: extExclude, k });
    // external picks must still satisfy a *requested* genre; do not return relaxed unrelated results silently
    externalCands = extRank.picks;
    externalRelaxed = extRank.relaxed;
    if (parsed.externalRequested && localPicks.length === 0) externalCands = extRank.picks;
  }
  const externalBest = externalCands[0]?.prob ?? 0;
  const needsLiveExternal = wantsExternal && (externalCands.length === 0 || externalBest < LOCAL_CONFIDENCE_MIN) && parsed.freeText.trim().length > 0;

  // --- explanations ---------------------------------------------------------------
  const becauseOf = profile
    ? [...profile.engagedIds, ...profile.finishedIds]
        .map((id) => DOC_BY_ID.get(id))
        .filter((d): d is Doc => Boolean(d))
    : [];
  const explainOpts = (c: Candidate) => {
    let best: Doc | undefined;
    let bestSim = 0;
    for (const d of becauseOf) {
      const s = sparseCosine(tagVector(d), tagVector(c.doc));
      if (s > bestSim) {
        bestSim = s;
        best = d;
      }
    }
    return { seedDocs, becauseOf: best, profileTags: profile ? [...topTasteTags(profile, 'm:', 2), ...topTasteTags(profile, 't:', 1)] : [] };
  };
  const showLocal = parsed.externalRequested && externalCands.length ? [] : localPicks;
  const localOut = showLocal.map((c) => toPick(c, reasonFor(c, parsed, explainOpts(c))));
  const externalOut = externalCands.slice(0, k).map((c) => toPick(c, reasonFor(c, parsed, explainOpts(c))));

  const reply = composeRecommendationReply({
    local: localOut,
    external: externalOut,
    relaxed: [...localRank.relaxed, ...(localPicks.length ? [] : externalRelaxed)].filter((x, i, a) => a.indexOf(x) === i),
    externalPrimary: parsed.externalRequested && externalOut.length > 0,
    weakLocal,
    returning: hasHistory,
    parsed,
  });

  const shown = [...showLocal, ...externalCands.slice(0, k)];
  return {
    intent: 'recommend',
    reply,
    suggestedOptions: followUpOptions({ hasExternal: externalOut.length > 0, hasLocal: localOut.length > 0 }),
    localPicks: localOut,
    externalPicks: externalOut,
    needsLiveExternal,
    liveExternalQuery: needsLiveExternal ? parsed.freeText.slice(0, 200) : undefined,
    kind: 'recommendation',
    impression: shown.map((c) => ({ id: c.doc.id, features: c.features })),
    debug: {
      parsed: { ...parsed },
      filteredCount: localRank.filteredCount,
      relaxed: localRank.relaxed,
      bestLocalProb: best,
      cfConfidence: cf.confidence,
      hasProfile: Boolean(profile),
    },
  };
}

// ----- "For you" shelves (Spotify-style) -----------------------------------------------

export interface ForYouShelf {
  id: string;
  title: string;
  subtitle: string;
  picks: Pick[];
}

export async function forYou(patronEvents: Interaction[], allEvents: Interaction[], perShelf = 4): Promise<ForYouShelf[]> {
  initEngine();
  const profile = buildTasteProfile(patronEvents);
  if (!profile || profile.size === 0) return [];
  const model = loadReranker();
  const cf = cfModelFor(allEvents);
  const emptyParsed: ParsedQuery = {
    intent: 'recommend', filters: {}, freeText: '', anchorText: '', negativeText: '', negativeTerms: [],
    moodTerms: [], authorIds: [], seedIds: [], lookupIds: [],
    externalRequested: false, surprise: false, differentGenre: false, tellMeMore: false, shorter: false, signalCount: 0,
  };
  const exclude = new Set<string>([...profile.engagedIds, ...profile.finishedIds, ...profile.dislikedIds]);
  const shelves: ForYouShelf[] = [];
  const used = new Set<string>();

  const explain = (c: Candidate, parsed: ParsedQuery, seed?: Doc) =>
    reasonFor(c, parsed, { seedDocs: seed ? [seed] : [], becauseOf: seed, profileTags: [...topTasteTags(profile, 'm:', 2), ...topTasteTags(profile, 't:', 1)] });

  // 1) "Because you read X" for up to two most strongly engaged books
  const seeds = [...profile.weights.entries()]
    .filter(([id, w]) => w > 1.2 && DOC_BY_ID.has(id))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([id]) => DOC_BY_ID.get(id)!);
  for (const seed of seeds) {
    const parsed = { ...emptyParsed, seedIds: [seed.id] };
    const out = await rankPool({
      pool: LOCAL_DOCS, index: localIndex!, parsed, profile, cf, excludeIds: new Set([...exclude, ...used]),
      seedDocs: [seed], model, k: perShelf, noiseSeed: 1,
    });
    if (out.picks.length) {
      out.picks.forEach((c) => used.add(c.doc.id));
      shelves.push({
        id: `because-${seed.id}`,
        title: `Because you read ${seed.title}`,
        subtitle: 'Similar tone, themes, and pacing',
        picks: out.picks.map((c) => toPick(c, explain(c, parsed, seed))),
      });
    }
  }

  // 2) Overall taste
  const tasteOut = await rankPool({
    pool: LOCAL_DOCS, index: localIndex!, parsed: emptyParsed, profile, cf, excludeIds: new Set([...exclude, ...used]),
    seedDocs: [], model, k: perShelf, noiseSeed: 2,
  });
  if (tasteOut.picks.length) {
    tasteOut.picks.forEach((c) => used.add(c.doc.id));
    const tags = topTasteTags(profile, 'm:', 2);
    shelves.push({
      id: 'your-taste',
      title: 'Picked for your taste',
      subtitle: tags.length ? `You tend to enjoy ${tags.join(' and ').toLowerCase()} reads` : 'Based on your reading history',
      picks: tasteOut.picks.map((c) => toPick(c, explain(c, emptyParsed))),
    });
  }

  // 3) Something different (novelty)
  const diffParsed = { ...emptyParsed, surprise: true };
  const diffOut = await rankPool({
    pool: LOCAL_DOCS, index: localIndex!, parsed: diffParsed, profile, cf, excludeIds: new Set([...exclude, ...used]),
    seedDocs: [], model, k: Math.min(3, perShelf), noiseSeed: 3, diversity: 0.5,
  });
  if (diffOut.picks.length) {
    shelves.push({
      id: 'something-different',
      title: 'Something different',
      subtitle: 'A step outside your usual shelves',
      picks: diffOut.picks.map((c) => toPick(c, explain(c, diffParsed))),
    });
  }

  // 4) Outside the library (external knowledge) matching taste
  const extOut = await rankPool({
    pool: EXTERNAL_DOCS, index: externalIndex!, parsed: emptyParsed, profile, cf, excludeIds: new Set([...exclude]),
    seedDocs: [], model, k: 3, noiseSeed: 4,
  });
  if (extOut.picks.length) {
    shelves.push({
      id: 'outside-library',
      title: 'Beyond our shelves',
      subtitle: 'Books we do not hold that match your taste',
      picks: extOut.picks.map((c) => toPick(c, explain(c, emptyParsed))),
    });
  }
  return shelves;
}

export { ALL_DOCS };
