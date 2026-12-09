import { aggregateWeights } from './tasteProfile';
import type { Interaction } from './types';

const SHRINKAGE = 3; // lambda: sim = cos * n / (n + lambda)
const CONFIDENCE_HALF = 12; // patrons with history needed for 50% CF confidence

export interface ItemItemModel {
  sim: Map<string, Map<string, number>>;
  /** 0..1, grows with the number of patrons that have usable history; 0 when there is no data */
  confidence: number;
  patronCount: number;
}

export const EMPTY_CF: ItemItemModel = { sim: new Map(), confidence: 0, patronCount: 0 };

/** Item-item collaborative filtering over implicit feedback with similarity shrinkage. */
export function buildItemItemModel(allEvents: Interaction[], now = Date.now()): ItemItemModel {
  const byPatron = new Map<string, Interaction[]>();
  for (const e of allEvents) {
    const arr = byPatron.get(e.patronId);
    if (arr) arr.push(e);
    else byPatron.set(e.patronId, [e]);
  }
  const patronVecs: Map<string, number>[] = [];
  for (const events of byPatron.values()) {
    const w = aggregateWeights(events, now);
    const positive = new Map([...w].filter(([, v]) => v > 0.5));
    if (positive.size >= 2) patronVecs.push(positive);
  }
  if (patronVecs.length < 2) return { ...EMPTY_CF, patronCount: patronVecs.length };

  const norms = new Map<string, number>();
  const dots = new Map<string, Map<string, number>>();
  const cooc = new Map<string, Map<string, number>>();
  for (const vec of patronVecs) {
    const items = [...vec.entries()];
    for (const [a, wa] of items) {
      norms.set(a, (norms.get(a) ?? 0) + wa * wa);
      for (const [b, wb] of items) {
        if (a === b) continue;
        const d = dots.get(a) ?? new Map<string, number>();
        d.set(b, (d.get(b) ?? 0) + wa * wb);
        dots.set(a, d);
        const c = cooc.get(a) ?? new Map<string, number>();
        c.set(b, (c.get(b) ?? 0) + 1);
        cooc.set(a, c);
      }
    }
  }
  const sim = new Map<string, Map<string, number>>();
  for (const [a, row] of dots) {
    const out = new Map<string, number>();
    for (const [b, dot] of row) {
      const cos = dot / Math.sqrt((norms.get(a) ?? 1) * (norms.get(b) ?? 1));
      const n = cooc.get(a)?.get(b) ?? 0;
      out.set(b, cos * (n / (n + SHRINKAGE)));
    }
    sim.set(a, out);
  }
  const confidence = patronVecs.length / (patronVecs.length + CONFIDENCE_HALF);
  return { sim, confidence, patronCount: patronVecs.length };
}

/** Weighted-average similarity of a candidate to a patron's engaged books. 0 for unseen items. */
export function cfScore(model: ItemItemModel, patronWeights: Map<string, number>, candidateId: string): number {
  let num = 0;
  let den = 0;
  for (const [bookId, w] of patronWeights) {
    if (w <= 0 || bookId === candidateId) continue;
    den += w;
    num += w * (model.sim.get(bookId)?.get(candidateId) ?? 0);
  }
  return den > 0 ? num / den : 0;
}
