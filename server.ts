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
    'Search the Athenaeum Library catalog by keywords, subject, author, collection, or availability status.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description:
          'Keywords, topic, author name, or title fragment to search for.',
      },
      collection: {
        type: Type.STRING,
        description:
          'Optional collection filter: Novels & Fiction, Literature & Letters, Astronomy & Science, Botany & Natural History, Architecture & Design, Philosophy & History, or Music & Aesthetics.',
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

const catalogDirectorySummary = LIBRARY_CATALOG.map(
  (b) =>
    `- [${b.id}] "${b.title}" by ${b.author} (${b.year}) | Collection: ${b.collection} | Call No: ${b.callNumber} | Status: ${b.availability}`
).join('\n');

function executeLibrarianTool(
  name: string,
  args: Record<string, unknown>,
  collectedBookIds: Set<string>
): Record<string, unknown> {
  if (name === 'searchLibraryCatalog') {
    const query = typeof args.query === 'string' ? args.query : '';
    const collection =
      typeof args.collection === 'string' ? args.collection : undefined;
    const availability =
      typeof args.availability === 'string' ? args.availability : undefined;
    const matches = searchCatalogBooks({
      query,
      collection,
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
        synopsis: book.synopsis,
        curatorNote: book.curatorNote,
        excerpt: book.excerpt,
      },
    };
  }

  return { error: `Unknown tool: ${name}` };
}

app.get('/api/catalog', (_req, res) => {
  res.json({ books: LIBRARY_CATALOG });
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
    'Respond with scholarly warmth, precision, and conciseness—like a thoughtful curator at a quiet reference desk.',
    'Use the searchLibraryCatalog and getBookDossier tools whenever recommending holdings, verifying call numbers, quoting excerpts, or comparing volumes.',
    'Only cite call numbers, years, or excerpts that exist in the Athenaeum catalog when referring to library holdings. Keep responses focused (around 120–240 words unless a deeper reading guide is asked for).',
    'When recommending books from the Athenaeum catalog, mention their exact titles and call numbers naturally in prose so the patron can locate them.',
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
    { functionDeclarations: [searchLibraryCatalogTool, getBookDossierTool] },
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

      const functionResponseParts = response.functionCalls.map((call) => {
        const result = executeLibrarianTool(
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
      });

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

    const replyText =
      response.text?.trim() ||
      'I searched the catalog, though I could not compose a clear note just now. Please ask again.';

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
