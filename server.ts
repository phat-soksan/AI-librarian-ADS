import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, type Content } from '@google/genai';
import { LIBRARY_CATALOG, getBookById } from './src/data/catalog.ts';
import { searchExternalBooks } from './src/lib/externalBookSearch.ts';
import { fetchPublicCommentsForBook } from './src/lib/publicComments.ts';
import {
  SESSION_COOKIE,
  appendToThread,
  authenticate,
  getAllEvents,
  getBookStats,
  getPatron,
  getPatronEvents,
  getThread,
  listThreads,
  logEvent,
  logImpression,
  parseCookies,
  publicProfile,
  rateBook,
  recordReading,
  registerPatron,
  removeShelf,
  savePrefs,
  signSession,
  upsertShelf,
  verifySession,
  type PatronRecord,
  type ShelfStatus,
} from './src/lib/patronStore.ts';
import { forYou, initEngine, recommend } from './src/recommender/engine.ts';
import { maybeRewriteWithRag } from './src/recommender/ragExplain.ts';
import type { Interaction } from './src/recommender/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FULLTEXT_DIR = path.resolve(__dirname, 'src', 'assets', 'fulltext');

// Fail fast if any catalog book is missing its verified full-text file
function assertCatalogFullText() {
  for (const book of LIBRARY_CATALOG) {
    const filePath = path.join(FULLTEXT_DIR, `${book.id}.txt`);
    if (!book.hasFullText || !fs.existsSync(filePath) || fs.statSync(filePath).size === 0) {
      throw new Error(`Catalog integrity error: "${book.id}" is missing full text at ${filePath}`);
    }
  }
}

assertCatalogFullText();
initEngine();

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT) || 3000;

interface ClientMessage {
  role: 'user' | 'librarian';
  content: string;
  source?: string;
}

function getSessionPatron(req: express.Request): PatronRecord | null {
  const cookies = parseCookies(req.headers.cookie);
  const patronId = verifySession(cookies[SESSION_COOKIE]);
  return getPatron(patronId);
}

