export type SeasonalTheme = 'default' | 'ramadan' | 'eid_fitr' | 'eid_adha' | 'newyear';

export interface SeasonalThemeSettings {
  season: SeasonalTheme;
  seasonYear: number | null;
}

export interface SeasonOption {
  value: SeasonalTheme;
  labelAr: string;
  descriptionAr: string;
  swatchHex: string;
}

export const SEASON_YEAR_MIN = 2000;
export const SEASON_YEAR_MAX = 2100;

export const SEASON_OPTIONS: readonly SeasonOption[] = [
  {
    value: 'default',
    labelAr: 'عادي',
    descriptionAr: 'المظهر الأساسي لمنصة نزّل بدون أي تأثيرات موسمية.',
    swatchHex: '#0E7C66',
  },
  {
    value: 'ramadan',
    labelAr: 'رمضان',
    descriptionAr: 'أجواء وزخارف شهر رمضان المبارك في الموقع العام.',
    swatchHex: '#1D4E4F',
  },
  {
    value: 'eid_fitr',
    labelAr: 'عيد الفطر',
    descriptionAr: 'مظهر احتفالي هادئ بمناسبة عيد الفطر المبارك.',
    swatchHex: '#B68A2E',
  },
  {
    value: 'eid_adha',
    labelAr: 'عيد الأضحى',
    descriptionAr: 'مظهر احتفالي بمناسبة عيد الأضحى المبارك.',
    swatchHex: '#8C6239',
  },
  {
    value: 'newyear',
    labelAr: 'رأس السنة',
    descriptionAr: 'أجواء استقبال العام الجديد في الموقع العام.',
    swatchHex: '#25436B',
  },
] as const;

export function isValidSeasonalTheme(value: unknown): value is SeasonalTheme {
  return (
    value === 'default' ||
    value === 'ramadan' ||
    value === 'eid_fitr' ||
    value === 'eid_adha' ||
    value === 'newyear'
  );
}

export function normalizeSeasonalTheme(value: unknown): SeasonalTheme {
  return isValidSeasonalTheme(value) ? value : 'default';
}

export function isValidSeasonYear(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= SEASON_YEAR_MIN &&
    value <= SEASON_YEAR_MAX
  );
}

export function normalizeSeasonYear(value: unknown): number | null {
  return isValidSeasonYear(value) ? value : null;
}

export function getCurrentSeasonYear(): number {
  return new Date().getFullYear();
}

export function parseSeasonYearInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d{4}$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return isValidSeasonYear(parsed) ? parsed : null;
}

export function getSeasonOption(season: SeasonalTheme): SeasonOption {
  return SEASON_OPTIONS.find((item) => item.value === season) ?? SEASON_OPTIONS[0];
}
