import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type FunctionDeclaration,
} from '@google/genai';
import {
  LIBRARY_CATALOG,
  getBookById,
  searchCatalogBooks,
} from './src/data/catalog.ts';
import { searchExternalBooks } from './src/lib/externalBookSearch.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT) || 3000;

interface ClientMessage {
  role: 'user' | 'librarian';
  content: string;
}

interface ShelfContextItem {
  bookId: string;
  title: string;
  status: string;
}

const searchLibraryCatalogTool: FunctionDeclaration = {
  name: 'searchLibraryCatalog',
  description:
    'Search the Athenaeum Library catalog by keywords, subject, author, genre/collection, mood, pacing, or availability status.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description:
          'Keywords, topic, author name, similar book, or title fragment to search for.',
      },
      collection: {
        type: Type.STRING,
        description:
          'Optional genre/collection filter: Literary & Classic Fiction, Science Fiction & Speculative, Fantasy & Mythology, Mystery, Thriller & Crime, Historical Fiction, Science, Astronomy & Nature, Philosophy, History & Essays, Biography, Memoir & Psychology, Architecture, Design & Art, or Poetry, Drama & Letters.',
      },
      mood: {
        type: Type.STRING,
        description:
          'Optional mood/tone filter such as Atmospheric, Suspenseful, Witty, Lyrical, Contemplative, Dark, Warm, Adventurous, Thought-Provoking, or Inspiring.',
      },
      pacing: {
        type: Type.STRING,
        description:
          'Optional pacing filter: Fast-paced, Measured, or Contemplative.',
      },
      availability: {
        type: Type.STRING,
        description:
          'Optional availability filter: Available, Digital Edition, or Reading Room Only.',
      },
    },
  },
};

const getBookDossierTool: FunctionDeclaration = {
  name: 'getBookDossier',
  description:
    'Retrieve full bibliographic details, synopsis, curator notes, and reading excerpt for a specific book in the catalog.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      bookId: {
        type: Type.STRING,
        description: 'The exact book ID slug from the catalog.',
      },
    },
    required: ['bookId'],
  },
};

const searchExternalBooksTool: FunctionDeclaration = {
  name: 'searchExternalBooks',
  description:
    'Search external library archives (Open Library and Google Books) when no matching book is available in the local Athenaeum catalog.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: 'Book title, author, ISBN, or subject to search externally.',
      },
    },
    required: ['query'],
  },
};

const catalogDirectorySummary = LIBRARY_CATALOG.map(
  (b) =>
    `- [${b.id}] "${b.title}" by ${b.author} (${b.year}) | Collection: ${b.collection} | Call No: ${b.callNumber} | Status: ${b.availability}`
).join('\n');

async function executeLibrarianTool(
  name: string,
  args: Record<string, unknown>,
  collectedBookIds: Set<string>
): Promise<Record<string, unknown>> {
  if (name === 'searchLibraryCatalog') {
    const query = typeof args.query === 'string' ? args.query : '';
    const collection =
      typeof args.collection === 'string' ? args.collection : undefined;
    const mood = typeof args.mood === 'string' ? args.mood : undefined;
    const pacing = typeof args.pacing === 'string' ? args.pacing : undefined;
    const availability =
      typeof args.availability === 'string' ? args.availability : undefined;
    const matches = searchCatalogBooks({
      query,
      collection,
      mood,
      pacing,
      availability,
      limit: 8,
    });
    for (const book of matches) {
      collectedBookIds.add(book.id);
    }
    return {
      count: matches.length,
      books: matches.map((b) => ({
        id: b.id,
        title: b.title,
        subtitle: b.subtitle,
        author: b.author,
        year: b.year,
        collection: b.collection,
        callNumber: b.callNumber,
        availability: b.availability,
        subjects: b.subjects,
        moods: b.moods,
        pacing: b.pacing,
        synopsis: b.synopsis,
      })),
    };
  }

  if (name === 'getBookDossier') {
    const bookId = typeof args.bookId === 'string' ? args.bookId : '';
    const book = getBookById(bookId);
    if (!book) {
      return { found: false, message: `No volume found for id "${bookId}".` };
    }
    collectedBookIds.add(book.id);
    return {
      found: true,
      book: {
        id: book.id,
        title: book.title,
        subtitle: book.subtitle,
        author: book.author,
        authorDates: book.authorDates,
        year: book.year,
        collection: book.collection,
        callNumber: book.callNumber,
        pages: book.pages,
        readingMinutes: book.readingMinutes,
        availability: book.availability,
        copiesAvailable: book.copiesAvailable,
        totalCopies: book.totalCopies,
        subjects: book.subjects,
        moods: book.moods,
        pacing: book.pacing,
        similarTo: book.similarTo,
        synopsis: book.synopsis,
        curatorNote: book.curatorNote,
        excerpt: book.excerpt,
      },
    };
  }

  if (name === 'searchExternalBooks') {
    const query = typeof args.query === 'string' ? args.query.trim() : '';
    if (!query) {
      return { count: 0, books: [], message: 'Empty query.' };
    }
    const { books, errors } = await searchExternalBooks(query, 5);
    return {
      count: books.length,
      books: books.map((b) => ({
        title: b.title,
        author: b.author,
        year: b.year,
        source: b.source,
        externalUrl: b.externalUrl,
        publisher: b.publisher,
        pages: b.pages,
        subjects: b.subjects,
        readableOnline: b.readableOnline,
      })),
      errors,
    };
  }

  return { error: `Unknown tool: ${name}` };
}

