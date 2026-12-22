# Athenaeum Digital Library — Technical Project Report

## 1. Executive Summary
The Athenaeum Digital Library is a full-stack web application combining a readable public-domain digital library with a hybrid, locally executed book recommendation engine. Book selection, filtering, ranking, and diversity optimization run deterministically in Node.js/TypeScript without requiring an external LLM API key. An optional Gemini API path (`server.ts`) handles general literary/historical Q&A outside recommendation intent.

## 2. System Architecture

| Layer | Technology | Key Files |
| :--- | :--- | :--- |
| Frontend UI | React 19, Vite 8, Tailwind CSS 4, Lucide Icons, Motion | `src/App.tsx`, `src/components/LibrarianDrawer.tsx`, `src/components/ForYouSection.tsx`, `src/components/ReadingRoomView.tsx` |
| Backend Server | Express, TypeScript (`tsx`) | `server.ts`, `src/lib/patronStore.ts`, `src/lib/externalBookSearch.ts` |
| Persistence | Local JSON/JSONL event store + Firebase integration | `data/patrons.json`, `data/events.jsonl`, `data/impressions.jsonl`, `src/lib/firebase.ts` |
| Local Recommender | BM25 + EmbeddingGemma 2 ONNX (768d) + RRF + Logistic Reranker + MMR | `src/recommender/*.ts` |
| General Q&A (Optional) | `@google/genai` (`gemini-4-hydrogen`) | `server.ts`, `src/recommender/ragExplain.ts` |

## 3. Catalog & Data Pipeline
- **Local Catalog (51 full-text public-domain books)** sourced from Project Gutenberg via `scripts/fetchGutenbergBooks.ts`, with computed word counts, Flesch-Kincaid readability grades, reading times (`readingMinutes`), and narrative opening previews stored in `src/data/fulltextStats.json`:
  - Literary & Classic Fiction: **7**
  - Fantasy & Mythology: **6**
  - Mystery, Thriller & Crime: **6**
  - Science Fiction & Speculative: **5**
  - Historical Fiction: **5**
  - Philosophy, History & Essays: **5**
  - Biography, Memoir & Psychology: **5**
  - Poetry, Drama & Letters: **5**
  - Science, Astronomy & Nature: **4**
  - Architecture, Design & Art: **3**
- **External Knowledge Catalog (57 modern/copyrighted titles)** in `src/data/externalKnowledge.ts`, strictly flagged as `external: true` (never presented as readable inside the local Reading Room).
- **Live External Fallback:** Open Library / Google Books search (`src/lib/externalBookSearch.ts`) triggered only when external recommendations are requested or local confidence is low and no strong external catalog match exists.
- **Preview Hygiene:** Front-matter stripping in `scripts/fetchGutenbergBooks.ts` and `BOILERPLATE_PREVIEW_RE` in `src/recommender/explain.ts` filter Project Gutenberg release notes, copyright lines, tables of contents, epigraphs, and author/editor prefaces so previews begin on narrative prose.

## 4. Retrieval, Embedding & Ranking Pipeline

```
Patron Query
   │
   ▼
parseQuery()  ──[intent = 'general']──► Gemini API Q&A (requires GEMINI_API_KEY)
   │
   │ [intent = 'recommend']
   ▼
Guided Discovery Gate (5-step wizard if turn 1, < 2 signals, and no reading history)
   │
   ▼
Stage 0: Hard Metadata Filtering (collections, excludeCollections, fiction, pacing, era, min/maxMinutes, finished/disliked/seen exclusions)
         + gradual constraint relaxation if < 3 candidates match
   │
   ▼
Stage 1: Hybrid Retrieval
         ├─ Lexical: BM25 (`src/recommender/bm25.ts`)
         ├─ Semantic: EmbeddingGemma 2 (`onnx-community/embeddinggemma-2-ONNX`, q4, 768d)
         │            asymmetric prefixes (`task: search result | query:` / `title: {title} | text:`)
         │            scored against both full-document and tag/vibe vectors, with 500-entry LRU cache
         └─ Fusion: Reciprocal Rank Fusion (k = 60, top 30 per list)
   │
   ▼
Stage 2: 20-Feature Logistic Reranker (`src/recommender/features.ts`, `reranker.ts`)
         (rrf, bm25, dense, denseVibe, tasteDense, tasteTags, cf, genreAffinity,
          moodMatch, gated pacingMatch/shortness, popularity, alreadyEngaged,
          seedSimilarity, authorMatch, titleMatch, novelty, negativePenalty,
          commitmentFit, ratingPrior)
   │
   ▼
Stage 3: Maximal Marginal Relevance (MMR, λ = 0.7) Diversity Selection + Exact Lookup Pinning
   │
   ▼
Confidence Gate (`LOCAL_CONFIDENCE_MIN = 0.032`) -> Optional External Suggestions -> Rationale Formatting
```

