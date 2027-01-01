import { useState } from 'react';
import { Check, Loader2, RotateCcw } from 'lucide-react';
import { saveSeasonalTheme } from '../lib/themeService';
import {
  getSeasonOption,
  SEASON_OPTIONS,
  type SeasonalTheme,
} from '../utils/themeLogic';

interface SeasonalThemeSectionProps {
  currentSeason: SeasonalTheme;
  loading: boolean;
  loadError: string;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

export function SeasonalThemeSection({
  currentSeason,
  loading,
  loadError,
  onNotify,
}: SeasonalThemeSectionProps) {
  const [savingSeason, setSavingSeason] = useState<SeasonalTheme | null>(null);

  const activeOption = getSeasonOption(currentSeason);
  const isSavingAny = savingSeason !== null;

  async function handleSelectSeason(season: SeasonalTheme) {
    if (isSavingAny) return;
    if (season === currentSeason && !loadError) return;

    setSavingSeason(season);
    try {
      await saveSeasonalTheme(season);
      const label = getSeasonOption(season).labelAr;
      onNotify(
        season === 'default'
          ? 'تم الرجوع إلى المظهر الافتراضي'
          : `تم تفعيل مظهر «${label}» على الموقع العام`,
      );
    } catch {
      onNotify('تعذّر حفظ المظهر الموسمي. تأكد من صلاحيات Firestore على settings/theme.', 'error');
    } finally {
      setSavingSeason(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-ink)] leading-tight">
          المظهر الموسمي
        </h1>
        <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
          اختر موسم الموقع العام ليُحفظ فوراً في{' '}
          <span dir="ltr" className="font-mono text-xs text-[var(--color-ink)]">
            settings/theme
          </span>{' '}
          ويتغيّر الموقع مباشرة.
        </p>
      </div>

      <section
        aria-label="المظهر المفعّل حالياً"
        className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span
            className="w-11 h-11 rounded-lg shrink-0 border border-black/10"
            style={{ backgroundColor: loading ? '#e2e7e5' : activeOption.swatchHex }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-xs text-[var(--color-ink-secondary)]">الثيم الشغال حالياً</p>
            {loading ? (
              <div className="h-5 w-28 bg-[var(--color-surface-subtle)] rounded mt-1" />
            ) : (
              <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                <p className="text-lg font-bold text-[var(--color-ink)]">
                  {activeOption.labelAr}
                </p>
                <span
                  dir="ltr"
                  className="text-xs font-mono text-[var(--color-ink-muted)]"
                >
                  {activeOption.value}
                </span>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleSelectSeason('default')}
          disabled={loading || isSavingAny || currentSeason === 'default'}
          className="h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-line-strong)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-subtle)] rounded-md transition-colors disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          {savingSeason === 'default' ? (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          ) : (
            <RotateCcw size={15} aria-hidden="true" />
          )}
          <span>رجوع للافتراضي</span>
        </button>
      </section>

      {loadError && (
        <div
          role="alert"
          className="text-sm text-[var(--color-danger)] bg-[var(--color-danger-soft)] border border-[#f0cbc6] rounded-md px-4 py-3"
        >
          {loadError}
        </div>
      )}

      <section aria-label="اختيار الموسم">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {SEASON_OPTIONS.map((option) => {
            const isActive = !loading && currentSeason === option.value;
            const isSavingThis = savingSeason === option.value;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                disabled={loading || isSavingAny}
                onClick={() => void handleSelectSeason(option.value)}
                className={`text-start p-5 rounded-lg border transition-colors flex flex-col gap-3 min-h-[120px] ${
                  isActive
                    ? 'bg-[var(--color-brand-soft)] border-[var(--color-brand)]'
                    : 'bg-[var(--color-surface)] border-[var(--color-line)] hover:border-[var(--color-line-strong)] hover:bg-[var(--color-surface-subtle)]/60'
                } disabled:cursor-not-allowed disabled:opacity-75`}
              >
                <div className="flex items-center justify-between gap-3 w-full">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-4 h-4 rounded shrink-0 border border-black/10"
                      style={{ backgroundColor: option.swatchHex }}
                      aria-hidden="true"
                    />
                    <span className="text-base font-bold text-[var(--color-ink)] truncate">
                      {option.labelAr}
                    </span>
                  </div>

                  {isSavingThis ? (
                    <Loader2
                      size={16}
                      className="animate-spin text-[var(--color-brand)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : isActive ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-brand)] shrink-0">
                      <Check size={14} aria-hidden="true" />
                      <span>مفعّل</span>
                    </span>
                  ) : (
                    <span
                      dir="ltr"
                      className="text-xs font-mono text-[var(--color-ink-muted)] shrink-0"
                    >
                      {option.value}
                    </span>
                  )}
                </div>

                <p className="text-xs text-[var(--color-ink-secondary)] leading-relaxed">
                  {option.descriptionAr}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
