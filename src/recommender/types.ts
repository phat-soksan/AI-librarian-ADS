import type { BookPacing, CollectionName } from '../data/catalog';

/** Unified searchable record for both library books and external-knowledge books. */
export interface Doc {
  id: string;
  title: string;
  author: string;
  year: number;
  collection: CollectionName;
  fiction: boolean;
  pacing: BookPacing;
  era?: string;
  subjects: string[];
  moods: string[];
  themes: string[];
  similarTo: string[];
  synopsis: string;
  minutes?: number; // reading time; only known for library books
  readabilityGrade?: number;
  contentPreview?: string;
  downloadCount?: number;
  onlineRating?: number;
  onlineRatingCount?: number;
  onlineReaderCount?: number;
  external: boolean;
  popularity: number; // 0..1 normalized popularity prior
}

export type InteractionType = 'view' | 'save' | 'borrow' | 'progress' | 'finish' | 'dislike' | 'rate';

export interface Interaction {
  patronId: string;
  bookId: string;
  type: InteractionType;
  /** 0..1 progress for 'progress' events */
  progress?: number;
  /** 1..5 star rating for 'rate' events */
  rating?: number;
  ts: number;
}

export const INTERACTION_WEIGHT: Record<InteractionType, number> = {
  view: 1,
  save: 2,
  borrow: 3,
  progress: 4,
  finish: 5,
  dislike: -3,
  rate: 5,
};

export interface ParsedQuery {
  intent: 'recommend' | 'general';
  filters: {
    collections?: CollectionName[];
    excludeCollections?: CollectionName[];
    fiction?: boolean;
    maxMinutes?: number;
    minMinutes?: number;
    era?: string;
    pacing?: BookPacing;
  };
  /** words that go to BM25 + the embedding model */
  freeText: string;
  anchorText: string;
  negativeText: string;
  negativeTerms: string[];
  commitment?: 'quick' | 'medium' | 'epic';
  moodTerms: string[];
  authorIds: string[]; // docs whose author was mentioned (for authorMatch)
  seedIds: string[]; // "something like X" -> similarity seeds (excluded from results)
  lookupIds: string[]; // explicit lookups, included in results
  externalRequested: boolean;
  surprise: boolean;
  differentGenre: boolean;
  tellMeMore: boolean;
  shorter: boolean;
  /** number of distinct taste signals found (genre, pacing, mood, seeds, length) */
  signalCount: number;
}

export interface Candidate {
  doc: Doc;
  features: number[];
  score: number; // reranker logit
  prob: number; // sigmoid(score)
  signals: Record<string, number>;
}

export const FEATURE_NAMES = [
  'rrf',
  'bm25',
  'dense',
  'denseVibe',
  'tasteDense',
  'tasteTags',
  'cf',
  'genreAffinity',
  'moodMatch',
  'pacingMatch',
  'shortness',
  'popularity',
  'alreadyEngaged',
  'seedSimilarity',
  'authorMatch',
  'titleMatch',
  'novelty',
  'negativePenalty',
  'commitmentFit',
  'ratingPrior',
] as const;

export type FeatureName = (typeof FEATURE_NAMES)[number];
