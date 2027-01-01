import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  PLATFORM_OPTIONS,
  type NazzelApp,
  type NazzelAppPayload,
  type PlatformFilter,
  type PublishFilter,
} from '../types/app';
import {
  createApp,
  deleteApp,
  importBuiltInApps,
  subscribeToApps,
  toggleAppPublish,
  updateApp,
} from '../lib/appsService';
import {
  computeAppStats,
  filterApps,
  formatSizeMb,
  getCategoryOptions,
  getPlatformLabel,
  isComingSoonApp,
} from '../utils/appLogic';
import { subscribeToSupportChats } from '../lib/supportService';
import { subscribeToReviews } from '../lib/reviewsService';
import { subscribeToSeasonalTheme } from '../lib/themeService';
import type { SupportChat } from '../types/support';
import type { Review } from '../types/review';
import type { SeasonalTheme } from '../utils/themeLogic';
import { countTotalUnreadMessages } from '../utils/supportLogic';
import { AppFormModal } from './AppFormModal';
import { AppIconPreview } from './AppIconPreview';
import { BrandMark } from './BrandMark';
import { DeleteConfirmDialog } from './DeleteConfirmDialog';
import { FeaturedAppsSection } from './FeaturedAppsSection';
import { ReviewsSection } from './ReviewsSection';
import { SeasonalThemeSection } from './SeasonalThemeSection';
import { SupportChatsSection } from './SupportChatsSection';

interface AppsDashboardProps {
  userUid: string;
  userEmail: string | null;
  onSignOut: () => void;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error';
}

/** شارة «قريباً» للتطبيقات اللي لسه مفيش رابط تحميل ليها. */
function ComingSoonBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-full bg-[#fdf5e3] text-[#8a6100] border border-[#ecd9a8] whitespace-nowrap shrink-0">
      <Clock size={11} aria-hidden="true" />
      <span>قريباً</span>
    </span>
  );
}

