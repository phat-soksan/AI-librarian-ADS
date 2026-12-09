import { buildDocVectors } from '../src/recommender/embeddings.ts';

const ok = await buildDocVectors(process.argv.includes('--force'));
if (!ok) {
  console.error('Could not load the embedding model. Check your network connection and retry.');
  process.exit(1);
}
console.log('Embedding model cached and document vectors built.');
