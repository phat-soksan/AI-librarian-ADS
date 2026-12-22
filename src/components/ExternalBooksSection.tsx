import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type { ExternalBook } from '../lib/externalBookSearch';

interface ExternalBooksSectionProps {
  searchQuery: string;
  onResetFilters: () => void;
  onAskLibrarian: (prompt?: string) => void;
  onInspectExternalBook: (book: ExternalBook) => void;
}

function ExternalBookCard({
  book,
  onInspect,
}: {
  book: ExternalBook;
  onInspect: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const showCover = Boolean(book.coverUrl) && !imageFailed;

  return (
    <article className="group bg-white dark:bg-[#1C1C20] border border-stone-200 dark:border-stone-800 flex flex-col justify-between transition-colors hover:border-stone-400 dark:hover:border-stone-600">
      <div className="p-6 space-y-5">
        <button
          type="button"
          onClick={onInspect}
          className="w-full block text-left"
        >
          {showCover ? (
            <div className="relative w-full aspect-[3/4] overflow-hidden bg-stone-200 border border-stone-200/80">
              <img
                src={book.coverUrl}
                alt={`Cover of ${book.title}`}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
          ) : (
            <div className="relative w-full aspect-[3/4] overflow-hidden p-4 flex flex-col justify-between select-none border border-black/10 bg-[#24303C] text-[#F4EFE6]">
              <div className="w-full h-full border border-[#C9A86A]/40 p-3.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] tracking-widest uppercase text-[#C9A86A] truncate">
                    {book.source}
                  </span>
                  {book.year && (
                    <span className="font-mono text-[10px] tabular-nums text-[#C9A86A]">
                      {book.year}
                    </span>
                  )}
                </div>
                <div className="my-auto py-3 flex flex-col items-center text-center gap-3">
                  <BookOpen className="w-10 h-10 text-[#C9A86A] opacity-80" />
                  <h4 className="font-serif font-semibold text-lg leading-snug text-balance">
                    {book.title.split(':')[0]}
                  </h4>
                </div>
                <div className="pt-2 border-t border-[#C9A86A]/30 text-center">
                  <p className="text-[11px] tracking-wide opacity-85 truncate">
                    {book.author}
                  </p>
                </div>
              </div>
            </div>
          )}
        </button>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-stone-500 truncate">
            <span className="text-[#1B3B6F] font-medium shrink-0">
              {book.source}
            </span>
            {book.year && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums shrink-0">{book.year}</span>
              </>
            )}
            {book.readableOnline && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#1C4532] truncate">Readable Online</span>
              </>
            )}
          </div>

          <h3 className="font-serif text-xl font-semibold text-stone-900 leading-snug">
            <button
              type="button"
              onClick={onInspect}
              className="text-left hover:text-[#1B3B6F] transition-colors"
            >
              {book.title}
            </button>
          </h3>

          <p className="text-sm text-stone-600">{book.author}</p>

          {book.subjects.length > 0 && (
            <p className="text-xs text-stone-500 line-clamp-2 pt-1">
              {book.subjects.slice(0, 3).join(' · ')}
            </p>
          )}
        </div>
      </div>

      <div className="px-6 py-3.5 border-t border-stone-100 bg-[#FAF9F6]/60 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onInspect}
          className="text-xs font-medium text-[#1B3B6F] hover:underline flex items-center gap-1"
        >
          <span>Inspect Edition</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <a
          href={book.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-stone-700 hover:text-stone-900 flex items-center gap-1"
        >
          <span>Open Source</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </article>
  );
}

