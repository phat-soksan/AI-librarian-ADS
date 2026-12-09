import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ALL_DOCS, docEmbeddingText, docVibeText } from './docs.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
export const MODEL_ID = 'Xenova/all-MiniLM-L6-v2';
const MODEL_CACHE_DIR = path.join(ROOT, '.cache', 'models');
const DOC_VECTORS_FILE = path.join(__dirname, 'model', 'doc-embeddings.json');

type Extractor = (
  input: string | string[],
  opts: { pooling: 'mean'; normalize: boolean }
) => Promise<{ data: Float32Array; dims: number[] }>;

let extractorPromise: Promise<Extractor | null> | null = null;
let docVectors: Map<string, Float32Array> | null = null;

async function loadExtractor(): Promise<Extractor | null> {
  if (!extractorPromise) {
    extractorPromise = (async () => {
      try {
        const { pipeline, env } = await import('@huggingface/transformers');
        env.cacheDir = MODEL_CACHE_DIR;
        env.allowLocalModels = true;
        // After `npm run setup:models` the model is cached and no network is needed.
        const ex = await pipeline('feature-extraction', MODEL_ID, { dtype: 'fp32' });
        return ex as unknown as Extractor;
      } catch (err) {
        console.warn(
          '[recommender] Embedding model unavailable; dense retrieval disabled. Run `npm run setup:models`.',
          err instanceof Error ? err.message : err
        );
        return null;
      }
    })();
  }
  return extractorPromise;
}

export async function embedBatch(texts: string[]): Promise<Float32Array[] | null> {
  const ex = await loadExtractor();
  if (!ex) return null;
  const out: Float32Array[] = [];
  for (const t of texts) {
    const res = await ex(t, { pooling: 'mean', normalize: true });
    out.push(Float32Array.from(res.data));
  }
  return out;
}

export async function embedText(text: string): Promise<Float32Array | null> {
  const r = await embedBatch([text]);
  return r ? r[0] : null;
}

export function dot(a: Float32Array, b: Float32Array): number {
  let s = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) s += a[i] * b[i];
  return s;
}

export function normalize(v: Float32Array): Float32Array {
  let n = 0;
  for (let i = 0; i < v.length; i++) n += v[i] * v[i];
  n = Math.sqrt(n) || 1;
  const out = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) out[i] = v[i] / n;
  return out;
}

function textHash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(h >>> 0);
}

interface StoredVectors {
  model: string;
  vectors: Record<string, { hash: string; v: number[] }>;
}

/** Builds (or refreshes) the cached document vectors. Returns false if the model is unavailable. */
export async function buildDocVectors(force = false): Promise<boolean> {
  let stored: StoredVectors = { model: MODEL_ID, vectors: {} };
  if (!force && fs.existsSync(DOC_VECTORS_FILE)) {
    try {
      stored = JSON.parse(fs.readFileSync(DOC_VECTORS_FILE, 'utf8')) as StoredVectors;
      if (stored.model !== MODEL_ID) stored = { model: MODEL_ID, vectors: {} };
    } catch {
      stored = { model: MODEL_ID, vectors: {} };
    }
  }
  const entries = ALL_DOCS.flatMap((d) => [
    { key: d.id, text: docEmbeddingText(d) },
    { key: `v:${d.id}`, text: docVibeText(d) },
  ]);
  const stale = entries.filter((e) => stored.vectors[e.key]?.hash !== textHash(e.text));
  if (stale.length > 0) {
    const vecs = await embedBatch(stale.map((e) => e.text));
    if (!vecs) return false;
    stale.forEach((e, i) => {
      stored.vectors[e.key] = {
        hash: textHash(e.text),
        v: Array.from(vecs[i], (x) => Math.round(x * 1e5) / 1e5),
      };
    });
    fs.mkdirSync(path.dirname(DOC_VECTORS_FILE), { recursive: true });
    fs.writeFileSync(DOC_VECTORS_FILE, JSON.stringify(stored));
  }
  docVectors = new Map(entries.filter((e) => stored.vectors[e.key]).map((e) => [e.key, Float32Array.from(stored.vectors[e.key].v)]));
  return true;
}

/** Loads cached vectors from disk without needing the model. */
export function loadDocVectorsFromDisk(): boolean {
  if (docVectors) return true;
  if (!fs.existsSync(DOC_VECTORS_FILE)) return false;
  try {
    const stored = JSON.parse(fs.readFileSync(DOC_VECTORS_FILE, 'utf8')) as StoredVectors;
    const entries = ALL_DOCS.flatMap((d) => [
      { key: d.id, text: docEmbeddingText(d) },
      { key: `v:${d.id}`, text: docVibeText(d) },
    ]);
    docVectors = new Map(
      entries
        .filter((e) => stored.vectors[e.key]?.hash === textHash(e.text))
        .map((e) => [e.key, Float32Array.from(stored.vectors[e.key].v)])
    );
    return docVectors.size > 0;
  } catch {
    return false;
  }
}

export function getDocVector(id: string): Float32Array | undefined {
  return docVectors?.get(id);
}

export function getDocVibeVector(id: string): Float32Array | undefined {
  return docVectors?.get(`v:${id}`);
}

export function denseAvailable(): boolean {
  return Boolean(docVectors && docVectors.size > 0);
}
