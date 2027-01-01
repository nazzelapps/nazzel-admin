import type {
  Review,
  ReviewFilters,
  ReviewSentiment,
  ReviewSentimentFilter,
  ReviewSortKey,
  ReviewStats,
} from '../types/review';
import { toMillis } from './supportLogic';

export const REVIEWS_COLLECTION = 'reviews';
export const MAX_REVIEW_TEXT_LENGTH = 1000;

export function normalizeRating(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  const rounded = Math.round(value);
  if (rounded < 1 || rounded > 5) return 0;
  return rounded;
}

export function mapDocToReview(id: string, data: Record<string, unknown>): Review {
  const appId = typeof data.appId === 'string' ? data.appId.trim() : '';
  const userId = typeof data.userId === 'string' ? data.userId.trim() : '';
  const userName =
    (typeof data.userName === 'string' && data.userName.trim()) || 'مستخدم';
  const userPhotoUrl =
    typeof data.userPhotoUrl === 'string' ? data.userPhotoUrl.trim() : '';
  const text = typeof data.text === 'string' ? data.text.trim() : '';
  const createdAtMs = toMillis(data.createdAt) || toMillis(data.updatedAt);
  const updatedAtMs = toMillis(data.updatedAt) || createdAtMs;

  return {
    id,
    appId: appId || id,
    userId,
    userName,
    userPhotoUrl,
    rating: normalizeRating(data.rating),
    text,
    createdAtMs,
    updatedAtMs,
  };
}

export function sortReviews(reviews: Review[], sort: ReviewSortKey): Review[] {
  const list = [...reviews];
  switch (sort) {
    case 'oldest':
      return list.sort((a, b) => a.createdAtMs - b.createdAtMs || a.id.localeCompare(b.id));
    case 'highest':
      return list.sort((a, b) => b.rating - a.rating || b.createdAtMs - a.createdAtMs);
    case 'lowest':
      return list.sort((a, b) => a.rating - b.rating || b.createdAtMs - a.createdAtMs);
    case 'newest':
    default:
      return list.sort((a, b) => b.createdAtMs - a.createdAtMs || a.id.localeCompare(b.id));
  }
}

export function filterReviews(
  reviews: Review[],
  filters: ReviewFilters,
  getAppName: (appId: string) => string,
): Review[] {
  const q = filters.searchQuery.trim().toLowerCase();
  const filtered = reviews.filter((review) => {
    if (filters.appId !== 'all' && review.appId !== filters.appId) return false;
    if (!matchesSentiment(review, filters.sentiment)) return false;
    if (!q) return true;
    const haystack = [review.userName, getAppName(review.appId), review.text, review.appId]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
  return sortReviews(filtered, filters.sort);
}

export function getReviewSentiment(rating: number): ReviewSentiment {
  if (rating >= 4 && rating <= 5) return 'positive';
  if (rating === 3) return 'neutral';
  if (rating >= 1 && rating <= 2) return 'negative';
  return 'unrated';
}

export function matchesSentiment(review: Review, filter: ReviewSentimentFilter): boolean {
  if (filter === 'all') return true;
  return getReviewSentiment(review.rating) === filter;
}

export function countReviewsBySentiment(reviews: Review[]): {
  all: number;
  positive: number;
  neutral: number;
  negative: number;
} {
  const counts = { all: reviews.length, positive: 0, neutral: 0, negative: 0 };
  for (const review of reviews) {
    const sentiment = getReviewSentiment(review.rating);
    if (sentiment === 'positive') counts.positive += 1;
    else if (sentiment === 'neutral') counts.neutral += 1;
    else if (sentiment === 'negative') counts.negative += 1;
  }
  return counts;
}

export function computeReviewStats(reviews: Review[]): ReviewStats {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as ReviewStats['distribution'];
  let sum = 0;
  let rated = 0;
  for (const review of reviews) {
    if (review.rating >= 1 && review.rating <= 5) {
      distribution[review.rating as 1 | 2 | 3 | 4 | 5] += 1;
      sum += review.rating;
      rated += 1;
    }
  }
  const counts = countReviewsBySentiment(reviews);
  return {
    total: reviews.length,
    average: rated > 0 ? Math.round((sum / rated) * 10) / 10 : 0,
    positivePercent: rated > 0 ? Math.round((counts.positive / rated) * 100) : 0,
    positive: counts.positive,
    neutral: counts.neutral,
    negative: counts.negative,
    distribution,
  };
}

export function getDistributionPercent(count: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((count / total) * 100);
}

export function getReviewAppIds(reviews: Review[]): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const review of reviews) {
    if (!seen.has(review.appId)) {
      seen.add(review.appId);
      ids.push(review.appId);
    }
  }
  return ids;
}

export function formatReviewDate(ms: number): string {
  if (!ms || !Number.isFinite(ms)) return '—';
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

export function formatRatingAverage(average: number): string {
  if (!average || !Number.isFinite(average)) return '0.0';
  return average.toFixed(1);
}