export function ExternalBooksSection({
  searchQuery,
  onResetFilters,
  onAskLibrarian,
  onInspectExternalBook,
}: ExternalBooksSectionProps) {
  const trimmedQuery = searchQuery.trim();
  const [books, setBooks] = useState<ExternalBook[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchedQuery, setSearchedQuery] = useState<string>('');

  const runSearch = useCallback(async (query: string, signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/external-books?q=${encodeURIComponent(query)}&limit=9`,
        { signal }
      );
      const data = (await response.json()) as {
        books?: ExternalBook[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || 'Unable to search external sources.');
      }
      setBooks(Array.isArray(data.books) ? data.books : []);
      setSearchedQuery(query);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setBooks([]);
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach external book archives.'
      );
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (trimmedQuery.length < 2) {
      setBooks([]);
      setError(null);
      setIsLoading(false);
      setSearchedQuery('');
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      void runSearch(trimmedQuery, controller.signal);
    }, 450);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedQuery, runSearch]);

  return (
    <div className="space-y-8">
      <div className="bg-white dark:bg-[#1C1C20] border border-stone-200 dark:border-stone-800 p-8 sm:p-10 text-center space-y-4">
        <h3 className="font-serif text-2xl font-semibold text-stone-900">
          No matching volumes in the Athenaeum stacks
        </h3>
        <p className="text-sm text-stone-600 max-w-lg mx-auto">
          {trimmedQuery.length >= 2
            ? `We found no local holdings for "${trimmedQuery}", so we searched external library archives below. You can also clear your filters or consult Clara Vance.`
            : 'Try clearing your active filters, entering a title or author in the search bar to search external archives, or asking Clara Vance.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 text-xs font-medium border border-stone-300 text-stone-800 hover:bg-stone-100 whitespace-nowrap"
          >
            Show All Volumes
          </button>
          <button
            type="button"
            onClick={() =>
              onAskLibrarian(
                trimmedQuery
                  ? `I searched the catalog for "${trimmedQuery}" and found no local matches. Can you help me find it in external sources or suggest the closest Athenaeum volumes?`
                  : undefined
              )
            }
            className="px-4 py-2 text-xs font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] whitespace-nowrap"
          >
            Ask Librarian Instead
          </button>
        </div>
      </div>

      {trimmedQuery.length >= 2 && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-stone-200 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#1B3B6F] font-medium">
                <Globe className="w-3.5 h-3.5" />
                <span>Interlibrary & External Sources</span>
              </div>
              <h4 className="font-serif text-2xl font-semibold text-stone-900">
                External Archive Results for “{trimmedQuery}”
              </h4>
            </div>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => void runSearch(trimmedQuery)}
              className="self-start sm:self-auto px-3 py-1.5 text-xs font-medium border border-stone-300 text-stone-700 hover:bg-stone-100 disabled:opacity-50 flex items-center gap-1.5"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
              <span>Refresh External Search</span>
            </button>
          </div>

          {isLoading ? (
            <div className="bg-white dark:bg-[#1C1C20] border border-stone-200 dark:border-stone-800 p-12 flex flex-col items-center justify-center gap-3 text-stone-600 dark:text-stone-400">
              <Loader2 className="w-6 h-6 animate-spin text-[#1B3B6F]" />
              <p className="text-sm">
                Searching Open Library & external archives for “{trimmedQuery}”...
              </p>
            </div>
          ) : error ? (
            <div className="bg-white dark:bg-[#1C1C20] border border-stone-200 dark:border-stone-800 p-8 text-center space-y-3">
              <p className="text-sm text-stone-700">{error}</p>
              <button
                type="button"
                onClick={() => void runSearch(trimmedQuery)}
                className="px-4 py-2 text-xs font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58]"
              >
                Retry External Search
              </button>
            </div>
          ) : books.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {books.map((book) => (
                <ExternalBookCard
                  key={book.id}
                  book={book}
                  onInspect={() => onInspectExternalBook(book)}
                />
              ))}
            </div>
          ) : (
            searchedQuery === trimmedQuery && (
              <div className="bg-white dark:bg-[#1C1C20] border border-stone-200 dark:border-stone-800 p-8 text-center text-sm text-stone-600 dark:text-stone-400">
                No external volumes were found for “{trimmedQuery}”. Try a
                broader title, author name, or ISBN.
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
