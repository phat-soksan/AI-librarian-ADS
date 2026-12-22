import { useState } from 'react';
import { BookOpen, Check, Clock, LogIn, LogOut, Trash2 } from 'lucide-react';
import { getBookById, type LibraryBook } from '../data/catalog';
import type {
  PatronProfile,
  ReadingHistoryEntry,
  ShelfEntry,
  ShelfStatus,
} from '../hooks/useLibraryPersistence';
import { BookCover } from './BookCover';

interface MyShelfViewProps {
  patron: PatronProfile | null;
  authError: string | null;
  shelfMap: Record<string, ShelfEntry>;
  readingHistory: Record<string, ReadingHistoryEntry>;
  onOpenLogin: () => void;
  onSignOut: () => Promise<void>;
  onInspectBook: (book: LibraryBook) => void;
  onOpenReadingRoom: (book: LibraryBook) => void;
  onUpsertShelf: (
    bookId: string,
    updates: {
      status?: ShelfStatus;
      note?: string;
      progressPercent?: number;
      dueDate?: string;
    }
  ) => Promise<void>;
  onRemoveShelf: (bookId: string) => Promise<void>;
  onBrowseCatalog: () => void;
}

export function MyShelfView({
  patron,
  authError,
  shelfMap,
  readingHistory,
  onOpenLogin,
  onSignOut,
  onInspectBook,
  onOpenReadingRoom,
  onUpsertShelf,
  onRemoveShelf,
  onBrowseCatalog,
}: MyShelfViewProps) {
  const [filter, setFilter] = useState<'all' | ShelfStatus>('all');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const entries = Object.values(shelfMap)
    .map((entry) => ({
      entry,
      book: getBookById(entry.bookId),
    }))
    .filter((pair): pair is { entry: ShelfEntry; book: LibraryBook } =>
      Boolean(pair.book)
    )
    .sort((a, b) => b.entry.updatedAtMs - a.entry.updatedAtMs);

  const borrowedCount = entries.filter(
    (e) => e.entry.status === 'borrowed'
  ).length;
  const savedCount = entries.filter((e) => e.entry.status === 'saved').length;
  const finishedCount = entries.filter(
    (e) => e.entry.status === 'finished'
  ).length;

  const filteredEntries =
    filter === 'all'
      ? entries
      : entries.filter((item) => item.entry.status === filter);

  return (
    <section className="max-w-7xl mx-auto px-6 sm:px-10 py-12 space-y-10">
      {/* Patron Account Banner */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <p className="text-xs uppercase tracking-widest text-stone-500 dark:text-stone-400">
            Patron Circulation Card
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
            {patron
              ? `${patron.displayName}’s Reading Shelf`
              : 'Personal Reading Shelf'}
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 max-w-2xl leading-relaxed">
            {patron
              ? 'Your reading history, borrowed volumes, margin notes, and taste profile are saved to your patron cookie session.'
              : 'Your shelf is saved on this device. Sign in with a Patron Card to track your reading history in cookies and get personalized recommendations.'}
          </p>
          {authError && (
            <p className="text-xs text-red-700 dark:text-red-400 mt-1">{authError}</p>
          )}
        </div>

        <div className="shrink-0">
          {patron ? (
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="px-4 py-2.5 text-sm font-medium border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out (@{patron.username})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-5 py-2.5 text-sm font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              <span>Patron Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Recent Reading History */}
      {Object.keys(readingHistory).length > 0 && (
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#8A5A2B]" />
              <span>Recently Read</span>
            </h2>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {Object.keys(readingHistory).length} volumes tracked
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.values(readingHistory)
              .sort((a, b) => b.lastReadAtMs - a.lastReadAtMs)
              .slice(0, 6)
              .map((hist) => {
                const b = getBookById(hist.bookId);
                if (!b) return null;
                return (
                  <button
                    key={hist.bookId}
                    type="button"
                    onClick={() => onOpenReadingRoom(b)}
                    className="text-left p-3.5 border border-stone-200 dark:border-stone-800 hover:border-stone-400 dark:hover:border-stone-600 transition-colors space-y-2"
                  >
                    <p className="font-serif text-base font-semibold text-stone-900 dark:text-stone-100 truncate">
                      {b.title}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      Page {hist.page} of {hist.totalPages} · {hist.progressPercent}%
                      {hist.finished ? ' · Completed' : ''}
                    </p>
                    <div className="h-1 bg-stone-200 dark:bg-stone-800 overflow-hidden">
                      <div
                        className="h-full bg-[#8A5A2B]"
                        style={{ width: `${hist.progressPercent}%` }}
                      />
                    </div>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border-y border-stone-200 py-5 gap-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-stone-500">
            Total on Shelf
          </p>
          <p className="font-serif text-3xl font-semibold text-stone-900 tabular-nums mt-1">
            {entries.length}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-stone-500">
            Currently Borrowed
          </p>
          <p className="font-serif text-3xl font-semibold text-stone-900 tabular-nums mt-1">
            {borrowedCount}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-stone-500">
            Saved for Later
          </p>
          <p className="font-serif text-3xl font-semibold text-stone-900 tabular-nums mt-1">
            {savedCount}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-stone-500">
            Completed
          </p>
          <p className="font-serif text-3xl font-semibold text-stone-900 tabular-nums mt-1">
            {finishedCount}
          </p>
        </div>
      </div>

      {/* Filter Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-stone-200/70">
          {(
            [
              ['all', 'All Volumes'],
              ['borrowed', 'On Loan'],
              ['saved', 'Saved'],
              ['finished', 'Completed'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === key
                  ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State */}
      {filteredEntries.length === 0 ? (
        <div className="bg-white dark:bg-[#1C1C20] border border-stone-200 dark:border-stone-800 p-12 text-center space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100">
            {entries.length === 0
              ? 'Your reading shelf is currently empty'
              : 'No volumes match this filter'}
          </h2>
          <p className="text-sm text-stone-600 dark:text-stone-400 max-w-md mx-auto">
            Browse the Athenaeum catalog to borrow editions, save titles for
            study, or ask Clara Vance for curated recommendations.
          </p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="px-5 py-2.5 text-sm font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] transition-colors whitespace-nowrap"
          >
            Explore Catalog
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEntries.map(({ entry, book }) => {
            const isEditing = editingNoteId === book.id;
            const statusLabel =
              entry.status === 'borrowed'
                ? `On Loan · Due ${entry.dueDate || 'in 14 days'}`
                : entry.status === 'finished'
                  ? 'Completed'
                  : 'Saved to Shelf';

            return (
              <article
                key={book.id}
                className="bg-white dark:bg-[#1C1C20] border border-stone-200 dark:border-stone-800 p-5 sm:p-6 flex flex-col md:flex-row gap-6"
              >
                <button
                  type="button"
                  onClick={() => onInspectBook(book)}
                  className="w-28 shrink-0 group text-left"
                >
                  <BookCover book={book} size="sm" />
                </button>

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-stone-500 dark:text-stone-400 font-mono mb-1">
                        {book.callNumber} · {statusLabel}
                      </p>
                      <button
                        type="button"
                        onClick={() => onInspectBook(book)}
                        className="text-left group"
                      >
                        <h3 className="font-serif text-2xl font-semibold text-stone-900 dark:text-stone-100 group-hover:text-[#1B3B6F] dark:group-hover:text-[#D4A373] transition-colors">
                          {book.title}
                        </h3>
                      </button>
                      <p className="text-sm text-stone-600 dark:text-stone-400 mt-0.5">
                        {book.author} · {book.year}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenReadingRoom(book)}
                        className="px-3.5 py-1.5 text-xs font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] transition-colors flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Read Excerpt</span>
                      </button>

                      {entry.status !== 'finished' && (
                        <button
                          type="button"
                          onClick={() =>
                            void onUpsertShelf(book.id, {
                              status: 'finished',
                              progressPercent: 100,
                              dueDate: '',
                            })
                          }
                          className="px-3.5 py-1.5 text-xs font-medium border border-stone-300 text-stone-800 hover:bg-stone-100 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5 text-[#1C4532]" />
                          <span>Mark Finished</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void onRemoveShelf(book.id)}
                        aria-label={`Remove ${book.title} from shelf`}
                        className="p-2 text-stone-400 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Reading Progress & Margin Note */}
                  <div className="pt-3 border-t border-stone-200/80 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                    <div className="lg:col-span-4 flex items-center gap-3">
                      <label
                        htmlFor={`progress-${book.id}`}
                        className="text-xs text-stone-500 whitespace-nowrap"
                      >
                        Progress
                      </label>
                      <input
                        id={`progress-${book.id}`}
                        type="range"
                        min={0}
                        max={100}
                        step={10}
                        value={entry.progressPercent}
                        onChange={(e) =>
                          void onUpsertShelf(book.id, {
                            progressPercent: Number(e.target.value),
                            status:
                              Number(e.target.value) === 100
                                ? 'finished'
                                : entry.status,
                          })
                        }
                        className="flex-1 accent-[#1B3B6F]"
                      />
                      <span className="font-mono text-xs text-stone-700 tabular-nums w-9 text-right">
                        {entry.progressPercent}%
                      </span>
                    </div>

                    <div className="lg:col-span-8">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={noteDraft}
                            maxLength={2000}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Write a margin note..."
                            className="flex-1 bg-[#FAF9F6] border border-stone-300 px-3 py-1.5 text-xs text-stone-900 focus:outline-none focus:border-[#1B3B6F]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              void onUpsertShelf(book.id, { note: noteDraft });
                              setEditingNoteId(null);
                            }}
                            className="px-3 py-1.5 text-xs font-medium bg-stone-900 text-white hover:bg-stone-800 whitespace-nowrap"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="px-2.5 py-1.5 text-xs text-stone-600 hover:text-stone-900 whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-xs text-stone-600 truncate">
                            {entry.note
                              ? `Note: ${entry.note}`
                              : 'No margin note recorded.'}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(book.id);
                              setNoteDraft(entry.note);
                            }}
                            className="text-xs font-medium text-[#1B3B6F] hover:underline whitespace-nowrap shrink-0"
                          >
                            {entry.note ? 'Edit Note' : 'Add Note'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
