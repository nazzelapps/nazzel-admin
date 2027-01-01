export interface Review {
  id: string;
  appId: string;
  userId: string;
  userName: string;
  userPhotoUrl: string;
  rating: number;
  text: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type ReviewSortKey = 'newest' | 'oldest' | 'highest' | 'lowest';

export type ReviewSentimentFilter = 'all' | 'positive' | 'neutral' | 'negative';

export type ReviewSentiment = 'positive' | 'neutral' | 'negative' | 'unrated';

export interface ReviewFilters {
  searchQuery: string;
  appId: string;
  sort: ReviewSortKey;
  sentiment: ReviewSentimentFilter;
}

export interface ReviewStats {
  total: number;
  average: number;
  positivePercent: number;
  positive: number;
  neutral: number;
  negative: number;
  distribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}