function extractOptionsAndCleanReply(rawText: string): {
  reply: string;
  suggestedOptions: string[];
} {
  const match = rawText.match(/\[OPTIONS:\s*([^\]]+)\]\s*$/i);
  if (!match || match.index === undefined) {
    return {
      reply: rawText.trim(),
      suggestedOptions: [
        'Tell me more',
        'Try a different genre',
        'Something shorter',
        'Surprise me',
      ],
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
    suggestedOptions:
      options.length > 0
        ? options
        : ['Tell me more', 'Try a different genre', 'Surprise me'],
  };
}

app.get('/api/catalog', (_req, res) => {
  res.json({ books: LIBRARY_CATALOG });
});

app.get('/api/books/:id/fulltext', (req, res) => {
  const bookId = req.params.id;
  if (!/^[a-z0-9-]+$/.test(bookId)) {
    res.status(400).json({ error: 'Invalid book ID.' });
    return;
  }
  const filePath = path.resolve(__dirname, 'src', 'assets', 'fulltext', `${bookId}.txt`);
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
  const limit =
    Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 12) : 9;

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
      error:
        err instanceof Error
          ? err.message
          : 'Failed to search external book sources.',
    });
  }
});

app.post('/api/librarian/chat', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({
      error:
        'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.',
    });
    return;
  }

  const body = req.body as {
    messages?: ClientMessage[];
    shelfContext?: ShelfContextItem[];
    activeBookId?: string;
  };

  if (!Array.isArray(body?.messages) || body.messages.length === 0) {
    res.status(400).json({ error: 'Messages array is required.' });
    return;
  }

  const sanitizedMessages = body.messages
    .slice(-16)
    .filter(
      (m): m is ClientMessage =>
        Boolean(m) &&
        (m.role === 'user' || m.role === 'librarian') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    );

  if (sanitizedMessages.length === 0) {
    res.status(400).json({ error: 'At least one valid message is required.' });
    return;
  }

  const shelfSummary =
    Array.isArray(body.shelfContext) && body.shelfContext.length > 0
      ? `Patron's current shelf:\n${body.shelfContext
          .slice(0, 12)
          .map((item) => `- "${item.title}" [${item.bookId}] (${item.status})`)
          .join('\n')}`
      : 'Patron currently has no books saved on their personal shelf.';

  const activeBookNote =
    typeof body.activeBookId === 'string' && body.activeBookId.trim()
      ? `Patron is currently inspecting volume ID: "${body.activeBookId.trim()}".`
      : '';

  const systemInstruction = [
    'You are Clara Vance, Head Reference Librarian at the Athenaeum Digital Library.',
    'Respond with scholarly warmth, curiosity, and conciseness—like a thoughtful reader’s advisory librarian at a quiet reference desk.',
    '',
    'GUIDING DISCOVERY WORKFLOW:',
    '1. If the patron gives a broad or open-ended request (e.g., "Help me find my next book", "I want something good to read", "Suggest a novel"), DO NOT immediately dump a list of books.',
    '   Instead, warmly welcome them and ask 1–2 focused clarifying questions to narrow down their taste across: (a) Fiction vs. Non-fiction or preferred genres, (b) Mood/atmosphere (e.g., suspenseful, warm, dark, thought-provoking, lyrical), and (c) Pacing (fast-paced page-turner vs. measured/contemplative) or a favorite book/author they enjoyed.',
    '2. Over 1–3 conversational turns, progressively narrow their preferences. If they have answered one question (e.g., "Fiction"), ask one brief follow-up on mood, setting, or pacing before committing—or float 1 tentative direction while asking a refining question.',
    '3. Once you have enough signal—or if the patron already gave specific preferences (e.g., "fast-paced sci-fi like The Martian" or "a locked-room mystery")—call searchLibraryCatalog and/or getBookDossier to verify holdings, then present 2–3 tailored recommendations.',
    '4. For each recommended book, mention its exact title and call number naturally in prose, and explain *why* it fits the patron’s stated mood, pacing, and taste. Close with a gentle invitation to refine further (e.g., asking if they want something lighter, darker, shorter, or in another era).',
    '5. Only cite titles, call numbers, years, or details that exist in the Athenaeum catalog when referring to local library holdings. Keep responses focused (around 100–220 words).',
    '6. If searchLibraryCatalog returns no matching books (or the patron asks for a specific title/author not in the Athenaeum catalog), call searchExternalBooks to look up real volumes from Open Library or Google Books. Clearly state that those results are from external archives rather than the Athenaeum local stacks, and include their author, year, and source.',
    '',
    'RESPONSE OPTIONS FOR THE PATRON:',
    'At the very end of every reply, on a new line, include 3 to 5 short, natural quick-reply options that directly answer the question(s) you just asked (or offer logical next steps if you just recommended books).',
    'Format it EXACTLY as:',
    '[OPTIONS: "Option 1" | "Option 2" | "Option 3" | "Option 4"]',
    'Examples:',
    '- When asking fiction vs. non-fiction & pacing: [OPTIONS: "Fiction, fast-paced" | "Fiction, atmospheric & slow" | "Non-fiction, science or history" | "Surprise me"]',
    '- When narrowing mystery tastes: [OPTIONS: "Classic whodunit" | "Psychological thriller" | "Dark academia" | "Victorian detective"]',
    '- After recommending books: [OPTIONS: "Tell me more about the first pick" | "Something lighter" | "Something shorter" | "Try a different genre"]',
    '',
    'Athenaeum Catalog Directory:',
    catalogDirectorySummary,
    '',
    shelfSummary,
    activeBookNote,
  ]
    .filter(Boolean)
    .join('\n');

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const contents: Content[] = sanitizedMessages.map((msg) => ({
    role: msg.role === 'librarian' ? 'model' : 'user',
    parts: [{ text: msg.content.slice(0, 4000) }],
  }));

  const collectedBookIds = new Set<string>();
  const tools = [
    {
      functionDeclarations: [
        searchLibraryCatalogTool,
        getBookDossierTool,
        searchExternalBooksTool,
      ],
    },
  ];

  try {
    let response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        tools,
      },
    });

    let rounds = 0;
    while (
      response.functionCalls &&
      response.functionCalls.length > 0 &&
      rounds < 3
    ) {
      rounds += 1;
      const previousContent = response.candidates?.[0]?.content;
      if (previousContent) {
        contents.push(previousContent);
      }

      const functionResponseParts = await Promise.all(
        response.functionCalls.map(async (call) => {
          const result = await executeLibrarianTool(
            call.name ?? '',
            (call.args as Record<string, unknown>) ?? {},
            collectedBookIds
          );
          return {
            functionResponse: {
              id: call.id,
              name: call.name ?? '',
              response: result,
            },
          };
        })
      );

      contents.push({
        role: 'user',
        parts: functionResponseParts,
      });

      response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          tools,
        },
      });
    }

    const rawReplyText =
      response.text?.trim() ||
      'I searched the catalog, though I could not compose a clear note just now. Please ask again.';
    const { reply: replyText, suggestedOptions } =
      extractOptionsAndCleanReply(rawReplyText);

    // Also match any catalog titles or call numbers explicitly referenced in the final reply
    const lowerReply = replyText.toLowerCase();
    for (const book of LIBRARY_CATALOG) {
      const shortTitle = book.title.split(':')[0].trim().toLowerCase();
      if (
        lowerReply.includes(book.title.toLowerCase()) ||
        (shortTitle.length > 8 && lowerReply.includes(shortTitle)) ||
        lowerReply.includes(book.callNumber.toLowerCase())
      ) {
        collectedBookIds.add(book.id);
      }
    }

    const recommendedBookIds = Array.from(collectedBookIds).slice(0, 4);

    res.json({
      reply: replyText,
      recommendedBookIds,
      suggestedOptions,
    });
  } catch (err: unknown) {
    console.error('Librarian API error:', err);
    const message =
      err instanceof Error ? err.message : 'Unable to reach the AI librarian.';
    const status = message.includes('429')
      ? 429
      : message.includes('403') || message.includes('PERMISSION_DENIED')
        ? 403
        : message.includes('400') || message.includes('API_KEY_INVALID')
          ? 400
          : 500;
    res.status(status).json({ error: message });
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
