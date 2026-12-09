import { BookOpen, Compass, Sparkles } from 'lucide-react';
import { getBookById, type LibraryBook } from '../data/catalog';
import type { ForYouShelf } from '../hooks/useLibraryPersistence';
import { BookCover } from './BookCover';

interface ForYouSectionProps {
  shelves: ForYouShelf[];
  onInspectBook: (book: LibraryBook) => void;
  onOpenReadingRoom: (book: LibraryBook) => void;
}

function renderInlineItalics(text: string) {
  const parts = text.split(/(\*[^*]+\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('*') && part.endsWith('*') && part.length > 2 ? (
      <em key={idx} className="italic">
        {part.slice(1, -1)}
      </em>
    ) : (
      part
    )
  );
}

export function ForYouSection({
  shelves,
  onInspectBook,
  onOpenReadingRoom,
}: ForYouSectionProps) {
  if (!shelves || shelves.length === 0) return null;

  return (
    <section
      aria-labelledby="for-you-heading"
      className="max-w-7xl mx-auto px-6 sm:px-10 py-10 border-b border-stone-200 dark:border-stone-800 space-y-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#8A5A2B] dark:text-[#D4A373] flex items-center gap-1.5 mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Personalized Taste Profile · Local Hybrid Model</span>
          </p>
          <h2
            id="for-you-heading"
            className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100"
          >
            You Might Also Like
          </h2>
        </div>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          Updates automatically as you read, save, and finish books.
        </p>
      </div>

      <div className="space-y-8">
        {shelves.map((shelf) => (
          <div key={shelf.id} className="space-y-4">
            <div>
              <h3 className="font-serif text-xl font-semibold text-stone-900 dark:text-stone-100">
                {shelf.title}
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">{shelf.subtitle}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {shelf.picks.map((pick) => {
                const localBook = pick.external ? undefined : getBookById(pick.id);
                return (
                  <div
                    key={`${shelf.id}-${pick.id}`}
                    className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-4 flex flex-col justify-between gap-4 overflow-hidden hover:border-stone-400 dark:hover:border-stone-600 transition-colors"
                  >
                    <div className="flex gap-3.5 items-start">
                      {localBook ? (
                        <button
                          type="button"
                          onClick={() => onInspectBook(localBook)}
                          className="w-20 shrink-0 group text-left"
                        >
                          <BookCover book={localBook} size="sm" />
                        </button>
                      ) : (
                        <div className="w-20 aspect-[3/4] shrink-0 bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 flex flex-col items-center justify-center p-2 text-center">
                          <Compass className="w-4 h-4 text-[#8A5A2B] dark:text-[#D4A373] mb-1" />
                          <span className="text-[9px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                            External
                          </span>
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 whitespace-nowrap bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300">
                            {pick.external ? 'External' : 'In Library'}
                          </span>
                        </div>
                        <h4 className="font-serif text-base font-semibold text-stone-900 dark:text-stone-100 leading-snug line-clamp-2">
                          {pick.title}
                        </h4>
                        <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                          {pick.author} · {pick.year < 0 ? `${Math.abs(pick.year)} BC` : pick.year}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed line-clamp-3">
                      {renderInlineItalics(pick.reason)}
                      {pick.reason.trim().endsWith('.') ? '' : '.'}
                    </p>

                    {localBook ? (
                      <div className="flex items-center gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                        <button
                          type="button"
                          onClick={() => onOpenReadingRoom(localBook)}
                          className="flex-1 px-2.5 py-1.5 text-xs font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] transition-colors flex items-center justify-center gap-1.5"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Read Now</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectBook(localBook)}
                          className="px-2.5 py-1.5 text-xs font-medium border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                        >
                          Details
                        </button>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-stone-100 dark:border-stone-800 text-[11px] text-stone-500 dark:text-stone-400">
                        {pick.collection} · External recommendation
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
