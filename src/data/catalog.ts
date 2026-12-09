import { BOOK_SEEDS } from './bookSeeds';
import fulltextStats from './fulltextStats.json';

export type CollectionName =
  | 'Literary & Classic Fiction'
  | 'Science Fiction & Speculative'
  | 'Fantasy & Mythology'
  | 'Mystery, Thriller & Crime'
  | 'Historical Fiction'
  | 'Science, Astronomy & Nature'
  | 'Philosophy, History & Essays'
  | 'Biography, Memoir & Psychology'
  | 'Architecture, Design & Art'
  | 'Poetry, Drama & Letters';

export type AvailabilityStatus = 'Available' | 'Digital Edition' | 'Reading Room Only';

export type BookPacing = 'Fast-paced' | 'Measured' | 'Contemplative';

export type CoverMotif =
  | 'astrolabe'
  | 'botanical'
  | 'arch'
  | 'waves'
  | 'compass'
  | 'prism'
  | 'folio'
  | 'columns'
  | 'moon'
  | 'lantern'
  | 'key'
  | 'quill';

export type BookEra = 'Ancient' | 'Medieval' | 'Early Modern' | '19th Century' | '20th Century';

export interface LibraryBook {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  authorDates: string;
  year: number;
  collection: CollectionName;
  callNumber: string;
  pages: number;
  readingMinutes: number;
  wordCount: number;
  readabilityGrade: number;
  contentPreview: string;
  downloadCount: number;
  onlineRating: number;
  onlineRatingCount: number;
  onlineReaderCount: number;
  isbn: string;
  publisher: string;
  language: string;
  availability: AvailabilityStatus;
  copiesAvailable: number;
  totalCopies: number;
  coverImage?: string;
  openLibraryUrl?: string;
  hasFullText?: boolean;
  coverPalette: {
    bg: string;
    ink: string;
    accent: string;
  };
  coverMotif: CoverMotif;
  subjects: string[];
  moods: string[];
  themes: string[];
  fiction: boolean;
  era: BookEra;
  pacing: BookPacing;
  similarTo?: string[];
  synopsis: string;
  curatorNote: string;
  excerpt: string[];
  featured?: boolean;
}

export const COLLECTIONS: CollectionName[] = [
  'Literary & Classic Fiction',
  'Science Fiction & Speculative',
  'Fantasy & Mythology',
  'Mystery, Thriller & Crime',
  'Historical Fiction',
  'Science, Astronomy & Nature',
  'Philosophy, History & Essays',
  'Biography, Memoir & Psychology',
  'Architecture, Design & Art',
  'Poetry, Drama & Letters',
];

export const HERO_READING_ROOM_IMAGE = '/src/assets/images/hero_reading_room_1796782748416.jpg';
export const LIBRARIAN_AVATAR_IMAGE = '/src/assets/images/librarian_avatar_1796782750164.jpg';

const CALL_PREFIX: Record<CollectionName, string> = {
  'Literary & Classic Fiction': 'PR',
  'Science Fiction & Speculative': 'PS',
  'Fantasy & Mythology': 'PZ',
  'Mystery, Thriller & Crime': 'PN',
  'Historical Fiction': 'PQ',
  'Science, Astronomy & Nature': 'QH',
  'Philosophy, History & Essays': 'B',
  'Biography, Memoir & Psychology': 'CT',
  'Architecture, Design & Art': 'NA',
  'Poetry, Drama & Letters': 'PA',
};

const stats = fulltextStats as Record<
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
>;

/**
 * The library only holds books whose COMPLETE text is present on disk.
 * A seed without a verified entry in fulltextStats.json is excluded.
 */