## 5. Conversational Routing & Explanations
- **Intent Routing (`src/recommender/queryParser.ts`):** Handles natural-language anchor phrases (`"just finished Frankenstein and nothing else hits the same"`), negated genres (`"don't give me verse or plays"`), quick-read cues (`"finish quickly"`), mood synonyms (`"quiet"` → serene/contemplative/reflective), and external requests (`"newer"`, `"not in your collection"`).
- **Guided Discovery (`DISCOVERY_STEPS` in `src/recommender/explain.ts`):** Ambiguous first-turn requests with `< 2` signals and no reading history ask one diagnostic question at a time (broad category → recent anchors → mood/pacing → turn-offs → length/commitment) with clickable option chips.
- **Deterministic Rationales:** `reasonFor()` generates explanations directly from the active ranking signals (separating theme vs. mood sharing, avoiding repeated clauses, using Oxford-style joining, and distinguishing `"a fast pace"` from `"contemplative pacing"`).
- **Optional Grounded Rewrites:** `maybeRewriteWithRag()` (`src/recommender/ragExplain.ts`) is off by default (`CLARA_RAG_EXPLANATIONS=1`) and guarded by `validateRagExplanation()`, which rejects any output citing catalog titles outside the selected picks.

## 6. Testing, Evaluation & Version History
- **Type Check:** `npm run lint` (`tsc --noEmit`) — passing.
- **Unit Tests:** `npx tsx --test src/recommender/engine.test.ts` — 13/13 passing.
- **Golden Set Regression Suite:** `tests/eval_librarian.json` + `scripts/run_eval.ts` (`npm run eval`), logging verbatim outputs and pass/fail audits to `EVAL_LOG.md`.

