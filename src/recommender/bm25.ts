import type { Doc } from './types';

const STOPWORDS = new Set(
  'a an and are as at be but by for from has have i if in into is it its me my of on or so some that the their then there these they this to want was we what which will with would you your about book books read reading something looking like give need please can could any im ive'.split(
    ' '
  )
);

/** Very light stemmer: good enough for catalog keywords. */
export function stem(w: string): string {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && w.endsWith('es')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, '')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    .map(stem);
}

const FIELD_WEIGHTS = { title: 3, author: 3, subjects: 2, moods: 2, themes: 2, collection: 2, synopsis: 1 };

/** Okapi BM25 with weighted fields (fields are folded in by weighted term frequency). */
export class Bm25Index {
  private tf: Map<string, number>[] = [];
  private df = new Map<string, number>();
  private lens: number[] = [];
  private avgLen = 0;
  private k1 = 1.2;
  private b = 0.75;

  constructor(private docs: Doc[]) {
    for (const d of docs) {
      const m = new Map<string, number>();
      const add = (text: string, w: number) => {
        for (const t of tokenize(text)) m.set(t, (m.get(t) ?? 0) + w);
      };
      add(d.title, FIELD_WEIGHTS.title);
      add(d.author, FIELD_WEIGHTS.author);
      add(d.subjects.join(' '), FIELD_WEIGHTS.subjects);
      add(d.moods.join(' '), FIELD_WEIGHTS.moods);
      add(d.themes.join(' '), FIELD_WEIGHTS.themes);
      add(d.collection, FIELD_WEIGHTS.collection);
      add(d.synopsis, FIELD_WEIGHTS.synopsis);
      this.tf.push(m);
      let len = 0;
      for (const [term, f] of m) {
        len += f;
        this.df.set(term, (this.df.get(term) ?? 0) + 1);
      }
      this.lens.push(len);
    }
    this.avgLen = this.lens.reduce((a, b) => a + b, 0) / Math.max(1, this.lens.length);
  }

  /** Returns a score per doc index (same order as the docs passed in). */
  score(query: string): number[] {
    const terms = [...new Set(tokenize(query))];
    const n = this.docs.length;
    const out = new Array<number>(n).fill(0);
    for (const term of terms) {
      const df = this.df.get(term);
      if (!df) continue;
      const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
      for (let i = 0; i < n; i++) {
        const f = this.tf[i].get(term);
        if (!f) continue;
        const norm = 1 - this.b + (this.b * this.lens[i]) / this.avgLen;
        out[i] += idf * ((f * (this.k1 + 1)) / (f + this.k1 * norm));
      }
    }
    return out;
  }
}
