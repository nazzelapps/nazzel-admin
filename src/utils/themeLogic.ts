export type SeasonalTheme = 'default' | 'ramadan' | 'eid_fitr' | 'eid_adha' | 'newyear';

export interface SeasonOption {
  value: SeasonalTheme;
  labelAr: string;
  descriptionAr: string;
  swatchHex: string;
}

export const SEASON_OPTIONS: readonly SeasonOption[] = [
  {
    value: 'default',
    labelAr: 'افتراضي',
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

export function getSeasonOption(season: SeasonalTheme): SeasonOption {
  return SEASON_OPTIONS.find((item) => item.value === season) ?? SEASON_OPTIONS[0];
}
