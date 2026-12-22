import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getBookById } from '../data/catalog.ts';
import { buildItemItemModel, cfScore, EMPTY_CF } from './collaborative.ts';
import { ALL_DOCS } from './docs.ts';
import { dot, formatDocument, formatQuery, MODEL_ID } from './embeddings.ts';
import { initEngine, recommend } from './engine.ts';
import { BOILERPLATE_PREVIEW_RE } from './explain.ts';
import { parseQuery } from './queryParser.ts';
import { validateRagExplanation } from './ragExplain.ts';
import { loadReranker } from './reranker.ts';
import { buildTasteProfile } from './tasteProfile.ts';

initEngine();

test('hard filter: under 4 hours never returns a longer book', async () => {
  const res = await recommend({
    message: 'recommend something dark and suspenseful under 4 hours',
    history: [],
    limit: 5,
  });
  assert.equal(res.intent, 'recommend');
  assert.ok(res.localPicks.length > 0, 'should return local picks');
  for (const p of res.localPicks) {
    const book = getBookById(p.id);
    assert.ok(book, `book ${p.id} should exist`);
    assert.ok(book.readingMinutes <= 240, `${book.title} (${book.readingMinutes}m) exceeds 240m`);
  }
});

test('hard filter: no poetry excludes Poetry, Drama & Letters', async () => {
  const res = await recommend({
    message: 'recommend something contemplative and lyrical, no poetry',
    history: [],
    limit: 5,
  });
  assert.equal(res.intent, 'recommend');
  for (const p of res.localPicks) {
    assert.notEqual(p.collection, 'Poetry, Drama & Letters');
  }
});

test('exact title lookup ranks that book first', async () => {
  const res = await recommend({
    message: 'do you have Frankenstein?',
    history: [],
    limit: 3,
  });
  assert.equal(res.intent, 'recommend');
  assert.ok(res.localPicks.length > 0);
  assert.equal(res.localPicks[0].id, 'frankenstein');
});

test('vibe query without exact genre keywords retrieves fitting books', async () => {
  const res = await recommend({
    message: 'I want something melancholy, lyrical, and slow',
    history: [],
    limit: 3,
  });
  assert.equal(res.intent, 'recommend');
  assert.ok(res.localPicks.length > 0);
});

test('collaborative filtering has zero effect with no data and does not penalize unseen items', () => {
  assert.equal(EMPTY_CF.confidence, 0);
  const emptyModel = buildItemItemModel([]);
  assert.equal(emptyModel.confidence, 0);
  const weights = new Map([['frankenstein', 5]]);
  assert.equal(cfScore(emptyModel, weights, 'brand-new-book'), 0);
});

test('intent routing sends general Q&A to general and book requests to recommend', () => {
  const q1 = parseQuery('Who was Marcus Aurelius?', { inDiscovery: false });
  assert.equal(q1.intent, 'general');

  const q2 = parseQuery('Explain what Stoicism means in practice', { inDiscovery: false });
  assert.equal(q2.intent, 'general');

  const q3 = parseQuery('Recommend a fast-paced mystery novel', { inDiscovery: false });
  assert.equal(q3.intent, 'recommend');
});

test('RAG explanation validator rejects invented catalog titles', () => {
  const allowed = [
    {
      id: 'frankenstein',
      title: 'Frankenstein',
      author: 'Mary Shelley',
      year: 1818,
      collection: 'Literary & Classic Fiction',
      external: false,
      reason: 'Matches your gothic mood',
      contentPreview: 'A young scientist creates life in his laboratory.',
      prob: 0.85,
    },
  ];
  assert.equal(
    validateRagExplanation('You will love **Frankenstein** by Mary Shelley for its gothic mood.', allowed),
    true
  );
  assert.equal(
    validateRagExplanation('You will love **Frankenstein** and **Dracula** for their gothic mood.', allowed),
    false
  );
});

test('5-step guided discovery progresses through all 5 questions then recommends with contentPreview', async () => {
  const history: Array<{ role: 'user' | 'librarian'; content: string; source?: string }> = [];
  const prompts = [
    'Help me find my next read',
    'Fiction',
    'Like Blade Runner',
    'Dark & atmospheric',
    'No heavy romance',
    'Quick weekend read (under 4 hours)',
  ];
  let lastRes = await recommend({ message: prompts[0], history });
  for (let i = 1; i < prompts.length; i++) {
    assert.equal(lastRes.kind, 'question', `step ${i} should ask a question`);
    history.push({ role: 'user', content: prompts[i - 1] });
    history.push({ role: 'librarian', content: lastRes.reply, source: 'local-hybrid' });
    lastRes = await recommend({ message: prompts[i], history });
  }
  assert.equal(lastRes.kind, 'recommendation');
  assert.ok(lastRes.localPicks.length > 0);
  for (const p of lastRes.localPicks) {
    assert.ok(p.contentPreview && p.contentPreview.length > 20, 'pick should include contentPreview');
  }
});

