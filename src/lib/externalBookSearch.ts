export type ExternalSourceName = 'Open Library' | 'Google Books';

export interface ExternalBook {
  id: string;
  title: string;
  author: string;
  year?: number;
  coverUrl?: string;
  source: ExternalSourceName;
  externalUrl: string;
  previewUrl?: string;
  isbn?: string;
  publisher?: string;
  pages?: number;
  subjects: string[];
  description?: string;
  readableOnline?: boolean;
}

interface OpenLibraryDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  isbn?: string[];
  publisher?: string[];
  number_of_pages_median?: number;
  subject?: string[];
  ebook_access?: string;
}

interface OpenLibrarySearchResponse {
  docs?: OpenLibraryDoc[];
}

interface GoogleBooksItem {
  id?: string;
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publishedDate?: string;
    publisher?: string;
    pageCount?: number;
    categories?: string[];
    description?: string;
    infoLink?: string;
    previewLink?: string;
    imageLinks?: {
      thumbnail?: string;
      smallThumbnail?: string;
    };
    industryIdentifiers?: Array<{
      type?: string;
      identifier?: string;
    }>;
  };
  accessInfo?: {
    viewability?: string;
  };
}

interface GoogleBooksResponse {
  items?: GoogleBooksItem[];
}

const REQUEST_TIMEOUT_MS = 7000;

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AthenaeumDigitalLibrary/1.0',
      },
    });
    if (!response.ok) {
      throw new Error(`External source returned HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

async function searchOpenLibrary(
  query: string,
  limit: number
): Promise<ExternalBook[]> {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
    fields:
      'key,title,author_name,first_publish_year,cover_i,isbn,publisher,number_of_pages_median,subject,ebook_access',
  });
  const data = await fetchJsonWithTimeout<OpenLibrarySearchResponse>(
    `https://openlibrary.org/search.json?${params.toString()}`
  );

  const docs = Array.isArray(data.docs) ? data.docs : [];
  return docs
    .filter((doc) => Boolean(doc.title && doc.key))
    .slice(0, limit)
    .map((doc): ExternalBook => {
      const key = doc.key ?? '';
      const coverUrl = doc.cover_i
        ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
        : undefined;
      const readableOnline =
        doc.ebook_access === 'public' || doc.ebook_access === 'borrowable';

      return {
        id: `ol:${key.replace(/^\/works\//, '')}`,
        title: doc.title ?? 'Untitled Volume',
        author:
          Array.isArray(doc.author_name) && doc.author_name.length > 0
            ? doc.author_name.slice(0, 2).join(', ')
            : 'Unknown Author',
        year: doc.first_publish_year,
        coverUrl,
        source: 'Open Library',
        externalUrl: `https://openlibrary.org${key}`,
        isbn: Array.isArray(doc.isbn) ? doc.isbn[0] : undefined,
        publisher: Array.isArray(doc.publisher) ? doc.publisher[0] : undefined,
        pages: doc.number_of_pages_median,
        subjects: Array.isArray(doc.subject) ? doc.subject.slice(0, 5) : [],
        readableOnline,
      };
    });
}

async function searchGoogleBooks(
  query: string,
  limit: number
): Promise<ExternalBook[]> {
  const params = new URLSearchParams({
    q: query,
    maxResults: String(Math.min(limit, 12)),
    printType: 'books',
  });
  const data = await fetchJsonWithTimeout<GoogleBooksResponse>(
    `https://www.googleapis.com/books/v1/volumes?${params.toString()}`
  );

  const items = Array.isArray(data.items) ? data.items : [];
  return items
    .filter((item) => Boolean(item.id && item.volumeInfo?.title))
    .slice(0, limit)
    .map((item): ExternalBook => {
      const info = item.volumeInfo ?? {};
      const yearMatch = info.publishedDate?.match(/\d{4}/);
      const rawThumb =
        info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail;
      const coverUrl = rawThumb
        ? rawThumb.replace(/^http:\/\//i, 'https://')
        : undefined;
      const isbn13 = info.industryIdentifiers?.find(
        (id) => id.type === 'ISBN_13'
      )?.identifier;
      const isbn10 = info.industryIdentifiers?.find(
        (id) => id.type === 'ISBN_10'
      )?.identifier;
      const viewability = item.accessInfo?.viewability;

      return {
        id: `gb:${item.id}`,
        title: info.subtitle
          ? `${info.title}: ${info.subtitle}`
          : (info.title ?? 'Untitled Volume'),
        author:
          Array.isArray(info.authors) && info.authors.length > 0
            ? info.authors.slice(0, 2).join(', ')
            : 'Unknown Author',
        year: yearMatch ? Number(yearMatch[0]) : undefined,
        coverUrl,
        source: 'Google Books',
        externalUrl:
          info.infoLink ?? `https://books.google.com/books?id=${item.id}`,
        previewUrl: info.previewLink,
        isbn: isbn13 ?? isbn10,
        publisher: info.publisher,
        pages: info.pageCount,
        subjects: Array.isArray(info.categories)
          ? info.categories.slice(0, 5)
          : [],
        description: info.description,
        readableOnline:
          viewability === 'ALL_PAGES' || viewability === 'PARTIAL',
      };
    });
}

export async function searchExternalBooks(
  rawQuery: string,
  limit = 9
): Promise<{ books: ExternalBook[]; errors: string[] }> {
  const query = rawQuery.trim();
  if (!query) {
    return { books: [], errors: [] };
  }

  const errors: string[] = [];

  try {
    const openLibraryResults = await searchOpenLibrary(query, limit);
    if (openLibraryResults.length > 0) {
      return { books: openLibraryResults, errors };
    }
  } catch (err) {
    errors.push(
      err instanceof Error ? `Open Library: ${err.message}` : 'Open Library failed'
    );
  }

  try {
    const googleResults = await searchGoogleBooks(query, limit);
    return { books: googleResults, errors };
  } catch (err) {
    errors.push(
      err instanceof Error ? `Google Books: ${err.message}` : 'Google Books failed'
    );
  }

  return { books: [], errors };
}
