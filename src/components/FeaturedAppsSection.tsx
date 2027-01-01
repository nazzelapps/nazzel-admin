import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Check, Loader2, Search } from 'lucide-react';
import type { NazzelApp } from '../types/app';
import { updateAppFeatured } from '../lib/appsService';
import {
  getInitialFeaturedOrder,
  getPlatformLabel,
  parseFeaturedOrder,
  sortAppsForFeatured,
  validateFeaturedOrder,
} from '../utils/appLogic';
import { AppIconPreview } from './AppIconPreview';

interface FeaturedAppsSectionProps {
  apps: NazzelApp[];
  loading: boolean;
  loadError: string;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

type PromotionFilter = 'all' | 'featured' | 'regular';

export function FeaturedAppsSection({
  apps,
  loading,
  loadError,
  onNotify,
}: FeaturedAppsSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<PromotionFilter>('all');
  const [orderDrafts, setOrderDrafts] = useState<Record<string, string>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    const validIds = new Set(apps.map((app) => app.id));
    setOrderDrafts((prev) => {
      let changed = false;
      const next: Record<string, string> = {};
      for (const [id, value] of Object.entries(prev)) {
        if (validIds.has(id)) {
          next[id] = value;
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [apps]);

  const sortedApps = useMemo(() => {
    const ordered = sortAppsForFeatured(apps);
    const q = searchQuery.trim().toLowerCase();
    return ordered.filter((app) => {
      if (filter === 'featured' && !app.isFeatured) return false;
      if (filter === 'regular' && app.isFeatured) return false;
      if (!q) return true;
      return [app.nameAr, app.nameEn, app.category, getPlatformLabel(app.platform), app.version]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [apps, searchQuery, filter]);

  const featuredCount = useMemo(
    () => apps.filter((app) => Boolean(app.isFeatured)).length,
    [apps],
  );

  function getOrderValue(app: NazzelApp): string {
    return orderDrafts[app.id] ?? String(getInitialFeaturedOrder(app));
  }

  function clearRowError(id: string) {
    setRowErrors((prev) => {
      if (!(id in prev)) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  }

  function markSaved(id: string) {
    setSavedId(id);
    window.setTimeout(() => {
      setSavedId((current) => (current === id ? null : current));
    }, 1800);
  }

  async function persistFeatured(
    app: NazzelApp,
    nextFeatured: boolean,
    rawOrder: string,
    announce: boolean,
  ) {
    const validationError = validateFeaturedOrder(rawOrder);
    if (validationError) {
      setRowErrors((prev) => ({ ...prev, [app.id]: validationError }));
      return;
    }

    const orderNum = parseFeaturedOrder(rawOrder) ?? 0;
    const savedFeatured = Boolean(app.isFeatured);
    const savedOrder = getInitialFeaturedOrder(app);
    const displayName = app.nameAr || app.nameEn || 'التطبيق';

    if (nextFeatured === savedFeatured && orderNum === savedOrder) {
      setOrderDrafts((prev) => {
        if (!(app.id in prev)) return prev;
        const copy = { ...prev };
        delete copy[app.id];
        return copy;
      });
      clearRowError(app.id);
      return;
    }

    setSavingId(app.id);
    clearRowError(app.id);

    try {
      await updateAppFeatured(app.id, nextFeatured, orderNum);
      setOrderDrafts((prev) => {
        const copy = { ...prev };
        delete copy[app.id];
        return copy;
      });
      markSaved(app.id);
      if (announce) {
        onNotify(
          nextFeatured
            ? `تم تمييز «${displayName}» بالترتيب ${orderNum}`
            : `تم إلغاء تمييز «${displayName}»`,
        );
      }
    } catch {
      onNotify('تعذّر حفظ إعدادات الترويج. تأكد من صلاحيات Firestore.', 'error');
    } finally {
      setSavingId(null);
    }
  }

  function handleOrderChange(app: NazzelApp, nextRaw: string) {
    const savedRaw = String(getInitialFeaturedOrder(app));
    setOrderDrafts((prev) => {
      if (nextRaw === savedRaw) {
        if (!(app.id in prev)) return prev;
        const copy = { ...prev };
        delete copy[app.id];
        return copy;
      }
      return { ...prev, [app.id]: nextRaw };
    });
    clearRowError(app.id);
    if (savedId === app.id) {
      setSavedId(null);
    }
  }

  function handleOrderKeyDown(event: KeyboardEvent<HTMLInputElement>, app: NazzelApp) {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-ink)] leading-tight">
          الترويج
        </h1>
        <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
          فعّل «مميز» وحدد ترتيب الظهور (من 0 إلى 9999). يُحفظ كل تغيير فوراً ويظهر في الموقع العام.
        </p>
      </div>

      <section
        aria-label="ملخص الترويج"
        className="grid grid-cols-2 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-4 border-e border-[var(--color-line)]">
          <p className="text-xs sm:text-sm text-[var(--color-ink-secondary)]">التطبيقات المميزة</p>
          <p className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--color-brand)] mt-1">
            {loading ? '—' : featuredCount}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs sm:text-sm text-[var(--color-ink-secondary)]">إجمالي التطبيقات</p>
          <p className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--color-ink)] mt-1">
            {loading ? '—' : apps.length}
          </p>
        </div>
      </section>

      <section
        aria-labelledby="featured-section-heading"
        className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg overflow-hidden"
      >
        <div className="p-4 border-b border-[var(--color-line)] flex flex-col sm:flex-row sm:items-center gap-3">
          <h2 id="featured-section-heading" className="sr-only">
            قائمة التطبيقات للترويج
          </h2>
          <div className="relative flex-1 min-w-0">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-[var(--color-ink-muted)]"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالاسم أو المنصة أو التصنيف..."
              aria-label="بحث في قسم الترويج"
              className="w-full h-10 ps-9 pe-3 text-sm bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="تصفية التطبيقات حسب التمييز"
            className="inline-flex items-center p-1 bg-[var(--color-surface-subtle)] rounded-md self-start sm:self-auto shrink-0"
          >
            {(
              [
                { key: 'all', label: 'الكل' },
                { key: 'featured', label: 'مميز' },
                { key: 'regular', label: 'غير مميز' },
              ] as const
            ).map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.key)}
                  className={`h-8 px-3 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-[0_1px_2px_rgba(17,26,23,0.08)]'
                      : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {loadError ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-[var(--color-danger)]">{loadError}</p>
          </div>
        ) : loading ? (
          <div className="divide-y divide-[var(--color-line)]" aria-label="جارٍ تحميل التطبيقات">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="px-5 py-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-md bg-[var(--color-surface-subtle)] shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-36 bg-[var(--color-surface-subtle)] rounded" />
                  <div className="h-3 w-24 bg-[var(--color-surface-subtle)] rounded" />
                </div>
                <div className="h-8 w-20 bg-[var(--color-surface-subtle)] rounded" />
              </div>
            ))}
          </div>
        ) : sortedApps.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[var(--color-ink)]">
              {searchQuery.trim() || filter !== 'all'
                ? 'لا توجد تطبيقات مطابقة.'
                : 'لا توجد تطبيقات بعد.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-line)]">
            {sortedApps.map((app) => {
              const isFeatured = Boolean(app.isFeatured);
              const orderValue = getOrderValue(app);
              const orderDirty = app.id in orderDrafts;
              const isSaving = savingId === app.id;
              const justSaved = savedId === app.id && !orderDirty;
              const errorMsg = rowErrors[app.id];
              const displayName = app.nameAr || app.nameEn || 'تطبيق بدون اسم';
              const orderInputId = `featured-order-${app.id}`;
              const switchId = `featured-switch-${app.id}`;

              return (
                <li
                  key={app.id}
                  className="px-4 sm:px-5 py-4 hover:bg-[var(--color-canvas)]/50 transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <AppIconPreview
                        src={app.iconUrl}
                        alt={`أيقونة ${displayName}`}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[var(--color-ink)] truncate">
                          {displayName}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--color-ink-muted)] mt-0.5">
                          <span>{getPlatformLabel(app.platform)}</span>
                          <span aria-hidden="true">·</span>
                          {app.category && (
                            <>
                              <span>{app.category}</span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span
                            className={
                              isFeatured
                                ? 'text-[var(--color-brand)] font-medium'
                                : 'text-[var(--color-ink-muted)]'
                            }
                          >
                            {isFeatured ? 'مميز' : 'غير مميز'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[var(--color-ink-secondary)]">
                            ترتيب: {getInitialFeaturedOrder(app)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between md:justify-end gap-3 sm:gap-4 shrink-0">
                      <div className="inline-flex items-center gap-2.5 min-h-[40px]">
                        <button
                          id={switchId}
                          type="button"
                          role="switch"
                          aria-checked={isFeatured}
                          aria-label={`تمييز ${displayName}`}
                          disabled={isSaving}
                          onClick={() =>
                            void persistFeatured(app, !isFeatured, orderValue, true)
                          }
                          dir="ltr"
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
                            isFeatured
                              ? 'bg-[var(--color-brand)]'
                              : 'bg-[var(--color-line-strong)]'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                              isFeatured ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                        <label
                          htmlFor={switchId}
                          className={`text-sm font-medium whitespace-nowrap cursor-pointer select-none ${
                            isFeatured
                              ? 'text-[var(--color-brand)]'
                              : 'text-[var(--color-ink-secondary)]'
                          }`}
                        >
                          {isFeatured ? 'مميز' : 'غير مميز'}
                        </label>
                      </div>

                      <div className="inline-flex items-center gap-2">
                        <label
                          htmlFor={orderInputId}
                          className="text-xs font-medium text-[var(--color-ink-secondary)] whitespace-nowrap"
                        >
                          الترتيب
                        </label>
                        <input
                          id={orderInputId}
                          type="number"
                          min={0}
                          max={9999}
                          step={1}
                          dir="ltr"
                          value={orderValue}
                          disabled={isSaving}
                          onChange={(e) => handleOrderChange(app, e.target.value)}
                          onBlur={() => {
                            if (app.id in orderDrafts) {
                              void persistFeatured(app, isFeatured, orderValue, true);
                            }
                          }}
                          onKeyDown={(e) => handleOrderKeyDown(e, app)}
                          aria-label={`ترتيب ${displayName}`}
                          className={`w-24 h-9 px-2.5 text-sm font-mono tabular-nums text-left bg-[var(--color-surface)] border rounded-md text-[var(--color-ink)] focus:border-[var(--color-brand)] focus:outline-none disabled:opacity-50 ${
                            errorMsg
                              ? 'border-[var(--color-danger)]'
                              : 'border-[var(--color-line-strong)]'
                          }`}
                        />
                      </div>

                      <div className="w-[72px] flex items-center justify-end shrink-0">
                        {isSaving ? (
                          <span className="inline-flex items-center gap-1 text-xs text-[var(--color-ink-muted)] whitespace-nowrap">
                            <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                            <span>حفظ...</span>
                          </span>
                        ) : justSaved ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-brand)] whitespace-nowrap">
                            <Check size={14} aria-hidden="true" />
                            <span>حُفظ</span>
                          </span>
                        ) : orderDirty ? (
                          <button
                            type="button"
                            onClick={() =>
                              void persistFeatured(app, isFeatured, orderValue, true)
                            }
                            aria-label={`حفظ ترتيب ${displayName}`}
                            className="h-8 px-3 text-xs font-semibold text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] rounded-md transition-colors whitespace-nowrap"
                          >
                            حفظ
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {errorMsg && (
                    <p role="alert" className="mt-2 text-xs text-[var(--color-danger)]">
                      {errorMsg}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
