import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Interaction } from '../recommender/types';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
const PATRONS_FILE = path.join(DATA_DIR, 'patrons.json');
const SECRET_FILE = path.join(DATA_DIR, 'session.secret');
const EVENTS_FILE = path.join(DATA_DIR, 'events.jsonl');
const IMPRESSIONS_FILE = path.join(DATA_DIR, 'impressions.jsonl');

export type ShelfStatus = 'saved' | 'borrowed' | 'finished';

export interface ShelfEntryRecord {
  bookId: string;
  status: ShelfStatus;
  note: string;
  progressPercent: number;
  dueDate: string;
  updatedAtMs: number;
}

export interface ReadingHistoryRecord {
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

export const DEFAULT_PREFS: ThemePrefs = {
  siteTheme: 'light',
  readerTheme: 'light',
  fontSize: 19,
  fontFamily: 'serif',
  lineHeight: 'comfortable',
  width: 'standard',
};

export interface ChatMessageRecord {
  id: string;
  role: 'user' | 'librarian';
  content: string;
  recommendedBookIds: string[];
  externalPicks?: unknown[];
  source?: string;
  createdAtMs: number;
}

export interface ThreadRecord {
  id: string;
  title: string;
  updatedAtMs: number;
  messages: ChatMessageRecord[];
}

export interface PatronRecord {
  id: string;
  username: string;
  displayName: string;
  salt: string;
  passwordHash: string;
  createdAtMs: number;
  shelf: Record<string, ShelfEntryRecord>;
  history: Record<string, ReadingHistoryRecord>;
  ratings?: Record<string, number>;
  prefs: ThemePrefs;
  threads: ThreadRecord[];
}

interface Db {
  patrons: Record<string, PatronRecord>;
}

let db: Db | null = null;
let secret: Buffer | null = null;
let events: Interaction[] | null = null;

function ensureDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function load(): Db {
  if (db) return db;
  ensureDir();
  try {
    db = fs.existsSync(PATRONS_FILE) ? (JSON.parse(fs.readFileSync(PATRONS_FILE, 'utf8')) as Db) : { patrons: {} };
  } catch {
    db = { patrons: {} };
  }
  return db;
}

function save() {
  ensureDir();
  const tmp = `${PATRONS_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(load(), null, 2));
  fs.renameSync(tmp, PATRONS_FILE);
}

function getSecret(): Buffer {
  if (secret) return secret;
  if (process.env.SESSION_SECRET) {
    secret = Buffer.from(process.env.SESSION_SECRET);
    return secret;
  }
  ensureDir();
  if (fs.existsSync(SECRET_FILE)) secret = fs.readFileSync(SECRET_FILE);
  else {
    secret = crypto.randomBytes(32);
    fs.writeFileSync(SECRET_FILE, secret);
  }
  return secret;
}

// ---------- passwords & sessions ----------
function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

export function signSession(patronId: string): string {
  const sig = crypto.createHmac('sha256', getSecret()).update(patronId).digest('hex');
  return `${patronId}.${sig}`;
}

export function verifySession(cookieValue: string | undefined): string | null {
  if (!cookieValue) return null;
  const dot = cookieValue.lastIndexOf('.');
  if (dot < 0) return null;
  const id = cookieValue.slice(0, dot);
  const sig = cookieValue.slice(dot + 1);
  const expected = crypto.createHmac('sha256', getSecret()).update(id).digest('hex');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return load().patrons[id] ? id : null;
}

export const SESSION_COOKIE = 'athenaeum_session';

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

// ---------- patron CRUD ----------
export function registerPatron(username: string, password: string, displayName?: string): PatronRecord | { error: string } {
  const u = username.trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,32}$/.test(u)) return { error: 'Username must be 3–32 characters: letters, numbers, dot, dash or underscore.' };
  if (password.length < 6 || password.length > 200) return { error: 'Password must be at least 6 characters.' };
  const store = load();
  if (Object.values(store.patrons).some((p) => p.username === u)) return { error: 'That username is already taken.' };
  const salt = crypto.randomBytes(16).toString('hex');
  const patron: PatronRecord = {
    id: crypto.randomUUID(),
    username: u,
    displayName: (displayName?.trim() || username.trim()).slice(0, 60),
    salt,
    passwordHash: hashPassword(password, salt),
    createdAtMs: Date.now(),
    shelf: {},
    history: {},
    ratings: {},
    prefs: { ...DEFAULT_PREFS },
    threads: [],
  };
  store.patrons[patron.id] = patron;
  save();
  return patron;
}

export function authenticate(username: string, password: string): PatronRecord | null {
  const u = username.trim().toLowerCase();
  const patron = Object.values(load().patrons).find((p) => p.username === u);
  if (!patron) {
    // equalise timing for unknown users
    hashPassword(password, 'unknown-user-salt');
    return null;
  }
  const attempt = Buffer.from(hashPassword(password, patron.salt), 'hex');
  const stored = Buffer.from(patron.passwordHash, 'hex');
  return attempt.length === stored.length && crypto.timingSafeEqual(attempt, stored) ? patron : null;
}

export function getPatron(id: string | null): PatronRecord | null {
  return id ? (load().patrons[id] ?? null) : null;
}

export function publicProfile(p: PatronRecord) {
  return {
    id: p.id,
    username: p.username,
    displayName: p.displayName,
    shelf: p.shelf,
    history: p.history,
    ratings: p.ratings ?? {},
    prefs: p.prefs,
  };
}

export function rateBook(p: PatronRecord, bookId: string, rating: number): Record<string, number> {
  const clamped = Math.min(5, Math.max(1, Math.round(rating)));
  p.ratings = p.ratings ?? {};
  p.ratings[bookId] = clamped;
  save();
  return p.ratings;
}

export function getBookStats(): {
  readerCounts: Record<string, number>;
  avgRatings: Record<string, { avg: number; count: number }>;
} {
  const store = load();
  const readerSets: Record<string, Set<string>> = {};
  const ratingSums: Record<string, { sum: number; count: number }> = {};

  for (const p of Object.values(store.patrons)) {
    for (const bookId of Object.keys(p.history)) {
      (readerSets[bookId] ??= new Set()).add(p.id);
    }
    for (const [bookId, entry] of Object.entries(p.shelf)) {
      if (entry.status === 'borrowed' || entry.status === 'finished') {
        (readerSets[bookId] ??= new Set()).add(p.id);
      }
    }
    for (const [bookId, r] of Object.entries(p.ratings ?? {})) {
      const acc = (ratingSums[bookId] ??= { sum: 0, count: 0 });
      acc.sum += r;
      acc.count += 1;
    }
  }

  const readerCounts: Record<string, number> = {};
  for (const [bookId, set] of Object.entries(readerSets)) {
    readerCounts[bookId] = set.size;
  }
  const avgRatings: Record<string, { avg: number; count: number }> = {};
  for (const [bookId, acc] of Object.entries(ratingSums)) {
    avgRatings[bookId] = {
      avg: Math.round((acc.sum / acc.count) * 10) / 10,
      count: acc.count,
    };
  }
  return { readerCounts, avgRatings };
}

export function upsertShelf(p: PatronRecord, bookId: string, updates: Partial<ShelfEntryRecord>): ShelfEntryRecord {
  const prev = p.shelf[bookId];
  const entry: ShelfEntryRecord = {
    bookId,
    status: updates.status ?? prev?.status ?? 'saved',
    note: (updates.note ?? prev?.note ?? '').slice(0, 2000),
    progressPercent: Math.min(100, Math.max(0, updates.progressPercent ?? prev?.progressPercent ?? 0)),
    dueDate: updates.dueDate ?? prev?.dueDate ?? '',
    updatedAtMs: Date.now(),
  };
  p.shelf[bookId] = entry;
  save();
  return entry;
}

export function removeShelf(p: PatronRecord, bookId: string) {
  delete p.shelf[bookId];
  save();
}

export function recordReading(p: PatronRecord, bookId: string, page: number, totalPages: number): ReadingHistoryRecord {
  const now = Date.now();
  const prev = p.history[bookId];
  const progress = totalPages > 0 ? Math.min(100, Math.round((page / totalPages) * 100)) : 0;
  const rec: ReadingHistoryRecord = {
    bookId,
    page,
    totalPages,
    progressPercent: Math.max(progress, prev?.progressPercent ?? 0),
    finished: Boolean(prev?.finished) || (totalPages > 0 && page >= totalPages),
    firstReadAtMs: prev?.firstReadAtMs ?? now,
    lastReadAtMs: now,
  };
  p.history[bookId] = rec;
  save();
  return rec;
}

export function savePrefs(p: PatronRecord, prefs: Partial<ThemePrefs>): ThemePrefs {
  const next: ThemePrefs = { ...p.prefs };
  if (prefs.siteTheme === 'light' || prefs.siteTheme === 'dark') next.siteTheme = prefs.siteTheme;
  if (prefs.readerTheme === 'light' || prefs.readerTheme === 'sepia' || prefs.readerTheme === 'dark') next.readerTheme = prefs.readerTheme;
  if (typeof prefs.fontSize === 'number') next.fontSize = Math.min(28, Math.max(14, Math.round(prefs.fontSize)));
  if (prefs.fontFamily === 'serif' || prefs.fontFamily === 'sans') next.fontFamily = prefs.fontFamily;
  if (prefs.lineHeight === 'compact' || prefs.lineHeight === 'comfortable' || prefs.lineHeight === 'relaxed') next.lineHeight = prefs.lineHeight;
  if (prefs.width === 'narrow' || prefs.width === 'standard' || prefs.width === 'wide') next.width = prefs.width;
  p.prefs = next;
  save();
  return next;
}

// ---------- chat threads ----------
export function listThreads(p: PatronRecord) {
  return [...p.threads]
    .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
    .slice(0, 20)
    .map((t) => ({
      id: t.id,
      title: t.title,
      preview: t.messages[t.messages.length - 1]?.content.slice(0, 120) ?? '',
      messageCount: t.messages.length,
      updatedAtMs: t.updatedAtMs,
    }));
}

export function appendToThread(p: PatronRecord, threadId: string | null, msgs: ChatMessageRecord[]): ThreadRecord {
  let thread = threadId ? p.threads.find((t) => t.id === threadId) : undefined;
  if (!thread) {
    const firstUser = msgs.find((m) => m.role === 'user')?.content ?? 'Reference Inquiry';
    thread = { id: crypto.randomUUID(), title: firstUser.slice(0, 60), updatedAtMs: Date.now(), messages: [] };
    p.threads.push(thread);
  }
  thread.messages.push(...msgs);
  thread.messages = thread.messages.slice(-200);
  thread.updatedAtMs = Date.now();
  if (p.threads.length > 40) p.threads = p.threads.sort((a, b) => b.updatedAtMs - a.updatedAtMs).slice(0, 40);
  save();
  return thread;
}

export function getThread(p: PatronRecord, threadId: string): ThreadRecord | undefined {
  return p.threads.find((t) => t.id === threadId);
}

// ---------- interaction events (training + collaborative filtering) ----------
function loadEvents(): Interaction[] {
  if (events) return events;
  ensureDir();
  events = [];
  if (fs.existsSync(EVENTS_FILE)) {
    for (const line of fs.readFileSync(EVENTS_FILE, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      try {
        events.push(JSON.parse(line) as Interaction);
      } catch {
        // skip malformed line
      }
    }
  }
  return events;
}

export function logEvent(e: Interaction) {
  loadEvents().push(e);
  fs.appendFileSync(EVENTS_FILE, JSON.stringify(e) + '\n');
}

export function getAllEvents(): Interaction[] {
  return loadEvents();
}

export function getPatronEvents(patronId: string): Interaction[] {
  return loadEvents().filter((e) => e.patronId === patronId);
}

export function logImpression(rec: { ts: number; patronId?: string; picks: Array<{ id: string; features: number[] }> }) {
  ensureDir();
  fs.appendFileSync(IMPRESSIONS_FILE, JSON.stringify(rec) + '\n');
}
