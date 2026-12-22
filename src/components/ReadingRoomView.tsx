import { useEffect, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MessageSquare,
  Minimize2,
  Moon,
  SlidersHorizontal,
  Star,
  Sun,
  Type,
} from 'lucide-react';
import { LIBRARY_CATALOG, type LibraryBook } from '../data/catalog';
import type {
  ReadingHistoryEntry,
  ShelfEntry,
  ShelfStatus,
  ThemePrefs,
} from '../hooks/useLibraryPersistence';
import { BookCover } from './BookCover';

interface ReadingRoomViewProps {
  activeBook: LibraryBook;
  shelfMap: Record<string, ShelfEntry>;
  readingHistory: Record<string, ReadingHistoryEntry>;
  userRating?: number;
  onRateBook?: (bookId: string, rating: number) => Promise<void>;
  themePrefs: ThemePrefs;
  onUpdateThemePrefs: (partial: Partial<ThemePrefs>) => Promise<void>;
  onRecordReadingProgress: (bookId: string, page: number, totalPages: number) => Promise<void>;
  onSelectBook: (book: LibraryBook) => void;
  onUpsertShelf: (
    bookId: string,
    updates: { status?: ShelfStatus }
  ) => Promise<void>;
  onAskLibrarian: (book: LibraryBook) => void;
}

const READER_THEMES: Record<
  ThemePrefs['readerTheme'],
  {
    label: string;
    surface: string;
    text: string;
    muted: string;
    border: string;
    barBg: string;
    progressTrack: string;
  }
> = {
  light: {
    label: 'Paper',
    surface: 'bg-white',
    text: 'text-stone-900',
    muted: 'text-stone-500',
    border: 'border-stone-200',
    barBg: 'bg-[#FAF9F6]',
    progressTrack: 'bg-stone-200',
  },
  sepia: {
    label: 'Sepia',
    surface: 'bg-[#F4ECD8]',
    text: 'text-[#3B2F23]',
    muted: 'text-[#7A6652]',
    border: 'border-[#DFD2B8]',
    barBg: 'bg-[#ECE1C9]',
    progressTrack: 'bg-[#DFD2B8]',
  },
  dark: {
    label: 'Night',
    surface: 'bg-[#0D1117]',
    text: 'text-[#F0F2F5]',
    muted: 'text-[#A1AAB8]',
    border: 'border-[#30363D]',
    barBg: 'bg-[#090C10]',
    progressTrack: 'bg-[#21262D]',
  },
};

