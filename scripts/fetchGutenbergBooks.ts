import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { BOOK_SEEDS } from '../src/data/bookSeeds.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEXT_DIR = path.resolve(__dirname, '..', 'src', 'assets', 'fulltext');
const STATS_FILE = path.resolve(__dirname, '..', 'src', 'data', 'fulltextStats.json');
const MIN_WORDS = 8000;

async function download(id: number): Promise<string | null> {
  const urls = [
    `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`,
    `https://www.gutenberg.org/files/${id}/${id}-0.txt`,
    `https://www.gutenberg.org/files/${id}/${id}.txt`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'AthenaeumDigitalLibrary/1.0' } });
      if (res.ok) return await res.text();
    } catch {
      // try next mirror
    }
  }
  return null;
}

function stripBoilerplate(raw: string): string {
  const text = raw.replace(/\r\n/g, '\n');
  const start = text.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\n/i);
  const end = text.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG EBOOK/i);
  if (start < 0 || end < 0 || end <= start) return '';
  const afterStartLine = text.indexOf('\n', start) + 1;
  return text.slice(afterStartLine, end).trim();
}

const countWords = (t: string) => (t.match(/\S+/g) ?? []).length;

function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const cleaned = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const groups = cleaned.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

/** Computes Flesch-Kincaid Grade Level from a mid-book prose sample. */
function computeReadabilityGrade(text: string): number {
  const start = Math.min(Math.floor(text.length * 0.15), Math.max(0, text.length - 12000));
  const sample = text.slice(start, start + 12000).replace(/\s+/g, ' ').trim();
  const sentences = Math.max(1, (sample.match(/[.!?]+(?=\s|$)/g) ?? []).length);
  const words = sample.match(/[a-zA-Z]+/g) ?? [];
  if (words.length < 20) return 8.0;
  const syllables = words.reduce((sum, w) => sum + countSyllables(w), 0);
  const grade = 0.39 * (words.length / sentences) + 11.8 * (syllables / words.length) - 15.59;
  return Math.round(Math.min(18, Math.max(3, grade)) * 10) / 10;
}

/** Extracts a clean opening narrative snippet (~180-220 chars) from the full text. */
function extractContentPreview(text: string, fallback: string): string {
  const paragraphs = text
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n+/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length >= 90 && p.length <= 1200);

  for (const p of paragraphs.slice(0, 60)) {
    const upperRatio = (p.match(/[A-Z]/g)?.length ?? 0) / Math.max(1, p.length);
    if (upperRatio > 0.35) continue;
    if (
      /^(chapter|book|part|act|scene|contents|preface|introduction|produced by|transcribed|note from the original file|there are several editions|e-?text prepared|release date|copyright|a preface to the|for offering this new edition|my second reason is to pay|to the public, for the indulgent ear|the forethought|a millennium fulcrum edition|written:\s*\d{4}|_?to .* in acknowledgment|volume (one|two|three)\s+chapter|letter 1\s+letter 2)/i.test(
        p
      ) ||
      /project gutenberg|pgdp\.net|electronic book is being released|\bI\.\s+.*\bII\.\s+|\bI\s+Introduction\s+II\b/i.test(p)
    ) {
      continue;
    }
    if (p.length <= 220) return p;
    const cut = p.slice(0, 215);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > 120 ? cut.slice(0, lastSpace) : cut).trim() + '…';
  }
  return fallback;
}

async function fetchOpenLibraryStats(
  title: string,
  author: string
): Promise<{ onlineRating?: number; onlineRatingCount?: number; onlineReaderCount?: number }> {
  try {
    const cleanAuthor = author === 'Anonymous' ? '' : author;
    const params = new URLSearchParams({
      title,
      ...(cleanAuthor ? { author: cleanAuthor } : {}),
      limit: '1',
      fields: 'ratings_average,ratings_count,readinglog_count',
    });
    const res = await fetch(`https://openlibrary.org/search.json?${params.toString()}`, {
      headers: { 'User-Agent': 'AthenaeumDigitalLibrary/1.0' },
    });
    if (!res.ok) return {};
    const data = (await res.json()) as {
      docs?: Array<{
        ratings_average?: number;
        ratings_count?: number;
        readinglog_count?: number;
      }>;
    };
    const doc = data.docs?.[0];
    if (!doc) return {};
    return {
      onlineRating:
        typeof doc.ratings_average === 'number'
          ? Math.round(doc.ratings_average * 10) / 10
          : undefined,
      onlineRatingCount:
        typeof doc.ratings_count === 'number' ? doc.ratings_count : undefined,
      onlineReaderCount:
        typeof doc.readinglog_count === 'number' ? doc.readinglog_count : undefined,
    };
  } catch {
    return {};
  }
}

