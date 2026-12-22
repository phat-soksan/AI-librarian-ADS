import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  LogIn,
  MessageSquare,
  Moon,
  Search,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  COLLECTIONS,
  HERO_READING_ROOM_IMAGE,
  LIBRARY_CATALOG,
  type AvailabilityStatus,
  type CollectionName,
  type LibraryBook,
} from './data/catalog';
import { useLibraryPersistence } from './hooks/useLibraryPersistence';
import { BookCover } from './components/BookCover';
import { Breadcrumbs, type BreadcrumbItem } from './components/Breadcrumbs';
import { BookDetailModal } from './components/BookDetailModal';
import { ExternalBookModal } from './components/ExternalBookModal';
import { ExternalBooksSection } from './components/ExternalBooksSection';
import { ForYouSection } from './components/ForYouSection';
import { LibrarianDrawer } from './components/LibrarianDrawer';
import { LoginModal } from './components/LoginModal';
import { MyShelfView } from './components/MyShelfView';
import { ReadingRoomView } from './components/ReadingRoomView';
import type { ExternalBook } from './lib/externalBookSearch';

type ActiveSection = 'catalog' | 'collections' | 'reading-room' | 'shelf';
type SortOption = 'featured' | 'title-asc' | 'year-asc' | 'year-desc';

const COLLECTION_DESCRIPTIONS: Record<CollectionName, string> = {
  'Literary & Classic Fiction':
    'Enduring novels of manners, magical realism, and contemporary literary labyrinths.',
  'Science Fiction & Speculative':
    'Space epics, anthropological worlds, dystopian warnings, and hard-science survival.',
  'Fantasy & Mythology':
    'Classic quests, mythic retellings, magic systems, and folkloric worlds.',
  'Mystery, Thriller & Crime':
    'Locked-room puzzles, Victorian detectives, dark academia, and psychological suspense.',
  'Historical Fiction':
    'Wartime resilience, multi-generational sagas, Tudor politics, and Russian hospitality.',
  'Science, Astronomy & Nature':
    'Cosmology, theoretical physics, Indigenous botany, and subterranean ecology.',
  'Philosophy, History & Essays':
    'Stoic notebooks, big-history syntheses, existential meaning, and classical strategy.',
  'Biography, Memoir & Psychology':
    'Memoirs of self-invention, behavioral economics, habit science, and medical reflection.',
  'Architecture, Design & Art':
    'Visual culture, human-centered product design, and the psychology of built spaces.',
  'Poetry, Drama & Letters':
    'Epistolary counsel, Homeric epic verse, and luminous nature poetry.',
};

