import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeReviewStats,
  countReviewsBySentiment,
  filterReviews,
  getReviewSentiment,
  formatRatingAverage,
  formatReviewDate,
  getDistributionPercent,
  getReviewAppIds,
  mapDocToReview,
  normalizeRating,
  sortReviews,
} from './reviewLogic';
import type { Review } from '../types/review';

function makeReview(partial: Partial<Review> & { id: string }): Review {
  return {
    appId: 'app-1',
    userId: 'u-1',
    userName: 'أحمد',
    userPhotoUrl: '',
    rating: 5,
    text: 'ممتاز',
    createdAtMs: 1000,
    updatedAtMs: 1000,
    ...partial,
  };
}

test('normalizeRating keeps 1..5 integers and rejects anything else', () => {
  assert.equal(normalizeRating(1), 1);
  assert.equal(normalizeRating(5), 5);
  assert.equal(normalizeRating(4.4), 4);
  assert.equal(normalizeRating(0), 0);
  assert.equal(normalizeRating(6), 0);
  assert.equal(normalizeRating('5'), 0);
  assert.equal(normalizeRating(null), 0);
});

test('mapDocToReview reads the agreed review fields tolerantly', () => {
  const review = mapDocToReview('uid1_app1', {
    appId: 'app1',
    userId: 'uid1',
    userName: '  سارة ',
    userPhotoUrl: 'https://example.com/a.png',
    rating: 4,
    text: ' حلو جداً ',
    createdAt: { seconds: 1700000000, nanoseconds: 0 },
    updatedAt: { seconds: 1700000100, nanoseconds: 0 },
  });

  assert.equal(review.id, 'uid1_app1');
  assert.equal(review.appId, 'app1');
  assert.equal(review.userId, 'uid1');
  assert.equal(review.userName, 'سارة');
  assert.equal(review.userPhotoUrl, 'https://example.com/a.png');
  assert.equal(review.rating, 4);
  assert.equal(review.text, 'حلو جداً');
  assert.equal(review.createdAtMs, 1700000000000);
  assert.equal(review.updatedAtMs, 1700000100000);
});

test('mapDocToReview falls back safely on missing fields', () => {
  const review = mapDocToReview('uid1_app1', {});
  assert.equal(review.appId, 'uid1_app1');
  assert.equal(review.userName, 'مستخدم');
  assert.equal(review.rating, 0);
  assert.equal(review.text, '');
  assert.equal(review.createdAtMs, 0);
});

test('computeReviewStats returns totals, average and star distribution', () => {
  const reviews = [
    makeReview({ id: 'a', rating: 5 }),
    makeReview({ id: 'b', rating: 4 }),
    makeReview({ id: 'c', rating: 4 }),
    makeReview({ id: 'd', rating: 1 }),
  ];
  const stats = computeReviewStats(reviews);
  assert.equal(stats.total, 4);
  assert.equal(stats.average, 3.5);
  assert.equal(stats.positive, 3);
  assert.equal(stats.neutral, 0);
  assert.equal(stats.negative, 1);
  assert.equal(stats.positivePercent, 75);
  assert.deepEqual(stats.distribution, { 1: 1, 2: 0, 3: 0, 4: 2, 5: 1 });
  assert.equal(formatRatingAverage(stats.average), '3.5');
  assert.equal(getDistributionPercent(2, 4), 50);
  assert.equal(getDistributionPercent(1, 0), 0);
});

test('computeReviewStats ignores unrated documents', () => {
  const stats = computeReviewStats([makeReview({ id: 'a', rating: 0 }), makeReview({ id: 'b', rating: 5 })]);
  assert.equal(stats.total, 2);
  assert.equal(stats.average, 5);
});

test('filterReviews searches by user or app name, filters by app and sorts', () => {
  const reviews = [
    makeReview({ id: 'a', appId: 'app-1', userName: 'أحمد', rating: 3, createdAtMs: 100 }),
    makeReview({ id: 'b', appId: 'app-2', userName: 'سارة', rating: 5, createdAtMs: 300 }),
    makeReview({ id: 'c', appId: 'app-1', userName: 'منى', rating: 4, createdAtMs: 200 }),
  ];
  const names: Record<string, string> = { 'app-1': 'تطبيق الأول', 'app-2': 'تطبيق الثاني' };
  const getAppName = (id: string) => names[id] ?? id;

  assert.deepEqual(
    filterReviews(reviews, { searchQuery: '', appId: 'all', sort: 'newest', sentiment: 'all' }, getAppName).map((r) => r.id),
    ['b', 'c', 'a'],
  );
  assert.deepEqual(
    filterReviews(reviews, { searchQuery: '', appId: 'app-1', sort: 'highest', sentiment: 'all' }, getAppName).map((r) => r.id),
    ['c', 'a'],
  );
  assert.deepEqual(
    filterReviews(reviews, { searchQuery: 'سارة', appId: 'all', sort: 'newest', sentiment: 'all' }, getAppName).map((r) => r.id),
    ['b'],
  );
  assert.deepEqual(
    filterReviews(reviews, { searchQuery: 'الأول', appId: 'all', sort: 'newest', sentiment: 'all' }, getAppName).map((r) => r.id),
    ['c', 'a'],
  );
  assert.deepEqual(
    sortReviews(reviews, 'lowest').map((r) => r.id),
    ['a', 'c', 'b'],
  );
});

test('getReviewAppIds lists unique app ids and formatReviewDate handles empty input', () => {
  assert.deepEqual(
    getReviewAppIds([
      makeReview({ id: 'a', appId: 'app-1' }),
      makeReview({ id: 'b', appId: 'app-2' }),
      makeReview({ id: 'c', appId: 'app-1' }),
    ]),
    ['app-1', 'app-2'],
  );
  assert.equal(formatReviewDate(0), '—');
  assert.ok(formatReviewDate(1700000000000).length > 0);
});

test('sentiment splits reviews into positive (4-5), neutral (3) and negative (1-2)', () => {
  assert.equal(getReviewSentiment(5), 'positive');
  assert.equal(getReviewSentiment(4), 'positive');
  assert.equal(getReviewSentiment(3), 'neutral');
  assert.equal(getReviewSentiment(2), 'negative');
  assert.equal(getReviewSentiment(1), 'negative');
  assert.equal(getReviewSentiment(0), 'unrated');

  const reviews = [
    makeReview({ id: 'a', rating: 5 }),
    makeReview({ id: 'b', rating: 4 }),
    makeReview({ id: 'c', rating: 3 }),
    makeReview({ id: 'd', rating: 2 }),
    makeReview({ id: 'e', rating: 1 }),
    makeReview({ id: 'f', rating: 0 }),
  ];
  assert.deepEqual(countReviewsBySentiment(reviews), {
    all: 6,
    positive: 2,
    neutral: 1,
    negative: 2,
  });

  const getAppName = (id: string) => id;
  const pick = (sentiment: 'positive' | 'neutral' | 'negative') =>
    filterReviews(
      reviews,
      { searchQuery: '', appId: 'all', sort: 'highest', sentiment },
      getAppName,
    ).map((r) => r.id);

  assert.deepEqual(pick('positive'), ['a', 'b']);
  assert.deepEqual(pick('neutral'), ['c']);
  assert.deepEqual(pick('negative'), ['d', 'e']);
});