### Key Evaluation Milestones
| Version | Summary | Result |
| :--- | :--- | :--- |
| `v0_baseline` | Initial snapshot (re-audited under stricter `must_avoid` rules) | 3/5 PASS (`tc_01` memoir/poetry leak, `tc_02` unnecessary external) |
| `v1_threshold_and_gating` | Gated pacing/shortness behind mood/genre fit; lowered `LOCAL_CONFIDENCE_MIN` from `0.55` to `0.045`; initial boilerplate strip | 5/5 PASS |
| `v2_preview_grammar_and_thresh` | Cleaned copyright/TOC/epigraph previews; fixed `reasonFor` grammar; lowered `LOCAL_CONFIDENCE_MIN` to `0.032` | 5/5 PASS |
| `v3_polish_prose_and_preface` | Cleaned *Jane Eyre*/*Phantastes* Chapter I previews; `"a fast pace"` + Oxford joining | 5/5 PASS |
| `v4_generalized_baseline` | Switched to natural-language patron prompts before code changes | 1/5 PASS (exposed parser gaps across `tc_01`, `tc_02`, `tc_03`, `tc_05`) |
| `v5_generalize_query_parser` | Expanded anchor, negation, quick-length, quiet-mood, and external-request parsing; cleaned TOC previews | 4/5 PASS (`tc_03` relaxed pacing) |
| `v6_contemplative_story_pool` | Removed hard `fiction = true` lock on casual `"story"` | 5/5 PASS |
| `v7_walden_preview_and_rationale` | Replaced *Walden* TOC preview; deduped `"contemplative"` in rationales | 5/5 PASS |
| `v8_embeddinggemma_2` | Upgraded embeddings from `Xenova/all-MiniLM-L6-v2` (384d) to `onnx-community/embeddinggemma-2-ONNX` q4 (768d) with asymmetric prefixes, batching, and LRU query cache | 5/5 PASS |
| `v9_retrain_and_harden` | Retrained reranker on 768d vectors with `embeddingModel` check, cleaned *Stones of Venice*/*Crime and Punishment*/*Meditations* previews, hardened `embeddings.ts`, added EmbeddingGemma 2 unit tests | 4/5 PASS (`tc_01` regressed due to `ratingPrior >= 0.8` override) |
| `v10_reranker_calibrated` | Capped `ratingPrior` tiebreaker (`0.05–0.2`) and retrained reranker (`Hybrid + reranker` NDCG@5: `0.713`, Hit-rate@5: `0.620`) | 5/5 PASS (validated & approved) |

## 7. Scripts & Commands
- `npm run dev` — Start Express + Vite development server (`server.ts`).
- `npm run build` — Build frontend bundle with Vite.
- `npm run lint` — TypeScript type check (`tsc --noEmit`).
- `npm run setup:models` — Download/cache EmbeddingGemma 2 ONNX (`q4`) and rebuild `src/recommender/model/doc-embeddings.json`.
- `npm run train:reranker` — Retrain logistic reranker weights (`src/recommender/model/reranker.json`).
- `npm run eval` — Run the Golden Set evaluation loop and append to `tests/eval_librarian.json` and `EVAL_LOG.md`.
- `npx tsx --test src/recommender/engine.test.ts` — Run recommender unit tests.

## 8. HTTP API Endpoints (`server.ts`)

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/auth/me` | Return the currently signed-in patron profile from session cookie. |
| `POST` | `/api/auth/register` | Create a new local patron account and issue a signed session cookie. |
| `POST` | `/api/auth/login` | Authenticate an existing patron account. |
| `POST` | `/api/auth/logout` | Clear the patron session cookie. |
| `PUT` | `/api/user/shelf` | Save or update a book entry on the patron's shelf. |
| `DELETE` | `/api/user/shelf/:bookId` | Remove a book from the patron's shelf. |
| `POST` | `/api/user/history` | Record reading progress (`page`, `totalPages`) and log an interaction event. |
| `POST` | `/api/user/rating` | Save a 1–5 star rating and update recommendation taste signals. |
| `PUT` | `/api/user/preferences` | Persist UI theme/reading preferences. |
| `GET` | `/api/user/threads` | List saved librarian conversation threads for the signed-in patron. |
| `GET` | `/api/user/threads/:threadId` | Fetch messages for a specific conversation thread. |
| `GET` | `/api/books/stats` | Return aggregate community rating and read statistics. |
| `POST` | `/api/books/comments` | Fetch public reader comments/reviews for a book (cached). |
| `GET` | `/api/catalog` | Return the 51-book local library catalog. |
| `GET` | `/api/books/:id/fulltext` | Return full text of a local public-domain book for the Reading Room. |
| `GET` | `/api/external-books` | Search Open Library / Google Books for external titles. |
| `GET` | `/api/recommendations/for-you` | Generate personalized "For You" shelves via `forYou()`. |
| `POST` | `/api/librarian/chat` | Main chat endpoint: runs `recommend()` locally first; routes `intent === 'general'` to Gemini Q&A when `GEMINI_API_KEY` is configured. |

## 9. Complete Function & Module Reference

### 9.1 Recommender Core (`src/recommender/engine.ts`)
- `LOCAL_CONFIDENCE_MIN` (`0.032`) — Minimum reranker probability before external fallback triggers.
- `initEngine()` — Loads cached document vectors from disk and initializes BM25 indices for local and external pools.
- `gatherCandidates(o)` — Stages 0–1: hard metadata filtering, gradual constraint relaxation, BM25 + dense retrieval, RRF fusion, and feature extraction.
- `rankPool(o)` — Stages 0–3: calls `gatherCandidates()`, runs `rerank()`, and applies MMR `selectDiverse()`.
- `recommend(input)` — Top-level conversational recommender entry point (intent routing, 5-step guided discovery, anchor/exclusion handling, external fallback, rationale composition, impression logging).
- `forYou(patronEvents, allEvents, perShelf)` — Builds personalized shelves ("Because you read...", "Picked for your taste", "Something different", "Beyond our shelves").

### 9.2 Embeddings (`src/recommender/embeddings.ts`)
- `MODEL_ID` (`'onnx-community/embeddinggemma-2-ONNX'`), `MODEL_DTYPE` (`'q4'`) — Active local embedding model configuration.
- `formatQuery(text)` — Prefixes search text with `task: search result | query: `.
- `formatDocument(text, title?)` — Prefixes document text with `title: {title} | text: `.
- `embedBatch(texts)` — Encodes texts in batches of 16 using ONNX Runtime (`pooling: 'mean'`, `normalize: true`).
- `embedQuery(text)` — Asymmetric query encoder with a 500-entry in-memory LRU cache.
- `embedText(text)` — Compatibility wrapper delegating to `embedQuery()`.
- `dot(a, b)` / `normalize(v)` — Cosine similarity (for unit vectors) and L2 normalization helpers.
- `buildDocVectors(force?)` — Builds/refreshes `src/recommender/model/doc-embeddings.json` (768d vectors for both full docs and vibe tags).
- `loadDocVectorsFromDisk()` — Loads cached vectors into memory, rejecting mismatched `model` IDs.
- `getDocVector(id)` / `getDocVibeVector(id)` / `denseAvailable()` — Vector lookup and availability check.

### 9.3 Retrieval, BM25 & Documents (`bm25.ts`, `retrieval.ts`, `docs.ts`)
- `bm25.ts`: `stem(w)`, `tokenize(text)`, `Bm25Index` (class with `.score(query)`).
- `retrieval.ts`: `applyFilters(pool, filters, excludeIds)`, `retrieve(pool, filtered, index, bm25Query, queryVec, docVec, vibeVec)`.
- `docs.ts`: `LOCAL_DOCS`, `EXTERNAL_DOCS`, `ALL_DOCS`, `DOC_BY_ID`, `docEmbeddingText(d)`, `docVibeText(d)`.

### 9.4 Query Parsing (`src/recommender/queryParser.ts`)
- `parseQuery(message, ctx)` — Extracts `intent`, genre filters, negated genres (`excludeCollections`), fiction/non-fiction, length/commitment, pacing, era, mood synonyms, seed anchors, exact lookups, author matches, external cues, and negative-constraint phrases.
- `mergeParsed(prev, next)` — Merges follow-up discovery turns into accumulated state (later turns win).

### 9.5 Features, Reranking & Explanations (`features.ts`, `reranker.ts`, `explain.ts`, `ragExplain.ts`)
- `features.ts`: `computeFeatures(doc, ctx)` — Computes the 20-dimensional ranking vector (including gated `pacingMatch`/`shortness`).
- `reranker.ts`: `RERANKER_FILE`, `DEFAULT_RERANKER`, `loadReranker(force?)`, `scoreVec(model, vec)`, `sigmoid(x)`, `rerank(model, candidates)`, `selectDiverse(ranked, k, lambda?)`.
- `explain.ts`: `reasonFor(c, parsed, opts)`, `toPick(c, reason)` (with boilerplate preview fallback), `composeRecommendationReply(r)`, `followUpOptions(r)`, `detailReply(id)`, `DISCOVERY_STEPS`.
- `ragExplain.ts`: `validateRagExplanation(text, allowedPicks)`, `maybeRewriteWithRag(...)` (optional, off by default).

### 9.6 Personalization, Collaborative Filtering & Synthetic Data (`tasteProfile.ts`, `collaborative.ts`, `synthetic.ts`, `types.ts`)
- `tasteProfile.ts`: `docTags(d)`, `sparseCosine(a, b)`, `tagVector(d)`, `ratingToWeight(rating)`, `aggregateWeights(events, now?)`, `buildTasteProfile(events, now?)`, `topTasteTags(p, prefix, n?)`.
- `collaborative.ts`: `EMPTY_CF`, `buildItemItemModel(allEvents, now?)`, `cfScore(model, patronWeights, candidateId)`.
- `synthetic.ts`: `mulberry32(seed)`, `generateSyntheticSamples(n, seed)`, `syntheticPopulation(nPatrons, seed)`, `buildTrainingExample(sample, cf)`.
- `types.ts`: `INTERACTION_WEIGHT`, `FEATURE_NAMES` (and TypeScript interfaces `Doc`, `Interaction`, `ParsedQuery`, `Candidate`).

### 9.7 Backend Libraries & Persistence (`src/lib/*`)
- `patronStore.ts`: `DEFAULT_PREFS`, `SESSION_COOKIE`, `signSession(id)`, `verifySession(cookie)`, `parseCookies(header)`, `registerPatron(...)`, `authenticate(...)`, `getPatron(id)`, `publicProfile(p)`, `rateBook(...)`, `getBookStats()`, `upsertShelf(...)`, `removeShelf(...)`, `recordReading(...)`, `savePrefs(...)`, `listThreads(p)`, `appendToThread(...)`, `getThread(...)`, `logEvent(e)`, `getAllEvents()`, `getPatronEvents(id)`, `logImpression(rec)`.
- `externalBookSearch.ts`: `searchExternalBooks(query, limit)`.
- `publicComments.ts`: `fetchPublicCommentsForBook(...)`.
- `firebase.ts`: `db`, `auth`, `googleProvider`, `signInWithGoogle()`, `signOutPatron()`, `handleFirestoreError(...)`.

### 9.8 Frontend Components & Hooks (`src/hooks/*`, `src/components/*`)
- `useLibraryPersistence.ts`: `DEFAULT_THEME_PREFS`, `useLibraryPersistence()` (syncs shelf, history, ratings, preferences, threads, and personalized shelves with Express APIs).
- UI Components: `BookCover`, `BookDetailModal`, `Breadcrumbs`, `ExternalBookModal`, `ExternalBooksSection`, `ForYouSection`, `LibrarianDrawer`, `LoginModal`, `MyShelfView`, `ReadingRoomView`, `ErrorBoundary`.

