import { useEffect, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';
import { LIBRARY_CATALOG, type LibraryBook } from '../data/catalog';
import type { ShelfEntry, ShelfStatus } from '../hooks/useLibraryPersistence';
import { BookCover } from './BookCover';

interface ReadingRoomViewProps {
  activeBook: LibraryBook;
  shelfMap: Record<string, ShelfEntry>;
  onSelectBook: (book: LibraryBook) => void;
  onUpsertShelf: (
    bookId: string,
    updates: { status?: ShelfStatus }
  ) => Promise<void>;
  onAskLibrarian: (book: LibraryBook) => void;
}

export function ReadingRoomView({
  activeBook,
  shelfMap,
  onSelectBook,
  onUpsertShelf,
  onAskLibrarian,
}: ReadingRoomViewProps) {
  const shelfEntry = shelfMap[activeBook.id];
  const [readerMode, setReaderMode] = useState<'overview' | 'fulltext'>(
    activeBook.hasFullText ? 'fulltext' : 'overview'
  );
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [paragraphs, setParagraphs] = useState<string[]>([]);
  const [isLoadingText, setIsLoadingText] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
    setParagraphs([]);
    setTextError(null);
    setReaderMode(activeBook.hasFullText ? 'fulltext' : 'overview');
  }, [activeBook.id, activeBook.hasFullText]);

  useEffect(() => {
    if (!activeBook.hasFullText || readerMode !== 'fulltext') return;
    let cancelled = false;
    setIsLoadingText(true);
    setTextError(null);
    fetch(`/api/books/${activeBook.id}/fulltext?page=${page}&pageSize=18`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as {
          paragraphs: string[];
          totalPages: number;
        };
      })
      .then((data) => {
        if (cancelled) return;
        setParagraphs(data.paragraphs);
        setTotalPages(data.totalPages);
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
  }, [activeBook.id, activeBook.hasFullText, readerMode, page]);

  return (
    <section className="max-w-7xl mx-auto px-6 sm:px-10 py-12 space-y-10">
      {/* Volume Selector Strip */}
      <div className="border-b border-stone-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-stone-500 mb-2">
            Digital Reading Room · Archival Folio View
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-stone-900 leading-tight text-balance">
            {activeBook.title}
          </h1>
          <p className="text-base text-stone-600 mt-2">
            {activeBook.subtitle}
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
              const found = LIBRARY_CATALOG.find(
                (b) => b.id === e.target.value
              );
              if (found) onSelectBook(found);
            }}
            className="bg-white border border-stone-300 px-3.5 py-2 text-sm text-stone-800 focus:outline-none focus:border-[#1B3B6F]"
          >
            {LIBRARY_CATALOG.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title.split(':')[0]} ({b.year}){b.hasFullText ? ' — Available to Read' : ''}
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

      {/* Pattern D: Asymmetric Reading Canvas (70% Main Column / 30% Margin Sidebar) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <article className="lg:col-span-8 bg-white border border-stone-200 p-8 sm:p-12 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs uppercase tracking-widest text-stone-500 border-b border-stone-200 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <span>{activeBook.author}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {activeBook.callNumber}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {activeBook.readingMinutes} min read
              </span>
            </div>

            {activeBook.hasFullText && (
              <div className="flex items-center border border-stone-200 bg-[#FAF9F6]">
                <button
                  type="button"
                  onClick={() => setReaderMode('fulltext')}
                  className={`px-3 py-1.5 text-[11px] font-medium transition-colors flex items-center gap-1.5 ${
                    readerMode === 'fulltext'
                      ? 'bg-[#1B3B6F] text-white'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Full Text</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReaderMode('overview')}
                  className={`px-3 py-1.5 text-[11px] font-medium transition-colors ${
                    readerMode === 'overview'
                      ? 'bg-[#1B3B6F] text-white'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  Overview
                </button>
              </div>
            )}
          </div>

          {activeBook.hasFullText && readerMode === 'fulltext' ? (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 bg-[#FAF9F6] border border-stone-200 px-4 py-2.5 text-xs text-stone-600">
                <span>
                  Public-Domain Edition · Page{' '}
                  <strong className="text-stone-900 tabular-nums">{page}</strong>{' '}
                  of{' '}
                  <strong className="text-stone-900 tabular-nums">
                    {totalPages}
                  </strong>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1 || isLoadingText}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 border border-stone-300 bg-white text-stone-800 hover:bg-stone-100 disabled:opacity-40 flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages || isLoadingText}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 border border-stone-300 bg-white text-stone-800 hover:bg-stone-100 disabled:opacity-40 flex items-center gap-1"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {isLoadingText ? (
                <p className="text-sm text-stone-500 py-8">
                  Turning folio pages…
                </p>
              ) : textError ? (
                <p className="text-sm text-red-700 py-4">{textError}</p>
              ) : (
                <div className="space-y-5 font-serif text-lg sm:text-[20px] text-stone-800 leading-[1.8] max-w-prose">
                  {paragraphs.map((paragraph, idx) => (
                    <p
                      key={`${page}-${idx}`}
                      className={
                        page === 1 && idx === 0
                          ? 'first-letter:text-6xl first-letter:font-serif first-letter:font-semibold first-letter:float-left first-letter:mr-3.5 first-letter:mt-1 first-letter:leading-none'
                          : ''
                      }
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-4 border-t border-stone-200 pt-5 text-xs text-stone-600">
                <span className="tabular-nums">
                  Page {page} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || isLoadingText}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-3 py-1.5 border border-stone-300 bg-white text-stone-800 hover:bg-stone-100 disabled:opacity-40 flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Previous Page</span>
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages || isLoadingText}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-3 py-1.5 border border-stone-300 bg-white text-stone-800 hover:bg-stone-100 disabled:opacity-40 flex items-center gap-1"
                  >
                    <span>Next Page</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-6 font-serif text-xl sm:text-[22px] text-stone-800 leading-[1.75] max-w-prose">
                {activeBook.excerpt.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === 0
                        ? 'first-letter:text-6xl first-letter:font-serif first-letter:font-semibold first-letter:float-left first-letter:mr-3.5 first-letter:mt-1 first-letter:leading-none'
                        : ''
                    }
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              <blockquote className="py-6 border-y border-stone-200 font-serif italic text-2xl text-stone-700 leading-relaxed max-w-prose">
                “{activeBook.curatorNote}”
              </blockquote>

              <div className="pt-2">
                <h2 className="text-xs uppercase tracking-widest text-stone-500 font-sans mb-2">
                  Synopsis & Context
                </h2>
                <p className="text-base text-stone-700 leading-relaxed max-w-prose">
                  {activeBook.synopsis}
                </p>
              </div>
            </>
          )}
        </article>

        {/* 30% Margin Sidebar */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-[#F2EFE9] border border-stone-200 p-6">
            <BookCover book={activeBook} size="md" />
            <p className="text-xs font-serif italic text-stone-600 mt-3">
              Fig. 1 — {activeBook.publisher}, {activeBook.year} edition.
            </p>
          </div>

          <div className="bg-white border border-stone-200 p-6 space-y-4">
            <h3 className="text-xs uppercase tracking-widest text-stone-500">
              Accession Record
            </h3>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-4 border-b border-stone-100 pb-2">
                <dt className="text-stone-500">Collection</dt>
                <dd className="text-stone-900 font-medium text-right">
                  {activeBook.collection}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-stone-100 pb-2">
                <dt className="text-stone-500">Call Number</dt>
                <dd className="font-mono text-stone-900">
                  {activeBook.callNumber}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-stone-100 pb-2">
                <dt className="text-stone-500">Language</dt>
                <dd className="text-stone-900">{activeBook.language}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Availability</dt>
                <dd
                  className={
                    activeBook.hasFullText
                      ? 'text-[#1C4532] font-medium'
                      : 'text-stone-900'
                  }
                >
                  {activeBook.hasFullText
                    ? 'Available to Read (Full Text)'
                    : activeBook.availability}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() =>
                void onUpsertShelf(activeBook.id, {
                  status: shelfEntry?.status ?? 'saved',
                })
              }
              className={`w-full px-4 py-2.5 text-xs font-medium border transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                shelfEntry
                  ? 'bg-[#1C4532] text-white border-[#1C4532]'
                  : 'border-stone-300 text-stone-800 hover:bg-stone-100'
              }`}
            >
              {shelfEntry ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved on Your Shelf</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Save to Reading Shelf</span>
                </>
              )}
            </button>
            {activeBook.openLibraryUrl && (
              <a
                href={activeBook.openLibraryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-4 py-2 text-xs font-medium border border-stone-300 text-stone-700 hover:bg-stone-100 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View on Open Library</span>
              </a>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
