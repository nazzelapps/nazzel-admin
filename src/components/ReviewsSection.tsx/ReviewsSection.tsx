import { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, Star, Trash2 } from 'lucide-react';
import type { NazzelApp } from '../types/app';
import type { Review, ReviewSentimentFilter, ReviewSortKey } from '../types/review';
import { deleteReview } from '../lib/reviewsService';
import {
  computeReviewStats,
  countReviewsBySentiment,
  filterReviews,
  formatRatingAverage,
  formatReviewDate,
  getDistributionPercent,
  getReviewAppIds,
} from '../utils/reviewLogic';

interface ReviewsSectionProps {
  reviews: Review[];
  apps: NazzelApp[];
  loading: boolean;
  loadError: string;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

const SORT_OPTIONS: { value: ReviewSortKey; label: string }[] = [
  { value: 'newest', label: 'الأحدث أولاً' },
  { value: 'oldest', label: 'الأقدم أولاً' },
  { value: 'highest', label: 'الأعلى تقييماً' },
  { value: 'lowest', label: 'الأقل تقييماً' },
];

const SENTIMENT_OPTIONS: { value: ReviewSentimentFilter; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'positive', label: 'إيجابي' },
  { value: 'neutral', label: 'متوسط' },
  { value: 'negative', label: 'سلبي' },
];

