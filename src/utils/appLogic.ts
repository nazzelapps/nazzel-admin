import {
  DEFAULT_CATEGORIES,
  EMPTY_APP_FORM,
  PLATFORM_OPTIONS,
  type AppFormErrors,
  type AppFormValues,
  type AppPlatform,
  type AuthGateStatus,
  type NazzelApp,
  type NazzelAppPayload,
  type PlatformFilter,
  type PublishFilter,
} from '../types/app';

export function isValidPlatform(value: unknown): value is AppPlatform {
  return value === 'android' || value === 'windows' || value === 'ios';
}

export function normalizePlatform(value: unknown): AppPlatform {
  return isValidPlatform(value) ? value : 'android';
}

export function getPlatformLabel(platform: unknown): string {
  const normalized = normalizePlatform(platform);
  const match = PLATFORM_OPTIONS.find((item) => item.value === normalized);
  return match ? match.labelAr : 'أندرويد';
}

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** أقصى طول لأيقونة مضمّنة (data URI) — نفس الحد اللي بيقبله الموقع. */
export const MAX_ICON_DATA_URL_LENGTH = 400000;

const DATA_IMAGE_PREFIX_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/;

/** أيقونة مضمّنة جوّا المستند (data:image/...;base64) بدل رابط خارجي. */
export function isDataImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_ICON_DATA_URL_LENGTH) return false;
  return DATA_IMAGE_PREFIX_REGEX.test(trimmed.slice(0, 60).toLowerCase());
}

/** مصدر صورة صالح للمعاينة والعرض: رابط http(s) أو أيقونة مضمّنة. */
export function isRenderableImageSource(value: string): boolean {
  return isValidHttpUrl(value) || isDataImageUrl(value);
}

/** التطبيق «قريباً» لما مفيش رابط تحميل http(s) صالح. */
export function isComingSoonApp(app: Pick<NazzelApp, 'downloadUrl'>): boolean {
  const url = typeof app.downloadUrl === 'string' ? app.downloadUrl.trim() : '';
  return !isValidHttpUrl(url);
}

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u0640]/g;