test('star rating weights: 5-star rating outweighs 3-star rating in TasteProfile', () => {
  const profile = buildTasteProfile([
    { patronId: 'p1', bookId: 'frankenstein', type: 'rate', rating: 5, ts: Date.now() },
    { patronId: 'p1', bookId: 'walden', type: 'rate', rating: 3, ts: Date.now() },
    { patronId: 'p1', bookId: 'dracula', type: 'rate', rating: 1, ts: Date.now() },
  ]);
  assert.ok(profile);
  assert.ok((profile.weights.get('frankenstein') ?? 0) > (profile.weights.get('walden') ?? 0));
  assert.ok(profile.dislikedIds.has('dracula'), '1-star book should be marked disliked');
});

test('rationale grammar avoids ", and with ... pacing" and ungrammatical adjective sharing', async () => {
  const res = await recommend({
    message: 'Show me modern sci-fi books outside the library like Dune.',
    history: [],
    limit: 3,
  });
  assert.ok(res.externalPicks.length > 0);
  for (const p of res.externalPicks) {
    assert.ok(!/shares (epic|intricate|dark|witty) and /i.test(p.reason), `bad adjective sharing: ${p.reason}`);
  }
  const slump = await recommend({
    message: 'Recommend something fast-paced and suspenseful under 4 hours.',
    history: [],
    limit: 3,
  });
  assert.ok(!/, and with \S+ pacing|fast-paced pacing/i.test(slump.reply), `bad pacing grammar: ${slump.reply}`);
});

test('generalized natural-language parsing: finish quickly, just finished anchor, dont give me verse or plays, newer collection', () => {
  const q1 = parseQuery("I need something fast-paced that I can finish quickly.", { inDiscovery: false });
  assert.equal(q1.filters.maxMinutes, 240);

  const q2 = parseQuery("I just finished Frankenstein and nothing else hits the same. What should I read next?", { inDiscovery: false });
  assert.ok(q2.seedIds.includes('frankenstein'), 'should treat Frankenstein as seed');
  assert.equal(q2.lookupIds.length, 0, 'should not treat finished book as lookup');

  const q3 = parseQuery("I'm looking for a quiet, reflective story—just please don't give me verse or plays.", { inDiscovery: false });
  assert.ok(q3.filters.excludeCollections?.includes('Poetry, Drama & Letters'), 'should exclude Poetry, Drama & Letters');
  assert.ok(!q3.filters.collections?.includes('Poetry, Drama & Letters'), 'should not positively select Poetry, Drama & Letters');

  const q5 = parseQuery("Do you know any newer sci-fi like Project Hail Mary, even if it's not in your collection?", { inDiscovery: false });
  assert.equal(q5.externalRequested, true);
});

test('quiet reflective story query keeps contemplative pool without relaxing into dark horror', async () => {
  const res = await recommend({
    message: "I'm looking for a quiet, reflective story for a rainy afternoon—just please don't give me verse or plays.",
    history: [],
    limit: 3,
  });
  assert.ok(res.localPicks.length >= 2);
  for (const p of res.localPicks) {
    assert.notEqual(p.collection, 'Poetry, Drama & Letters');
    assert.notEqual(p.id, 'the-island-of-doctor-moreau');
  }
});

test('EmbeddingGemma 2 formatting, vector store integrity, and boilerplate guards', () => {
  assert.equal(formatQuery('dark gothic'), 'task: search result | query: dark gothic');
  assert.equal(formatQuery('task: search result | query: dark gothic'), 'task: search result | query: dark gothic');
  assert.equal(formatDocument('A story.', 'Frankenstein'), 'title: Frankenstein | text: A story.');
  assert.equal(formatDocument('A story.'), 'title: none | text: A story.');

  assert.throws(() => dot(new Float32Array([1, 0]), new Float32Array([1, 0, 0])), /mismatch/i);

  const vecFile = path.resolve(process.cwd(), 'src/recommender/model/doc-embeddings.json');
  const stored = JSON.parse(fs.readFileSync(vecFile, 'utf8')) as { model: string; vectors: Record<string, { v: number[] }> };
  assert.equal(stored.model, MODEL_ID);
  const keys = Object.keys(stored.vectors);
  assert.equal(keys.length, ALL_DOCS.length * 2, 'should store doc and vibe vector for every book');
  const sample = stored.vectors[keys[0]].v;
  assert.equal(sample.length, 768);

  assert.equal(
    BOILERPLATE_PREVIEW_RE.test('Volume III contains the index for all three volumes. The index in the html version of Volume III has links to the the other two volumes.'),
    true
  );
  assert.equal(
    BOILERPLATE_PREVIEW_RE.test('On an exceptionally hot evening early in July a young man came out of the garret.'),
    false
  );

  const reranker = loadReranker(true);
  if (reranker.embeddingModel) {
    assert.equal(reranker.embeddingModel, MODEL_ID);
  }
});
