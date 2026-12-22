import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { ALL_DOCS, docEmbeddingText, docVibeText } from './docs.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
export const MODEL_ID = 'onnx-community/embeddinggemma-2-ONNX';
export const MODEL_DTYPE = 'q4' as const;
const QUERY_PREFIX = 'task: search result | query: ';
const MODEL_CACHE_DIR = path.join(ROOT, '.cache', 'models');
const DOC_VECTORS_FILE = path.join(__dirname, 'model', 'doc-embeddings.json');

type Extractor = (
  input: string | string[],
  opts: { pooling: 'mean'; normalize: boolean }
) => Promise<{ data: Float32Array; dims: number[]; tolist?: () => number[][] }>;

let extractorPromise: Promise<Extractor | null> | null = null;
let docVectors: Map<string, Float32Array> | null = null;
const queryCache = new Map<string, Float32Array>();
const QUERY_CACHE_MAX = 500;

export function formatQuery(text: string): string {
  const t = text.trim();
  return t.startsWith(QUERY_PREFIX) ? t : `${QUERY_PREFIX}${t}`;
}

export function formatDocument(text: string, title?: string): string {
  const safeTitle = title?.trim() || 'none';
  return `title: ${safeTitle} | text: ${text.trim()}`;
}

async function loadExtractor(): Promise<Extractor | null> {
  if (!extractorPromise) {
    extractorPromise = (async () => {
      try {
        const { pipeline, env } = await import('@huggingface/transformers');
        env.cacheDir = MODEL_CACHE_DIR;
        env.allowLocalModels = true;
        // After `npm run setup:models` the model is cached and no network is needed.
        const ex = await pipeline('feature-extraction', MODEL_ID, { dtype: MODEL_DTYPE });
        return ex as unknown as Extractor;
      } catch (err) {
        console.warn(
          '[recommender] Embedding model unavailable; dense retrieval disabled. Run `npm run setup:models`.',
          err instanceof Error ? err.message : err
        );
        extractorPromise = null;
        return null;
      }
    })();
  }
  return extractorPromise;
}

export async function embedBatch(texts: string[]): Promise<Float32Array[] | null> {
  const ex = await loadExtractor();
  if (!ex) return null;
  if (texts.length === 0) return [];
  const out: Float32Array[] = [];
  const BATCH_SIZE = 16;
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const chunk = texts.slice(i, i + BATCH_SIZE);
    const res = await ex(chunk, { pooling: 'mean', normalize: true });
    if (chunk.length === 1) {
      out.push(Float32Array.from(res.data));
    } else if (typeof res.tolist === 'function') {
      for (const row of res.tolist()) out.push(Float32Array.from(row));
    } else {
      const dim = res.dims[res.dims.length - 1];
      for (let j = 0; j < chunk.length; j++) {
        out.push(Float32Array.from(res.data.subarray(j * dim, (j + 1) * dim)));
      }
    }
  }
  return out;
}

/** Embeds a user search query using EmbeddingGemma 2's asymmetric query prefix, with an LRU cache. */
export async function embedQuery(text: string): Promise<Float32Array | null> {
  const formatted = formatQuery(text);
  const cached = queryCache.get(formatted);
  if (cached) {
    queryCache.delete(formatted);
    queryCache.set(formatted, cached);
    return cached;
  }
  const r = await embedBatch([formatted]);
  if (!r) return null;
  const vec = r[0];
  queryCache.set(formatted, vec);
  if (queryCache.size > QUERY_CACHE_MAX) {
    const oldest = queryCache.keys().next().value;
    if (oldest !== undefined) queryCache.delete(oldest);
  }
  return vec;
}

export async function embedText(text: string): Promise<Float32Array | null> {
  return embedQuery(text);
}

export function dot(a: Float32Array, b: Float32Array): number {
  if (a.length !== b.length) {
    throw new Error(`[recommender] Vector dimension mismatch in dot(): ${a.length} vs ${b.length}`);
  }
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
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
    { key: d.id, text: formatDocument(docEmbeddingText(d), d.title) },
    { key: `v:${d.id}`, text: formatDocument(docVibeText(d), d.title) },
  ]);
  const stale = entries.filter((e) => stored.vectors[e.key]?.hash !== textHash(e.text));
  if (stale.length > 0) {
    console.log(`[recommender] Building ${stale.length} vectors with ${MODEL_ID} (${MODEL_DTYPE})...`);
    const vecs = await embedBatch(stale.map((e) => e.text));
    if (!vecs) return false;
    stale.forEach((e, i) => {
      stored.vectors[e.key] = {
        hash: textHash(e.text),
        v: Array.from(vecs[i], (x) => Math.round(x * 1e5) / 1e5),
      };
    });
    const validKeys = new Set(entries.map((e) => e.key));
    for (const k of Object.keys(stored.vectors)) {
      if (!validKeys.has(k)) delete stored.vectors[k];
    }
    stored.model = MODEL_ID;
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
    if (stored.model !== MODEL_ID) {
      console.warn(
        `[recommender] Cached vectors use ${stored.model}, expected ${MODEL_ID}. Run \`npm run setup:models\`.`
      );
      return false;
    }
    const entries = ALL_DOCS.flatMap((d) => [
      { key: d.id, text: formatDocument(docEmbeddingText(d), d.title) },
      { key: `v:${d.id}`, text: formatDocument(docVibeText(d), d.title) },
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
