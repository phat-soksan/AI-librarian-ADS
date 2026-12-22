import { getBookById } from '../data/catalog';
import { DOC_BY_ID } from './docs';
import type { Candidate, Doc, ParsedQuery } from './types';

export interface Pick {
  id: string;
  title: string;
  author: string;
  year: number;
  collection: string;
  external: boolean;
  reason: string;
  contentPreview: string;
  downloadCount?: number;
  prob: number;
  minutes?: number;
  callNumber?: string;
}

const joinList = (xs: string[]) =>
  xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;

function duration(min?: number): string {
  if (!min) return '';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `about ${h}h${m ? ` ${m}m` : ''}` : `about ${m}m`;
}

/** Builds a reason string from the signals that actually drove the ranking. */
export function reasonFor(
  c: Candidate,
  parsed: ParsedQuery,
  opts: { seedDocs: Doc[]; becauseOf?: Doc; profileTags?: string[] }
): string {
  const d = c.doc;
  const s = c.signals;
  const parts: string[] = [];

  if (s.titleMatch > 0) parts.push('it is exactly the title you asked about');
  if (s.authorMatch > 0 && s.titleMatch === 0) parts.push(`it is by ${d.author}, the author you mentioned`);

  if (s.seedSimilarity > 0.35 && opts.seedDocs.length) {
    const seed = opts.seedDocs.reduce((best, sd) => {
      const shared = (x: Doc) => [...x.themes, ...x.moods, ...x.subjects].filter((t) => [...d.themes, ...d.moods, ...d.subjects].includes(t)).length;
      return shared(sd) >= shared(best) ? sd : best;
    }, opts.seedDocs[0]);
    const dThemes = new Set([...d.themes, ...d.subjects].map((x) => x.toLowerCase()));
    const dMoods = new Set(d.moods.map((x) => x.toLowerCase()));
    const sharedThemes = [...seed.themes, ...seed.subjects]
      .filter((t) => dThemes.has(t.toLowerCase()))
      .slice(0, 2);
    const sharedMoods = seed.moods
      .filter((m) => dMoods.has(m.toLowerCase()))
      .slice(0, 2);
    if (sharedThemes.length) {
      parts.push(`it shares themes of ${joinList(sharedThemes.map((t) => t.toLowerCase()))} with *${seed.title}*`);
    } else if (sharedMoods.length) {
      parts.push(`it shares a ${joinList(sharedMoods.map((t) => t.toLowerCase()))} tone with *${seed.title}*`);
    } else {
      parts.push(`its overall feel is close to *${seed.title}*`);
    }
  }

  if (s.moodMatch > 0) {
    const hay = [...d.moods, ...d.themes].map((m) => m.toLowerCase());
    const matched = parsed.moodTerms.filter((m) => hay.some((h) => h.includes(m))).slice(0, 3);
    if (matched.length) parts.push(`it delivers the ${joinList(matched)} mood you asked for`);
  }
  if (s.pacingMatch > 0) {
    const alreadySaidAsked = parts.some((pt) => /you asked for/i.test(pt));
    const alreadySaidPacing = parts.some((pt) => pt.toLowerCase().includes(d.pacing.toLowerCase()));
    if (!alreadySaidPacing) {
      const pacePhrase = d.pacing === 'Fast-paced' ? 'a fast pace' : `${d.pacing.toLowerCase()} pacing`;
      parts.push(alreadySaidAsked ? `it has ${pacePhrase}` : `it has ${pacePhrase}`);
    }
  }
  if (s.shortness > 0.3 && d.minutes) parts.push('it is a quick read');
  if (parsed.filters.collections?.includes(d.collection) && parts.length < 2) {
    parts.push(`it is a standout in ${d.collection}`);
  }

  if (opts.becauseOf && (s.tasteDense > 0.35 || s.tasteTags > 0.25)) {
    parts.push(`it echoes *${opts.becauseOf.title}*, which you spent time with`);
  } else if (opts.profileTags?.length && (s.tasteDense > 0.35 || s.tasteTags > 0.25)) {
    parts.push(`it fits your taste for ${joinList(opts.profileTags.slice(0, 2).map((t) => t.toLowerCase()))}`);
  }
  if (s.cf > 0.02) parts.push('readers with similar histories tended to finish it');

  if (parts.length === 0) {
    const mood = d.moods[0]?.toLowerCase();
    const theme = d.themes[0]?.toLowerCase();
    parts.push(
      mood && theme
        ? `it is known for its ${mood} tone and themes of ${theme}`
        : `it is a well-regarded pick in ${d.collection}`
    );
  }
  const text = joinList(parts.slice(0, 3));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const BOILERPLATE_PREVIEW_RE =
  /^(note from the original file|there are several editions of this ebook|e-?text prepared|produced by|transcribed from|copyright,\s*\d{4}|a preface to the|for offering this new edition|my second reason is to pay|to the public, for the indulgent ear|the forethought|a millennium fulcrum edition|written:\s*\d{4}|_?to .* in acknowledgment|volume (one|two|three)\s+chapter|letter 1\s+letter 2|economy where i lived|volume iii contains the index|dostoevsky was the son of a doctor|in 140 marcus was raised)|project gutenberg|pgdp\.net|electronic book is being released|html version|contains the index|links to the\b|\bI\.\s+.*\bII\.\s+|\bI\s+Introduction\s+II\b/i;

export function toPick(c: Candidate, reason: string): Pick {
  const local = c.doc.external ? undefined : getBookById(c.doc.id);
  const rawPreview = c.doc.contentPreview ?? '';
  const contentPreview =
    rawPreview && !BOILERPLATE_PREVIEW_RE.test(rawPreview) ? rawPreview : c.doc.synopsis;
  return {
    id: c.doc.id,
    title: c.doc.title,
    author: c.doc.author,
    year: c.doc.year,
    collection: c.doc.collection,
    external: c.doc.external,
    reason,
    contentPreview,
    downloadCount: c.doc.downloadCount,
    prob: c.prob,
    minutes: c.doc.minutes,
    callNumber: local?.callNumber,
  };
}

function formatYear(y: number) {
  return y < 0 ? `${Math.abs(y)} BC` : String(y);
}

function pickLine(p: Pick): string {
  const meta = p.external
    ? `${p.author}, ${formatYear(p.year)}`
    : `${p.author}, ${formatYear(p.year)} · Call No. ${p.callNumber}${p.minutes ? ` · ${duration(p.minutes)} read` : ''}`;
  const preview = p.contentPreview ? ` *Preview: "${p.contentPreview}"*` : '';
  return `- **${p.title}** (${meta}): ${p.reason}.${preview}`;
}

export interface ReplyParts {
  local: Pick[];
  external: Pick[];
  relaxed: string[];
  externalPrimary: boolean;
  weakLocal: boolean;
  returning: boolean;
  parsed: ParsedQuery;
}

export function composeRecommendationReply(r: ReplyParts): string {
  const out: string[] = [];
  if (r.local.length && !r.externalPrimary) {
    out.push(
      r.returning
        ? 'Welcome back — drawing on what you have been reading, here is what I would pull from our shelves for you:'
        : 'Thank you — that gives me a clear sense of your taste. From the Athenaeum stacks, I would suggest:'
    );
    out.push(r.local.map(pickLine).join('\n'));
    if (r.relaxed.length) {
      out.push(`I loosened one request to find enough matches (${r.relaxed.join('; ')}).`);
    }
  } else if (!r.externalPrimary && r.weakLocal) {
    out.push('I searched the stacks carefully, but nothing we hold is a close match for that taste.');
  }

  if (r.external.length) {
    out.push(
      r.externalPrimary
        ? 'You asked for something beyond our shelves, so here are titles from outside the library (these are **not** held in the Athenaeum and cannot be read here):'
        : r.local.length
          ? 'If you would like to go beyond our shelves, these external titles fit the same taste (not held in the Athenaeum):'
          : 'These titles from outside the library fit that taste (not held in the Athenaeum, so you would need to find a copy elsewhere):'
    );
    out.push(r.external.map(pickLine).join('\n'));
  }
  if (!r.local.length && !r.external.length) {
    out.push('I could not find a match for that combination. Let me know which constraint to relax — length, genre, or mood — and I will look again.');
  }
  return out.join('\n\n');
}

export function followUpOptions(r: { hasExternal: boolean; hasLocal: boolean }): string[] {
  const opts: string[] = [];
  if (r.hasLocal) opts.push('Tell me more about the first pick');
  opts.push('Something shorter', 'Something lighter', 'Try a different genre');
  if (!r.hasExternal) opts.push('Show me modern books outside the library');
  else opts.push('Surprise me');
  return opts.slice(0, 5);
}

export function detailReply(id: string): string | null {
  const doc = DOC_BY_ID.get(id);
  if (!doc) return null;
  const local = doc.external ? undefined : getBookById(id);
  const lines = [
    `**${doc.title}** by ${doc.author} (${formatYear(doc.year)}) — ${doc.collection}.`,
    doc.synopsis,
    `Tone: ${doc.moods.slice(0, 3).join(', ').toLowerCase()}. Themes: ${doc.themes.slice(0, 4).join(', ')}. Pacing: ${doc.pacing.toLowerCase()}.`,
  ];
  if (local) lines.push(`Call No. ${local.callNumber}, ${duration(local.readingMinutes)} read — you can open it in the Reading Room right now.`);
  else lines.push('This one lives outside our library, so you would need to find a copy elsewhere.');
  return lines.join('\n\n');
}

export const DISCOVERY_STEPS = [
  {
    key: 'broad',
    text: 'Welcome to the reference desk — I would love to find your next read. First: **fiction, non-fiction, or something that blurs the line**?',
    options: ['Fiction', 'Non-fiction', 'Blurs the line (essays, myth, philosophy)', 'Surprise me'],
  },
  {
    key: 'anchor',
    text: 'Got it. Now **name 1 or 2 books, movies, or games you loved recently** so I can anchor your taste.',
    options: [
      'Like The Great Gatsby or Pride and Prejudice',
      'Like Blade Runner or Interstellar',
      'Like Dark Souls or The Witcher',
      'Like Sherlock Holmes or Knives Out',
      'Skip — no specific anchor',
    ],
  },
  {
    key: 'vibe',
    text: 'What **mood and pacing** are you chasing right now? (e.g., fast-paced thriller, cozy escape, bleak & philosophical)',
    options: [
      'Fast-paced thriller',
      'Cozy & warm escape',
      'Bleak & philosophical',
      'Dark & atmospheric',
      'Epic & adventurous',
    ],
  },
  {
    key: 'negative',
    text: 'What is an **instant turn-off or trope you hate**? (I will filter those out.)',
    options: [
      'No slow, dense prose',
      'No heavy romance',
      'No grim or bleak endings',
      'No war or violence',
      'No turn-offs — open to anything',
    ],
  },
  {
    key: 'commitment',
    text: 'Last question: are you looking for a **quick weekend read** or a **massive world to sink into**?',
    options: [
      'Quick weekend read (under 4 hours)',
      'Standard novel (4–8 hours)',
      'Massive world to sink into (8+ hours)',
      'No preference',
    ],
  },
] as const;