function setSessionCookie(res: express.Response, patronId: string) {
  const value = encodeURIComponent(signSession(patronId));
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`
  );
}

function clearSessionCookie(res: express.Response) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
}

function derivePatronEvents(patron: PatronRecord): Interaction[] {
  const logged = getPatronEvents(patron.id);
  const seen = new Set(logged.map((e) => `${e.bookId}:${e.type}`));
  const derived: Interaction[] = [...logged];

  for (const entry of Object.values(patron.shelf)) {
    const t = entry.status === 'finished' ? 'finish' : entry.status === 'borrowed' ? 'borrow' : 'save';
    if (!seen.has(`${entry.bookId}:${t}`)) {
      derived.push({ patronId: patron.id, bookId: entry.bookId, type: t, ts: entry.updatedAtMs });
    }
  }
  for (const hist of Object.values(patron.history)) {
    const t = hist.finished ? 'finish' : 'progress';
    if (!seen.has(`${hist.bookId}:${t}`)) {
      derived.push({
        patronId: patron.id,
        bookId: hist.bookId,
        type: t,
        progress: hist.progressPercent / 100,
        ts: hist.lastReadAtMs,
      });
    }
  }
  for (const [bookId, rating] of Object.entries(patron.ratings ?? {})) {
    if (!seen.has(`${bookId}:rate`)) {
      derived.push({
        patronId: patron.id,
        bookId,
        type: 'rate',
        rating,
        ts: Date.now(),
      });
    }
  }
  return derived;
}

// ---------- Auth & Patron Account (Cookie-based) ----------

app.get('/api/auth/me', (req, res) => {
  const patron = getSessionPatron(req);
  if (!patron) {
    res.json({ patron: null });
    return;
  }
  res.json({ patron: publicProfile(patron), threads: listThreads(patron) });
});

app.post('/api/auth/register', (req, res) => {
  const { username, password, displayName } = (req.body ?? {}) as {
    username?: string;
    password?: string;
    displayName?: string;
  };
  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }
  const result = registerPatron(username, password, displayName);
  if ('error' in result) {
    res.status(400).json({ error: result.error });
    return;
  }
  setSessionCookie(res, result.id);
  res.status(201).json({ patron: publicProfile(result), threads: [] });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = (req.body ?? {}) as {
    username?: string;
    password?: string;
  };
  if (typeof username !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Username and password are required.' });
    return;
  }
  const patron = authenticate(username, password);
  if (!patron) {
    res.status(401).json({ error: 'Invalid username or password.' });
    return;
  }
  setSessionCookie(res, patron.id);
  res.json({ patron: publicProfile(patron), threads: listThreads(patron) });
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

// ---------- Patron Shelf, Reading History & Preferences ----------

app.put('/api/user/shelf', (req, res) => {
  const patron = getSessionPatron(req);
  if (!patron) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }
  const { bookId, status, note, progressPercent, dueDate } = (req.body ?? {}) as {
    bookId?: string;
    status?: ShelfStatus;
    note?: string;
    progressPercent?: number;
    dueDate?: string;
  };
  if (!bookId || !getBookById(bookId)) {
    res.status(400).json({ error: 'Valid bookId is required.' });
    return;
  }
  const entry = upsertShelf(patron, bookId, { status, note, progressPercent, dueDate });
  if (status) {
    const eventType = status === 'finished' ? 'finish' : status === 'borrowed' ? 'borrow' : 'save';
    logEvent({ patronId: patron.id, bookId, type: eventType, ts: Date.now() });
  }
  res.json({ entry });
});

app.delete('/api/user/shelf/:bookId', (req, res) => {
  const patron = getSessionPatron(req);
  if (!patron) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }
  removeShelf(patron, req.params.bookId);
  res.json({ ok: true });
});

app.post('/api/user/history', (req, res) => {
  const patron = getSessionPatron(req);
  if (!patron) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }
  const { bookId, page, totalPages } = (req.body ?? {}) as {
    bookId?: string;
    page?: number;
    totalPages?: number;
  };
  if (!bookId || !getBookById(bookId) || typeof page !== 'number' || typeof totalPages !== 'number') {
    res.status(400).json({ error: 'Valid bookId, page, and totalPages are required.' });
    return;
  }
  const record = recordReading(patron, bookId, page, totalPages);
  const pct = totalPages > 0 ? page / totalPages : 0;
  logEvent({
    patronId: patron.id,
    bookId,
    type: record.finished ? 'finish' : 'progress',
    progress: pct,
    ts: Date.now(),
  });
  res.json({ record });
});

app.post('/api/user/rating', (req, res) => {
  const patron = getSessionPatron(req);
  if (!patron) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }
  const { bookId, rating } = (req.body ?? {}) as { bookId?: string; rating?: number };
  if (!bookId || !getBookById(bookId) || typeof rating !== 'number' || rating < 1 || rating > 5) {
    res.status(400).json({ error: 'Valid bookId and rating (1-5) are required.' });
    return;
  }
  const ratings = rateBook(patron, bookId, rating);
  logEvent({ patronId: patron.id, bookId, type: 'rate', rating: Math.round(rating), ts: Date.now() });
  res.json({ ratings });
});

app.get('/api/books/stats', (_req, res) => {
  res.json(getBookStats());
});

app.post('/api/books/comments', async (req, res) => {
  const { bookIds } = (req.body ?? {}) as { bookIds?: string[] };
  if (!Array.isArray(bookIds) || bookIds.length === 0) {
    res.status(400).json({ error: 'bookIds array is required.' });
    return;
  }
  const validBooks = bookIds
    .slice(0, 5)
    .map((id) => getBookById(id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  const results = await Promise.all(
    validBooks.map((b) => fetchPublicCommentsForBook(b.id, b.title, b.author))
  );
  const commentsByBook: Record<string, (typeof results)[number]> = {};
  for (const r of results) commentsByBook[r.bookId] = r;
  res.json({ commentsByBook });
});

app.put('/api/user/preferences', (req, res) => {
  const patron = getSessionPatron(req);
  if (!patron) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }
  const prefs = savePrefs(patron, req.body ?? {});
  res.json({ prefs });
});

app.get('/api/user/threads', (req, res) => {
  const patron = getSessionPatron(req);
  if (!patron) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }
  res.json({ threads: listThreads(patron) });
});

app.get('/api/user/threads/:threadId', (req, res) => {
  const patron = getSessionPatron(req);
  if (!patron) {
    res.status(401).json({ error: 'Sign in required.' });
    return;
  }
  const thread = getThread(patron, req.params.threadId);
  if (!thread) {
    res.status(404).json({ error: 'Thread not found.' });
    return;
  }
  res.json({ thread });
});

// ---------- Spotify-Style "For You" Recommendations ----------

app.get('/api/recommendations/for-you', async (req, res) => {
  const patron = getSessionPatron(req);
  let patronEvents: Interaction[] = [];

  if (patron) {
    patronEvents = derivePatronEvents(patron);
  } else if (typeof req.query.bookIds === 'string' && req.query.bookIds.trim()) {
    const ids = req.query.bookIds
      .split(',')
      .map((s) => s.trim())
      .filter((id) => Boolean(getBookById(id)))
      .slice(0, 12);
    patronEvents = ids.map((bookId, i) => ({
      patronId: 'guest',
      bookId,
      type: 'save',
      ts: Date.now() - i * 60_000,
    }));
  }

  if (patronEvents.length === 0) {
    res.json({ shelves: [] });
    return;
  }

  try {
    const shelves = await forYou(patronEvents, getAllEvents(), 4);
    res.json({ shelves });
  } catch (err) {
    console.error('For-You error:', err);
    res.status(500).json({ error: 'Unable to compute personalized shelves.' });
  }
});

// ---------- Catalog & Full-Text Endpoints ----------

app.get('/api/catalog', (_req, res) => {
  res.json({ books: LIBRARY_CATALOG });
});

app.get('/api/books/:id/fulltext', (req, res) => {
  const bookId = req.params.id;
  if (!/^[a-z0-9-]+$/.test(bookId)) {
    res.status(400).json({ error: 'Invalid book ID.' });
    return;
  }
  const filePath = path.join(FULLTEXT_DIR, `${bookId}.txt`);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Full text is not available for this volume.' });
    return;
  }
  const raw = fs.readFileSync(filePath, 'utf8');
  const paragraphs = raw
    .split(/\n\s*\n+/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 0);

  const pageSize = Math.min(Math.max(Number(req.query.pageSize) || 18, 5), 50);
  const totalPages = Math.max(1, Math.ceil(paragraphs.length / pageSize));
  const page = Math.min(Math.max(Number(req.query.page) || 1, 1), totalPages);
  const start = (page - 1) * pageSize;

  res.json({
    bookId,
    page,
    totalPages,
    totalParagraphs: paragraphs.length,
    paragraphs: paragraphs.slice(start, start + pageSize),
  });
});

app.get('/api/external-books', async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!query) {
    res.status(400).json({ error: 'Query parameter "q" is required.' });
    return;
  }
  const rawLimit = Number(req.query.limit);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 12) : 9;

  try {
    const { books, errors } = await searchExternalBooks(query, limit);
    if (books.length === 0 && errors.length > 0) {
      res.status(502).json({
        error: 'External book archives are temporarily unreachable.',
        details: errors,
      });
      return;
    }
    res.json({ query, books });
  } catch (err: unknown) {
    console.error('External book search error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to search external book sources.',
    });
  }
});

// ---------- Clara Reference Desk: Local Hybrid Recommender + Gemini Fallback ----------

function extractOptionsAndCleanReply(rawText: string): {
  reply: string;
  suggestedOptions: string[];
} {
  const match = rawText.match(/\[OPTIONS:\s*([^\]]+)\]\s*$/i);
  if (!match || match.index === undefined) {
    return {
      reply: rawText.trim(),
      suggestedOptions: ['Recommend me a book', 'Try a different genre', 'Surprise me'],
    };
  }
  const cleanedReply = rawText.slice(0, match.index).trim();
  const options = match[1]
    .split('|')
    .map((item) => item.trim().replace(/^["']|["']$/g, ''))
    .filter((item) => item.length > 0 && item.length <= 60)
    .slice(0, 5);
  return {
    reply: cleanedReply,
    suggestedOptions: options.length > 0 ? options : ['Recommend me a book', 'Surprise me'],
  };
}

app.post('/api/librarian/chat', async (req, res) => {
  const patron = getSessionPatron(req);
  const body = (req.body ?? {}) as {
    messages?: ClientMessage[];
    lastRecommendedIds?: string[];
    threadId?: string | null;
    activeBookId?: string;
  };

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    res.status(400).json({ error: 'Messages array is required.' });
    return;
  }

  const sanitized = body.messages
    .slice(-16)
    .filter(
      (m): m is ClientMessage =>
        Boolean(m) &&
        (m.role === 'user' || m.role === 'librarian') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    );

  if (sanitized.length === 0) {
    res.status(400).json({ error: 'At least one valid message is required.' });
    return;
  }

  const latestUserMsg = [...sanitized].reverse().find((m) => m.role === 'user')?.content ?? '';
  const history = sanitized.slice(0, -1);
  const patronEvents = patron ? derivePatronEvents(patron) : [];
  const allEvents = getAllEvents();

  try {
    const localResult = await recommend({
      message: latestUserMsg,
      history,
      lastRecommendedIds: Array.isArray(body.lastRecommendedIds) ? body.lastRecommendedIds : [],
      patronEvents,
      allEvents,
      limit: 3,
    });

    if (localResult.intent === 'recommend') {
      let liveExternalBooks: Array<{
        title: string;
        author: string;
        year?: number;
        source: string;
        externalUrl: string;
      }> = [];

      if (localResult.needsLiveExternal && localResult.liveExternalQuery) {
        try {
          const ext = await searchExternalBooks(localResult.liveExternalQuery, 3);
          liveExternalBooks = ext.books.map((b) => ({
            title: b.title,
            author: b.author,
            year: b.year,
            source: b.source,
            externalUrl: b.externalUrl,
          }));
        } catch {
          // Live external archive is optional
        }
      }

      const replyText = await maybeRewriteWithRag(
        latestUserMsg,
        localResult.reply,
        localResult.localPicks,
        localResult.externalPicks
      );

      if (localResult.impression?.length) {
        logImpression({
          ts: Date.now(),
          patronId: patron?.id,
          picks: localResult.impression,
        });
      }

      const recommendedBookIds = localResult.localPicks.map((p) => p.id);
      let nextThreadId = body.threadId ?? null;
      if (patron) {
        const saved = appendToThread(patron, nextThreadId, [
          {
            id: crypto.randomUUID(),
            role: 'user',
            content: latestUserMsg,
            recommendedBookIds: [],
            createdAtMs: Date.now(),
          },
          {
            id: crypto.randomUUID(),
            role: 'librarian',
            content: replyText,
            recommendedBookIds,
            externalPicks: [...localResult.externalPicks, ...liveExternalBooks],
            source: 'local-hybrid',
            createdAtMs: Date.now(),
          },
        ]);
        nextThreadId = saved.id;
      }

      res.json({
        reply: replyText,
        recommendedBookIds,
        externalRecommendations: localResult.externalPicks,
        liveExternalBooks,
        suggestedOptions: localResult.suggestedOptions,
        source: 'local-hybrid',
        threadId: nextThreadId,
        ...(process.env.NODE_ENV !== 'production' ? { debug: localResult.debug } : {}),
      });
      return;
    }

    // ---------- General / Non-Recommendation Question -> Gemini API ----------
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'General Q&A requires GEMINI_API_KEY (book recommendations run locally without it).',
      });
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    const contents: Content[] = sanitized.map((msg) => ({
      role: msg.role === 'librarian' ? 'model' : 'user',
      parts: [{ text: msg.content.slice(0, 4000) }],
    }));

    const activeBook = body.activeBookId ? getBookById(body.activeBookId) : undefined;
    const systemInstruction = [
      'You are Clara Vance, Head Reference Librarian at the Athenaeum Digital Library.',
      'The patron is asking a general knowledge, historical, literary, or non-recommendation question.',
      'Answer clearly, concisely, and warmly (around 100-220 words).',
      activeBook
        ? `Context: the patron is currently viewing "${activeBook.title}" by ${activeBook.author} (${activeBook.year}).`
        : '',
      'At the end on a new line, include 3 short follow-up chips as [OPTIONS: "Option 1" | "Option 2" | "Recommend a book for me"].',
    ]
      .filter(Boolean)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const rawText =
      response.text?.trim() || 'I could not compose a clear answer just now. Please ask again.';
    const { reply: replyText, suggestedOptions } = extractOptionsAndCleanReply(rawText);

    let nextThreadId = body.threadId ?? null;
    if (patron) {
      const saved = appendToThread(patron, nextThreadId, [
        {
          id: crypto.randomUUID(),
          role: 'user',
          content: latestUserMsg,
          recommendedBookIds: [],
          createdAtMs: Date.now(),
        },
        {
          id: crypto.randomUUID(),
          role: 'librarian',
          content: replyText,
          recommendedBookIds: [],
          source: 'gemini-api',
          createdAtMs: Date.now(),
        },
      ]);
      nextThreadId = saved.id;
    }

    res.json({
      reply: replyText,
      recommendedBookIds: [],
      externalRecommendations: [],
      suggestedOptions,
      source: 'gemini-api',
      threadId: nextThreadId,
    });
  } catch (err: unknown) {
    console.error('Librarian API error:', err);
    const message = err instanceof Error ? err.message : 'Unable to reach the librarian.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Athenaeum server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