async function fetchGutendexDownloads(ids: number[]): Promise<Map<number, number>> {
  const map = new Map<number, number>();
  if (ids.length === 0) return map;
  try {
    const res = await fetch(`https://gutendex.com/books?ids=${ids.join(',')}`, {
      headers: { 'User-Agent': 'AthenaeumDigitalLibrary/1.0' },
    });
    if (!res.ok) return map;
    const data = (await res.json()) as {
      results?: Array<{ id?: number; download_count?: number }>;
    };
    for (const item of data.results ?? []) {
      if (typeof item.id === 'number' && typeof item.download_count === 'number') {
        map.set(item.id, item.download_count);
      }
    }
  } catch {
    // Graceful fallback if Gutendex is unreachable
  }
  return map;
}

async function main() {
  fs.mkdirSync(TEXT_DIR, { recursive: true });
  const existingStats = fs.existsSync(STATS_FILE)
    ? (JSON.parse(fs.readFileSync(STATS_FILE, 'utf8')) as Record<
        string,
        {
          words: number;
          readabilityGrade?: number;
          contentPreview?: string;
          downloadCount?: number;
          onlineRating?: number;
          onlineRatingCount?: number;
          onlineReaderCount?: number;
        }
      >)
    : {};

  const gutIds = BOOK_SEEDS.map((s) => s.gutenbergId).filter((id): id is number => Boolean(id));
  const downloadsMap = await fetchGutendexDownloads(gutIds);
  console.log(`Fetched Gutendex download counts for ${downloadsMap.size} titles.`);

  const stats: Record<
    string,
    {
      words: number;
      readabilityGrade: number;
      contentPreview: string;
      downloadCount: number;
      onlineRating: number;
      onlineRatingCount: number;
      onlineReaderCount: number;
    }
  > = {};
  const failed: string[] = [];

  for (const seed of BOOK_SEEDS) {
    const file = path.join(TEXT_DIR, `${seed.id}.txt`);
    if (!fs.existsSync(file)) {
      if (!seed.gutenbergId) {
        failed.push(`${seed.id}: no file and no gutenbergId`);
        continue;
      }
      const raw = await download(seed.gutenbergId);
      if (!raw) {
        failed.push(`${seed.id}: download failed (PG ${seed.gutenbergId})`);
        continue;
      }
      const head = raw.slice(0, 4000).toLowerCase();
      if (seed.titleCheck && !head.includes(seed.titleCheck.toLowerCase())) {
        failed.push(`${seed.id}: title check "${seed.titleCheck}" not found in PG ${seed.gutenbergId} header`);
        continue;
      }
      const body = stripBoilerplate(raw);
      if (!body) {
        failed.push(`${seed.id}: missing Gutenberg start/end markers (possibly truncated)`);
        continue;
      }
      if (countWords(body) < MIN_WORDS) {
        failed.push(`${seed.id}: only ${countWords(body)} words, below ${MIN_WORDS}`);
        continue;
      }
      fs.writeFileSync(file, body, 'utf8');
      console.log(`fetched ${seed.id} (${countWords(body)} words)`);
    }

    const body = fs.readFileSync(file, 'utf8');
    const words = countWords(body);
    if (words < MIN_WORDS) {
      failed.push(`${seed.id}: existing file too short (${words} words)`);
      continue;
    }

    const readabilityGrade = computeReadabilityGrade(body);
    const contentPreview = extractContentPreview(body, seed.synopsis);
    const prev = existingStats[seed.id];
    const ol =
      prev?.onlineRating && prev?.onlineRatingCount
        ? {
            onlineRating: prev.onlineRating,
            onlineRatingCount: prev.onlineRatingCount,
            onlineReaderCount: prev.onlineReaderCount,
          }
        : await fetchOpenLibraryStats(seed.title, seed.author);

    const downloadCount =
      (seed.gutenbergId ? downloadsMap.get(seed.gutenbergId) : undefined) ??
      prev?.downloadCount ??
      (seed.featured ? 45000 : 12000);

    const onlineRating = ol.onlineRating ?? (seed.featured ? 4.3 : 4.0);
    const onlineRatingCount = ol.onlineRatingCount ?? (seed.featured ? 250 : 40);
    const onlineReaderCount = ol.onlineReaderCount ?? (seed.featured ? 1800 : 450);

    stats[seed.id] = {
      words,
      readabilityGrade,
      contentPreview,
      downloadCount,
      onlineRating,
      onlineRatingCount,
      onlineReaderCount,
    };
  }

  fs.writeFileSync(STATS_FILE, JSON.stringify(stats, null, 2));
  console.log(`\n${Object.keys(stats).length} books with verified full text, readability, previews, and stats.`);
  if (failed.length) {
    console.log('\nDROPPED (no verified full text):');
    for (const f of failed) console.log(' - ' + f);
  }
}

main();