export const LIBRARY_CATALOG: LibraryBook[] = BOOK_SEEDS.filter(
  (seed) => Boolean(stats[seed.id])
).map((seed, index) => {
  const s = stats[seed.id];
  const words = s.words;
  return {
    id: seed.id,
    title: seed.title,
    subtitle: seed.subtitle,
    author: seed.author,
    authorDates: seed.authorDates,
    year: seed.year,
    collection: seed.collection,
    callNumber: `${CALL_PREFIX[seed.collection]} ${1000 + index * 7}`,
    pages: Math.max(20, Math.round(words / 280)),
    readingMinutes: Math.max(20, Math.round(words / 230)),
    wordCount: words,
    readabilityGrade: s.readabilityGrade ?? 9.0,
    contentPreview: s.contentPreview ?? seed.synopsis,
    downloadCount: s.downloadCount ?? (seed.featured ? 45000 : 12000),
    onlineRating: s.onlineRating ?? (seed.featured ? 4.3 : 4.0),
    onlineRatingCount: s.onlineRatingCount ?? (seed.featured ? 250 : 40),
    onlineReaderCount: s.onlineReaderCount ?? (seed.featured ? 1800 : 450),
    isbn: '',
    publisher: 'Project Gutenberg (public domain)',
    language: 'English',
    availability: 'Digital Edition',
    copiesAvailable: 1,
    totalCopies: 1,
    coverImage: seed.coverImage,
    openLibraryUrl: `https://openlibrary.org/search?q=${encodeURIComponent(seed.title + ' ' + seed.author)}`,
    hasFullText: true,
    coverPalette: { bg: seed.palette[0], ink: seed.palette[1], accent: seed.palette[2] },
    coverMotif: seed.motif,
    subjects: seed.subjects,
    moods: seed.moods,
    themes: seed.themes,
    fiction: seed.fiction,
    era: seed.era,
    pacing: seed.pacing,
    similarTo: seed.similarTo,
    synopsis: seed.synopsis,
    curatorNote: seed.note,
    excerpt: [seed.synopsis, seed.note],
    featured: seed.featured,
  } satisfies LibraryBook;
});

export function searchCatalogBooks(params: {
  query?: string;
  collection?: string;
  availability?: string;
  mood?: string;
  pacing?: string;
  limit?: number;
}): LibraryBook[] {
  const { query = '', collection, availability, mood, pacing, limit = 8 } = params;
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedMood = mood?.trim().toLowerCase() ?? '';
  const normalizedPacing = pacing?.trim().toLowerCase() ?? '';

  const haystackOf = (book: LibraryBook) =>
    [
      book.title,
      book.subtitle,
      book.author,
      book.collection,
      book.callNumber,
      book.pacing,
      book.synopsis,
      ...book.subjects,
      ...book.moods,
      ...book.themes,
      ...(book.similarTo ?? []),
    ]
      .join(' ')
      .toLowerCase();

  let results = LIBRARY_CATALOG.filter((book) => {
    if (collection && collection !== 'All' && book.collection !== collection) return false;
    if (availability && availability !== 'All' && book.availability !== availability) return false;
    if (normalizedPacing && book.pacing.toLowerCase() !== normalizedPacing) return false;
    if (normalizedMood && !book.moods.some((m) => m.toLowerCase().includes(normalizedMood))) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = haystackOf(book);
    return normalizedQuery.split(/\s+/).filter(Boolean).every((term) => haystack.includes(term));
  });

  if (results.length === 0 && (normalizedQuery || normalizedMood)) {
    const terms = [
      ...normalizedQuery.split(/\s+/).filter((t) => t.length > 2),
      ...(normalizedMood ? [normalizedMood] : []),
    ];
    if (terms.length > 0) {
      results = LIBRARY_CATALOG.filter((book) => {
        if (collection && collection !== 'All' && book.collection !== collection) return false;
        const haystack = haystackOf(book);
        return terms.some((term) => haystack.includes(term));
      });
    }
  }

  return results.slice(0, limit);
}

export function getBookById(bookId: string): LibraryBook | undefined {
  return LIBRARY_CATALOG.find((b) => b.id === bookId);
}
