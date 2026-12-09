import { Bm25Index } from './bm25';
import { buildItemItemModel, type ItemItemModel } from './collaborative';
import { DOC_BY_ID, LOCAL_DOCS } from './docs';
import { gatherCandidates } from './engine';
import { parseQuery } from './queryParser';
import { buildTasteProfile } from './tasteProfile';
import type { Doc, Interaction, InteractionType, ParsedQuery } from './types';

/** Deterministic RNG so training and evaluation are reproducible. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MOOD_PARAPHRASES: Record<string, string[]> = {
  dark: ['something bleak and shadowy', 'a grim story that stays with you', 'a brooding, unsettling read'],
  witty: ['something clever and funny', 'sharp banter and dry humour', 'a book that makes me laugh out loud'],
  romantic: ['a love story that sweeps you away', 'longing and tender feelings', 'something with a slow-burn romance'],
  lyrical: ['beautiful, musical prose', 'gorgeous writing I can savour', 'poetic language'],
  melancholy: ['something wistful and sad', 'a bittersweet, aching story', 'quietly sorrowful'],
  atmospheric: ['moody and immersive with a strong sense of place', 'foggy, windswept, evocative', 'an unforgettable setting'],
  eerie: ['spooky and unsettling', 'a creepy slow dread', 'ghostly and strange'],
  suspenseful: ['edge-of-my-seat tension', 'I need to know what happens next', 'a nail-biting read'],
  adventurous: ['a rollicking journey', 'swashbuckling escapes and daring deeds', 'big adventure far from home'],
  'thought-provoking': ['something that makes me think hard', 'ideas to chew on afterwards', 'a book that challenges my beliefs'],
  inspiring: ['something uplifting about perseverance', 'a story that motivates me', 'courage against the odds'],
  serene: ['calming and peaceful', 'quiet, restorative reading', 'something gentle to unwind with'],
  whimsical: ['playful and full of wonder', 'delightfully strange and imaginative', 'nonsense and charm'],
  epic: ['grand in scale and sweeping', 'huge stakes across a vast canvas', 'a monumental saga'],
  tragic: ['heartbreaking fate and loss', 'a story that will break my heart', 'doomed and devastating'],
  intense: ['gripping psychological pressure', 'emotionally overwhelming', 'a relentless, consuming read'],
  gothic: ['crumbling mansions and dark secrets', 'haunted houses and brooding heroes', 'classic gothic dread'],
  clever: ['a puzzle for a sharp mind', 'ingenious reasoning and deduction', 'smart twists'],
  curious: ['I love learning new things', 'fascinating facts about how the world works', 'a mind-expanding explanation'],
  reflective: ['quiet meditation on life', 'time to ponder', 'introspective and slow'],
};

const THEME_PARAPHRASES: Record<string, string> = {
  revenge: 'getting even with those who wronged you',
  obsession: 'a mind consumed by one desire',
  class: 'social rank and who gets ahead',
  survival: 'staying alive against impossible odds',
  freedom: 'breaking free from oppression',
  nature: 'the natural world and wild places',
  love: 'matters of the heart',
  ambition: 'wanting more than you should',
  identity: 'figuring out who you really are',
  justice: 'fairness and what people deserve',
  friendship: 'loyal companions',
  exploration: 'discovering uncharted places',
  morality: 'right and wrong',
  power: 'who holds control and how they keep it',
};

const GENRE_PARAPHRASES: Record<string, string[]> = {
  'Mystery, Thriller & Crime': ['whodunit', 'detective story', 'crime novel', 'spooky horror tale'],
  'Science Fiction & Speculative': ['science fiction', 'futuristic story', 'dystopia', 'strange new worlds'],
  'Fantasy & Mythology': ['fantasy', 'myth or legend', 'fairy tale', 'magical quest'],
  'Historical Fiction': ['historical novel', 'swashbuckling adventure', 'story set in the past'],
  'Literary & Classic Fiction': ['classic novel', 'literary fiction', 'timeless romance'],
  'Science, Astronomy & Nature': ['book about science', 'natural history', 'nature writing'],
  'Philosophy, History & Essays': ['philosophy book', 'essays on how to live', 'ancient wisdom'],
  'Biography, Memoir & Psychology': ['memoir', 'real life story', 'psychology book'],
  'Architecture, Design & Art': ['book about architecture', 'art and design', 'aesthetics'],
  'Poetry, Drama & Letters': ['poetry', 'a play', 'verse'],
};

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}
function shuffle<T>(rng: () => number, arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const lc = (s: string) => s.toLowerCase();

export interface SyntheticSample {
  kind: string;
  query: string;
  history: Interaction[];
  /** graded relevance (0..3) over LOCAL_DOCS ids */
  relevance: Map<string, number>;
  excluded: Set<string>;
}

