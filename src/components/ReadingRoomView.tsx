import { Bookmark, Check, MessageSquare } from 'lucide-react';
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
                {b.title.split(':')[0]} ({b.year})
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
          <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-widest text-stone-500 border-b border-stone-200 pb-4">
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
                <dd className="text-stone-900">{activeBook.availability}</dd>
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
          </div>
        </aside>
      </div>
    </section>
  );
}