function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} من 5 نجوم`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          size={size}
          aria-hidden="true"
          className={
            value <= rating
              ? 'text-[#F59E0B] fill-[#F59E0B]'
              : 'text-[var(--color-line-strong)]'
          }
        />
      ))}
    </span>
  );
}

export function ReviewsSection({
  reviews,
  apps,
  loading,
  loadError,
  onNotify,
}: ReviewsSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [appFilter, setAppFilter] = useState('all');
  const [sort, setSort] = useState<ReviewSortKey>('newest');
  const [sentiment, setSentiment] = useState<ReviewSentimentFilter>('all');
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null);
  const [deleting, setDeleting] = useState(false);

  const appNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const app of apps) {
      map.set(app.id, app.nameAr || app.nameEn || app.id);
    }
    return map;
  }, [apps]);

  const getAppName = (appId: string) => appNames.get(appId) ?? appId;

  const appFilterOptions = useMemo(() => {
    const ids = new Set<string>();
    for (const app of apps) ids.add(app.id);
    for (const id of getReviewAppIds(reviews)) ids.add(id);
    return Array.from(ids)
      .map((id) => ({ id, name: getAppName(id) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  }, [apps, reviews, appNames]);

  const stats = useMemo(() => computeReviewStats(reviews), [reviews]);
  const sentimentCounts = useMemo(() => countReviewsBySentiment(reviews), [reviews]);

  const visibleReviews = useMemo(
    () =>
      filterReviews(
        reviews,
        { searchQuery, appId: appFilter, sort, sentiment },
        getAppName,
      ),
    [reviews, searchQuery, appFilter, sort, sentiment, appNames],
  );

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && deleteTarget && !deleting) {
        setDeleteTarget(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteTarget, deleting]);

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteReview(deleteTarget.id);
      onNotify(`تم حذف تقييم «${deleteTarget.userName}»`);
      setDeleteTarget(null);
    } catch {
      onNotify('تعذّر حذف التقييم. تأكد من صلاحيات Firestore.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-ink)] leading-tight">
          التقييمات
        </h1>
        <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
          تقييمات المستخدمين للتطبيقات في كولكشن{' '}
          <span dir="ltr" className="font-mono text-xs text-[var(--color-ink)]">
            reviews
          </span>
          .
        </p>
      </div>

      <section
        aria-label="ملخص التقييمات"
        className="grid grid-cols-1 lg:grid-cols-3 gap-3.5"
      >
        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg p-5">
          <p className="text-xs text-[var(--color-ink-secondary)]">إجمالي التقييمات</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[var(--color-ink)] mt-1">
            {loading ? '—' : stats.total}
          </p>
        </div>

        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg p-5">
          <p className="text-xs text-[var(--color-ink-secondary)]">متوسط التقييم العام</p>
          {loading ? (
            <div className="h-8 w-24 bg-[var(--color-surface-subtle)] rounded mt-1" />
          ) : (
            <div className="flex items-center gap-2.5 mt-1 flex-wrap">
              <p className="text-2xl font-bold font-mono tabular-nums text-[var(--color-ink)]">
                {formatRatingAverage(stats.average)}
              </p>
              <Stars rating={Math.round(stats.average)} size={16} />
              <span className="text-xs text-[var(--color-ink-muted)]">من 5</span>
              <span className="text-xs font-semibold text-[var(--color-brand)] bg-[var(--color-brand-soft)] border border-[#bfe0d6] rounded-full px-2.5 py-0.5">
                {stats.positivePercent}% إيجابي
              </span>
            </div>
          )}
        </div>

        <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg p-5">
          <p className="text-xs text-[var(--color-ink-secondary)] mb-2">توزيع النجوم</p>
          {loading ? (
            <div className="space-y-1.5" aria-hidden="true">
              {[0, 1, 2].map((row) => (
                <div key={row} className="h-3 bg-[var(--color-surface-subtle)] rounded" />
              ))}
            </div>
          ) : (
            <ul className="space-y-1.5">
              {([5, 4, 3, 2, 1] as const).map((star) => {
                const count = stats.distribution[star];
                const percent = getDistributionPercent(count, stats.total);
                return (
                  <li key={star} className="flex items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-0.5 w-9 shrink-0 text-[var(--color-ink-secondary)]">
                      <span className="font-mono tabular-nums">{star}</span>
                      <Star size={11} aria-hidden="true" className="text-[#F59E0B] fill-[#F59E0B]" />
                    </span>
                    <span className="flex-1 h-1.5 rounded-full bg-[var(--color-surface-subtle)] overflow-hidden">
                      <span
                        className="block h-full rounded-full bg-[#F59E0B]"
                        style={{ width: `${percent}%` }}
                      />
                    </span>
                    <span className="w-10 text-end font-mono tabular-nums text-[var(--color-ink)] shrink-0">
                      {count}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg overflow-hidden">
        <div className="p-4 border-b border-[var(--color-line)] flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-[var(--color-ink-muted)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="ابحث باسم المستخدم أو اسم التطبيق..."
              aria-label="بحث في التقييمات"
              className="w-full h-10 ps-9 pe-3 text-sm bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:outline-none"
            />
          </div>

          <select
            value={appFilter}
            onChange={(event) => setAppFilter(event.target.value)}
            aria-label="فلتر بالتطبيق"
            className="h-10 px-3 text-sm bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] focus:border-[var(--color-brand)] focus:outline-none lg:w-56"
          >
            <option value="all">كل التطبيقات</option>
            {appFilterOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as ReviewSortKey)}
            aria-label="ترتيب التقييمات"
            className="h-10 px-3 text-sm bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] focus:border-[var(--color-brand)] focus:outline-none lg:w-44"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="فلتر التقييمات إيجابي أو سلبي"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[var(--color-surface-subtle)] border border-[var(--color-line)] rounded-md"
          >
            {SENTIMENT_OPTIONS.map((option) => {
              const isActive = sentiment === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSentiment(option.value)}
                  className={`h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--color-brand)] text-white'
                      : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)]'
                  }`}
                >
                  <span>{option.label}</span>
                  <span
                    className={`font-mono tabular-nums ${
                      isActive ? 'text-white/85' : 'text-[var(--color-ink-muted)]'
                    }`}
                  >
                    ({sentimentCounts[option.value]})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {loadError ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-[var(--color-danger)]">{loadError}</p>
          </div>
        ) : loading ? (
          <div className="divide-y divide-[var(--color-line)]" aria-label="جارٍ تحميل التقييمات">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="p-4 space-y-2">
                <div className="h-3.5 w-40 bg-[var(--color-surface-subtle)] rounded" />
                <div className="h-3 w-64 bg-[var(--color-surface-subtle)] rounded" />
              </div>
            ))}
          </div>
        ) : visibleReviews.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[var(--color-ink)]">
              {reviews.length === 0
                ? 'لا توجد تقييمات بعد.'
                : 'لا توجد تقييمات مطابقة للبحث أو الفلتر.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-start text-xs text-[var(--color-ink-secondary)] border-b border-[var(--color-line)]">
                    <th className="text-start font-medium px-4 py-3">التطبيق</th>
                    <th className="text-start font-medium px-4 py-3">المستخدم</th>
                    <th className="text-start font-medium px-4 py-3">التقييم</th>
                    <th className="text-start font-medium px-4 py-3">النص</th>
                    <th className="text-start font-medium px-4 py-3">التاريخ</th>
                    <th className="text-start font-medium px-4 py-3">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-line)]">
                  {visibleReviews.map((review) => (
                    <tr key={review.id} className="align-top">
                      <td className="px-4 py-3 text-[var(--color-ink)] font-medium whitespace-nowrap">
                        {getAppName(review.appId)}
                      </td>
                      <td className="px-4 py-3 text-[var(--color-ink)] whitespace-nowrap">
                        {review.userName}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Stars rating={review.rating} />
                      </td>
                      <td className="px-4 py-3 text-[var(--color-ink-secondary)] max-w-md">
                        <p className="whitespace-pre-wrap break-words leading-relaxed">
                          {review.text || '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[var(--color-ink-muted)] whitespace-nowrap text-xs">
                        {formatReviewDate(review.createdAtMs)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(review)}
                          aria-label={`حذف تقييم ${review.userName}`}
                          className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] rounded-md transition-colors"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>حذف</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <ul className="md:hidden divide-y divide-[var(--color-line)]">
              {visibleReviews.map((review) => (
                <li key={review.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--color-ink)] truncate">
                        {review.userName}
                      </p>
                      <p className="text-xs text-[var(--color-ink-secondary)] mt-0.5 truncate">
                        {getAppName(review.appId)}
                      </p>
                    </div>
                    <Stars rating={review.rating} />
                  </div>
                  {review.text && (
                    <p className="text-sm text-[var(--color-ink-secondary)] leading-relaxed whitespace-pre-wrap break-words">
                      {review.text}
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-[var(--color-ink-muted)]">
                      {formatReviewDate(review.createdAtMs)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(review)}
                      aria-label={`حذف تقييم ${review.userName}`}
                      className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] rounded-md transition-colors"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>حذف</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1714]/45 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) setDeleteTarget(null);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="review-delete-title"
            aria-describedby="review-delete-desc"
            className="w-full max-w-md bg-[var(--color-surface)] border border-[var(--color-line)] rounded-xl p-6"
          >
            <h2
              id="review-delete-title"
              className="text-lg font-bold text-[var(--color-ink)] mb-2"
            >
              حذف التقييم؟
            </h2>
            <p
              id="review-delete-desc"
              className="text-sm text-[var(--color-ink-secondary)] leading-relaxed mb-6"
            >
              سيتم حذف تقييم{' '}
              <strong className="text-[var(--color-ink)]">{deleteTarget.userName}</strong> على{' '}
              <strong className="text-[var(--color-ink)]">{getAppName(deleteTarget.appId)}</strong>{' '}
              نهائياً ولا يمكن التراجع عن هذه الخطوة.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="h-10 px-4 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-line-strong)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)] rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleting}
                className="h-10 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[var(--color-danger)] hover:bg-[var(--color-danger-hover)] rounded-md transition-colors disabled:opacity-70 whitespace-nowrap"
              >
                {deleting && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
                <span>{deleting ? 'جارٍ الحذف...' : 'حذف نهائي'}</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
