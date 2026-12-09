import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  signInWithGoogle,
  signOutPatron,
} from '../lib/firebase';

export type ShelfStatus = 'saved' | 'borrowed' | 'finished';

export interface ShelfEntry {
  bookId: string;
  status: ShelfStatus;
  note: string;
  progressPercent: number;
  dueDate: string;
  updatedAtMs: number;
}

export interface ChatTurn {
  id: string;
  role: 'user' | 'librarian';
  content: string;
  recommendedBookIds: string[];
  createdAtMs: number;
}

export interface LibrarianThreadSummary {
  id: string;
  title: string;
  preview: string;
  messageCount: number;
  updatedAtMs: number;
}

const LOCAL_SHELF_KEY = 'athenaeum_guest_shelf_v1';
const LOCAL_CHAT_KEY = 'athenaeum_guest_chat_v1';

function isValidFirestoreId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

function timestampToMs(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts) {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

function computeDueDateString(): string {
  const due = new Date();
  due.setDate(due.getDate() + 14);
  return due.toISOString().slice(0, 10);
}

function loadLocalShelf(): Record<string, ShelfEntry> {
  try {
    const raw = localStorage.getItem(LOCAL_SHELF_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ShelfEntry>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLocalShelf(shelf: Record<string, ShelfEntry>) {
  try {
    localStorage.setItem(LOCAL_SHELF_KEY, JSON.stringify(shelf));
  } catch {
    // Ignore storage quota issues
  }
}

function loadLocalChat(): ChatTurn[] {
  try {
    const raw = localStorage.getItem(LOCAL_CHAT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatTurn[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalChat(turns: ChatTurn[]) {
  try {
    localStorage.setItem(LOCAL_CHAT_KEY, JSON.stringify(turns.slice(-30)));
  } catch {
    // Ignore storage quota issues
  }
}

export function useLibraryPersistence() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [shelfMap, setShelfMap] = useState<Record<string, ShelfEntry>>(() =>
    loadLocalShelf()
  );
  const [threads, setThreads] = useState<LibrarianThreadSummary[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>(() => loadLocalChat());

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        try {
          const userRef = doc(db, 'users', nextUser.uid);
          const snap = await getDoc(userRef);
          const displayName = (
            nextUser.displayName ||
            nextUser.email?.split('@')[0] ||
            'Athenaeum Patron'
          ).slice(0, 120);
          const photoURL = (nextUser.photoURL || '').slice(0, 500);

          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: nextUser.uid,
              displayName,
              photoURL,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(userRef, {
              displayName,
              photoURL,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${nextUser.uid}`);
        }
      } else {
        setShelfMap(loadLocalShelf());
        setThreads([]);
        setActiveThreadId(null);
        setMessages(loadLocalChat());
      }
    });
    return unsub;
  }, []);

  // Subscribe to authenticated patron's shelfItems
  useEffect(() => {
    if (!authReady || !user) return;
    const shelfPath = `users/${user.uid}/shelfItems`;
    const q = query(
      collection(db, shelfPath),
      where('userId', '==', user.uid),
      limit(100)
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const next: Record<string, ShelfEntry> = {};
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          const bookId = String(d.bookId || docSnap.id);
          next[bookId] = {
            bookId,
            status: (d.status as ShelfStatus) || 'saved',
            note: typeof d.note === 'string' ? d.note : '',
            progressPercent:
              typeof d.progressPercent === 'number' ? d.progressPercent : 0,
            dueDate: typeof d.dueDate === 'string' ? d.dueDate : '',
            updatedAtMs: timestampToMs(d.updatedAt),
          };
        });
        setShelfMap(next);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, shelfPath);
      }
    );

    return unsub;
  }, [authReady, user]);

  // Load authenticated patron's librarianThreads
  const refreshThreads = useCallback(async (uid: string) => {
    const threadsPath = `users/${uid}/librarianThreads`;
    try {
      const q = query(
        collection(db, threadsPath),
        where('userId', '==', uid),
        orderBy('updatedAt', 'desc'),
        limit(20)
      );
      const snap = await getDocs(q);
      const list: LibrarianThreadSummary[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: typeof data.title === 'string' ? data.title : 'Reference Inquiry',
          preview: typeof data.preview === 'string' ? data.preview : '',
          messageCount:
            typeof data.messageCount === 'number' ? data.messageCount : 0,
          updatedAtMs: timestampToMs(data.updatedAt),
        };
      });
      setThreads(list);
      return list;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, threadsPath);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    void refreshThreads(user.uid).then((list) => {
      if (list && list.length > 0) {
        setActiveThreadId(list[0].id);
      } else {
        setActiveThreadId(null);
        setMessages([]);
      }
    });
  }, [authReady, user, refreshThreads]);

  // Load messages for selected thread
  useEffect(() => {
    if (!authReady || !user || !activeThreadId) return;
    const msgPath = `users/${user.uid}/librarianThreads/${activeThreadId}/messages`;
    const q = query(
      collection(db, msgPath),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'asc'),
      limit(60)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const loaded: ChatTurn[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            role: data.role === 'librarian' ? 'librarian' : 'user',
            content: typeof data.content === 'string' ? data.content : '',
            recommendedBookIds: Array.isArray(data.recommendedBookIds)
              ? (data.recommendedBookIds as string[]).slice(0, 6)
              : [],
            createdAtMs: timestampToMs(data.createdAt),
          };
        });
        setMessages(loaded);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, msgPath);
      }
    );
    return unsub;
  }, [authReady, user, activeThreadId]);

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      setAuthError(msg);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    try {
      await signOutPatron();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign out.';
      setAuthError(msg);
    }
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
      if (!isValidFirestoreId(bookId)) return;

      const existingEntry = shelfMap[bookId];
      const nextStatus: ShelfStatus =
        updates.status ?? existingEntry?.status ?? 'saved';
      const nextNote = (updates.note ?? existingEntry?.note ?? '').slice(
        0,
        2000
      );
      const nextProgress = Math.min(
        100,
        Math.max(
          0,
          Math.round(
            updates.progressPercent ??
              (nextStatus === 'finished'
                ? 100
                : existingEntry?.progressPercent ?? 0)
          )
        )
      );
      const nextDueDate = (
        updates.dueDate !== undefined
          ? updates.dueDate
          : nextStatus === 'borrowed'
            ? existingEntry?.dueDate || computeDueDateString()
            : ''
      ).slice(0, 40);

      if (!user) {
        const nextMap = {
          ...shelfMap,
          [bookId]: {
            bookId,
            status: nextStatus,
            note: nextNote,
            progressPercent: nextProgress,
            dueDate: nextDueDate,
            updatedAtMs: Date.now(),
          },
        };
        setShelfMap(nextMap);
        saveLocalShelf(nextMap);
        return;
      }

      const itemPath = `users/${user.uid}/shelfItems/${bookId}`;
      const itemRef = doc(db, 'users', user.uid, 'shelfItems', bookId);
      try {
        if (!existingEntry) {
          await setDoc(itemRef, {
            userId: user.uid,
            bookId,
            status: nextStatus,
            note: nextNote,
            progressPercent: nextProgress,
            dueDate: nextDueDate,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(itemRef, {
            status: nextStatus,
            note: nextNote,
            progressPercent: nextProgress,
            dueDate: nextDueDate,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          existingEntry ? OperationType.UPDATE : OperationType.CREATE,
          itemPath
        );
      }
    },
    [shelfMap, user]
  );

  const removeShelfEntry = useCallback(
    async (bookId: string) => {
      if (!isValidFirestoreId(bookId)) return;
      if (!user) {
        const nextMap = { ...shelfMap };
        delete nextMap[bookId];
        setShelfMap(nextMap);
        saveLocalShelf(nextMap);
        return;
      }

      const itemPath = `users/${user.uid}/shelfItems/${bookId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'shelfItems', bookId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, itemPath);
      }
    },
    [shelfMap, user]
  );

  const startNewThread = useCallback(() => {
    setActiveThreadId(null);
    setMessages([]);
    if (!user) {
      saveLocalChat([]);
    }
  }, [user]);

  const selectThread = useCallback((threadId: string) => {
    setActiveThreadId(threadId);
  }, []);

  const persistChatPair = useCallback(
    async (
      userText: string,
      librarianText: string,
      recommendedBookIds: string[]
    ) => {
      const cleanUserText = userText.trim().slice(0, 8000);
      const cleanLibText = librarianText.trim().slice(0, 8000);
      const cleanIds = recommendedBookIds
        .filter((id) => isValidFirestoreId(id))
        .slice(0, 6);

      if (!user) {
        const now = Date.now();
        const nextTurns: ChatTurn[] = [
          ...messages,
          {
            id: `u_${now}`,
            role: 'user',
            content: cleanUserText,
            recommendedBookIds: [],
            createdAtMs: now,
          },
          {
            id: `l_${now + 1}`,
            role: 'librarian',
            content: cleanLibText,
            recommendedBookIds: cleanIds,
            createdAtMs: now + 1,
          },
        ];
        setMessages(nextTurns);
        saveLocalChat(nextTurns);
        return;
      }

      const uid = user.uid;
      let threadId = activeThreadId;
      const isNewThread = !threadId;
      if (!threadId) {
        threadId = `thread_${Date.now()}_${Math.random()
          .toString(36)
          .slice(2, 7)}`;
      }

      const threadRef = doc(db, 'users', uid, 'librarianThreads', threadId);
      const threadPath = `users/${uid}/librarianThreads/${threadId}`;
      const title = cleanUserText.slice(0, 72) || 'Reference Inquiry';
      const preview = cleanLibText.slice(0, 140);
      const nextCount = Math.min(500, messages.length + 2);

      try {
        if (isNewThread) {
          await setDoc(threadRef, {
            userId: uid,
            title,
            preview,
            messageCount: nextCount,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(threadRef, {
            title,
            preview,
            messageCount: nextCount,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          isNewThread ? OperationType.CREATE : OperationType.UPDATE,
          threadPath
        );
      }

      const nowSlug = Date.now();
      const userMsgId = `m_${nowSlug}_u`;
      const libMsgId = `m_${nowSlug + 1}_l`;

      try {
        await setDoc(
          doc(
            db,
            'users',
            uid,
            'librarianThreads',
            threadId,
            'messages',
            userMsgId
          ),
          {
            userId: uid,
            threadId,
            role: 'user',
            content: cleanUserText,
            recommendedBookIds: [],
            createdAt: serverTimestamp(),
          }
        );

        await setDoc(
          doc(
            db,
            'users',
            uid,
            'librarianThreads',
            threadId,
            'messages',
            libMsgId
          ),
          {
            userId: uid,
            threadId,
            role: 'librarian',
            content: cleanLibText,
            recommendedBookIds: cleanIds,
            createdAt: serverTimestamp(),
          }
        );
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `${threadPath}/messages`
        );
      }

      if (isNewThread) {
        setActiveThreadId(threadId);
      }
      void refreshThreads(uid);
    },
    [activeThreadId, messages, refreshThreads, user]
  );

  return {
    authReady,
    user,
    authError,
    handleSignIn,
    handleSignOut,
    shelfMap,
    upsertShelfEntry,
    removeShelfEntry,
    threads,
    activeThreadId,
    messages,
    startNewThread,
    selectThread,
    persistChatPair,
  };
}
