import type { BookPacing, CollectionName } from '../data/catalog';
import { ALL_DOCS } from './docs';
import type { ParsedQuery } from './types';

const GENRE_PATTERNS: Array<[RegExp, CollectionName]> = [
  [/\b(mystery|mysteries|detective|whodunit|whodunnit|thriller|crime|horror|vampire|gothic horror|murder|noir)\b/, 'Mystery, Thriller & Crime'],
  [/\b(sci-?fi|science fiction|dystopi\w*|alien\w*|time travel|space opera|futuristic|robots?)\b/, 'Science Fiction & Speculative'],
  [/\b(fantasy|myths?|mythology|magic\w*|dragons?|fairy ?tales?|fae|faerie|epic poem)\b/, 'Fantasy & Mythology'],
  [/\b(historical fiction|historical novel|period piece|swashbuckl\w*|pirates?|revolution)\b/, 'Historical Fiction'],
  [/\b(astronomy|evolution|physics|biology|nature writing|natural history|cosmos|science books?|scientific)\b/, 'Science, Astronomy & Nature'],
  [/\b(philosoph\w*|stoic\w*|ethics|political theory|strategy|essays?|ancient wisdom)\b/, 'Philosophy, History & Essays'],
  [/\b(memoirs?|biograph\w*|autobiograph\w*|psycholog\w*|self[- ]help|life stor(y|ies))\b/, 'Biography, Memoir & Psychology'],
  [/\b(architecture|architectural|design|buildings?|painting|art history|art criticism)\b/, 'Architecture, Design & Art'],
  [/\b(poetry|poems?|verse|plays?|drama|playwright|letters|sonnets?)\b/, 'Poetry, Drama & Letters'],
  [/\b(classics?|literary fiction|romance|romantic novel|victorian novel|coming[- ]of[- ]age)\b/, 'Literary & Classic Fiction'],
];

const MOOD_TERMS = [
  'dark', 'warm', 'cozy', 'funny', 'witty', 'romantic', 'lyrical', 'melancholy', 'melancholic', 'atmospheric', 'eerie',
  'scary', 'suspenseful', 'adventurous', 'thought-provoking', 'inspiring', 'calming', 'serene', 'hopeful', 'epic',
  'whimsical', 'tragic', 'intense', 'gothic', 'dreamlike', 'heartfelt', 'moving', 'uplifting', 'sad', 'tense',
  'playful', 'peaceful', 'bleak', 'passionate', 'clever', 'gripping', 'wondrous', 'reflective', 'haunting', 'quiet',
];

const MOOD_SYNONYMS: Record<string, string[]> = {
  scary: ['dark', 'eerie', 'chilling', 'horror'],
  sad: ['melancholy', 'tragic', 'moving'],
  melancholic: ['melancholy'],
  funny: ['witty', 'playful', 'satirical'],
  cozy: ['warm', 'cozy', 'gentle'],
  uplifting: ['inspiring', 'hopeful', 'warm'],
  peaceful: ['serene', 'calming', 'restorative'],
  gripping: ['suspenseful', 'tense', 'thrilling'],
  tense: ['suspenseful', 'tense'],
  calming: ['serene', 'restorative', 'calming'],
  quiet: ['serene', 'contemplative', 'reflective'],
};

