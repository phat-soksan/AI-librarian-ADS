import { useCallback, useEffect, useState } from 'react';

export type ShelfStatus = 'saved' | 'borrowed' | 'finished';

export interface ShelfEntry {
  bookId: string;
  status: ShelfStatus;
  note: string;
  progressPercent: number;
  dueDate: string;
  updatedAtMs: number;
}

export interface ReadingHistoryEntry {
  bookId: string;
  page: number;
  totalPages: number;
  progressPercent: number;
  finished: boolean;
  firstReadAtMs: number;
  lastReadAtMs: number;
}

export interface ThemePrefs {
  siteTheme: 'light' | 'dark';
  readerTheme: 'light' | 'sepia' | 'dark';
  fontSize: number;
  fontFamily: 'serif' | 'sans';
  lineHeight: 'compact' | 'comfortable' | 'relaxed';
  width: 'narrow' | 'standard' | 'wide';
}

export const DEFAULT_THEME_PREFS: ThemePrefs = {
  siteTheme: 'light',
  readerTheme: 'light',
  fontSize: 19,
  fontFamily: 'serif',
  lineHeight: 'comfortable',
  width: 'standard',
};

export interface ExternalPickCard {
  id: string;
  title: string;
  author: string;
  year: number;
  collection: string;
  external: boolean;
  reason: string;
  contentPreview?: string;
  prob: number;
}

export interface ChatTurn {
  id: string;
  role: 'user' | 'librarian';
  content: string;
  recommendedBookIds: string[];
  externalPicks?: ExternalPickCard[];
  source?: string;
  createdAtMs: number;
}

export interface LibrarianThreadSummary {
  id: string;
  title: string;
  preview: string;
  messageCount: number;
  updatedAtMs: number;
}

export interface PatronProfile {
  id: string;
  username: string;
  displayName: string;
}

export interface ForYouPick {
  id: string;
  title: string;
  author: string;
  year: number;
  collection: string;
  external: boolean;
  reason: string;
  prob: number;
  minutes?: number;
  callNumber?: string;
}

export interface ForYouShelf {
  id: string;
  title: string;
  subtitle: string;
  picks: ForYouPick[];
}

export interface BookStatsPayload {
  readerCounts: Record<string, number>;
  avgRatings: Record<string, { avg: number; count: number }>;
}

const LOCAL_SHELF_KEY = 'athenaeum_guest_shelf_v2';
const LOCAL_HISTORY_KEY = 'athenaeum_guest_history_v2';
const LOCAL_RATINGS_KEY = 'athenaeum_guest_ratings_v2';
const LOCAL_PREFS_KEY = 'athenaeum_prefs_v2';
const LOCAL_CHAT_KEY = 'athenaeum_guest_chat_v2';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function computeDueDateString(): string {
  const due = new Date();
  due.setDate(due.getDate() + 14);
  return due.toISOString().slice(0, 10);
}

