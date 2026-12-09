import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  History,
  Plus,
  Send,
  Star,
  Users,
  X,
} from 'lucide-react';
import {
  LIBRARIAN_AVATAR_IMAGE,
  LIBRARY_CATALOG,
  getBookById,
  type LibraryBook,
} from '../data/catalog';
import type {
  BookStatsPayload,
  ChatTurn,
  ExternalPickCard,
  LibrarianThreadSummary,
  ShelfEntry,
  ShelfStatus,
} from '../hooks/useLibraryPersistence';

interface LibrarianDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatTurn[];
  threads: LibrarianThreadSummary[];
  activeThreadId: string | null;
  isSignedIn: boolean;
  shelfMap: Record<string, ShelfEntry>;
  ratingsMap: Record<string, number>;
  bookStats: BookStatsPayload;
  onRateBook: (bookId: string, rating: number) => Promise<void>;
  pendingPrompt: string | null;
  activeBookId: string | null;
  onClearPendingPrompt: () => void;
  onPersistChatPair: (
    userText: string,
    librarianText: string,
    recommendedBookIds: string[],
    externalPicks?: ExternalPickCard[],
    source?: string,
    serverThreadId?: string | null
  ) => void | Promise<void>;
  onNewThread: () => void;
  onSelectThread: (threadId: string) => void;
  onInspectBook: (book: LibraryBook) => void;
  onUpsertShelf: (
    bookId: string,
    updates: { status?: ShelfStatus }
  ) => Promise<void>;
}

const STARTER_INQUIRIES = [
  'Help me find my next great read — ask me a few questions!',
  'I want a gripping mystery or psychological thriller.',
  'Recommend an immersive sci-fi or fantasy world.',
  'Suggest a fascinating non-fiction book on science, history, or psychology.',
];

