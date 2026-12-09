import { useEffect, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  MessageSquare,
  RotateCcw,
  Star,
  Users,
  X,
} from 'lucide-react';
import type { LibraryBook } from '../data/catalog';
import type { ShelfEntry, ShelfStatus } from '../hooks/useLibraryPersistence';
import { BookCover } from './BookCover';

interface BookDetailModalProps {
  book: LibraryBook | null;
  shelfEntry?: ShelfEntry;
  hasRead?: boolean;
  userRating?: number;
  readerCount?: number;
  avgRating?: { avg: number; count: number };
  onRateBook?: (bookId: string, rating: number) => Promise<void>;
  onClose: () => void;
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
  onAskLibrarian: (book: LibraryBook) => void;
  onOpenReadingRoom: (book: LibraryBook) => void;
}

export function BookDetailModal({
  book,
  shelfEntry,
  hasRead = false,
  userRating = 0,
  readerCount = 0,
  avgRating,
  onRateBook,
  onClose,
  onUpsertShelf,
  onRemoveShelf,
  onAskLibrarian,
  onOpenReadingRoom,
}: BookDetailModalProps) {
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSavedFeedback, setNoteSavedFeedback] = useState(false);

  useEffect(() => {
    setNoteDraft(shelfEntry?.note ?? '');
    setNoteSavedFeedback(false);
  }, [book?.id, shelfEntry?.note]);

  useEffect(() => {
    if (!book) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [book, onClose]);

  if (!book) return null;

  const isSaved = Boolean(shelfEntry);
  const isBorrowed = shelfEntry?.status === 'borrowed';
  const isFinished = shelfEntry?.status === 'finished';

  const handleSaveNote = async () => {
    await onUpsertShelf(book.id, {
      status: shelfEntry?.status ?? 'saved',
      note: noteDraft,
    });
    setNoteSavedFeedback(true);
    setTimeout(() => setNoteSavedFeedback(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-[#FAF9F6] border border-stone-200 shadow-xl my-auto max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar inside modal */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 sm:px-8 py-4 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200">
          <div className="flex items-center gap-2 text-xs text-stone-500 font-mono truncate">
            <span>{book.callNumber}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{book.collection}</span>
            {book.hasFullText && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-sans font-medium text-[#1C4532] shrink-0">
                  Available to Read
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close book dossier"
            className="p-2 text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
          {/* Left Column: Edition Cover & Circulation Controls */}
          <div className="md:col-span-4 flex flex-col gap-5">
            <div className="bg-[#F2EFE9] p-5 border border-stone-200">
              <BookCover book={book} size="lg" />
            </div>

            <div className="flex flex-col gap-2.5">
              {isBorrowed ? (
                <button
                  type="button"
                  onClick={() =>
                    void onUpsertShelf(book.id, {
                      status: 'finished',
                      dueDate: '',
                      progressPercent: 100,
                    })
                  }
                  className="w-full px-4 py-2.5 text-sm font-medium bg-[#1C4532] text-white hover:bg-[#163728] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Return & Mark Read</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={book.availability === 'Reading Room Only'}
                  onClick={() =>
                    void onUpsertShelf(book.id, {
                      status: 'borrowed',
                    })
                  }
                  className="w-full px-4 py-2.5 text-sm font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] disabled:bg-stone-300 disabled:text-stone-600 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>
                    {book.availability === 'Reading Room Only'
                      ? 'Reading Room Only'
                      : 'Borrow Edition (14 Days)'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (isSaved && !isBorrowed) {
                    void onRemoveShelf(book.id);
                  } else if (!isSaved) {
                    void onUpsertShelf(book.id, { status: 'saved' });
                  }
                }}
                className="w-full px-4 py-2.5 text-sm font-medium border border-stone-300 text-stone-800 hover:bg-stone-100 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {isSaved ? (
                  <>
                    <Check className="w-4 h-4 text-[#1C4532]" />
                    <span>
                      {isBorrowed
                        ? `On Loan (Due ${shelfEntry?.dueDate || '14d'})`
                        : isFinished
                          ? 'Completed on Shelf'
                          : 'Saved on Shelf (Remove)'}
                    </span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" />
                    <span>Save to Reading Shelf</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onOpenReadingRoom(book)}
                className="w-full px-4 py-2.5 text-sm font-medium border border-stone-300 text-stone-800 hover:bg-stone-100 transition-colors whitespace-nowrap"
              >
                {book.hasFullText
                  ? 'Read Full Text in Reading Room'
                  : 'Open in Reading Room'}
              </button>

              <button
                type="button"
                onClick={() => onAskLibrarian(book)}
                className="w-full px-4 py-2.5 text-sm font-medium text-[#1B3B6F] hover:bg-stone-100 border border-stone-200 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Ask Librarian About This Work</span>
              </button>
            </div>
          </div>

          {/* Right Column: Accession Details & Excerpt */}
          <div className="md:col-span-8 flex flex-col gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mb-2">
                <span>{book.collection}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{book.year}</span>
                <span aria-hidden="true">·</span>
                <span>{book.availability}</span>
              </div>
              <h2
                id="book-modal-title"
                className="font-serif text-3xl sm:text-4xl font-semibold text-stone-900 leading-tight text-balance"
              >
                {book.title}
              </h2>
              <p className="text-base text-stone-600 mt-1.5 leading-relaxed">
                {book.subtitle}
              </p>
              <p className="text-sm text-stone-800 font-medium mt-3">
                By {book.author}{' '}
                <span className="text-stone-500 font-normal tabular-nums">
                  ({book.authorDates})
                </span>
              </p>

              {/* Reader / Download Count & Online / Post-Read Rating */}
              <div className="mt-4 pt-3 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
                <span className="flex items-center gap-2 flex-wrap">
                  <span className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-stone-500" />
                    <span className="tabular-nums">
                      {(book.downloadCount + book.onlineReaderCount + readerCount).toLocaleString()} readers
                    </span>
                  </span>
                  <span className="text-amber-700 font-medium flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    <span>
                      {book.onlineRating.toFixed(1)} ({book.onlineRatingCount.toLocaleString()} online)
                    </span>
                  </span>
                  {avgRating && (
                    <span className="text-stone-500">
                      · Local ★ {avgRating.avg} ({avgRating.count})
                    </span>
                  )}
                </span>

                {onRateBook && hasRead && (
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] uppercase tracking-wider text-stone-500 mr-1">
                      Your Post-Read Rating:
                    </span>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => void onRateBook(book.id, star)}
                        aria-label={`Rate ${book.title} ${star} stars`}
                        className="p-0.5 hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= userRating
                              ? 'fill-amber-500 text-amber-500'
                              : 'text-stone-300 hover:text-amber-500'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Accession Metadata Definition List */}
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 py-4 border-y border-stone-200 text-xs">
              <div>
                <dt className="text-stone-500 uppercase tracking-wider mb-0.5">
                  Call Number
                </dt>
                <dd className="font-mono text-stone-900 tabular-nums">
                  {book.callNumber}
                </dd>
              </div>
              <div>
                <dt className="text-stone-500 uppercase tracking-wider mb-0.5">
                  Extent
                </dt>
                <dd className="text-stone-900 tabular-nums">
                  {book.pages} pages · {book.readingMinutes} min read
                </dd>
              </div>
              <div>
                <dt className="text-stone-500 uppercase tracking-wider mb-0.5">
                  Holdings
                </dt>
                <dd className="text-stone-900 tabular-nums">
                  {book.copiesAvailable} of {book.totalCopies} available
                </dd>
              </div>
              <div>
                <dt className="text-stone-500 uppercase tracking-wider mb-0.5">
                  Publisher
                </dt>
                <dd className="text-stone-900">{book.publisher}</dd>
              </div>
              <div>
                <dt className="text-stone-500 uppercase tracking-wider mb-0.5">
                  Language
                </dt>
                <dd className="text-stone-900">{book.language}</dd>
              </div>
              <div>
                <dt className="text-stone-500 uppercase tracking-wider mb-0.5">
                  ISBN
                </dt>
                <dd className="font-mono text-stone-900 tabular-nums">
                  {book.isbn}
                </dd>
              </div>
            </dl>

            {/* Synopsis & Curatorial Annotation */}
            <div className="space-y-4">
              <div>
                <h3 className="text-xs uppercase tracking-widest text-stone-500 font-sans mb-1.5">
                  Synopsis
                </h3>
                <p className="text-sm sm:text-base text-stone-700 leading-relaxed">
                  {book.synopsis}
                </p>
              </div>

              <div className="bg-[#F4F1EA] p-4 border border-stone-200">
                <p className="text-xs uppercase tracking-widest text-stone-500 mb-1">
                  Curator’s Note
                </p>
                <p className="text-sm text-stone-700 leading-relaxed">
                  {book.curatorNote}
                </p>
              </div>

              <div className="text-xs text-stone-500 flex flex-wrap items-center gap-2">
                <span className="uppercase tracking-wider text-stone-400">
                  Subjects:
                </span>
                {book.subjects.map((subj, idx) => (
                  <span key={subj} className="text-stone-700">
                    {subj}
                    {idx < book.subjects.length - 1 ? ' · ' : ''}
                  </span>
                ))}
              </div>
            </div>

            {/* Opening Excerpt with Drop Cap */}
            <div className="pt-4 border-t border-stone-200">
              <h3 className="text-xs uppercase tracking-widest text-stone-500 font-sans mb-3">
                Opening Excerpt
              </h3>
              <div className="space-y-3 font-serif text-lg text-stone-800 leading-relaxed max-w-prose">
                {book.excerpt.map((para, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === 0
                        ? 'first-letter:text-5xl first-letter:font-serif first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none'
                        : ''
                    }
                  >
                    {para}
                  </p>
                ))}
              </div>
            </div>

            {/* Personal Margin Notes */}
            <div className="pt-4 border-t border-stone-200">
              <div className="flex items-center justify-between gap-4 mb-2">
                <label
                  htmlFor="patron-margin-note"
                  className="text-xs uppercase tracking-widest text-stone-500 font-sans"
                >
                  Personal Margin Note
                </label>
                {noteSavedFeedback && (
                  <span className="text-xs text-[#1C4532] font-medium">
                    Saved to shelf
                  </span>
                )}
              </div>
              <textarea
                id="patron-margin-note"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                rows={3}
                maxLength={2000}
                placeholder="Record a passage reference, research reminder, or reflection on this volume..."
                className="w-full bg-white border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1B3B6F]"
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleSaveNote()}
                  className="px-4 py-2 text-xs font-medium bg-stone-900 text-white hover:bg-stone-800 transition-colors whitespace-nowrap"
                >
                  Save Note
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