export function AppsDashboard({ userUid, userEmail, onSignOut }: AppsDashboardProps) {
  const [activeTab, setActiveTab] = useState<'apps' | 'promotion' | 'support' | 'theme' | 'reviews'>('apps');
  const [apps, setApps] = useState<NazzelApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [supportChats, setSupportChats] = useState<SupportChat[]>([]);
  const [supportLoading, setSupportLoading] = useState(true);
  const [supportError, setSupportError] = useState('');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState('');
  const [currentSeason, setCurrentSeason] = useState<SeasonalTheme>('default');
  const [currentSeasonYear, setCurrentSeasonYear] = useState<number | null>(null);
  const [themeLoading, setThemeLoading] = useState(true);
  const [themeError, setThemeError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [publishFilter, setPublishFilter] = useState<PublishFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<NazzelApp | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<NazzelApp | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  function showToast(text: string, tone: 'success' | 'error' = 'success') {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3400);
  }

  useEffect(() => {
    setLoading(true);
    setLoadError('');
    const unsubscribe = subscribeToApps(
      (items) => {
        setApps(items);
        setLoading(false);
        setLoadError('');
      },
      (message) => {
        setLoadError(message);
        setLoading(false);
      },
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    setThemeLoading(true);
    setThemeError('');
    const unsubscribe = subscribeToSeasonalTheme(
      (settings) => {
        setCurrentSeason(settings.season);
        setCurrentSeasonYear(settings.seasonYear);
        setThemeLoading(false);
        setThemeError('');
      },
      (message) => {
        setThemeError(message);
        setThemeLoading(false);
      },
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    setSupportLoading(true);
    setSupportError('');
    const unsubscribe = subscribeToSupportChats(
      (items) => {
        setSupportChats(items);
        setSupportLoading(false);
        setSupportError('');
      },
      (message) => {
        setSupportError(message);
        setSupportLoading(false);
      },
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    setReviewsLoading(true);
    setReviewsError('');
    const unsubscribe = subscribeToReviews(
      (items) => {
        setReviews(items);
        setReviewsLoading(false);
        setReviewsError('');
      },
      (message) => {
        setReviewsError(message);
        setReviewsLoading(false);
      },
    );
    return unsubscribe;
  }, []);

  const stats = useMemo(() => computeAppStats(apps), [apps]);
  const totalUnreadMessages = useMemo(
    () => countTotalUnreadMessages(supportChats),
    [supportChats],
  );

  const categories = useMemo(() => {
    const existing = getCategoryOptions('', apps);
    return existing.filter((cat) => apps.some((a) => a.category === cat));
  }, [apps]);

  const filteredApps = useMemo(
    () => filterApps(apps, searchQuery, publishFilter, categoryFilter, platformFilter),
    [apps, searchQuery, publishFilter, categoryFilter, platformFilter],
  );

  function openAddModal() {
    setEditingApp(null);
    setFormError('');
    setFormOpen(true);
  }

  function openEditModal(app: NazzelApp) {
    setEditingApp(app);
    setFormError('');
    setFormOpen(true);
  }

  function closeFormModal() {
    if (saving) return;
    setFormOpen(false);
    setEditingApp(null);
    setFormError('');
  }

  async function handleFormSubmit(payload: NazzelAppPayload) {
    setSaving(true);
    setFormError('');
    try {
      if (editingApp) {
        await updateApp(editingApp.id, payload);
        showToast(`تم تحديث «${payload.nameAr}»`);
      } else {
        await createApp(payload);
        showToast(`تمت إضافة «${payload.nameAr}»`);
      }
      setFormOpen(false);
      setEditingApp(null);
    } catch {
      setFormError('تعذّر الحفظ في Firestore. تأكد من الصلاحيات وحاول مجدداً.');
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublish(app: NazzelApp) {
    const next = !app.isPublished;
    setTogglingId(app.id);
    try {
      await toggleAppPublish(app.id, next);
      showToast(next ? `تم نشر «${app.nameAr}»` : `تم إخفاء «${app.nameAr}»`);
    } catch {
      showToast('تعذّر تحديث حالة النشر. تأكد من صلاحيات Firestore.', 'error');
    } finally {
      setTogglingId(null);
    }
  }

  async function handleImportBuiltInApps() {
    if (importing) return;
    setImporting(true);
    try {
      const result = await importBuiltInApps();
      const addedCount = result.added.length;
      const skippedCount = result.skipped.length;

      if (addedCount === 0) {
        showToast(
          skippedCount > 0
            ? `التطبيقات الجاهزة موجودة بالفعل — تم تخطّي ${skippedCount} ولم يُضف جديد.`
            : 'لم يُضف أي تطبيق.',
        );
      } else if (skippedCount === 0) {
        showToast(`تم استيراد ${addedCount} تطبيق.`);
      } else {
        showToast(`تم استيراد ${addedCount} تطبيق، وتخطّي ${skippedCount} موجود بالفعل.`);
      }
    } catch {
      showToast(
        'تعذّر استيراد التطبيقات. تأكد من صلاحيات الكتابة على كولكشن apps في Firestore.',
        'error',
      );
    } finally {
      setImporting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteApp(deleteTarget.id);
      showToast(`تم حذف «${deleteTarget.nameAr || deleteTarget.nameEn}»`);
      setDeleteTarget(null);
    } catch {
      showToast('تعذّر حذف التطبيق. تأكد من صلاحيات Firestore.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    publishFilter !== 'all' ||
    categoryFilter !== 'all' ||
    platformFilter !== 'all';

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] flex flex-col">
      <header className="sticky top-0 z-30 h-16 bg-[var(--color-surface)] border-b border-[var(--color-line)]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <BrandMark size="sm" />
            <span className="text-lg font-bold tracking-tight text-[var(--color-ink)] whitespace-nowrap shrink-0">
              نزّل
            </span>
          </div>

          <div className="flex items-center gap-3 min-w-0">
            {userEmail && (
              <span
                dir="ltr"
                className="hidden sm:inline text-xs font-mono text-[var(--color-ink-muted)] truncate max-w-[240px]"
              >
                {userEmail}
              </span>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="h-9 px-3 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut size={15} aria-hidden="true" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="أقسام لوحة الإدارة"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'apps'}
              onClick={() => setActiveTab('apps')}
              className={`h-9 px-3.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'apps'
                  ? 'bg-[var(--color-brand)] text-white'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
              }`}
            >
              التطبيقات
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'promotion'}
              onClick={() => setActiveTab('promotion')}
              className={`h-9 px-3.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'promotion'
                  ? 'bg-[var(--color-brand)] text-white'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
              }`}
            >
              {stats.featured > 0 ? `الترويج (${stats.featured})` : 'الترويج'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'support'}
              onClick={() => setActiveTab('support')}
              className={`h-9 px-3.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'support'
                  ? 'bg-[var(--color-brand)] text-white'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
              }`}
            >
              {totalUnreadMessages > 0
                ? `رسائل التواصل (${totalUnreadMessages})`
                : 'رسائل التواصل'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'theme'}
              onClick={() => setActiveTab('theme')}
              className={`h-9 px-3.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'theme'
                  ? 'bg-[var(--color-brand)] text-white'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
              }`}
            >
              المظهر الموسمي
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reviews'}
              onClick={() => setActiveTab('reviews')}
              className={`h-9 px-3.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'reviews'
                  ? 'bg-[var(--color-brand)] text-white'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
              }`}
            >
              {!reviewsLoading && reviews.length > 0 ? `التقييمات (${reviews.length})` : 'التقييمات'}
            </button>
          </div>

          {activeTab === 'apps' && (
            <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
              <button
                type="button"
                onClick={handleImportBuiltInApps}
                disabled={importing}
                title="إضافة التطبيقين الجاهزين (دكتور كاشير ونبتة) لكولكشن apps — يتخطّى الموجود"
                className="h-10 sm:h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-line-strong)] hover:bg-[var(--color-surface-subtle)] rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {importing ? (
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles size={16} aria-hidden="true" />
                )}
                <span>{importing ? 'جارٍ الاستيراد...' : 'استيراد التطبيقين الجاهزين'}</span>
              </button>
              <button
                type="button"
                onClick={openAddModal}
                className="h-10 sm:h-11 px-4 sm:px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] active:bg-[var(--color-brand-active)] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Plus size={17} aria-hidden="true" />
                <span>إضافة تطبيق</span>
              </button>
            </div>
          )}
        </div>

        {activeTab === 'theme' ? (
          <>
            {toast && (
              <div
                role="status"
                aria-live="polite"
                className={`flex items-center justify-between gap-3 px-4 py-3 rounded-md text-sm border ${
                  toast.tone === 'error'
                    ? 'bg-[var(--color-danger-soft)] border-[#f0cbc6] text-[var(--color-danger)]'
                    : 'bg-[var(--color-brand-soft)] border-[#bfe0d6] text-[var(--color-brand-active)]'
                }`}
              >
                <span>{toast.text}</span>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  aria-label="إغلاق الإشعار"
                  className="p-0.5 hover:opacity-75 transition-opacity shrink-0"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <SeasonalThemeSection
              currentSeason={currentSeason}
              currentSeasonYear={currentSeasonYear}
              loading={themeLoading}
              loadError={themeError}
              onNotify={showToast}
            />
          </>
        ) : activeTab === 'reviews' ? (
          <>
            {toast && (
              <div
                role="status"
                aria-live="polite"
                className={`flex items-center justify-between gap-3 px-4 py-3 rounded-md text-sm border ${
                  toast.tone === 'error'
                    ? 'bg-[var(--color-danger-soft)] border-[#f0cbc6] text-[var(--color-danger)]'
                    : 'bg-[var(--color-brand-soft)] border-[#bfe0d6] text-[var(--color-brand-active)]'
                }`}
              >
                <span>{toast.text}</span>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  aria-label="إغلاق الإشعار"
                  className="p-0.5 hover:opacity-75 transition-opacity shrink-0"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <ReviewsSection
              reviews={reviews}
              apps={apps}
              loading={reviewsLoading}
              loadError={reviewsError}
              onNotify={showToast}
            />
          </>
        ) : activeTab === 'promotion' ? (
          <>
            {toast && (
              <div
                role="status"
                aria-live="polite"
                className={`flex items-center justify-between gap-3 px-4 py-3 rounded-md text-sm border ${
                  toast.tone === 'error'
                    ? 'bg-[var(--color-danger-soft)] border-[#f0cbc6] text-[var(--color-danger)]'
                    : 'bg-[var(--color-brand-soft)] border-[#bfe0d6] text-[var(--color-brand-active)]'
                }`}
              >
                <span>{toast.text}</span>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  aria-label="إغلاق الإشعار"
                  className="p-0.5 hover:opacity-75 transition-opacity shrink-0"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <FeaturedAppsSection
              apps={apps}
              loading={loading}
              loadError={loadError}
              onNotify={showToast}
            />
          </>
        ) : activeTab === 'support' ? (
          <>
            {toast && (
              <div
                role="status"
                aria-live="polite"
                className={`flex items-center justify-between gap-3 px-4 py-3 rounded-md text-sm border ${
                  toast.tone === 'error'
                    ? 'bg-[var(--color-danger-soft)] border-[#f0cbc6] text-[var(--color-danger)]'
                    : 'bg-[var(--color-brand-soft)] border-[#bfe0d6] text-[var(--color-brand-active)]'
                }`}
              >
                <span>{toast.text}</span>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  aria-label="إغلاق الإشعار"
                  className="p-0.5 hover:opacity-75 transition-opacity shrink-0"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <SupportChatsSection
              chats={supportChats}
              loading={supportLoading}
              loadError={supportError}
              adminUid={userUid}
              adminEmail={userEmail}
              onNotify={showToast}
            />
          </>
        ) : (
        <>
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-ink)] leading-tight">
            إدارة التطبيقات
          </h1>
          <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
            إضافة وتعديل ونشر التطبيقات في منصة نزّل.
          </p>
        </div>

        <section
          aria-label="ملخص التطبيقات"
          className="grid grid-cols-2 sm:grid-cols-4 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg overflow-hidden"
        >
          <div className="px-4 sm:px-6 py-4 border-b sm:border-b-0 border-e border-[var(--color-line)]">
            <p className="text-xs sm:text-sm text-[var(--color-ink-secondary)]">الإجمالي</p>
            <p className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--color-ink)] mt-1">
              {loading ? '—' : stats.total}
            </p>
          </div>
          <div className="px-4 sm:px-6 py-4 border-b sm:border-b-0 sm:border-e border-[var(--color-line)]">
            <p className="text-xs sm:text-sm text-[var(--color-ink-secondary)]">منشور</p>
            <p className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--color-brand)] mt-1">
              {loading ? '—' : stats.published}
            </p>
          </div>
          <div className="px-4 sm:px-6 py-4 border-e border-[var(--color-line)]">
            <p className="text-xs sm:text-sm text-[var(--color-ink-secondary)]">مخفي</p>
            <p className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--color-ink-secondary)] mt-1">
              {loading ? '—' : stats.hidden}
            </p>
          </div>
          <div className="px-4 sm:px-6 py-4">
            <p className="text-xs sm:text-sm text-[var(--color-ink-secondary)]">مميز</p>
            <p className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--color-brand)] mt-1">
              {loading ? '—' : stats.featured}
            </p>
          </div>
        </section>

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-md text-sm border ${
              toast.tone === 'error'
                ? 'bg-[var(--color-danger-soft)] border-[#f0cbc6] text-[var(--color-danger)]'
                : 'bg-[var(--color-brand-soft)] border-[#bfe0d6] text-[var(--color-brand-active)]'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="إغلاق الإشعار"
              className="p-0.5 hover:opacity-75 transition-opacity shrink-0"
            >
              <X size={16} />
            </button>
          </div>
        )}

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
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالاسم أو التصنيف أو الإصدار..."
                aria-label="بحث في التطبيقات"
                className="w-full h-10 ps-9 pe-3 text-sm bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-brand)] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
              <div
                role="tablist"
                aria-label="تصفية حسب حالة النشر"
                className="inline-flex items-center p-1 bg-[var(--color-surface-subtle)] rounded-md shrink-0"
              >
                {(
                  [
                    { key: 'all', label: 'الكل' },
                    { key: 'published', label: 'منشور' },
                    { key: 'hidden', label: 'مخفي' },
                  ] as const
                ).map((tab) => {
                  const active = publishFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPublishFilter(tab.key)}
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

              <select
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value as PlatformFilter)}
                aria-label="تصفية حسب المنصة"
                className="h-10 px-3 text-sm bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] focus:border-[var(--color-brand)] focus:outline-none shrink-0"
              >
                <option value="all">كل المنصات</option>
                {PLATFORM_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.labelAr}
                  </option>
                ))}
              </select>

              {categories.length > 0 && (
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="تصفية حسب التصنيف"
                  className="h-10 px-3 text-sm bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md text-[var(--color-ink)] focus:border-[var(--color-brand)] focus:outline-none shrink-0"
                >
                  <option value="all">كل التصنيفات</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {loadError ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-[var(--color-danger)] mb-2">{loadError}</p>
              <p className="text-xs text-[var(--color-ink-muted)]">
                تأكد من وجود حسابك في كولكشن admins وصلاحيات القراءة والكتابة على apps.
              </p>
            </div>
          ) : loading ? (
            <div className="divide-y divide-[var(--color-line)]" aria-label="جارٍ تحميل التطبيقات">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="px-5 py-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-md bg-[var(--color-surface-subtle)] shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-40 bg-[var(--color-surface-subtle)] rounded" />
                    <div className="h-3 w-24 bg-[var(--color-surface-subtle)] rounded" />
                  </div>
                  <div className="hidden md:block h-3.5 w-16 bg-[var(--color-surface-subtle)] rounded" />
                  <div className="hidden md:block h-3.5 w-20 bg-[var(--color-surface-subtle)] rounded" />
                </div>
              ))}
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <h2 className="text-base font-semibold text-[var(--color-ink)] mb-1.5">
                {hasActiveFilters ? 'لا توجد نتائج مطابقة' : 'لا توجد تطبيقات بعد'}
              </h2>
              <p className="text-sm text-[var(--color-ink-secondary)] mb-5">
                {hasActiveFilters
                  ? 'جرّب تغيير كلمة البحث أو إعادة ضبط الفلاتر.'
                  : 'أضف أول تطبيق لتبدأ بإدارته ونشره على منصة نزّل.'}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPublishFilter('all');
                    setCategoryFilter('all');
                    setPlatformFilter('all');
                  }}
                  className="h-10 px-4 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-line-strong)] hover:bg-[var(--color-surface-subtle)] rounded-md transition-colors whitespace-nowrap"
                >
                  مسح الفلاتر
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="h-10 px-5 inline-flex items-center gap-2 text-sm font-semibold text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] rounded-md transition-colors whitespace-nowrap"
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>إضافة أول تطبيق</span>
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--color-line)] bg-[var(--color-surface-subtle)] text-xs font-semibold text-[var(--color-ink-secondary)]">
                      <th scope="col" className="px-5 py-3 text-start font-semibold">
                        الاسم
                      </th>
                      <th scope="col" className="px-4 py-3 text-start font-semibold whitespace-nowrap">
                        المنصة
                      </th>
                      <th scope="col" className="px-4 py-3 text-start font-semibold whitespace-nowrap">
                        التصنيف
                      </th>
                      <th scope="col" className="px-4 py-3 text-start font-semibold whitespace-nowrap">
                        الإصدار
                      </th>
                      <th scope="col" className="px-4 py-3 text-start font-semibold whitespace-nowrap">
                        الحالة
                      </th>
                      <th scope="col" className="px-5 py-3 text-end font-semibold whitespace-nowrap">
                        الإجراءات
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-line)]">
                    {filteredApps.map((app) => {
                      const isToggling = togglingId === app.id;
                      const displayName = app.nameAr || app.nameEn || 'تطبيق بدون اسم';
                      return (
                        <tr
                          key={app.id}
                          className="hover:bg-[var(--color-canvas)]/70 transition-colors"
                        >
                          <td className="px-5 py-3.5 min-w-[240px]">
                            <div className="flex items-center gap-3 min-w-0">
                              <AppIconPreview
                                src={app.iconUrl}
                                alt={`أيقونة ${displayName}`}
                                size="md"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-sm font-semibold text-[var(--color-ink)] truncate">
                                    {displayName}
                                  </span>
                                  {isComingSoonApp(app) && <ComingSoonBadge />}
                                </div>
                                <div className="flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)] mt-0.5 truncate">
                                  {app.nameEn && (
                                    <span dir="ltr" className="truncate">
                                      {app.nameEn}
                                    </span>
                                  )}
                                  {app.nameEn && app.sizeMb > 0 && (
                                    <span aria-hidden="true">·</span>
                                  )}
                                  {app.sizeMb > 0 && (
                                    <span dir="ltr" className="font-mono tabular-nums shrink-0">
                                      {formatSizeMb(app.sizeMb)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-sm text-[var(--color-ink-secondary)] whitespace-nowrap">
                            {getPlatformLabel(app.platform)}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-[var(--color-ink-secondary)] whitespace-nowrap">
                            {app.category || '—'}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-mono tabular-nums text-[var(--color-ink)] whitespace-nowrap">
                            <span dir="ltr">{app.version || '—'}</span>
                          </td>
                          <td className="px-4 py-3.5 text-sm whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 font-medium ${
                                app.isPublished
                                  ? 'text-[var(--color-brand)]'
                                  : 'text-[var(--color-ink-muted)]'
                              }`}
                            >
                              {app.isPublished ? (
                                <>
                                  <Eye size={14} aria-hidden="true" />
                                  <span>منشور</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff size={14} aria-hidden="true" />
                                  <span>مخفي</span>
                                </>
                              )}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-end whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleTogglePublish(app)}
                                disabled={isToggling}
                                aria-label={
                                  app.isPublished
                                    ? `إخفاء ${displayName}`
                                    : `نشر ${displayName}`
                                }
                                className="h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-brand)] hover:bg-[var(--color-brand-soft)] rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
                              >
                                {isToggling ? (
                                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                                ) : app.isPublished ? (
                                  <EyeOff size={14} aria-hidden="true" />
                                ) : (
                                  <Eye size={14} aria-hidden="true" />
                                )}
                                <span>{app.isPublished ? 'إخفاء' : 'نشر'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(app)}
                                aria-label={`تعديل ${displayName}`}
                                className="h-8 px-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] rounded-md transition-colors whitespace-nowrap"
                              >
                                <Pencil size={14} aria-hidden="true" />
                                <span>تعديل</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(app)}
                                aria-label={`حذف ${displayName}`}
                                className="h-8 px-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] rounded-md transition-colors whitespace-nowrap"
                              >
                                <Trash2 size={14} aria-hidden="true" />
                                <span>حذف</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="md:hidden divide-y divide-[var(--color-line)]">
                {filteredApps.map((app) => {
                  const isToggling = togglingId === app.id;
                  const displayName = app.nameAr || app.nameEn || 'تطبيق بدون اسم';
                  return (
                    <li key={app.id} className="p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        <AppIconPreview
                          src={app.iconUrl}
                          alt={`أيقونة ${displayName}`}
                          size="md"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <h3 className="text-sm font-semibold text-[var(--color-ink)] truncate">
                                {displayName}
                              </h3>
                              {isComingSoonApp(app) && <ComingSoonBadge />}
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                                app.isPublished
                                  ? 'text-[var(--color-brand)]'
                                  : 'text-[var(--color-ink-muted)]'
                              }`}
                            >
                              {app.isPublished ? (
                                <>
                                  <Eye size={13} aria-hidden="true" />
                                  <span>منشور</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff size={13} aria-hidden="true" />
                                  <span>مخفي</span>
                                </>
                              )}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[var(--color-ink-muted)] mt-1">
                            <span>{getPlatformLabel(app.platform)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{app.category || '—'}</span>
                            <span aria-hidden="true">·</span>
                            <span dir="ltr" className="font-mono tabular-nums">
                              v{app.version || '—'}
                            </span>
                            {app.sizeMb > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span dir="ltr" className="font-mono tabular-nums">
                                  {formatSizeMb(app.sizeMb)}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(app)}
                          disabled={isToggling}
                          aria-label={
                            app.isPublished ? `إخفاء ${displayName}` : `نشر ${displayName}`
                          }
                          className="h-10 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[var(--color-ink)] border border-[var(--color-line-strong)] hover:bg-[var(--color-surface-subtle)] rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
                        >
                          {isToggling ? (
                            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                          ) : app.isPublished ? (
                            <EyeOff size={14} aria-hidden="true" />
                          ) : (
                            <Eye size={14} aria-hidden="true" />
                          )}
                          <span>{app.isPublished ? 'إخفاء' : 'نشر'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(app)}
                          aria-label={`تعديل ${displayName}`}
                          className="h-10 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[var(--color-ink)] border border-[var(--color-line-strong)] hover:bg-[var(--color-surface-subtle)] rounded-md transition-colors whitespace-nowrap"
                        >
                          <Pencil size={14} aria-hidden="true" />
                          <span>تعديل</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(app)}
                          aria-label={`حذف ${displayName}`}
                          className="h-10 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[var(--color-danger)] border border-[#ecc4be] hover:bg-[var(--color-danger-soft)] rounded-md transition-colors whitespace-nowrap"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
        </>
        )}
      </main>

      <AppFormModal
        open={formOpen}
        editingApp={editingApp}
        existingApps={apps}
        saving={saving}
        submitError={formError}
        onClose={closeFormModal}
        onSubmit={handleFormSubmit}
      />

      <DeleteConfirmDialog
        app={deleteTarget}
        deleting={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