function moodsOf(d: Doc) {
  return d.moods.map(lc);
}

function gradeForVibe(d: Doc, moods: string[], themes: string[], collection?: string, pacing?: string): number {
  let g = 0;
  if (collection && d.collection === collection) g += 1.5;
  if (moods.some((m) => moodsOf(d).some((x) => x.includes(m) || m.includes(x)))) g += 1;
  if (themes.some((t) => d.themes.map(lc).includes(t))) g += 1;
  if (pacing && d.pacing === pacing) g += 0.5;
  return Math.min(3, g);
}

export function generateSyntheticSamples(n: number, seed: number): SyntheticSample[] {
  const rng = mulberry32(seed);
  const samples: SyntheticSample[] = [];
  const collections = [...new Set(LOCAL_DOCS.map((d) => d.collection))];
  const knownMoods = Object.keys(MOOD_PARAPHRASES);
  const knownThemes = Object.keys(THEME_PARAPHRASES);

  for (let i = 0; i < n; i++) {
    const kindRoll = rng();
    const relevance = new Map<string, number>();
    const excluded = new Set<string>();
    let history: Interaction[] = [];
    let query = '';
    let kind = '';

    if (kindRoll < 0.3) {
      // A) genre + vibe paraphrase
      kind = 'genre+vibe';
      const col = pick(rng, collections);
      const mood = pick(rng, knownMoods);
      const pace = rng() < 0.3 ? (rng() < 0.5 ? 'Fast-paced' : 'Contemplative') : undefined;
      query = `${pick(rng, MOOD_PARAPHRASES[mood])}, ${pick(rng, GENRE_PARAPHRASES[col])}${pace ? (pace === 'Fast-paced' ? ', fast-paced' : ', slow-burn') : ''}`;
      for (const d of LOCAL_DOCS) relevance.set(d.id, gradeForVibe(d, [mood], [], col, pace));
    } else if (kindRoll < 0.5) {
      // B) pure vibe + theme (no tag keywords)
      kind = 'vibe+theme';
      const mood = pick(rng, knownMoods);
      const theme = pick(rng, knownThemes);
      query = `${pick(rng, MOOD_PARAPHRASES[mood])} about ${THEME_PARAPHRASES[theme]}`;
      for (const d of LOCAL_DOCS) relevance.set(d.id, gradeForVibe(d, [mood], [theme]));
    } else if (kindRoll < 0.7) {
      // C) "something like X" — ground truth from curated similarTo links (independent signal)
      kind = 'seed';
      const seed = pick(rng, LOCAL_DOCS.filter((d) => d.similarTo.length > 0));
      query = pick(rng, [`something like ${seed.title}`, `I loved ${seed.title}, what next?`, `books similar to ${seed.title}`]);
      excluded.add(seed.id);
      const simTitles = new Set(seed.similarTo.map(lc));
      for (const d of LOCAL_DOCS) {
        if (d.id === seed.id) continue;
        let g = 0;
        if (simTitles.has(lc(d.title))) g = 3;
        else if (d.similarTo.map(lc).includes(lc(seed.title))) g = 3;
        else if (d.collection === seed.collection && d.moods.some((m) => seed.moods.includes(m))) g = 1.5;
        else if (d.moods.some((m) => seed.moods.includes(m))) g = 0.5;
        relevance.set(d.id, g);
      }
    } else if (kindRoll < 0.8) {
      // D) exact author / title lookup
      kind = 'lookup';
      const target = pick(rng, LOCAL_DOCS);
      if (rng() < 0.5) {
        query = `do you have ${target.title}?`;
        for (const d of LOCAL_DOCS) relevance.set(d.id, d.id === target.id ? 3 : 0);
      } else {
        query = `books by ${target.author}`;
        for (const d of LOCAL_DOCS) relevance.set(d.id, d.author === target.author ? 3 : 0);
      }
    } else {
      // E) personalised: synthetic patron with 2 favourite collections, generic request
      kind = 'personalised';
      const favs = shuffle(rng, collections).slice(0, 2);
      const favMood = pick(rng, knownMoods);
      const pool = shuffle(
        rng,
        LOCAL_DOCS.filter((d) => favs.includes(d.collection))
      );
      const readN = Math.min(pool.length - 1, 3 + Math.floor(rng() * 3));
      const read = pool.slice(0, readN);
      const types: InteractionType[] = ['finish', 'borrow', 'save', 'progress'];
      history = read.map((d, idx) => ({
        patronId: 'synthetic',
        bookId: d.id,
        type: pick(rng, types),
        progress: 0.5 + rng() * 0.5,
        ts: Date.now() - idx * 86_400_000,
      }));
      query = pick(rng, ['recommend me something to read next', 'what should I read?', 'surprise me with a good book', 'something new for me']);
      read.forEach((d) => excluded.add(d.id));
      for (const d of LOCAL_DOCS) {
        if (excluded.has(d.id)) continue;
        let g = 0;
        if (favs.includes(d.collection)) g += 2;
        if (moodsOf(d).some((m) => m.includes(favMood))) g += 1;
        const tagOverlap = read.filter((r) => r.moods.some((m) => d.moods.includes(m))).length;
        if (tagOverlap >= 2) g += 0.5;
        relevance.set(d.id, Math.min(3, g));
      }
    }
    samples.push({ kind, query, history, relevance, excluded });
  }
  return samples;
}