const RECOMMEND_VERBS = /\b(do you have|have you got|do you carry|books? by|anything by|works by|novels by|in (the|your) library|recommend|suggest|find me|give me|show me|looking for|i want|i['’]?d like|i would like|something|anything|next read|what should i read|good read|page[- ]turner|help me find|similar to|more like|books? like|i (love|loved|like|liked|enjoy|enjoyed)|surprise me|my taste|my mood)\b/;
const BOOK_WORDS = /\b(book|books|novel|novels|read|reading|story|stories|author|writer|genre|fiction|non-?fiction|poem|poetry|memoir|biography|classic|library|shelf)\b/;
const GENERAL_STARTS = /^(who|what|when|where|why|how|which|is|are|was|were|does|do|did|can|could|would|will|explain|define|tell me about|summari[sz]e|translate|write|compare|describe|give me a (summary|definition)|help me (with|understand|write|debug|code))\b/;
const DISCOVERY_FOLLOWUP = /\b(tell me more|more about|why (that|this|those|these)|different genre|something shorter|something longer|something lighter|something darker|lighter|darker|shorter|longer|surprise me|another one|more like|none of|not (that|those)|narrow|try (a )?different|else|next)\b/;

function uniq<T>(a: T[]): T[] {
  return [...new Set(a)];
}

export interface ParseContext {
  /** true when the previous librarian turn was a local taste-discovery turn */
  inDiscovery: boolean;
}

function normalizeTitle(t: string): string {
  return t.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

const TITLE_INDEX = ALL_DOCS.map((d) => {
  const full = normalizeTitle(d.title);
  const short = normalizeTitle(d.title.split(/[:,]/)[0]);
  return { id: d.id, full, short, author: normalizeTitle(d.author), lastName: normalizeTitle(d.author.split(' ').slice(-1)[0] ?? '') };
});

function mentionedTitles(norm: string): string[] {
  const hits: string[] = [];
  const padded = ` ${norm} `;
  for (const t of TITLE_INDEX) {
    for (const name of [t.full, t.short]) {
      if (name.length >= 4 && padded.includes(` ${name} `)) {
        hits.push(t.id);
        break;
      }
    }
  }
  // Drop titles contained in a longer matched title (e.g. "Peter Pan" vs "Peter Pan and Wendy")
  return uniq(hits);
}

function mentionedAuthors(norm: string): string[] {
  const padded = ` ${norm} `;
  const ids: string[] = [];
  const seenAuthors = new Set<string>();
  for (const t of TITLE_INDEX) {
    if (seenAuthors.has(t.author)) continue;
    const full = t.author.length > 4 && padded.includes(` ${t.author} `);
    const last = t.lastName.length >= 5 && new RegExp(`\\b(by|from|of|author) ${t.lastName}\\b`).test(norm);
    if (full || last) {
      seenAuthors.add(t.author);
      ALL_DOCS.filter((d) => normalizeTitle(d.author) === t.author).forEach((d) => ids.push(d.id));
    }
  }
  return ids;
}

export function parseQuery(message: string, ctx: ParseContext): ParsedQuery {
  const raw = message.trim();
  const lower = raw.toLowerCase();
  const norm = normalizeTitle(raw);

  const titles = mentionedTitles(norm);
  const authorIds = mentionedAuthors(norm);

  const isSeedPhrase =
    /\b(like|similar to|more of|reminds? me of|if i (liked|loved|enjoyed)|i (loved|liked|enjoyed|adored)|fans? of|after reading|just finished|finished reading|done reading|book hangover|hangover from|nothing else hits)\b/.test(
      lower
    );
  const seedIds = isSeedPhrase ? titles : [];
  const lookupIds = isSeedPhrase ? [] : titles;

  const hasRecommendCue = RECOMMEND_VERBS.test(lower);
  const hasBookCue = BOOK_WORDS.test(lower);
  const startsGeneral = GENERAL_STARTS.test(lower);
  const wantsMore = DISCOVERY_FOLLOWUP.test(lower);

  // --- structured constraints -------------------------------------------------
  const filters: ParsedQuery['filters'] = {};
  const collections: CollectionName[] = [];
  const excluded: CollectionName[] = [];

  // detect negated genres: "no poetry", "not horror", "without romance", "don't give me verse or plays"
  let genreScan = lower;
  const negRe =
    /\b(no|not|without|except|besides|avoid|skip|don't give me|do not give me|don't want|do not want|don't recommend|never)\s+(?:any\s+)?([a-z-]+(?:\s+(?:or|and)\s+[a-z-]+|\s+[a-z-]+){0,3})/g;
  for (const m of lower.matchAll(negRe)) {
    for (const [re, col] of GENRE_PATTERNS) {
      if (re.test(m[2])) {
        excluded.push(col);
        genreScan = genreScan.replace(m[0], ' ');
      }
    }
  }
  for (const [re, col] of GENRE_PATTERNS) {
    if (re.test(genreScan) && !excluded.includes(col)) collections.push(col);
  }
  if (collections.length) filters.collections = uniq(collections);
  if (excluded.length) filters.excludeCollections = uniq(excluded);

  if (/\bnon-?fiction\b|\bfactual\b|\btrue (stories|story)\b|\bnot (a )?(novel|fiction)\b/.test(lower)) filters.fiction = false;
  else if (/\bfiction\b|\bnovels?\b/.test(lower) && !/\bblurs? the line\b/.test(lower)) filters.fiction = true;

  let commitment: ParsedQuery['commitment'];
  const hours = lower.match(/\b(?:under|less than|within|below|no more than|max(?:imum)?(?: of)?)\s+(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?)\b/);
  if (hours) {
    const n = Number(hours[1]);
    filters.maxMinutes = /^h/.test(hours[2]) ? n * 60 : n;
    if (filters.maxMinutes <= 240) commitment = 'quick';
  } else if (/\b(short|quick|quickly|brief|fast read|weekend|bite[- ]sized|slim|one sitting)\b/.test(lower)) {
    filters.maxMinutes = 240;
    commitment = 'quick';
  } else if (/\b(massive|world to sink into|8\+ ?hrs|8\+ ?hours|long|epic|doorstop\w*|sprawling|saga)\b/.test(lower) && !/\bepic poem\b/.test(lower)) {
    filters.minMinutes = 480;
    commitment = 'epic';
  } else if (/\b(standard novel|medium length|4[-–]8 ?hrs)\b/.test(lower)) {
    commitment = 'medium';
  }
  const shorter = /\bshorter\b/.test(lower);

  let pacing: BookPacing | undefined;
  if (/\b(fast[- ]paced|page[- ]turner|gripping|propulsive|quick[- ]moving|can'?t put down)\b/.test(lower)) pacing = 'Fast-paced';
  else if (/\b(slow|contemplative|meditative|reflective|calm|unhurried|slow[- ]burn)\b/.test(lower)) pacing = 'Contemplative';
  if (pacing) filters.pacing = pacing;

  if (/\b(ancient|antiquity|classical (greek|roman))\b/.test(lower)) filters.era = 'Ancient';
  else if (/\bmedieval\b/.test(lower)) filters.era = 'Medieval';
  else if (/\b(victorian|19th[- ]century|nineteenth[- ]century)\b/.test(lower)) filters.era = '19th Century';
  else if (/\b(20th[- ]century|twentieth[- ]century)\b/.test(lower)) filters.era = '20th Century';

  // --- mood terms ------------------------------------------------------------
  const moodTerms = uniq(
    MOOD_TERMS.filter((m) => new RegExp(`\\b${m}\\b`).test(lower)).flatMap((m) => [m, ...(MOOD_SYNONYMS[m] ?? [])])
  );

  const externalRequested =
    /\b(modern|contemporary|recent|newer|bestsell\w*|outside (of )?(the |your )?(library|collection|catalog|catalogue|stacks)|external|not in (the |your )?(library|collection|catalog|catalogue|stacks)|beyond (the |your )?(library|collection|stacks)|elsewhere|somewhere else|other sources?|newer books?|published (in|after) (19[6-9]\d|20\d\d))\b/.test(
      lower
    );

  const surprise = /\b(surprise me|anything|wildcard|random|something different)\b/.test(lower);
  const differentGenre = /\b(different genre|another genre|something else|change it up|switch genres?)\b/.test(lower);
  const tellMeMore = /\b(tell me more|more about|why (that|this|those|these|did you)|first pick|second pick|that one)\b/.test(lower);

  // --- negative constraints (hate_vec + negative tags) -------------------------
  const negativeParts: string[] = [];
  const negativeTerms: string[] = [];
  const negPhraseRe = /\b(?:no|not|hate|dislike|avoid|skip|without|turn[- ]?off:?)\s+([^.,;!?]{3,60})/g;
  for (const m of lower.matchAll(negPhraseRe)) {
    const phrase = m[1].trim();
    if (/^(turn[- ]?offs?|preference|anything|specific anchor)/.test(phrase)) continue;
    negativeParts.push(phrase);
    for (const w of phrase.split(/[^a-z0-9-]+/).filter((x) => x.length > 2)) {
      negativeTerms.push(w);
    }
  }
  const negativeText = uniq(negativeParts).join(' ');

  // --- movie / game / external media anchors ----------------------------------
  const MEDIA_ANCHORS: Array<[RegExp, string]> = [
    [/\bblade runner\b/, 'dystopian sci-fi noir artificial intelligence identity bleak philosophical'],
    [/\binception\b/, 'mind-bending psychological labyrinth dreams obsession suspense'],
    [/\binterstellar\b/, 'cosmic space exploration time relativity survival emotional'],
    [/\bdark souls\b|\belden ring\b/, 'dark fantasy mythic monsters heroic tragic gothic atmospheric'],
    [/\bthe witcher\b/, 'dark fantasy monsters destiny sword adventure folklore'],
    [/\bdisco elysium\b/, 'philosophical detective mystery bleak gritty psychological'],
    [/\bknives out\b/, 'clever whodunit detective country house mystery witty'],
    [/\bthe last of us\b/, 'post-apocalyptic survival dark emotional humanity'],
    [/\bmad max\b/, 'apocalyptic survival fast-paced action desert'],
    [/\bsherlock\b/, 'victorian detective deduction clever mystery london'],
  ];
  const mediaBoosts = MEDIA_ANCHORS.filter(([re]) => re.test(lower)).map(([, desc]) => desc);
  const anchorText = mediaBoosts.join(' ');

  // --- intent -----------------------------------------------------------------
  const hasConstraint =
    collections.length > 0 || filters.fiction !== undefined || Boolean(pacing) || moodTerms.length > 0 ||
    Boolean(filters.maxMinutes) || Boolean(filters.minMinutes) || Boolean(filters.era) || seedIds.length > 0 ||
    lookupIds.length > 0 || authorIds.length > 0 || Boolean(anchorText) || Boolean(negativeText) || Boolean(commitment);

  let intent: ParsedQuery['intent'] = 'general';
  if (hasRecommendCue || (hasBookCue && hasConstraint) || (ctx.inDiscovery && (wantsMore || hasConstraint))) {
    intent = 'recommend';
  } else if (!startsGeneral && hasConstraint && lower.split(/\s+/).length <= 8) {
    // short taste statements such as "dark atmospheric mystery"
    intent = 'recommend';
  }
  // A question that merely names a book/author but asks for facts goes to the general assistant.
  if (
    startsGeneral && !hasRecommendCue && !wantsMore &&
    !/\b(recommend|suggest|similar|like|should i read|good (book|read))\b/.test(lower)
  ) {
    intent = 'general';
  }
  if (ctx.inDiscovery && (wantsMore || hasConstraint || (!startsGeneral && lower.split(/\s+/).length <= 12) || /\b(skip|no preference|open to anything|blurs? the line|standard novel|no turn[- ]?offs?)\b/.test(lower))) {
    intent = 'recommend';
  }

  // Free text sent to retrievers: strip negative clauses so they don't pollute positive search.
  let positiveRaw = raw;
  for (const p of negativeParts) {
    positiveRaw = positiveRaw.replace(new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), ' ');
  }
  const freeText = [positiveRaw, ...moodTerms, anchorText].filter(Boolean).join(' ');

  const signalCount =
    (collections.length || filters.fiction !== undefined ? 1 : 0) +
    (pacing ? 1 : 0) +
    (moodTerms.length ? 1 : 0) +
    (seedIds.length || lookupIds.length || authorIds.length || anchorText ? 1 : 0) +
    (filters.maxMinutes || filters.minMinutes || filters.era || commitment ? 1 : 0);

  return {
    intent,
    filters,
    freeText,
    anchorText,
    negativeText,
    negativeTerms: uniq(negativeTerms),
    commitment,
    moodTerms,
    authorIds,
    seedIds,
    lookupIds,
    externalRequested,
    surprise,
    differentGenre,
    tellMeMore,
    shorter,
    signalCount,
  };
}

/** Merge a follow-up parse into an accumulated discovery state (later turns win). */
export function mergeParsed(prev: ParsedQuery, next: ParsedQuery): ParsedQuery {
  const filters = { ...prev.filters, ...next.filters };
  if (prev.filters.collections && next.filters.collections) filters.collections = next.filters.collections;
  if (prev.filters.excludeCollections || next.filters.excludeCollections) {
    filters.excludeCollections = uniq([...(prev.filters.excludeCollections ?? []), ...(next.filters.excludeCollections ?? [])]);
  }
  const moodTerms = uniq([...prev.moodTerms, ...next.moodTerms]);
  const negativeTerms = uniq([...prev.negativeTerms, ...next.negativeTerms]);
  const negativeText = [prev.negativeText, next.negativeText].filter(Boolean).join(' ').trim();
  const anchorText = [prev.anchorText, next.anchorText].filter(Boolean).join(' ').trim();
  const commitment = next.commitment ?? prev.commitment;
  const mergedSignal =
    (filters.collections?.length || filters.fiction !== undefined ? 1 : 0) +
    (filters.pacing ? 1 : 0) +
    (moodTerms.length ? 1 : 0) +
    (uniq([...prev.seedIds, ...next.seedIds, ...prev.lookupIds, ...next.lookupIds, ...prev.authorIds, ...next.authorIds]).length || anchorText ? 1 : 0) +
    (filters.maxMinutes || filters.minMinutes || filters.era || commitment ? 1 : 0);
  return {
    ...next,
    filters,
    freeText: `${prev.freeText} ${next.freeText}`.trim(),
    anchorText,
    negativeText,
    negativeTerms,
    commitment,
    moodTerms,
    authorIds: uniq([...prev.authorIds, ...next.authorIds]),
    seedIds: uniq([...prev.seedIds, ...next.seedIds]),
    lookupIds: uniq([...prev.lookupIds, ...next.lookupIds]),
    externalRequested: prev.externalRequested || next.externalRequested,
    surprise: next.surprise,
    signalCount: mergedSignal,
  };
}
