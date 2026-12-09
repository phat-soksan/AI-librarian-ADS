import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_FILE = path.resolve(__dirname, '..', '..', 'data', 'comments-cache.json');
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface PublicCommentSnippet {
  text: string;
  author: string;
  sentiment: 'positive' | 'negative';
}

export interface BookCommentsResult {
  bookId: string;
  positive: PublicCommentSnippet[];
  negative: PublicCommentSnippet[];
  source: string;
}

interface CacheStore {
  entries: Record<string, { fetchedAtMs: number; data: BookCommentsResult }>;
}

const POSITIVE_WORDS = [
  'masterpiece', 'brilliant', 'loved', 'love this', 'favorite', 'favourite', 'gripping',
  'incredible', 'wonderful', 'beautiful', 'genius', 'compelling', 'timeless', 'riveting',
  'recommend', 'fantastic', 'delightful', 'unforgettable', 'enjoyed', 'amazing', 'gem',
  'page-turner', 'readable', 'funny', 'witty', 'moving', 'powerful', 'classic',
];

const NEGATIVE_WORDS = [
  'slow', 'boring', 'tedious', 'overrated', 'slog', 'dated', 'disappointing', 'hate',
  'hated', "couldn't finish", 'could not finish', 'dnf', 'hard to get through', 'verbose',
  'pretentious', 'dry', 'confusing', 'flawed', 'dragged', 'drag', 'weak', 'struggled',
  'dense', 'unlikable', 'unlikeable', 'predictable', 'clunky', 'tedium',
];

function decodeHtml(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x2F;/g, '/')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateSnippet(text: string, maxLen = 190): string {
  if (text.length <= maxLen) return text;
  const cut = text.slice(0, maxLen - 1);
  const lastPeriod = cut.lastIndexOf('. ');
  if (lastPeriod > 90) return cut.slice(0, lastPeriod + 1);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 90 ? cut.slice(0, lastSpace) : cut).trim() + '…';
}

function scoreComment(text: string): { pos: number; neg: number } {
  const lower = text.toLowerCase();
  let pos = 0;
  let neg = 0;
  for (const w of POSITIVE_WORDS) if (lower.includes(w)) pos++;
  for (const w of NEGATIVE_WORDS) if (lower.includes(w)) neg++;
  return { pos, neg };
}

function loadCache(): CacheStore {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')) as CacheStore;
    }
  } catch {
    // ignore
  }
  return { entries: {} };
}

function saveCache(store: CacheStore) {
  try {
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(store, null, 2));
  } catch {
    // ignore
  }
}

export async function fetchPublicCommentsForBook(
  bookId: string,
  title: string,
  author: string
): Promise<BookCommentsResult> {
  const cache = loadCache();
  const cached = cache.entries[bookId];
  if (cached && Date.now() - cached.fetchedAtMs < CACHE_TTL_MS) {
    return cached.data;
  }

  const shortTitle = title.split(':')[0].trim();
  const lastName = author === 'Anonymous' ? '' : (author.split(' ').pop() ?? '');
  const query = `"${shortTitle}" ${lastName} book`.trim();

  const result: BookCommentsResult = {
    bookId,
    positive: [],
    negative: [],
    source: 'Hacker News Reader Discussions',
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=comment&hitsPerPage=18`,
      {
        signal: controller.signal,
        headers: { 'User-Agent': 'AthenaeumDigitalLibrary/1.0' },
      }
    );
    clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as {
        hits?: Array<{ comment_text?: string; author?: string }>;
      };

      const posScored: Array<{ snippet: PublicCommentSnippet; score: number }> = [];
      const negScored: Array<{ snippet: PublicCommentSnippet; score: number }> = [];

      for (const hit of data.hits ?? []) {
        if (!hit.comment_text) continue;
        const clean = decodeHtml(hit.comment_text);
        if (clean.length < 45 || clean.length > 2500) continue;
        if (!clean.toLowerCase().includes(shortTitle.toLowerCase().slice(0, 8))) continue;

        const { pos, neg } = scoreComment(clean);
        const text = truncateSnippet(clean);
        const handle = hit.author || 'reader';

        if (pos > neg && pos >= 1) {
          posScored.push({
            snippet: { text, author: handle, sentiment: 'positive' },
            score: pos - neg,
          });
        } else if (neg > pos && neg >= 1) {
          negScored.push({
            snippet: { text, author: handle, sentiment: 'negative' },
            score: neg - pos,
          });
        }
      }

      posScored.sort((a, b) => b.score - a.score);
      negScored.sort((a, b) => b.score - a.score);
      result.positive = posScored.slice(0, 2).map((x) => x.snippet);
      result.negative = negScored.slice(0, 2).map((x) => x.snippet);
    }
  } catch {
    // Network timeout or offline fallback
  }

  cache.entries[bookId] = { fetchedAtMs: Date.now(), data: result };
  saveCache(cache);
  return result;
}