export default function App() {
  const {
    patron,
    authError,
    setAuthError,
    handleLogin,
    handleRegister,
    handleSignOut,
    shelfMap,
    upsertShelfEntry,
    removeShelfEntry,
    readingHistory,
    recordReadingProgress,
    ratingsMap,
    bookStats,
    rateBook,
    themePrefs,
    updateThemePrefs,
    forYouShelves,
    threads,
    activeThreadId,
    messages,
    startNewThread,
    selectThread,
    appendChatPair,
  } = useLibraryPersistence();

  const [isLoginOpen, setIsLoginOpen] = useState(false);

  const [activeSection, setActiveSection] = useState<ActiveSection>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCollection, setSelectedCollection] = useState<
    'All' | CollectionName
  >('All');
  const [selectedAvailability, setSelectedAvailability] = useState<
    'All' | 'Readable' | AvailabilityStatus
  >('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const [inspectedBook, setInspectedBook] = useState<LibraryBook | null>(null);
  const [inspectedExternalBook, setInspectedExternalBook] =
    useState<ExternalBook | null>(null);
  const [readingRoomBook, setReadingRoomBook] = useState<LibraryBook>(
    LIBRARY_CATALOG[0]
  );
  const [isLibrarianOpen, setIsLibrarianOpen] = useState(false);
  const [pendingLibrarianPrompt, setPendingLibrarianPrompt] = useState<
    string | null
  >(null);
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = LIBRARY_CATALOG.filter((book) => {
      if (
        selectedCollection !== 'All' &&
        book.collection !== selectedCollection
      ) {
        return false;
      }
      if (selectedAvailability === 'Readable') {
        if (!book.hasFullText) return false;
      } else if (
        selectedAvailability !== 'All' &&
        book.availability !== selectedAvailability
      ) {
        return false;
      }
      if (!q) return true;
      const hay = [
        book.title,
        book.subtitle,
        book.author,
        book.collection,
        book.callNumber,
        book.pacing,
        book.synopsis,
        ...book.subjects,
        ...book.moods,
        ...(book.similarTo ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return q.split(/\s+/).every((term) => hay.includes(term));
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title-asc') return a.title.localeCompare(b.title);
      if (sortBy === 'year-asc') return a.year - b.year;
      if (sortBy === 'year-desc') return b.year - a.year;
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });
  }, [searchQuery, selectedCollection, selectedAvailability, sortBy]);

  const shelfCount = Object.keys(shelfMap).length;

  const openLibrarianWithPrompt = (prompt?: string) => {
    if (prompt) {
      setPendingLibrarianPrompt(prompt);
    }
    setIsLibrarianOpen(true);
  };

  const handleAskAboutBook = (book: LibraryBook) => {
    setInspectedBook(null);
    openLibrarianWithPrompt(
      `Tell me more about "${book.title}" (${book.callNumber}) by ${book.author} and suggest one related volume in the Athenaeum catalog.`
    );
  };

  const handleOpenReadingRoom = (book: LibraryBook) => {
    setInspectedBook(null);
    setReadingRoomBook(book);
    setActiveSection('reading-room');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetCatalogFilters = () => {
    setSelectedCollection('All');
    setSelectedAvailability('All');
    setSearchQuery('');
    setActiveSection('catalog');
  };

  const breadcrumbItems = useMemo<BreadcrumbItem[]>(() => {
    const items: BreadcrumbItem[] = [
      {
        label: 'Athenaeum',
        onClick: resetCatalogFilters,
      },
    ];

    if (activeSection === 'catalog') {
      const trimmedSearch = searchQuery.trim();
      const hasSubFilters =
        selectedCollection !== 'All' ||
        selectedAvailability !== 'All' ||
        trimmedSearch.length > 0;

      if (!hasSubFilters) {
        items.push({ label: 'Catalog' });
      } else {
        items.push({
          label: 'Catalog',
          onClick: resetCatalogFilters,
        });

        if (selectedCollection !== 'All') {
          items.push({
            label: selectedCollection,
            onClick:
              selectedAvailability !== 'All' || trimmedSearch.length > 0
                ? () => {
                    setSelectedAvailability('All');
                    setSearchQuery('');
                  }
                : undefined,
          });
        }

        if (selectedAvailability !== 'All') {
          items.push({
            label: selectedAvailability,
            onClick:
              trimmedSearch.length > 0
                ? () => setSearchQuery('')
                : undefined,
          });
        }

        if (trimmedSearch.length > 0) {
          items.push({ label: `Search: “${trimmedSearch}”` });
        }
      }
    } else if (activeSection === 'collections') {
      items.push({ label: 'Collections' });
    } else if (activeSection === 'reading-room') {
      items.push(
        { label: 'Catalog', onClick: resetCatalogFilters },
        {
          label: readingRoomBook.collection,
          onClick: () => {
            setSelectedCollection(readingRoomBook.collection);
            setSelectedAvailability('All');
            setSearchQuery('');
            setActiveSection('catalog');
          },
        },
        { label: 'Reading Room' },
        { label: readingRoomBook.title.split(':')[0] }
      );
    } else if (activeSection === 'shelf') {
      items.push({ label: 'My Shelf' });
    }

    return items;
  }, [
    activeSection,
    selectedCollection,
    selectedAvailability,
    searchQuery,
    readingRoomBook,
  ]);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-[#111113] text-[#1C1917] dark:text-[#E7E5E4] transition-colors">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-stone-200 dark:border-stone-800 bg-[#FAF9F6] dark:bg-[#111113]">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 h-18 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveSection('catalog')}
            className="font-serif text-2xl font-semibold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap shrink-0 text-left"
          >
            Athenaeum
          </button>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav
            aria-label="Primary Library Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {(
              [
                ['catalog', 'Catalog'],
                ['collections', 'Collections'],
                ['reading-room', 'Reading Room'],
                ['shelf', 'My Shelf'],
              ] as const
            ).map(([key, label]) => {
              const isActive = activeSection === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveSection(key)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b ${
                    isActive
                      ? 'text-stone-900 dark:text-stone-100 border-[#1B3B6F] dark:border-[#D4A373]'
                      : 'text-stone-600 dark:text-stone-400 border-transparent hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  {label}
                  {key === 'shelf' && shelfCount > 0 ? (
                    <span className="ml-1.5 font-mono text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                      ({shelfCount})
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle, Patron Login & Ask Librarian */}
          <div className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                void updateThemePrefs({
                  siteTheme: themePrefs.siteTheme === 'dark' ? 'light' : 'dark',
                })
              }
              title={themePrefs.siteTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle site dark mode"
              className="p-2 border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              {themePrefs.siteTheme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {patron ? (
              <button
                type="button"
                onClick={() => setActiveSection('shelf')}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                <UserIcon className="w-3.5 h-3.5" />
                <span>{patron.displayName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsLoginOpen(true)}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => openLibrarianWithPrompt()}
              className="px-4 py-2 text-xs sm:text-sm font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Ask Librarian</span>
            </button>
          </div>
        </div>

        {/* Mobile Sub-Navigation */}
        <nav
          aria-label="Mobile Library Navigation"
          className="md:hidden border-t border-stone-200 px-6 py-2 flex items-center gap-5 overflow-x-auto text-xs font-medium"
        >
          {(
            [
              ['catalog', 'Catalog'],
              ['collections', 'Collections'],
              ['reading-room', 'Reading Room'],
              ['shelf', `My Shelf (${shelfCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveSection(key)}
              className={`py-1 whitespace-nowrap shrink-0 border-b ${
                activeSection === key
                  ? 'text-stone-900 dark:text-stone-100 border-[#1B3B6F] dark:border-[#D4A373]'
                  : 'text-stone-600 dark:text-stone-400 border-transparent'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      <Breadcrumbs items={breadcrumbItems} />

      {/* Main Content Area */}
      <main className="flex-1">
        {activeSection === 'catalog' && (
          <>
            {/* Editorial Hero Split */}
            <section className="max-w-7xl mx-auto px-6 sm:px-10 pt-10 pb-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-between py-2">
                  <div className="space-y-5">
                    <p className="text-xs uppercase tracking-widest text-stone-500 dark:text-stone-400">
                      Athenaeum Archival Holdings
                    </p>
                    <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-semibold text-stone-900 dark:text-stone-100 leading-[1.08] text-balance">
                      Rare monographs, enduring letters, and guided reference inquiry.
                    </h1>
                    <p className="text-base text-stone-600 dark:text-stone-400 leading-relaxed max-w-xl">
                      Explore {LIBRARY_CATALOG.length} digitized editions
                      spanning literary novels, astronomy, botany, architecture,
                      and letters—or consult Clara Vance at our AI Reference
                      Desk for tailored reading pathways.
                    </p>
                  </div>

                  {/* Primary Catalog Search & Quick Actions */}
                  <div className="mt-8 space-y-4">
                    <div className="relative flex items-center">
                      <Search className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by title, author, subject, or call number…"
                        aria-label="Search library catalog"
                        className="w-full bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 pl-10 pr-10 py-3 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:border-[#1B3B6F] dark:focus:border-[#D4A373]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear search"
                          className="absolute right-3 p-1 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href="#catalog-stacks"
                        className="px-5 py-2.5 text-sm font-medium bg-stone-900 text-white hover:bg-stone-800 transition-colors whitespace-nowrap"
                      >
                        Browse Catalog
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          openLibrarianWithPrompt(
                            'I am new to the Athenaeum. What three books should I start with?'
                          )
                        }
                        className="px-5 py-2.5 text-sm font-medium border border-stone-300 text-stone-800 hover:bg-stone-100 transition-colors whitespace-nowrap"
                      >
                        Ask Clara for Recommendations
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right Column: Sunlit Reading Hall */}
                <div className="lg:col-span-6 flex flex-col">
                  <div className="flex-1 min-h-[280px] lg:min-h-[380px] bg-stone-200 dark:bg-stone-800 border border-stone-200 dark:border-stone-800 overflow-hidden">
                    {!heroImageFailed ? (
                      <img
                        src={HERO_READING_ROOM_IMAGE}
                        alt="Sunlit limestone arches and oak bookshelves inside the Athenaeum main reading room"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImageFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-stone-200 to-stone-300 flex items-center justify-center p-8 text-center">
                        <p className="font-serif text-2xl text-stone-700 italic">
                          Athenaeum Main Reading Room
                        </p>
                      </div>
                    )}
                  </div>
                  <p className="text-xs font-serif italic text-stone-500 dark:text-stone-400 mt-2">
                    Fig. 1 — North Clerestory Reading Hall and Reference Gallery.
                  </p>
                </div>
              </div>

              {/* Operational Utility Strip (4-Column Full-Width Below Hero) */}
              <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border-y border-stone-200 dark:border-stone-800 py-4 gap-6 text-xs">
                <div>
                  <span className="text-stone-500 dark:text-stone-400 uppercase tracking-wider block">
                    Catalog Holdings
                  </span>
                  <span className="text-sm font-medium text-stone-900 dark:text-stone-100 tabular-nums mt-0.5 block">
                    {LIBRARY_CATALOG.length} Curated Volumes
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 dark:text-stone-400 uppercase tracking-wider block">
                    Disciplines
                  </span>
                  <span className="text-sm font-medium text-stone-900 dark:text-stone-100 tabular-nums mt-0.5 block">
                    {COLLECTIONS.length} Curated Genres
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 dark:text-stone-400 uppercase tracking-wider block">
                    Reference Desk
                  </span>
                  <span className="text-sm font-medium text-stone-900 dark:text-stone-100 mt-0.5 block">
                    Clara Vance · AI Librarian
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 dark:text-stone-400 uppercase tracking-wider block">
                    Digital Circulation
                  </span>
                  <span className="text-sm font-medium text-stone-900 dark:text-stone-100 tabular-nums mt-0.5 block">
                    14-Day Standard Loan
                  </span>
                </div>
              </div>
            </section>

            {/* AI Reference Desk Invitation Strip */}
            <section className="max-w-7xl mx-auto px-6 sm:px-10 pb-12">
              <div className="bg-[#F2EFE9] dark:bg-[#1A1A1E] border border-stone-200 dark:border-stone-800 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-start sm:items-center gap-4">
                  <div
                    className="w-12 h-12 border border-[#1B3B6F]/30 dark:border-[#D4A373]/40 bg-[#1B3B6F] dark:bg-[#232A36] text-[#FAF9F6] dark:text-[#D4A373] flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-stone-500 dark:text-stone-400">
                      AI Reference Desk
                    </p>
                    <h2 className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100">
                      Not sure where to begin? Ask Clara Vance.
                    </h2>
                    <p className="text-sm text-stone-600 dark:text-stone-400 mt-0.5">
                      Ask for thematic reading lists, call numbers, or
                      side-by-side comparisons across any collection.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      openLibrarianWithPrompt(
                        'Recommend three atmospheric novels from the Novels & Fiction collection.'
                      )
                    }
                    className="px-3.5 py-2 text-xs font-medium bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:border-[#1B3B6F] dark:hover:border-[#D4A373] transition-colors whitespace-nowrap"
                  >
                    Literary Novels
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openLibrarianWithPrompt(
                        'Recommend books about architecture, stone, and natural daylight.'
                      )
                    }
                    className="px-3.5 py-2 text-xs font-medium bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:border-[#1B3B6F] dark:hover:border-[#D4A373] transition-colors whitespace-nowrap"
                  >
                    Architecture & Light
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openLibrarianWithPrompt(
                        'What botany or natural history illustrations are available?'
                      )
                    }
                    className="px-3.5 py-2 text-xs font-medium bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:border-[#1B3B6F] dark:hover:border-[#D4A373] transition-colors whitespace-nowrap"
                  >
                    Botanical Plates
                  </button>
                  <button
                    type="button"
                    onClick={() => openLibrarianWithPrompt()}
                    className="px-4 py-2 text-xs font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] transition-colors flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span>Open Reference Desk</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>

            {/* Spotify-Style "You Might Also Like" Recommendations */}
            <ForYouSection
              shelves={forYouShelves}
              onInspectBook={(book) => setInspectedBook(book)}
              onOpenReadingRoom={handleOpenReadingRoom}
            />

            {/* Full Library Stacks & Filters */}
            <section
              id="catalog-stacks"
              className="max-w-7xl mx-auto px-6 sm:px-10 pb-20 space-y-8"
            >
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-5">
                <div>
                  <p className="text-xs uppercase tracking-widest text-stone-500 dark:text-stone-400 mb-1">
                    Catalogue Raisonne
                  </p>
                  <h2 className="font-serif text-3xl font-semibold text-stone-900 dark:text-stone-100">
                    The Stacks
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label htmlFor="availability-filter" className="sr-only">
                    Filter by availability
                  </label>
                  <select
                    id="availability-filter"
                    value={selectedAvailability}
                    onChange={(e) =>
                      setSelectedAvailability(
                        e.target.value as 'All' | 'Readable' | AvailabilityStatus
                      )
                    }
                    className="bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs text-stone-800 dark:text-stone-200 focus:outline-none focus:border-[#1B3B6F] dark:focus:border-[#D4A373]"
                  >
                    <option value="All">All Availability</option>
                    <option value="Readable">Available to Read (Full Text)</option>
                    <option value="Available">Available</option>
                    <option value="Digital Edition">Digital Edition</option>
                    <option value="Reading Room Only">Reading Room Only</option>
                  </select>

                  <label htmlFor="catalog-sort" className="sr-only">
                    Sort catalog
                  </label>
                  <select
                    id="catalog-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs text-stone-800 dark:text-stone-200 focus:outline-none focus:border-[#1B3B6F] dark:focus:border-[#D4A373]"
                  >
                    <option value="featured">Curatorial Order</option>
                    <option value="title-asc">Title (A–Z)</option>
                    <option value="year-asc">Publication Year (Oldest)</option>
                    <option value="year-desc">Publication Year (Newest)</option>
                  </select>
                </div>
              </div>

              {/* Collection Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(['All', ...COLLECTIONS] as const).map((col) => {
                  const active = selectedCollection === col;
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setSelectedCollection(col)}
                      className={`px-3.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100'
                          : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:border-stone-400 dark:hover:border-stone-600'
                      }`}
                    >
                      {col}
                    </button>
                  );
                })}
              </div>

              {/* Results Count */}
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span className="tabular-nums">
                  Showing {filteredBooks.length} of {LIBRARY_CATALOG.length}{' '}
                  volumes
                </span>
                {(searchQuery ||
                  selectedCollection !== 'All' ||
                  selectedAvailability !== 'All') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCollection('All');
                      setSelectedAvailability('All');
                    }}
                    className="text-[#1B3B6F] hover:underline"
                  >
                    Reset Filters
                  </button>
                )}
              </div>

              {/* Catalog Grid */}
              {filteredBooks.length === 0 ? (
                <ExternalBooksSection
                  searchQuery={searchQuery}
                  onResetFilters={() => {
                    setSearchQuery('');
                    setSelectedCollection('All');
                    setSelectedAvailability('All');
                  }}
                  onAskLibrarian={openLibrarianWithPrompt}
                  onInspectExternalBook={setInspectedExternalBook}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredBooks.map((book) => {
                    const entry = shelfMap[book.id];
                    return (
                      <article
                        key={book.id}
                        className="group bg-white dark:bg-[#1C1C20] border border-stone-200 dark:border-stone-800 flex flex-col justify-between transition-colors hover:border-stone-400 dark:hover:border-stone-600"
                      >
                        <div className="p-6 space-y-5">
                          <button
                            type="button"
                            onClick={() => setInspectedBook(book)}
                            className="w-full block text-left"
                          >
                            <BookCover book={book} size="md" />
                          </button>

                          <div className="space-y-2">
                            {/* Zero-Pill Unboxed Metadata Line */}
                            <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 truncate">
                              <span className="truncate">{book.collection}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums shrink-0">
                                {book.year}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono shrink-0">
                                {book.callNumber}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => setInspectedBook(book)}
                              className="text-left block"
                            >
                              <h3 className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100 group-hover:text-[#1B3B6F] dark:group-hover:text-[#D4A373] transition-colors leading-snug text-balance">
                                {book.title}
                              </h3>
                            </button>

                            <p className="text-xs font-medium text-stone-700 dark:text-stone-300">
                              {book.author} ·{' '}
                              <span className="text-amber-700 dark:text-amber-400 font-medium">
                                ★ {book.onlineRating.toFixed(1)}
                              </span>{' '}
                              ·{' '}
                              <span className="text-stone-500 dark:text-stone-400 font-normal tabular-nums">
                                {((book.downloadCount + book.onlineReaderCount + (bookStats.readerCounts[book.id] ?? 0)) / 1000).toFixed(1)}k readers
                              </span>
                            </p>

                            <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed line-clamp-2">
                              {book.synopsis}
                            </p>
                          </div>
                        </div>

                        <div className="px-6 py-3.5 border-t border-stone-200/80 dark:border-stone-800 flex items-center justify-between gap-4 text-xs">
                          {book.hasFullText ? (
                            <span className="inline-flex items-center gap-1.5 font-medium text-[#1C4532] dark:text-emerald-400">
                              <BookOpen className="w-3.5 h-3.5 shrink-0" />
                              <span>Available to Read</span>
                            </span>
                          ) : (
                            <span className="text-stone-500 dark:text-stone-400">
                              {book.availability}
                            </span>
                          )}

                          <div className="flex items-center gap-3 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (entry && entry.status === 'saved') {
                                  void removeShelfEntry(book.id);
                                } else if (!entry) {
                                  void upsertShelfEntry(book.id, {
                                    status: 'saved',
                                  });
                                } else {
                                  setActiveSection('shelf');
                                }
                              }}
                              className={`flex items-center gap-1 font-medium transition-colors whitespace-nowrap ${
                                entry
                                  ? 'text-[#1C4532] dark:text-emerald-400'
                                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                              }`}
                            >
                              {entry ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>
                                    {entry.status === 'borrowed'
                                      ? 'On Loan'
                                      : entry.status === 'finished'
                                        ? 'Finished'
                                        : 'Saved'}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Bookmark className="w-3.5 h-3.5" />
                                  <span>Save</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => setInspectedBook(book)}
                              className="font-medium text-[#1B3B6F] hover:underline whitespace-nowrap"
                            >
                              Inspect
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {activeSection === 'collections' && (
          <section className="max-w-7xl mx-auto px-6 sm:px-10 py-12 space-y-10">
            <div className="border-b border-stone-200 pb-6">
              <p className="text-xs uppercase tracking-widest text-stone-500 mb-2">
                Curatorial Departments
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-stone-900 text-balance">
                Library Collections
              </h1>
              <p className="text-base text-stone-600 mt-2 max-w-2xl leading-relaxed">
                Each Athenaeum department gathers primary monographs, field
                studies, and critical essays into an open reference sequence.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {COLLECTIONS.map((col, idx) => {
                const colBooks = LIBRARY_CATALOG.filter(
                  (b) => b.collection === col
                );
                return (
                  <div
                    key={col}
                    className="bg-white dark:bg-[#1C1C20] border border-stone-200 dark:border-stone-800 p-7 flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-mono">
                        <span>0{idx + 1}.</span>
                        <span className="tabular-nums">
                          {colBooks.length} Volumes
                        </span>
                      </div>
                      <h2 className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100">
                        {col}
                      </h2>
                      <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                        {COLLECTION_DESCRIPTIONS[col]}
                      </p>

                      <ul className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-1.5 text-xs text-stone-700 dark:text-stone-300">
                        {colBooks.map((b) => (
                          <li key={b.id} className="truncate">
                            <button
                              type="button"
                              onClick={() => setInspectedBook(b)}
                              className="hover:text-[#1B3B6F] dark:hover:text-[#D4A373] hover:underline text-left truncate max-w-full"
                            >
                              {b.title.split(':')[0]} ({b.year})
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCollection(col);
                          setActiveSection('catalog');
                        }}
                        className="text-xs font-medium text-[#1B3B6F] dark:text-[#D4A373] hover:underline flex items-center gap-1 whitespace-nowrap"
                      >
                        <span>View in Catalog</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openLibrarianWithPrompt(
                            `Give me an overview of the ${col} collection and suggest where to start.`
                          )
                        }
                        className="text-xs text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 whitespace-nowrap"
                      >
                        Ask Clara
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {activeSection === 'reading-room' && (
          <ReadingRoomView
            activeBook={readingRoomBook}
            shelfMap={shelfMap}
            readingHistory={readingHistory}
            userRating={ratingsMap[readingRoomBook.id] ?? 0}
            onRateBook={rateBook}
            themePrefs={themePrefs}
            onUpdateThemePrefs={updateThemePrefs}
            onRecordReadingProgress={recordReadingProgress}
            onSelectBook={(book) => setReadingRoomBook(book)}
            onUpsertShelf={(bookId, updates) =>
              upsertShelfEntry(bookId, updates)
            }
            onAskLibrarian={handleAskAboutBook}
          />
        )}

        {activeSection === 'shelf' && (
          <MyShelfView
            patron={patron}
            authError={authError}
            shelfMap={shelfMap}
            readingHistory={readingHistory}
            onOpenLogin={() => setIsLoginOpen(true)}
            onSignOut={handleSignOut}
            onInspectBook={(book) => setInspectedBook(book)}
            onOpenReadingRoom={handleOpenReadingRoom}
            onUpsertShelf={upsertShelfEntry}
            onRemoveShelf={removeShelfEntry}
            onBrowseCatalog={() => setActiveSection('catalog')}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-[#111113]">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-500">
          <div className="flex items-center gap-3">
            <span className="font-serif text-base font-semibold text-stone-900">
              Athenaeum
            </span>
            <span aria-hidden="true">·</span>
            <span>Digital Archive & Reference Desk</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveSection('catalog')}
              className="hover:text-stone-900 transition-colors"
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('collections')}
              className="hover:text-stone-900 transition-colors"
            >
              Collections
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('reading-room')}
              className="hover:text-stone-900 transition-colors"
            >
              Reading Room
            </button>
            <button
              type="button"
              onClick={() => openLibrarianWithPrompt()}
              className="hover:text-stone-900 transition-colors"
            >
              Ask Librarian
            </button>
          </div>
        </div>
      </footer>

      {/* Book Dossier Modal */}
      <BookDetailModal
        book={inspectedBook}
        shelfEntry={inspectedBook ? shelfMap[inspectedBook.id] : undefined}
        hasRead={
          inspectedBook
            ? shelfMap[inspectedBook.id]?.status === 'finished' ||
              Boolean(readingHistory[inspectedBook.id]?.finished) ||
              (ratingsMap[inspectedBook.id] ?? 0) > 0
            : false
        }
        userRating={inspectedBook ? ratingsMap[inspectedBook.id] ?? 0 : 0}
        readerCount={inspectedBook ? bookStats.readerCounts[inspectedBook.id] ?? 0 : 0}
        avgRating={inspectedBook ? bookStats.avgRatings[inspectedBook.id] : undefined}
        onRateBook={rateBook}
        onClose={() => setInspectedBook(null)}
        onUpsertShelf={upsertShelfEntry}
        onRemoveShelf={removeShelfEntry}
        onAskLibrarian={handleAskAboutBook}
        onOpenReadingRoom={handleOpenReadingRoom}
      />

      {/* External Book Modal */}
      <ExternalBookModal
        book={inspectedExternalBook}
        onClose={() => setInspectedExternalBook(null)}
        onAskLibrarian={(book) => {
          setInspectedExternalBook(null);
          openLibrarianWithPrompt(
            `I found "${book.title}" by ${book.author} in ${book.source} because it isn't in the Athenaeum stacks. Can you tell me about it or suggest similar volumes in the Athenaeum catalog?`
          );
        }}
      />

      {/* AI Librarian Drawer */}
      <LibrarianDrawer
        isOpen={isLibrarianOpen}
        onClose={() => setIsLibrarianOpen(false)}
        messages={messages}
        threads={threads}
        activeThreadId={activeThreadId}
        isSignedIn={Boolean(patron)}
        shelfMap={shelfMap}
        ratingsMap={ratingsMap}
        bookStats={bookStats}
        onRateBook={rateBook}
        pendingPrompt={pendingLibrarianPrompt}
        activeBookId={
          inspectedBook?.id ||
          (activeSection === 'reading-room' ? readingRoomBook.id : null)
        }
        onClearPendingPrompt={() => setPendingLibrarianPrompt(null)}
        onPersistChatPair={appendChatPair}
        onNewThread={startNewThread}
        onSelectThread={selectThread}
        onInspectBook={(book) => {
          setIsLibrarianOpen(false);
          setInspectedBook(book);
        }}
        onUpsertShelf={upsertShelfEntry}
      />

      {/* Patron Login Modal */}
      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        authError={authError}
        onClearError={() => setAuthError(null)}
        onLogin={handleLogin}
        onRegister={handleRegister}
      />
    </div>
  );
}