export function ReadingRoomView({
  activeBook,
  shelfMap,
  readingHistory,
  userRating = 0,
  onRateBook,
  themePrefs,
  onUpdateThemePrefs,
  onRecordReadingProgress,
  onSelectBook,
  onUpsertShelf,
  onAskLibrarian,
}: ReadingRoomViewProps) {
  const shelfEntry = shelfMap[activeBook.id];
  const historyEntry = readingHistory[activeBook.id];

  const [readerMode, setReaderMode] = useState<'fulltext' | 'overview'>('fulltext');
  const [page, setPage] = useState<number>(() => historyEntry?.page || 1);
  const [totalPages, setTotalPages] = useState<number>(historyEntry?.totalPages || 1);
  const [paragraphs, setParagraphs] = useState<string[]>([]);
  const [isLoadingText, setIsLoadingText] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);
  const [showAaPanel, setShowAaPanel] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [pageJump, setPageJump] = useState('');

  // Reset / restore page when switching books
  useEffect(() => {
    const savedPage = readingHistory[activeBook.id]?.page || 1;
    setPage(savedPage);
    setTotalPages(readingHistory[activeBook.id]?.totalPages || 1);
    setParagraphs([]);
    setTextError(null);
    setReaderMode('fulltext');
  }, [activeBook.id]);

  // Fetch full text page
  useEffect(() => {
    if (readerMode !== 'fulltext') return;
    let cancelled = false;
    setIsLoadingText(true);
    setTextError(null);
    fetch(`/api/books/${activeBook.id}/fulltext?page=${page}&pageSize=18`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as {
          paragraphs: string[];
          totalPages: number;
          page: number;
        };
      })
      .then((data) => {
        if (cancelled) return;
        setParagraphs(data.paragraphs);
        setTotalPages(data.totalPages);
        void onRecordReadingProgress(activeBook.id, data.page, data.totalPages);
      })
      .catch(() => {
        if (!cancelled) {
          setTextError('Unable to load the full text right now.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingText(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeBook.id, readerMode, page]);

  // Keyboard arrow navigation (Left / Right)
  useEffect(() => {
    if (readerMode !== 'fulltext') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight' && page < totalPages && !isLoadingText) {
        setPage((p) => Math.min(totalPages, p + 1));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (e.key === 'ArrowLeft' && page > 1 && !isLoadingText) {
        setPage((p) => Math.max(1, p - 1));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [readerMode, page, totalPages, isLoadingText]);

  const rt = READER_THEMES[themePrefs.readerTheme];
  const progressPct = totalPages > 0 ? Math.min(100, Math.round((page / totalPages) * 100)) : 0;

  const lineHeightClass =
    themePrefs.lineHeight === 'compact'
      ? 'leading-[1.55]'
      : themePrefs.lineHeight === 'relaxed'
        ? 'leading-[2.0]'
        : 'leading-[1.8]';

  const widthClass =
    themePrefs.width === 'narrow'
      ? 'max-w-[52ch]'
      : themePrefs.width === 'wide'
        ? 'max-w-[78ch]'
        : 'max-w-[65ch]';

  const handlePageJump = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(pageJump);
    if (Number.isFinite(target) && target >= 1 && target <= totalPages) {
      setPage(Math.round(target));
      setPageJump('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-10 py-8 sm:py-10 space-y-6">
      {/* Top Volume Strip (collapsed in Focus Mode) */}
      {!focusMode && (
        <div className="border-b border-stone-200 dark:border-stone-800 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-widest text-stone-500 dark:text-stone-400 mb-2">
              Kindle-Style Reading Room · Full-Text Edition
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100 leading-tight text-balance">
              {activeBook.title}
            </h1>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-1.5">
              {activeBook.author} · {activeBook.subtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <label htmlFor="reading-room-select" className="sr-only">
              Switch reading room volume
            </label>
            <select
              id="reading-room-select"
              value={activeBook.id}
              onChange={(e) => {
                const found = LIBRARY_CATALOG.find((b) => b.id === e.target.value);
                if (found) onSelectBook(found);
              }}
              className="bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-sm text-stone-800 dark:text-stone-200 focus:outline-none focus:border-[#1B3B6F]"
            >
              {LIBRARY_CATALOG.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title.split(':')[0]} ({b.year < 0 ? `${Math.abs(b.year)} BC` : b.year})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => onAskLibrarian(activeBook)}
              className="px-4 py-2 text-sm font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Discuss with Clara</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Reader Grid */}
      <div
        className={`grid grid-cols-1 ${
          focusMode ? 'max-w-4xl mx-auto' : 'lg:grid-cols-12 gap-8 lg:gap-12'
        } items-start`}
      >
        {/* Reading Canvas */}
        <article
          className={`${focusMode ? 'w-full' : 'lg:col-span-8'} ${rt.surface} ${rt.text} border ${rt.border} transition-colors duration-200 shadow-sm`}
        >
          {/* Kindle Reader Toolbar */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 px-5 sm:px-8 py-3.5 border-b ${rt.border} ${rt.barBg}`}
          >
            <div className="flex items-center gap-2">
              {/* Theme Switcher: Paper / Sepia / Night */}
              <div className={`flex items-center border ${rt.border} overflow-hidden`}>
                <button
                  type="button"
                  onClick={() => void onUpdateThemePrefs({ readerTheme: 'light' })}
                  title="Light Paper Mode"
                  className={`px-2.5 py-1.5 text-xs flex items-center gap-1 transition-colors ${
                    themePrefs.readerTheme === 'light'
                      ? 'bg-[#1B3B6F] text-white'
                      : `${rt.muted} hover:opacity-80`
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Paper</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onUpdateThemePrefs({ readerTheme: 'sepia' })}
                  title="Warm Sepia Mode"
                  className={`px-2.5 py-1.5 text-xs flex items-center gap-1 transition-colors ${
                    themePrefs.readerTheme === 'sepia'
                      ? 'bg-[#8A5A2B] text-white'
                      : `${rt.muted} hover:opacity-80`
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#DFC99B] border border-[#9E8458]" />
                  <span>Sepia</span>
                </button>
                <button
                  type="button"
                  onClick={() => void onUpdateThemePrefs({ readerTheme: 'dark' })}
                  title="Dark Night Mode"
                  className={`px-2.5 py-1.5 text-xs flex items-center gap-1 transition-colors ${
                    themePrefs.readerTheme === 'dark'
                      ? 'bg-[#1B3B6F] text-white'
                      : `${rt.muted} hover:opacity-80`
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Night</span>
                </button>
              </div>

              {/* Aa Typography Toggle */}
              <button
                type="button"
                onClick={() => setShowAaPanel((v) => !v)}
                className={`px-2.5 py-1.5 text-xs font-medium border ${rt.border} flex items-center gap-1.5 ${
                  showAaPanel ? 'bg-[#1B3B6F] text-white' : rt.text
                }`}
              >
                <Type className="w-3.5 h-3.5" />
                <span>Aa</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className={`flex items-center border ${rt.border}`}>
                <button
                  type="button"
                  onClick={() => setReaderMode('fulltext')}
                  className={`px-2.5 py-1.5 text-xs font-medium flex items-center gap-1 ${
                    readerMode === 'fulltext' ? 'bg-[#1B3B6F] text-white' : rt.muted
                  }`}
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Read</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReaderMode('overview')}
                  className={`px-2.5 py-1.5 text-xs font-medium ${
                    readerMode === 'overview' ? 'bg-[#1B3B6F] text-white' : rt.muted
                  }`}
                >
                  Overview
                </button>
              </div>

              <button
                type="button"
                onClick={() => setFocusMode((v) => !v)}
                title={focusMode ? 'Exit Focus Mode' : 'Enter Focus Mode'}
                className={`px-2.5 py-1.5 text-xs border ${rt.border} flex items-center gap-1 ${rt.text}`}
              >
                {focusMode ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Exit Focus</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Focus</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Kindle Aa Typography Settings Drawer */}
          {showAaPanel && (
            <div
              className={`px-5 sm:px-8 py-4 border-b ${rt.border} ${rt.barBg} grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs`}
            >
              <div>
                <p className={`uppercase tracking-wider mb-1.5 ${rt.muted}`}>
                  <SlidersHorizontal className="w-3 h-3 inline mr-1" />
                  Font Size ({themePrefs.fontSize}px)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateThemePrefs({
                        fontSize: Math.max(15, themePrefs.fontSize - 1),
                      })
                    }
                    className={`px-3 py-1 border ${rt.border} font-medium`}
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateThemePrefs({
                        fontSize: Math.min(24, themePrefs.fontSize + 1),
                      })
                    }
                    className={`px-3 py-1 border ${rt.border} font-medium`}
                  >
                    A+
                  </button>
                </div>
              </div>

              <div>
                <p className={`uppercase tracking-wider mb-1.5 ${rt.muted}`}>Typeface</p>
                <div className="flex items-center gap-1.5">
                  {(['serif', 'sans'] as const).map((ff) => (
                    <button
                      key={ff}
                      type="button"
                      onClick={() => void onUpdateThemePrefs({ fontFamily: ff })}
                      className={`px-2.5 py-1 border ${rt.border} capitalize ${
                        themePrefs.fontFamily === ff ? 'bg-[#1B3B6F] text-white' : ''
                      }`}
                    >
                      {ff}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className={`uppercase tracking-wider mb-1.5 ${rt.muted}`}>Spacing</p>
                <div className="flex items-center gap-1.5">
                  {(['compact', 'comfortable', 'relaxed'] as const).map((lh) => (
                    <button
                      key={lh}
                      type="button"
                      onClick={() => void onUpdateThemePrefs({ lineHeight: lh })}
                      className={`px-2 py-1 border ${rt.border} capitalize ${
                        themePrefs.lineHeight === lh ? 'bg-[#1B3B6F] text-white' : ''
                      }`}
                    >
                      {lh}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className={`uppercase tracking-wider mb-1.5 ${rt.muted}`}>Margins</p>
                <div className="flex items-center gap-1.5">
                  {(['narrow', 'standard', 'wide'] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => void onUpdateThemePrefs({ width: w })}
                      className={`px-2 py-1 border ${rt.border} capitalize ${
                        themePrefs.width === w ? 'bg-[#1B3B6F] text-white' : ''
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Reader Body */}
          <div className="p-6 sm:p-12">
            {readerMode === 'fulltext' ? (
              <div className="space-y-8">
                {isLoadingText ? (
                  <p className={`text-sm py-12 text-center ${rt.muted}`}>
                    Turning folio pages…
                  </p>
                ) : textError ? (
                  <p className="text-sm text-red-600 py-8 text-center">{textError}</p>
                ) : (
                  <div
                    style={{ fontSize: `${themePrefs.fontSize}px` }}
                    className={`mx-auto ${widthClass} space-y-5 ${
                      themePrefs.fontFamily === 'serif' ? 'font-serif' : 'font-sans'
                    } ${lineHeightClass}`}
                  >
                    {paragraphs.map((paragraph, idx) => (
                      <p
                        key={`${page}-${idx}`}
                        className={
                          page === 1 && idx === 0
                            ? 'first-letter:text-5xl first-letter:font-serif first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none'
                            : ''
                        }
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>
                )}

                {/* Post-Read Rating Prompt (shown once finished or at the final page) */}
                {onRateBook &&
                  (shelfEntry?.status === 'finished' ||
                    historyEntry?.finished ||
                    (totalPages > 1 && page >= totalPages)) && (
                    <div className={`border ${rt.border} ${rt.barBg} p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
                      <div>
                        <p className="font-serif text-base font-semibold">
                          Finished reading {activeBook.title}?
                        </p>
                        <p className={`text-xs ${rt.muted}`}>
                          Your rating helps Clara tailor future recommendations to your taste.
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => void onRateBook(activeBook.id, star)}
                            aria-label={`Rate ${activeBook.title} ${star} stars`}
                            className="p-1 hover:scale-110 transition-transform"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= userRating
                                  ? 'fill-amber-500 text-amber-500'
                                  : 'text-stone-400 hover:text-amber-500'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Kindle Progress & Page Controls */}
                <div className={`border-t ${rt.border} pt-5 space-y-4`}>
                  <div className="space-y-1.5">
                    <div className={`h-1.5 w-full ${rt.progressTrack} overflow-hidden`}>
                      <div
                        className="h-full bg-[#8A5A2B] transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className={`flex items-center justify-between text-xs ${rt.muted}`}>
                      <span className="tabular-nums">
                        Page {page} of {totalPages} ({progressPct}% complete)
                      </span>
                      <span className="hidden sm:inline">Tip: Use ← / → arrow keys to turn pages</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <form onSubmit={handlePageJump} className="flex items-center gap-1.5 text-xs">
                      <label htmlFor="page-jump" className={rt.muted}>
                        Jump to:
                      </label>
                      <input
                        id="page-jump"
                        type="number"
                        min={1}
                        max={totalPages}
                        value={pageJump}
                        onChange={(e) => setPageJump(e.target.value)}
                        placeholder={String(page)}
                        className={`w-16 px-2 py-1 border ${rt.border} bg-transparent text-xs tabular-nums focus:outline-none`}
                      />
                      <button
                        type="submit"
                        className={`px-2.5 py-1 border ${rt.border} text-xs hover:opacity-80`}
                      >
                        Go
                      </button>
                    </form>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={page <= 1 || isLoadingText}
                        onClick={() => {
                          setPage((p) => Math.max(1, p - 1));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`px-3.5 py-1.5 border ${rt.border} text-xs font-medium disabled:opacity-40 flex items-center gap-1`}
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </button>
                      <button
                        type="button"
                        disabled={page >= totalPages || isLoadingText}
                        onClick={() => {
                          setPage((p) => Math.min(totalPages, p + 1));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`px-3.5 py-1.5 border ${rt.border} text-xs font-medium disabled:opacity-40 flex items-center gap-1`}
                      >
                        <span>Next</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className={`mx-auto ${widthClass} space-y-6`}>
                <p className="font-serif text-xl leading-relaxed">{activeBook.synopsis}</p>
                <p className={`text-sm leading-relaxed ${rt.muted}`}>{activeBook.curatorNote}</p>
              </div>
            )}
          </div>
        </article>

        {/* Margin Sidebar (hidden in Focus Mode) */}
        {!focusMode && (
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-5">
              <div className="flex items-start gap-4">
                <div className="w-20 shrink-0">
                  <BookCover book={activeBook} size="sm" />
                </div>
                <div className="space-y-1 min-w-0">
                  <p className="text-xs uppercase tracking-widest text-stone-500 dark:text-stone-400">
                    {activeBook.collection}
                  </p>
                  <p className="font-serif text-lg font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                    {activeBook.author}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {activeBook.year < 0 ? `${Math.abs(activeBook.year)} BC` : activeBook.year} ·{' '}
                    {activeBook.readingMinutes} min read
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activeBook.moods.map((m) => (
                  <span
                    key={m}
                    className="text-[11px] px-2 py-0.5 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
                  >
                    {m}
                  </span>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() =>
                    void onUpsertShelf(activeBook.id, {
                      status: shelfEntry?.status === 'finished' ? 'saved' : 'finished',
                    })
                  }
                  className={`w-full py-2 px-3 text-xs font-medium border transition-colors flex items-center justify-center gap-1.5 ${
                    shelfEntry?.status === 'finished'
                      ? 'bg-[#2D5A3C] text-white border-[#2D5A3C]'
                      : 'border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {shelfEntry?.status === 'finished' ? 'Marked as Finished' : 'Mark as Finished'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void onUpsertShelf(activeBook.id, {
                      status: shelfEntry?.status === 'borrowed' ? 'saved' : 'borrowed',
                    })
                  }
                  className="w-full py-2 px-3 text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>
                    {shelfEntry ? `On Shelf (${shelfEntry.status})` : 'Save to My Shelf'}
                  </span>
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