const DEFAULT_FOLLOWUP_OPTIONS = [
  'Help me narrow down my taste',
  'Try a different genre',
  'Something shorter',
  'Surprise me',
];

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-stone-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="font-mono text-xs bg-stone-200/70 px-1 py-0.5 text-stone-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedProse({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).filter(Boolean);
  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-stone-800">
      {blocks.map((block, bIdx) => {
        const lines = block.split('\n').filter((l) => l.trim().length > 0);
        const isList = lines.every(
          (l) => l.trim().startsWith('- ') || l.trim().startsWith('* ')
        );
        if (isList) {
          return (
            <ul key={bIdx} className="space-y-1.5 pl-4 list-disc">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>
                  {renderInlineFormatting(line.trim().replace(/^[-*]\s+/, ''))}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={bIdx}>
            {lines.map((line, lIdx) => (
              <React.Fragment key={lIdx}>
                {renderInlineFormatting(line)}
                {lIdx < lines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export function LibrarianDrawer({
  isOpen,
  onClose,
  messages,
  threads,
  activeThreadId,
  isSignedIn,
  shelfMap,
  ratingsMap,
  bookStats,
  onRateBook,
  pendingPrompt,
  activeBookId,
  onClearPendingPrompt,
  onPersistChatPair,
  onNewThread,
  onSelectThread,
  onInspectBook,
  onUpsertShelf,
}: LibrarianDrawerProps) {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [optimisticUserMsg, setOptimisticUserMsg] = useState<string | null>(
    null
  );
  const [dynamicOptions, setDynamicOptions] = useState<string[]>([]);
  const [commentsByBook, setCommentsByBook] = useState<
    Record<
      string,
      {
        positive: Array<{ text: string; author: string }>;
        negative: Array<{ text: string; author: string }>;
        source: string;
      }
    >
  >({});
  const fetchedCommentsRef = useRef<Set<string>>(new Set());
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const allRecIds = Array.from(
      new Set(messages.flatMap((m) => m.recommendedBookIds || []))
    ).filter((id) => !fetchedCommentsRef.current.has(id));

    if (allRecIds.length === 0) return;
    allRecIds.forEach((id) => fetchedCommentsRef.current.add(id));

    fetch('/api/books/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookIds: allRecIds.slice(0, 5) }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { commentsByBook?: typeof commentsByBook } | null) => {
        if (data?.commentsByBook) {
          setCommentsByBook((prev) => ({ ...prev, ...data.commentsByBook }));
        }
      })
      .catch(() => {});
  }, [messages]);

  useEffect(() => {
    if (isOpen && scrollEndRef.current) {
      scrollEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages.length, optimisticUserMsg, isSending]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const sendInquiry = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isSending) return;

    setErrorMessage(null);
    setInput('');
    setOptimisticUserMsg(trimmed);
    setIsSending(true);

    const historyPayload = [
      ...messages.map((m) => ({
        role: m.role,
        content: m.content,
        source: m.source,
      })),
      { role: 'user' as const, content: trimmed },
    ];

    const lastBotTurn = [...messages]
      .reverse()
      .find((m) => m.role === 'librarian' && m.recommendedBookIds.length > 0);
    const lastRecommendedIds = lastBotTurn?.recommendedBookIds ?? [];

    try {
      const res = await fetch('/api/librarian/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyPayload,
          lastRecommendedIds,
          threadId: activeThreadId,
          activeBookId,
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        recommendedBookIds?: string[];
        externalRecommendations?: ExternalPickCard[];
        suggestedOptions?: string[];
        source?: string;
        threadId?: string | null;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(
          data.error || `Reference Desk error (HTTP ${res.status})`
        );
      }

      const replyText = data.reply?.trim() || '';
      const recIds = Array.isArray(data.recommendedBookIds)
        ? data.recommendedBookIds
        : [];
      const extPicks = Array.isArray(data.externalRecommendations)
        ? data.externalRecommendations
        : [];
      const nextOptions = Array.isArray(data.suggestedOptions)
        ? data.suggestedOptions
        : [];

      setDynamicOptions(nextOptions);
      await onPersistChatPair(
        trimmed,
        replyText,
        recIds,
        extPicks,
        data.source,
        data.threadId
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach the Reference Desk right now.';
      setErrorMessage(msg);
    } finally {
      setOptimisticUserMsg(null);
      setIsSending(false);
    }
  };

  useEffect(() => {
    if (isOpen && pendingPrompt && !isSending) {
      const prompt = pendingPrompt;
      onClearPendingPrompt();
      void sendInquiry(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, pendingPrompt]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendInquiry(input);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-stone-950/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Athenaeum Reference Desk"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-[520px] h-full bg-[#FAF9F6] border-l border-stone-200 shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Reference Desk Header */}
        <div className="px-6 py-4 border-b border-stone-200 bg-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 overflow-hidden border border-stone-200 bg-stone-100 shrink-0">
              {!avatarFailed ? (
                <img
                  src={LIBRARIAN_AVATAR_IMAGE}
                  alt="Clara Vance, Head Reference Librarian"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-serif text-base font-semibold text-stone-700">
                  CV
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-xl font-semibold text-stone-900 leading-tight truncate">
                Clara Vance
              </h2>
              <p className="text-xs text-stone-500 truncate">
                Reference Librarian · Athenaeum Desk
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isSignedIn && threads.length > 0 && (
              <button
                type="button"
                onClick={() => setShowHistory((prev) => !prev)}
                className={`px-2.5 py-1.5 text-xs font-medium border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  showHistory
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Inquiries</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowHistory(false);
                setDynamicOptions([]);
                onNewThread();
              }}
              aria-label="Start new inquiry"
              className="px-2.5 py-1.5 text-xs font-medium border border-stone-200 text-stone-700 hover:bg-stone-100 transition-colors flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close reference desk"
              className="p-2 text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Saved Thread History Drawer */}
        {showHistory && isSignedIn && (
          <div className="border-b border-stone-200 bg-[#F4F1EA] px-6 py-3 max-h-52 overflow-y-auto shrink-0">
            <p className="text-xs uppercase tracking-widest text-stone-500 mb-2">
              Past Consultations
            </p>
            <div className="space-y-1.5">
              {threads.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setDynamicOptions([]);
                    onSelectThread(t.id);
                    setShowHistory(false);
                  }}
                  className={`w-full text-left px-3 py-2 border text-xs transition-colors ${
                    activeThreadId === t.id
                      ? 'bg-white border-[#1B3B6F] text-stone-900'
                      : 'bg-white/60 border-stone-200 text-stone-700 hover:bg-white'
                  }`}
                >
                  <p className="font-medium truncate">{t.title}</p>
                  <p className="text-stone-500 truncate mt-0.5">
                    {t.messageCount} messages
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {messages.length === 0 && !optimisticUserMsg && (
            <div className="space-y-6">
              <div className="bg-white border border-stone-200 p-5">
                <p className="text-xs uppercase tracking-widest text-stone-500 mb-2">
                  Reference Desk Greeting
                </p>
                <p className="text-sm text-stone-700 leading-relaxed">
                  Welcome to the Athenaeum Reference Desk. Tell me what you’re in
                  the mood for—or let me ask you a few quick questions to narrow
                  down your taste across our{' '}
                  <span className="tabular-nums">
                    {LIBRARY_CATALOG.length}
                  </span>{' '}
                  books and 10 genres.
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-widest text-stone-500 mb-2.5">
                  Suggested Inquiries
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {STARTER_INQUIRIES.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendInquiry(prompt)}
                      className="text-left px-4 py-3 bg-white border border-stone-200 hover:border-[#1B3B6F] text-sm text-stone-800 transition-colors flex items-center justify-between gap-3"
                    >
                      <span>{prompt}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {messages.map((turn) => {
            const citedBooks = turn.recommendedBookIds
              .map((id) => getBookById(id))
              .filter((b): b is LibraryBook => Boolean(b));

            if (turn.role === 'user') {
              return (
                <div key={turn.id} className="flex justify-end">
                  <div className="max-w-[85%] bg-[#1B3B6F] text-white px-4 py-3 text-sm leading-relaxed">
                    {turn.content}
                  </div>
                </div>
              );
            }

            return (
              <div key={turn.id} className="space-y-3">
                <div className="bg-white border border-stone-200 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <p className="text-[11px] uppercase tracking-widest text-stone-400">
                      Clara Vance · Reference Note
                    </p>
                    {turn.source && (
                      <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-stone-100 text-stone-500 border border-stone-200">
                        {turn.source === 'gemini-api' ? 'Gemini · General Q&A' : 'Local Hybrid Model'}
                      </span>
                    )}
                  </div>
                  <FormattedProse text={turn.content} />
                </div>

                {turn.externalPicks && turn.externalPicks.length > 0 && (
                  <div className="space-y-2 pl-2">
                    <p className="text-[11px] uppercase tracking-widest text-stone-500">
                      External Recommendations (Not in Library)
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {turn.externalPicks.map((ext) => (
                        <div
                          key={ext.id}
                          className="bg-stone-50 border border-stone-200 p-3 space-y-1.5"
                        >
                          <p className="font-serif text-base font-semibold text-stone-900">
                            {ext.title}
                          </p>
                          <p className="text-xs text-stone-600">
                            {ext.author} · {ext.year} · {ext.collection}
                          </p>
                          {ext.contentPreview && (
                            <p className="text-xs text-stone-600 italic leading-relaxed line-clamp-2">
                              “{ext.contentPreview}”
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {citedBooks.length > 0 && (
                  <div className="space-y-2 pl-2">
                    <p className="text-[11px] uppercase tracking-widest text-stone-500">
                      Referenced Catalog Holdings
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {citedBooks.map((book) => {
                        const saved = Boolean(shelfMap[book.id]);
                        const localReaders = bookStats.readerCounts[book.id] ?? 0;
                        const totalReaders = book.downloadCount + book.onlineReaderCount + localReaders;
                        const readersLabel =
                          totalReaders >= 1000
                            ? `${(totalReaders / 1000).toFixed(1)}k readers`
                            : `${totalReaders} readers`;
                        const comments = commentsByBook[book.id];
                        return (
                          <div
                            key={book.id}
                            className="bg-[#F4F1EA] border border-stone-200 p-3 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <button
                                type="button"
                                onClick={() => onInspectBook(book)}
                                className="text-left min-w-0 flex-1 group"
                              >
                                <p className="font-serif text-base font-semibold text-stone-900 group-hover:text-[#1B3B6F] transition-colors truncate">
                                  {book.title}
                                </p>
                                <p className="text-xs text-stone-600 truncate">
                                  {book.author} ·{' '}
                                  <span className="font-mono">
                                    {book.callNumber}
                                  </span>{' '}
                                  · {book.readingMinutes}m read
                                </p>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  void onUpsertShelf(book.id, { status: 'saved' })
                                }
                                aria-label={
                                  saved
                                    ? `${book.title} is on your shelf`
                                    : `Save ${book.title} to shelf`
                                }
                                className={`px-2.5 py-1.5 text-xs font-medium border transition-colors flex items-center gap-1 shrink-0 whitespace-nowrap ${
                                  saved
                                    ? 'bg-[#1C4532] text-white border-[#1C4532]'
                                    : 'bg-white border-stone-300 text-stone-800 hover:bg-stone-100'
                                }`}
                              >
                                {saved ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>On Shelf</span>
                                  </>
                                ) : (
                                  <>
                                    <Bookmark className="w-3 h-3" />
                                    <span>Save</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <p className="text-xs text-stone-700 italic leading-relaxed line-clamp-2 border-l-2 border-stone-300 pl-2.5">
                              “{book.contentPreview}”
                            </p>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-stone-200/80 text-[11px] text-stone-600">
                              <span className="flex items-center gap-1">
                                <Users className="w-3 h-3" />
                                <span>{readersLabel}</span>
                              </span>
                              <span className="flex items-center gap-1 text-amber-700 font-medium">
                                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                <span>
                                  {book.onlineRating.toFixed(1)} ({book.onlineRatingCount.toLocaleString()} online)
                                </span>
                              </span>
                            </div>

                            {comments && (comments.positive.length > 0 || comments.negative.length > 0) && (
                              <div className="pt-2 border-t border-stone-200/80 space-y-1.5 text-[11px]">
                                <p className="uppercase tracking-wider text-[10px] text-stone-500 font-medium">
                                  Public Reader Comments ({comments.source})
                                </p>
                                {comments.positive.slice(0, 1).map((c, idx) => (
                                  <div key={`pos-${idx}`} className="bg-emerald-50/80 border border-emerald-200/80 px-2.5 py-1.5 text-stone-700">
                                    <span className="font-semibold text-emerald-800">+ Praise: </span>
                                    “{c.text}” <span className="text-stone-400">— {c.author}</span>
                                  </div>
                                ))}
                                {comments.negative.slice(0, 1).map((c, idx) => (
                                  <div key={`neg-${idx}`} className="bg-rose-50/80 border border-rose-200/80 px-2.5 py-1.5 text-stone-700">
                                    <span className="font-semibold text-rose-800">- Critique: </span>
                                    “{c.text}” <span className="text-stone-400">— {c.author}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {optimisticUserMsg && (
            <div className="flex justify-end">
              <div className="max-w-[85%] bg-[#1B3B6F] text-white px-4 py-3 text-sm leading-relaxed">
                {optimisticUserMsg}
              </div>
            </div>
          )}

          {isSending && (
            <div className="bg-white border border-stone-200 p-4">
              <p className="text-xs text-stone-500">
                Consulting catalog holdings and archival notes…
              </p>
            </div>
          )}

          {errorMessage && (
            <div className="bg-red-50 border border-red-200 p-4 text-xs text-red-900 leading-relaxed">
              <p className="font-semibold mb-1">Reference Desk Unavailable</p>
              <p>{errorMessage}</p>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Dynamic Contextual Response Options */}
        {messages.length > 0 && !isSending && (
          <div className="px-4 sm:px-5 pt-2.5 pb-2 border-t border-stone-200 bg-[#FAF9F6] shrink-0">
            <p className="text-[10px] uppercase tracking-widest text-stone-400 mb-1.5">
              Choose a response or type your own
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(dynamicOptions.length > 0
                ? dynamicOptions
                : DEFAULT_FOLLOWUP_OPTIONS
              ).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => void sendInquiry(option)}
                  className="px-2.5 py-1 text-xs bg-white border border-stone-200 text-stone-700 hover:border-[#1B3B6F] hover:text-[#1B3B6F] transition-colors text-left"
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 border-t border-stone-200 bg-white shrink-0"
        >
          <div className="flex items-end gap-2">
            <label htmlFor="librarian-input" className="sr-only">
              Ask the AI librarian
            </label>
            <textarea
              id="librarian-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendInquiry(input);
                }
              }}
              rows={2}
              maxLength={2000}
              placeholder="Ask about a topic, author, call number, or reading recommendation…"
              className="flex-1 resize-none bg-[#FAF9F6] border border-stone-300 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1B3B6F]"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Send inquiry"
              className="px-4 py-2.5 h-[42px] text-sm font-medium bg-[#1B3B6F] text-white hover:bg-[#152E58] disabled:bg-stone-300 disabled:text-stone-500 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