/** Synthetic patrons used to simulate a collaborative signal during bootstrap training. */
export function syntheticPopulation(nPatrons: number, seed: number): Interaction[] {
  const rng = mulberry32(seed);
  const collections = [...new Set(LOCAL_DOCS.map((d) => d.collection))];
  const out: Interaction[] = [];
  const types: InteractionType[] = ['finish', 'borrow', 'save', 'progress', 'view'];
  for (let p = 0; p < nPatrons; p++) {
    const favs = shuffle(rng, collections).slice(0, 2);
    const pool = shuffle(rng, LOCAL_DOCS.filter((d) => favs.includes(d.collection)));
    const stray = shuffle(rng, LOCAL_DOCS).slice(0, 1);
    for (const d of [...pool.slice(0, 4 + Math.floor(rng() * 3)), ...stray]) {
      out.push({ patronId: `sp${p}`, bookId: d.id, type: pick(rng, types), progress: 0.4 + rng() * 0.6, ts: Date.now() - rng() * 30 * 86_400_000 });
    }
  }
  return out;
}

export interface TrainingExample {
  kind: string;
  /** feature vectors for candidates and their graded relevance */
  items: Array<{ id: string; vec: number[]; rel: number; signals: Record<string, number> }>;
}

let localIndexForTraining: Bm25Index | null = null;

/** Run stages 0-1 on a synthetic sample to obtain candidate feature vectors with labels. */
export async function buildTrainingExample(sample: SyntheticSample, cf: ItemItemModel): Promise<TrainingExample> {
  localIndexForTraining ??= new Bm25Index(LOCAL_DOCS);
  const parsed: ParsedQuery = parseQuery(sample.query, { inDiscovery: false });
  const profile = buildTasteProfile(sample.history);
  const seedDocs = parsed.seedIds.map((id) => DOC_BY_ID.get(id)).filter((d): d is Doc => Boolean(d));
  const exclude = new Set([...sample.excluded]);
  const g = await gatherCandidates({
    pool: LOCAL_DOCS,
    index: localIndexForTraining,
    parsed: { ...parsed, intent: 'recommend' },
    profile,
    cf,
    excludeIds: exclude,
    seedDocs,
    noiseSeed: 7,
  });
  return {
    kind: sample.kind,
    items: g.scored.map((s) => ({ id: s.doc.id, vec: s.vec, rel: sample.relevance.get(s.doc.id) ?? 0, signals: s.signals })),
  };
}

export { buildItemItemModel };
