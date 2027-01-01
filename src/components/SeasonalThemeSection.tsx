import { useEffect, useState } from 'react';
import { Check, Loader2, Save } from 'lucide-react';
import { saveSeasonalTheme } from '../lib/themeService';
import {
  getCurrentSeasonYear,
  getSeasonOption,
  parseSeasonYearInput,
  SEASON_OPTIONS,
  SEASON_YEAR_MAX,
  SEASON_YEAR_MIN,
  type SeasonalTheme,
} from '../utils/themeLogic';

interface SeasonalThemeSectionProps {
  currentSeason: SeasonalTheme;
  currentSeasonYear: number | null;
  loading: boolean;
  loadError: string;
  onNotify: (text: string, tone?: 'success' | 'error') => void;
}

interface StatusMessage {
  tone: 'success' | 'error';
  text: string;
}

export function SeasonalThemeSection({
  currentSeason,
  currentSeasonYear,
  loading,
  loadError,
  onNotify,
}: SeasonalThemeSectionProps) {
  const [selectedSeason, setSelectedSeason] = useState<SeasonalTheme>(currentSeason);
  const [yearInput, setYearInput] = useState<string>(() =>
    String(currentSeasonYear ?? getCurrentSeasonYear()),
  );
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<StatusMessage | null>(null);

  // Reflect the active season from Firestore whenever it loads or changes.
  useEffect(() => {
    if (loading) return;
    setSelectedSeason(currentSeason);
    setYearInput(String(currentSeasonYear ?? getCurrentSeasonYear()));
  }, [loading, currentSeason, currentSeasonYear]);

  const activeOption = getSeasonOption(currentSeason);
  const isNewYear = selectedSeason === 'newyear';
  const parsedYear = isNewYear ? parseSeasonYearInput(yearInput) : null;
  const yearError = isNewYear && parsedYear === null;

  async function handleSave() {
    if (loading || saving) return;

    let seasonYear: number | null = null;
    if (isNewYear) {
      if (parsedYear === null) {
        setStatus({
          tone: 'error',
          text: `اكتب سنة صحيحة من ${SEASON_YEAR_MIN} إلى ${SEASON_YEAR_MAX}.`,
        });
        return;
      }
      seasonYear = parsedYear;
    }

    setSaving(true);
    setStatus(null);
    try {
      await saveSeasonalTheme(selectedSeason, seasonYear);
      const label = getSeasonOption(selectedSeason).labelAr;
      const text =
        selectedSeason === 'newyear'
          ? `تم تفعيل مظهر «${label} ${seasonYear}» على المنصة`
          : selectedSeason === 'default'
            ? 'تم الرجوع إلى المظهر العادي'
            : `تم تفعيل مظهر «${label}» على المنصة`;
      setStatus({ tone: 'success', text });
      onNotify(text);
    } catch {
      const text = 'تعذّر حفظ الموسم. تأكد من صلاحيات Firestore على settings/theme وحاول مرة أخرى.';
      setStatus({ tone: 'error', text });
      onNotify(text, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-ink)] leading-tight">
          المظهر الموسمي
        </h1>
        <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
          اختر موسم المنصة ثم اضغط حفظ ليُكتب في{' '}
          <span dir="ltr" className="font-mono text-xs text-[var(--color-ink)]">
            settings/theme
          </span>{' '}
          ويتغيّر شكل المنصة لكل الزوار.
        </p>
      </div>

      <section
        aria-label="المظهر المفعّل حالياً"
        className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg p-5 flex items-center gap-3.5"
      >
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
                {currentSeason === 'newyear' && currentSeasonYear !== null
                  ? ` ${currentSeasonYear}`
                  : ''}
              </p>
              <span dir="ltr" className="text-xs font-mono text-[var(--color-ink-muted)]">
                {activeOption.value}
              </span>
            </div>
          )}
        </div>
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
        <div
          role="radiogroup"
          aria-label="الموسم"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
        >
          {SEASON_OPTIONS.map((option) => {
            const isSelected = selectedSeason === option.value;
            const isActive = !loading && currentSeason === option.value;

            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={loading || saving}
                onClick={() => {
                  setSelectedSeason(option.value);
                  setStatus(null);
                }}
                className={`text-start p-5 rounded-lg border transition-colors flex flex-col gap-3 min-h-[120px] ${
                  isSelected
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

                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-brand)] shrink-0">
                      <Check size={14} aria-hidden="true" />
                      <span>مختار</span>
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

                {isActive && (
                  <span className="text-[11px] font-semibold text-[var(--color-brand)]">
                    المفعّل حالياً
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {isNewYear && (
        <section
          aria-label="سنة رأس السنة"
          className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-lg p-5"
        >
          <label
            htmlFor="season-year"
            className="block text-sm font-semibold text-[var(--color-ink)]"
          >
            سنة رأس السنة
          </label>
          <p className="text-xs text-[var(--color-ink-secondary)] mt-1">
            اكتب السنة التي تريد الاحتفال بها، مثل {getCurrentSeasonYear()}.
          </p>
          <input
            id="season-year"
            type="number"
            inputMode="numeric"
            min={SEASON_YEAR_MIN}
            max={SEASON_YEAR_MAX}
            step={1}
            dir="ltr"
            value={yearInput}
            disabled={loading || saving}
            onChange={(event) => {
              setYearInput(event.target.value);
              setStatus(null);
            }}
            aria-invalid={yearError}
            className="mt-3 h-10 w-36 px-3 text-sm font-mono tabular-nums text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-md focus:border-[var(--color-brand)] disabled:opacity-60"
          />
          {yearError && (
            <p className="text-xs text-[var(--color-danger)] mt-2">
              اكتب سنة صحيحة من {SEASON_YEAR_MIN} إلى {SEASON_YEAR_MAX}.
            </p>
          )}
        </section>
      )}

      {status && (
        <div
          role="status"
          aria-live="polite"
          className={`text-sm rounded-md px-4 py-3 border ${
            status.tone === 'error'
              ? 'text-[var(--color-danger)] bg-[var(--color-danger-soft)] border-[#f0cbc6]'
              : 'text-[var(--color-brand-active)] bg-[var(--color-brand-soft)] border-[#bfe0d6]'
          }`}
        >
          {status.text}
        </div>
      )}

      <div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={loading || saving || yearError}
          className="h-10 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] active:bg-[var(--color-brand-active)] rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
        >
          {saving ? (
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <Save size={16} aria-hidden="true" />
          )}
          <span>{saving ? 'جارٍ الحفظ...' : 'حفظ الموسم'}</span>
        </button>
      </div>
    </div>
  );
}