export function useLibraryPersistence() {
  const [authReady, setAuthReady] = useState(false);
  const [patron, setPatron] = useState<PatronProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [shelfMap, setShelfMap] = useState<Record<string, ShelfEntry>>(() =>
    loadJson(LOCAL_SHELF_KEY, {})
  );
  const [readingHistory, setReadingHistory] = useState<Record<string, ReadingHistoryEntry>>(() =>
    loadJson(LOCAL_HISTORY_KEY, {})
  );
  const [ratingsMap, setRatingsMap] = useState<Record<string, number>>(() =>
    loadJson(LOCAL_RATINGS_KEY, {})
  );
  const [bookStats, setBookStats] = useState<BookStatsPayload>({
    readerCounts: {},
    avgRatings: {},
  });
  const [themePrefs, setThemePrefs] = useState<ThemePrefs>(() =>
    loadJson(LOCAL_PREFS_KEY, DEFAULT_THEME_PREFS)
  );
  const [threads, setThreads] = useState<LibrarianThreadSummary[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>(() => loadJson(LOCAL_CHAT_KEY, []));
  const [forYouShelves, setForYouShelves] = useState<ForYouShelf[]>([]);

  // Apply site-wide Light/Dark class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (themePrefs.siteTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveJson(LOCAL_PREFS_KEY, themePrefs);
  }, [themePrefs]);

  const refreshForYou = useCallback(
    async (
      currentPatron: PatronProfile | null = patron,
      currentShelf: Record<string, ShelfEntry> = shelfMap,
      currentHistory: Record<string, ReadingHistoryEntry> = readingHistory
    ) => {
      try {
        let url = '/api/recommendations/for-you';
          if (!currentPatron) {
          const likedRated = Object.entries(ratingsMap)
            .filter(([, r]) => r >= 4)
            .map(([id]) => id);
          const ids = [
            ...likedRated,
            ...Object.keys(currentHistory),
            ...Object.keys(currentShelf),
          ];
          const unique = [...new Set(ids)];
          if (unique.length === 0) {
            setForYouShelves([]);
            return;
          }
          url += `?bookIds=${encodeURIComponent(unique.slice(0, 12).join(','))}`;
        }
        const res = await fetch(url);
        if (!res.ok) return;
        const data = (await res.json()) as { shelves?: ForYouShelf[] };
        setForYouShelves(Array.isArray(data.shelves) ? data.shelves : []);
      } catch {
        // Ignore network errors
      }
    },
    [patron, shelfMap, readingHistory]
  );

  // Hydrate session from HTTP cookie on mount
  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : { patron: null }))
      .then(
        (data: {
          patron: (PatronProfile & {
            shelf: Record<string, ShelfEntry>;
            history: Record<string, ReadingHistoryEntry>;
            ratings?: Record<string, number>;
            prefs: ThemePrefs;
          }) | null;
          threads?: LibrarianThreadSummary[];
        }) => {
          if (cancelled) return;
          if (data.patron) {
            setPatron({
              id: data.patron.id,
              username: data.patron.username,
              displayName: data.patron.displayName,
            });
            setShelfMap(data.patron.shelf ?? {});
            setReadingHistory(data.patron.history ?? {});
            setRatingsMap(data.patron.ratings ?? {});
            if (data.patron.prefs) setThemePrefs(data.patron.prefs);
            setThreads(data.threads ?? []);
            if (data.threads && data.threads.length > 0) {
              setActiveThreadId(data.threads[0].id);
            }
          }
          setAuthReady(true);
        }
      )
      .catch(() => {
        if (!cancelled) setAuthReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load messages when activeThreadId changes for logged-in patron
  useEffect(() => {
    if (!patron || !activeThreadId) return;
    let cancelled = false;
    fetch(`/api/user/threads/${encodeURIComponent(activeThreadId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { thread?: { messages: ChatTurn[] } } | null) => {
        if (!cancelled && data?.thread?.messages) {
          setMessages(data.thread.messages);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [patron, activeThreadId]);

  const refreshBookStats = useCallback(async () => {
    try {
      const res = await fetch('/api/books/stats');
      if (res.ok) {
        const data = (await res.json()) as BookStatsPayload;
        setBookStats(data);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void refreshBookStats();
  }, [refreshBookStats]);

  // Refresh Spotify-style For-You shelves when history, shelf, or ratings change
  useEffect(() => {
    if (!authReady) return;
    void refreshForYou(patron, shelfMap, readingHistory);
  }, [authReady, patron, shelfMap, readingHistory, ratingsMap, refreshForYou]);

  const applyPatronPayload = (data: {
    patron: PatronProfile & {
      shelf: Record<string, ShelfEntry>;
      history: Record<string, ReadingHistoryEntry>;
      ratings?: Record<string, number>;
      prefs: ThemePrefs;
    };
    threads?: LibrarianThreadSummary[];
  }) => {
    setPatron({
      id: data.patron.id,
      username: data.patron.username,
      displayName: data.patron.displayName,
    });
    setShelfMap(data.patron.shelf ?? {});
    setReadingHistory(data.patron.history ?? {});
    setRatingsMap(data.patron.ratings ?? {});
    if (data.patron.prefs) setThemePrefs(data.patron.prefs);
    setThreads(data.threads ?? []);
    if (data.threads && data.threads.length > 0) {
      setActiveThreadId(data.threads[0].id);
    } else {
      setActiveThreadId(null);
      setMessages([]);
    }
  };

  const handleLogin = useCallback(async (username: string, password: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Sign in failed.');
        return false;
      }
      applyPatronPayload(data);
      return true;
    } catch {
      setAuthError('Network error while signing in.');
      return false;
    }
  }, []);

  const handleRegister = useCallback(
    async (username: string, password: string, displayName?: string): Promise<boolean> => {
      setAuthError(null);
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password, displayName }),
        });
        const data = await res.json();
        if (!res.ok) {
          setAuthError(data.error || 'Registration failed.');
          return false;
        }
        applyPatronPayload(data);
        return true;
      } catch {
        setAuthError('Network error while creating patron card.');
        return false;
      }
    },
    []
  );

  const handleSignOut = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setPatron(null);
    setThreads([]);
    setActiveThreadId(null);
    setShelfMap(loadJson(LOCAL_SHELF_KEY, {}));
    setReadingHistory(loadJson(LOCAL_HISTORY_KEY, {}));
    setMessages(loadJson(LOCAL_CHAT_KEY, []));
  }, []);

  const upsertShelfEntry = useCallback(
    async (
      bookId: string,
      updates: {
        status?: ShelfStatus;
        note?: string;
        progressPercent?: number;
        dueDate?: string;
      }
    ) => {
      const existing = shelfMap[bookId];
      const nextStatus = updates.status ?? existing?.status ?? 'saved';
      const nextDueDate =
        updates.dueDate ??
        (nextStatus === 'borrowed'
          ? existing?.dueDate || computeDueDateString()
          : '');
      const nextEntry: ShelfEntry = {
        bookId,
        status: nextStatus,
        note: updates.note ?? existing?.note ?? '',
        progressPercent:
          updates.progressPercent ??
          existing?.progressPercent ??
          (nextStatus === 'finished' ? 100 : 0),
        dueDate: nextDueDate,
        updatedAtMs: Date.now(),
      };

      setShelfMap((prev) => {
        const next = { ...prev, [bookId]: nextEntry };
        if (!patron) saveJson(LOCAL_SHELF_KEY, next);
        return next;
      });

      if (patron) {
        await fetch('/api/user/shelf', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nextEntry),
        });
      }
    },
    [patron, shelfMap]
  );

  const removeShelfEntry = useCallback(
    async (bookId: string) => {
      setShelfMap((prev) => {
        const next = { ...prev };
        delete next[bookId];
        if (!patron) saveJson(LOCAL_SHELF_KEY, next);
        return next;
      });
      if (patron) {
        await fetch(`/api/user/shelf/${encodeURIComponent(bookId)}`, {
          method: 'DELETE',
        });
      }
    },
    [patron]
  );

  const recordReadingProgress = useCallback(
    async (bookId: string, page: number, totalPages: number) => {
      const now = Date.now();
      const pct = totalPages > 0 ? Math.min(100, Math.round((page / totalPages) * 100)) : 0;
      setReadingHistory((prev) => {
        const prevRec = prev[bookId];
        const nextRec: ReadingHistoryEntry = {
          bookId,
          page,
          totalPages,
          progressPercent: Math.max(pct, prevRec?.progressPercent ?? 0),
          finished: Boolean(prevRec?.finished) || (totalPages > 0 && page >= totalPages),
          firstReadAtMs: prevRec?.firstReadAtMs ?? now,
          lastReadAtMs: now,
        };
        const next = { ...prev, [bookId]: nextRec };
        if (!patron) saveJson(LOCAL_HISTORY_KEY, next);
        return next;
      });

      if (patron) {
        await fetch('/api/user/history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookId, page, totalPages }),
        });
      }
    },
    [patron]
  );

  const updateThemePrefs = useCallback(
    async (partial: Partial<ThemePrefs>) => {
      setThemePrefs((prev) => ({ ...prev, ...partial }));
      if (patron) {
        await fetch('/api/user/preferences', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(partial),
        });
      }
    },
    [patron]
  );

  const startNewThread = useCallback(() => {
    setActiveThreadId(null);
    setMessages([]);
    if (!patron) saveJson(LOCAL_CHAT_KEY, []);
  }, [patron]);

  const selectThread = useCallback((threadId: string) => {
    setActiveThreadId(threadId);
  }, []);

  const appendChatPair = useCallback(
    (
      userText: string,
      librarianText: string,
      recommendedBookIds: string[],
      externalPicks?: ExternalPickCard[],
      source?: string,
      serverThreadId?: string | null
    ) => {
      const now = Date.now();
      const userTurn: ChatTurn = {
        id: `u-${now}`,
        role: 'user',
        content: userText,
        recommendedBookIds: [],
        createdAtMs: now,
      };
      const botTurn: ChatTurn = {
        id: `l-${now + 1}`,
        role: 'librarian',
        content: librarianText,
        recommendedBookIds,
        externalPicks,
        source,
        createdAtMs: now + 1,
      };
      setMessages((prev) => {
        const next = [...prev, userTurn, botTurn].slice(-40);
        if (!patron) saveJson(LOCAL_CHAT_KEY, next);
        return next;
      });
      if (serverThreadId) {
        setActiveThreadId(serverThreadId);
        if (patron) {
          fetch('/api/user/threads')
            .then((r) => (r.ok ? r.json() : null))
            .then((d: { threads?: LibrarianThreadSummary[] } | null) => {
              if (d?.threads) setThreads(d.threads);
            })
            .catch(() => {});
        }
      }
    },
    [patron]
  );

  const rateBook = useCallback(
    async (bookId: string, rating: number) => {
      const clamped = Math.min(5, Math.max(1, Math.round(rating)));
      setRatingsMap((prev) => {
        const next = { ...prev, [bookId]: clamped };
        if (!patron) saveJson(LOCAL_RATINGS_KEY, next);
        return next;
      });
      if (patron) {
        await fetch('/api/user/rating', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookId, rating: clamped }),
        });
        void refreshBookStats();
      }
    },
    [patron, refreshBookStats]
  );

  return {
    authReady,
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
    refreshForYou,
    threads,
    activeThreadId,
    messages,
    startNewThread,
    selectThread,
    appendChatPair,
  };
}
