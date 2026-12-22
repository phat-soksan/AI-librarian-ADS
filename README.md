# Athenaeum Digital Library

A full-stack digital library with **51 readable public-domain classics**, a built-in **Reading Room** (Paper / Sepia / Night themes), **personal shelves & ratings**, and **Clara Vance**, a local hybrid reference librarian powered by **BM25 + EmbeddingGemma 2 ONNX (768d) + RRF + a learned reranker + MMR diversity**.

Book recommendations run **100% locally without an API key**. General literary/historical Q&A optionally uses the Gemini API when `GEMINI_API_KEY` is configured.

---

## Quick Start (New Setup)

### 1. Prerequisites
- **Node.js 20+** and **npm**

### 2. Clone & Install
```bash
git clone <your-repo-url>
cd krisnabutttcheek
npm install
```

### 3. Environment Variables (Optional)
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
- `GEMINI_API_KEY` — *Optional.* Only needed for general non-recommendation Q&A (and optional RAG phrasing if `CLARA_RAG_EXPLANATIONS=1`).
- `APP_URL` — *Optional.* Used for hosted URLs/callbacks.

### 4. Local Embedding Model & Vectors
The prebuilt `doc-embeddings.json` and `reranker.json` files are included in `src/recommender/model/`. To cache the local EmbeddingGemma 2 ONNX model (`q4`) and rebuild vectors (required if you modify the catalog or want live query embeddings):
```bash
npm run setup:models
```
> **Note:** First run downloads the model into `.cache/models/` (gitignored).

### 5. Start the App
```bash
npm run dev
```
Open the local URL printed in the terminal (Express API + Vite frontend).

---

## Important Note About `bookSeeds.ts` & Tracked Data
If a teammate gets a missing-module error for `src/data/bookSeeds.ts` (or `src/data/externalKnowledge.ts` / `src/data/fulltextStats.json`), make sure those source files are **committed and pushed** to the repository.

What **should** be committed in Git:
- `src/data/bookSeeds.ts`, `src/data/catalog.ts`, `src/data/externalKnowledge.ts`, `src/data/fulltextStats.json`
- `src/assets/fulltext/` (51 public-domain book texts)
- `src/assets/images/` & `src/assets/covers/`
- `src/recommender/model/doc-embeddings.json` & `src/recommender/model/reranker.json`

What stays **gitignored** (generated locally on each machine):
- `node_modules/`
- `.cache/` (downloaded ONNX model weights)
- `data/` (local user accounts, reading events, session secret)
- `dist/` / `build/`
- `.env*` (except `.env.example`)

*(If you need to re-download the Project Gutenberg full texts from scratch, run `npm run fetch:books` after ensuring `src/data/bookSeeds.ts` is present.)*

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Express + Vite dev server (`server.ts`). |
| `npm run build` | Build frontend production bundle with Vite. |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`). |
| `npm run fetch:books` | Download/verify Project Gutenberg texts and generate `fulltextStats.json`. |
| `npm run setup:models` | Download/cache EmbeddingGemma 2 ONNX (`q4`) and build `doc-embeddings.json`. |
| `npm run train:reranker` | Retrain `reranker.json` on the current embedding vectors. |
| `npm run eval` | Run the Golden Set evaluation suite (`scripts/run_eval.ts`) and update `EVAL_LOG.md`. |
| `npx tsx --test src/recommender/engine.test.ts` | Run the recommender unit test suite. |

---

## Further Reading
- [PROJECT_REPORT.md](PROJECT_REPORT.md) — Plain-English project overview for non-technical readers.
- [EVAL_LOG.md](EVAL_LOG.md) — Golden Set evaluation history and verbatim outputs.