/** مفتاح الاسم للمقارنة والدمج: من غير تشكيل، مسافات مضغوطة، حروف صغيرة. */
export function normalizeAppNameKey(value: string): string {
  return value
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function normalizeFeatures(features: string[]): string[] {
  return features.map((item) => item.trim()).filter((item) => item.length > 0);
}

export function addFeatureItem(features: string[], draft: string): string[] {
  const trimmed = draft.trim();
  if (!trimmed) return features;
  if (features.some((item) => item.trim() === trimmed)) {
    return features;
  }
  return [...features, trimmed];
}

export function removeFeatureItem(features: string[], index: number): string[] {
  return features.filter((_, i) => i !== index);
}

export function validateAppForm(values: AppFormValues): AppFormErrors {
  const errors: AppFormErrors = {};

  if (!values.nameAr.trim()) {
    errors.nameAr = 'اكتب اسم التطبيق بالعربية.';
  } else if (values.nameAr.trim().length > 80) {
    errors.nameAr = 'الاسم العربي يجب ألا يزيد عن 80 حرفاً.';
  }

  if (!values.nameEn.trim()) {
    errors.nameEn = 'اكتب اسم التطبيق بالإنجليزية.';
  } else if (values.nameEn.trim().length > 80) {
    errors.nameEn = 'الاسم الإنجليزي يجب ألا يزيد عن 80 حرفاً.';
  }

  if (!values.taglineAr.trim()) {
    errors.taglineAr = 'اكتب سطراً تعريفياً مختصراً.';
  } else if (values.taglineAr.trim().length > 140) {
    errors.taglineAr = 'الوصف المختصر يجب ألا يزيد عن 140 حرفاً.';
  }

  if (!values.descriptionAr.trim()) {
    errors.descriptionAr = 'اكتب وصف التطبيق بالعربية.';
  } else if (values.descriptionAr.trim().length > 4000) {
    errors.descriptionAr = 'الوصف طويل جداً (الحد الأقصى 4000 حرف).';
  }

  if (!values.category.trim()) {
    errors.category = 'اختر تصنيف التطبيق.';
  }

  if (!isValidPlatform(values.platform)) {
    errors.platform = 'اختر منصة التطبيق (أندرويد أو ويندوز أو آيفون).';
  }

  if (!values.version.trim()) {
    errors.version = 'اكتب رقم الإصدار (مثل 1.0.0).';
  } else if (values.version.trim().length > 32) {
    errors.version = 'رقم الإصدار طويل جداً.';
  }

  const parsedSize = Number(values.sizeMb.trim());
  if (!values.sizeMb.trim()) {
    errors.sizeMb = 'أدخل حجم التطبيق بالميجابايت.';
  } else if (!Number.isFinite(parsedSize) || parsedSize <= 0) {
    errors.sizeMb = 'الحجم يجب أن يكون رقماً أكبر من صفر.';
  } else if (parsedSize > 50000) {
    errors.sizeMb = 'الحجم يبدو غير صحيح.';
  }

  if (values.iconUrl.trim() && !isRenderableImageSource(values.iconUrl)) {
    errors.iconUrl = 'أدخل رابط أيقونة صحيح يبدأ بـ https:// أو http://، أو أيقونة مضمّنة تبدأ بـ data:image/.';
  }

  const downloadUrl = values.downloadUrl.trim();
  if (downloadUrl && !isValidHttpUrl(downloadUrl)) {
    errors.downloadUrl =
      'أدخل رابط تحميل صحيح يبدأ بـ https:// أو http://، أو اترك الحقل فاضي لو التطبيق لسه «قريباً».';
  }

  const cleanFeatures = normalizeFeatures(values.features);
  if (cleanFeatures.length > 30) {
    errors.features = 'الحد الأقصى 30 ميزة.';
  }

  return errors;
}

export function buildAppPayload(values: AppFormValues): NazzelAppPayload {
  const sizeNum = Number(values.sizeMb.trim());
  const roundedSize = Math.round(sizeNum * 100) / 100;

  if (!isValidPlatform(values.platform)) {
    throw new Error('Platform must be one of: android, windows, ios');
  }

  return {
    nameAr: values.nameAr.trim(),
    nameEn: values.nameEn.trim(),
    taglineAr: values.taglineAr.trim(),
    descriptionAr: values.descriptionAr.trim(),
    category: values.category.trim(),
    platform: values.platform,
    features: normalizeFeatures(values.features),
    version: values.version.trim(),
    sizeMb: roundedSize,
    iconUrl: values.iconUrl.trim(),
    downloadUrl: values.downloadUrl.trim(),
    isPublished: Boolean(values.isPublished),
  };
}

export function appToFormValues(app: NazzelApp | null): AppFormValues {
  if (!app) {
    return { ...EMPTY_APP_FORM, features: [] };
  }
  return {
    nameAr: app.nameAr ?? '',
    nameEn: app.nameEn ?? '',
    taglineAr: app.taglineAr ?? '',
    descriptionAr: app.descriptionAr ?? '',
    category: app.category || DEFAULT_CATEGORIES[0],
    platform: normalizePlatform(app.platform),
    features: Array.isArray(app.features) ? [...app.features] : [],
    version: app.version ?? '',
    sizeMb:
      typeof app.sizeMb === 'number' && Number.isFinite(app.sizeMb)
        ? String(app.sizeMb)
        : '',
    iconUrl: app.iconUrl ?? '',
    downloadUrl: app.downloadUrl ?? '',
    isPublished: Boolean(app.isPublished),
  };
}

export function getCategoryOptions(currentCategory: string, existingApps: NazzelApp[]): string[] {
  const seen = new Set<string>(DEFAULT_CATEGORIES);
  for (const app of existingApps) {
    const trimmed = app.category?.trim();
    if (trimmed) seen.add(trimmed);
  }
  if (currentCategory.trim()) {
    seen.add(currentCategory.trim());
  }
  return Array.from(seen);
}

export function filterApps(
  apps: NazzelApp[],
  searchQuery: string,
  publishFilter: PublishFilter,
  categoryFilter: string,
  platformFilter: PlatformFilter = 'all',
): NazzelApp[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return apps.filter((app) => {
    if (publishFilter === 'published' && !app.isPublished) return false;
    if (publishFilter === 'hidden' && app.isPublished) return false;
    if (categoryFilter && categoryFilter !== 'all' && app.category !== categoryFilter) {
      return false;
    }
    if (platformFilter !== 'all' && normalizePlatform(app.platform) !== platformFilter) {
      return false;
    }

    if (!normalizedQuery) return true;

    const haystack = [
      app.nameAr,
      app.nameEn,
      app.category,
      getPlatformLabel(app.platform),
      app.version,
      app.taglineAr,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function computeAppStats(apps: NazzelApp[]): {
  total: number;
  published: number;
  hidden: number;
  featured: number;
} {
  let published = 0;
  let hidden = 0;
  let featured = 0;
  for (const app of apps) {
    if (app.isPublished) {
      published += 1;
    } else {
      hidden += 1;
    }
    if (app.isFeatured) {
      featured += 1;
    }
  }
  return {
    total: apps.length,
    published,
    hidden,
    featured,
  };
}

export function getInitialFeaturedOrder(app: NazzelApp): number {
  return typeof app.featuredOrder === 'number' &&
    Number.isFinite(app.featuredOrder) &&
    app.featuredOrder >= 0
    ? Math.floor(app.featuredOrder)
    : 0;
}

export function parseFeaturedOrder(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed > 9999) {
    return null;
  }
  return parsed;
}

export function validateFeaturedOrder(raw: string): string | null {
  if (parseFeaturedOrder(raw) === null) {
    return 'الترتيب يجب أن يكون رقماً صحيحاً بين 0 و 9999.';
  }
  return null;
}

export function sortAppsForFeatured(apps: NazzelApp[]): NazzelApp[] {
  return [...apps].sort((a, b) => {
    const aFeatured = Boolean(a.isFeatured);
    const bFeatured = Boolean(b.isFeatured);
    if (aFeatured !== bFeatured) {
      return aFeatured ? -1 : 1;
    }
    if (aFeatured && bFeatured) {
      const orderDiff = getInitialFeaturedOrder(a) - getInitialFeaturedOrder(b);
      if (orderDiff !== 0) return orderDiff;
    }
    return a.nameAr.localeCompare(b.nameAr, 'ar');
  });
}

export function hasFeaturedChanges(
  app: NazzelApp,
  draftIsFeatured: boolean,
  draftOrderRaw: string,
): boolean {
  const savedFeatured = Boolean(app.isFeatured);
  const savedOrder = getInitialFeaturedOrder(app);
  if (draftIsFeatured !== savedFeatured) return true;
  const parsedDraft = parseFeaturedOrder(draftOrderRaw);
  if (parsedDraft === null) return true;
  return parsedDraft !== savedOrder;
}

export function formatSizeMb(sizeMb: number): string {
  if (!Number.isFinite(sizeMb) || sizeMb <= 0) return '—';
  const formatted = Number.isInteger(sizeMb) ? String(sizeMb) : sizeMb.toFixed(1).replace(/\.0$/, '');
  return `${formatted} MB`;
}

export function mapAuthErrorToArabic(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صحيحة.';
    case 'auth/user-disabled':
      return 'هذا الحساب معطّل.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
    case 'auth/too-many-requests':
      return 'محاولات كثيرة متتالية. انتظر قليلاً ثم جرّب مرة أخرى.';
    case 'auth/network-request-failed':
      return 'تعذّر الاتصال بالشبكة. تحقق من الإنترنت وحاول مجدداً.';
    case 'auth/operation-not-allowed':
      return 'تسجيل الدخول بالبريد وكلمة المرور غير مفعّل في مشروع Firebase.';
    default:
      return 'تعذّر تسجيل الدخول. تحقق من البيانات وحاول مرة أخرى.';
  }
}

export function resolveAuthGateStatus(params: {
  authReady: boolean;
  hasUser: boolean;
  adminCheckState: 'idle' | 'loading' | 'allowed' | 'denied' | 'error';
}): AuthGateStatus {
  if (!params.authReady) return 'loading';
  if (!params.hasUser) return 'unauthenticated';
  if (params.adminCheckState === 'idle' || params.adminCheckState === 'loading') {
    return 'checking_admin';
  }
  if (params.adminCheckState === 'allowed') return 'authorized';
  if (params.adminCheckState === 'error') return 'error';
  return 'unauthorized';
}
