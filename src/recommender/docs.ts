import { LIBRARY_CATALOG } from '../data/catalog';
import { EXTERNAL_BOOK_KNOWLEDGE } from '../data/externalKnowledge';
import type { Doc } from './types';

export const LOCAL_DOCS: Doc[] = LIBRARY_CATALOG.map((b) => ({
  id: b.id,
  title: b.title,
  author: b.author,
  year: b.year,
  collection: b.collection,
  fiction: b.fiction,
  pacing: b.pacing,
  era: b.era,
  subjects: b.subjects,
  moods: b.moods,
  themes: b.themes,
  similarTo: b.similarTo ?? [],
  synopsis: `${b.synopsis} ${b.curatorNote}`,
  minutes: b.readingMinutes,
  readabilityGrade: b.readabilityGrade,
  contentPreview: b.contentPreview,
  downloadCount: b.downloadCount,
  onlineRating: b.onlineRating,
  onlineRatingCount: b.onlineRatingCount,
  onlineReaderCount: b.onlineReaderCount,
  external: false,
  popularity: Math.min(1, Math.log1p(b.downloadCount + b.onlineReaderCount) / Math.log1p(250_000)),
}));

const localIds = new Set(LOCAL_DOCS.map((d) => d.id));

export const EXTERNAL_DOCS: Doc[] = EXTERNAL_BOOK_KNOWLEDGE.filter(
  (b) => !localIds.has(b.id)
).map((b) => ({
  id: b.id,
  title: b.title,
  author: b.author,
  year: b.year,
  collection: b.collection,
  fiction: b.fiction,
  pacing: b.pacing,
  subjects: b.subjects,
  moods: b.moods,
  themes: b.themes,
  similarTo: b.similarTo,
  synopsis: b.blurb,
  contentPreview: b.blurb,
  external: true,
  popularity: 0.4,
}));

export const ALL_DOCS: Doc[] = [...LOCAL_DOCS, ...EXTERNAL_DOCS];

export const DOC_BY_ID = new Map<string, Doc>(ALL_DOCS.map((d) => [d.id, d]));

/** Text used for embedding a book. */
export function docEmbeddingText(d: Doc): string {
  return [
    `${d.title} by ${d.author}.`,
    `${d.collection}.`,
    d.fiction ? 'Fiction.' : 'Non-fiction.',
    `Pacing: ${d.pacing}.`,
    `Subjects: ${d.subjects.join(', ')}.`,
    `Mood: ${d.moods.join(', ')}.`,
    `Themes: ${d.themes.join(', ')}.`,
    d.synopsis,
  ].join(' ');
}

/** Short vibe-focused text (tags only) so queries about mood/theme match without synopsis noise. */
export function docVibeText(d: Doc): string {
  return `${d.collection}. Mood: ${d.moods.join(', ')}. Themes: ${d.themes.join(', ')}. Subjects: ${d.subjects.join(', ')}.`;
}

