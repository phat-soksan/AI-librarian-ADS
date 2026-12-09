import { useEffect, useState } from 'react';
import { BookOpen, ExternalLink, Globe, MessageSquare, X } from 'lucide-react';
import type { ExternalBook } from '../lib/externalBookSearch';

interface ExternalBookModalProps {
  book: ExternalBook | null;
  onClose: () => void;
  onAskLibrarian: (book: ExternalBook) => void;
}

export function ExternalBookModal({
  book,
  onClose,
  onAskLibrarian,
}: ExternalBookModalProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [book?.id]);

  useEffect(() => {
    if (!book) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [book, onClose]);

  if (!book) return null;

  const showCover = Boolean(book.coverUrl) && !imageFailed;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="external-book-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-[#FAF9F6] border border-stone-200 shadow-xl my-auto max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 sm:px-8 py-4 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200">
          <div className="flex items-center gap-2 text-xs text-stone-500 font-mono truncate">
            <Globe className="w-3.5 h-3.5 text-[#1B3B6F] shrink-0" />
            <span>External Archive</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{book.source}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close external book details"
            className="p-2 text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
          <div className="md:col-span-4 flex flex-col gap-4">
            <div className="bg-[#F2EFE9] p-4 border border-stone-200">
              {showCover ? (
                <div className="w-full aspect-[3/4] overflow-hidden bg-stone-200 border border-stone-200/80">
                  <img
                    src={book.coverUrl}
                    alt={`Cover of ${book.title}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImageFailed(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-full aspect-[3/4] bg-[#24303C] text-[#F4EFE6] p-4 flex flex-col justify-between border border-black/10">
                  <span className="font-mono text-[10px] tracking-widest uppercase text-[#C9A86A]">
                    {book.source}
                  </span>
                  <div className="my-auto text-center space-y-2">
                    <BookOpen className="w-8 h-8 mx-auto text-[#C9A86A] opacity-80" />
                    <p className="font-serif text-lg font-semibold leading-snug text-balance">
                      {book.title.split(':')[0]}
                    </p>
                  </div>
                  <p className="text-[11px] text-center opacity-80 truncate border-t border-[#C9A86A]/30 pt-2">
                    {book.author}
                  </p>
                </div>
              )}
            </div>

            <a
              href={book.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full px-4 py-2.5 text-sm font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" />
              <span>
                {book.readableOnline
                  ? `Read on ${book.source}`
                  : `View on ${book.source}`}
              </span>
            </a>

            {book.previewUrl && book.previewUrl !== book.externalUrl && (
              <a
                href={book.previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-4 py-2.5 text-sm font-medium border border-stone-300 text-stone-800 hover:bg-stone-100 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                <span>Preview Edition</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => onAskLibrarian(book)}
              className="w-full px-4 py-2.5 text-sm font-medium text-[#1B3B6F] hover:bg-stone-100 border border-stone-200 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Ask Librarian About This Work</span>
            </button>
          </div>

          <div className="md:col-span-8 flex flex-col gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mb-2">
                <span>External Holding</span>
                <span aria-hidden="true">·</span>
                <span>{book.source}</span>
                {book.year && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{book.year}</span>
                  </>
                )}
                {book.readableOnline && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#1C4532] font-medium">
                      Online Reading Available
                    </span>
                  </>
                )}
              </div>
              <h2
                id="external-book-modal-title"
                className="font-serif text-3xl font-semibold text-stone-900 leading-tight text-balance"
              >
                {book.title}
              </h2>
              <p className="text-sm text-stone-800 font-medium mt-3">
                By {book.author}
              </p>
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 py-4 border-y border-stone-200 text-xs">
              <div>
                <dt className="text-stone-500 uppercase tracking-wider mb-0.5">
                  Source Archive
                </dt>
                <dd className="text-stone-900">{book.source}</dd>
              </div>
              {book.pages && (
                <div>
                  <dt className="text-stone-500 uppercase tracking-wider mb-0.5">
                    Extent
                  </dt>
                  <dd className="text-stone-900 tabular-nums">
                    {book.pages} pages
                  </dd>
                </div>
              )}
              {book.publisher && (
                <div>
                  <dt className="text-stone-500 uppercase tracking-wider mb-0.5">
                    Publisher
                  </dt>
                  <dd className="text-stone-900 truncate">{book.publisher}</dd>
                </div>
              )}
              {book.isbn && (
                <div>
                  <dt className="text-stone-500 uppercase tracking-wider mb-0.5">
                    ISBN
                  </dt>
                  <dd className="font-mono text-stone-900 tabular-nums">
                    {book.isbn}
                  </dd>
                </div>
              )}
            </dl>

            {book.description && (
              <div className="space-y-2">
                <h3 className="text-xs uppercase tracking-wider text-stone-500 font-medium">
                  Synopsis
                </h3>
                <p className="text-sm text-stone-700 leading-relaxed">
                  {book.description}
                </p>
              </div>
            )}

            {book.subjects.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs uppercase tracking-wider text-stone-500 font-medium">
                  Subjects
                </h3>
                <div className="flex flex-wrap gap-2">
                  {book.subjects.map((subject) => (
                    <span
                      key={subject}
                      className="px-2.5 py-1 text-xs bg-stone-100 border border-stone-200 text-stone-700"
                    >
                      {subject}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-[#F2EFE9]/70 border border-stone-200 p-4 text-xs text-stone-600 leading-relaxed">
              This volume is not held in the Athenaeum’s local digital stacks,
              but was located via interlibrary search in{' '}
              <strong className="text-stone-800">{book.source}</strong>.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
