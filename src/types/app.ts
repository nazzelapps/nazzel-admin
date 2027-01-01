export type AppPlatform = 'android' | 'windows' | 'ios';
export type PlatformFilter = 'all' | AppPlatform;

export const PLATFORM_OPTIONS: readonly { value: AppPlatform; labelAr: string }[] = [
  { value: 'android', labelAr: 'أندرويد' },
  { value: 'windows', labelAr: 'ويندوز' },
  { value: 'ios', labelAr: 'آيفون' },
] as const;

export interface NazzelApp {
  id: string;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  descriptionAr: string;
  category: string;
  platform: AppPlatform;
  features: string[];
  version: string;
  sizeMb: number;
  iconUrl: string;
  downloadUrl: string;
  isPublished: boolean;
  isFeatured?: boolean;
  featuredOrder?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NazzelAppPayload {
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  descriptionAr: string;
  category: string;
  platform: AppPlatform;
  features: string[];
  version: string;
  sizeMb: number;
  iconUrl: string;
  downloadUrl: string;
  isPublished: boolean;
}

export interface AppFormValues {
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  descriptionAr: string;
  category: string;
  platform: AppPlatform | '';
  features: string[];
  version: string;
  sizeMb: string;
  iconUrl: string;
  downloadUrl: string;
  isPublished: boolean;
}

export type AppFormField = keyof AppFormValues;
export type AppFormErrors = Partial<Record<AppFormField, string>>;

export type PublishFilter = 'all' | 'published' | 'hidden';

export type AuthGateStatus =
  | 'loading'
  | 'unauthenticated'
  | 'checking_admin'
  | 'unauthorized'
  | 'authorized'
  | 'error';

export const DEFAULT_CATEGORIES = [
  'أدوات',
  'إنتاجية',
  'تعليم',
  'مال وأعمال',
  'صحة ولياقة',
  'وسائط وتصميم',
  'تواصل',
  'تطوير وبرمجة',
  'ألعاب',
  'أخرى',
] as const;

export const EMPTY_APP_FORM: AppFormValues = {
  nameAr: '',
  nameEn: '',
  taglineAr: '',
  descriptionAr: '',
  category: DEFAULT_CATEGORIES[0],
  platform: '',
  features: [],
  version: '1.0.0',
  sizeMb: '',
  iconUrl: '',
  downloadUrl: '',
  isPublished: false,
};
