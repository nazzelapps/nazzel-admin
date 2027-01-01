import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addFeatureItem,
  appToFormValues,
  buildAppPayload,
  computeAppStats,
  filterApps,
  formatSizeMb,
  getCategoryOptions,
  getPlatformLabel,
  hasFeaturedChanges,
  isComingSoonApp,
  isDataImageUrl,
  isRenderableImageSource,
  isValidHttpUrl,
  isValidPlatform,
  mapAuthErrorToArabic,
  normalizeAppNameKey,
  normalizePlatform,
  parseFeaturedOrder,
  removeFeatureItem,
  resolveAuthGateStatus,
  sortAppsForFeatured,
  validateAppForm,
  validateFeaturedOrder,
} from './appLogic';
import type { AppFormValues, NazzelApp } from '../types/app';

const validValues: AppFormValues = {
  nameAr: 'محرر الصور',
  nameEn: 'Photo Lab',
  taglineAr: 'تعديل سريع وبسيط للصور',
  descriptionAr: 'تطبيق عملي لتحرير الصور وإضافة الفلاتر بجودة عالية.',
  category: 'وسائط وتصميم',
  platform: 'windows',
  features: ['فلاتر جاهزة', 'تصدير بدقة عالية'],
  version: '2.1.0',
  sizeMb: '42.5',
  iconUrl: 'https://example.com/icon.png',
  downloadUrl: 'https://example.com/app.apk',
  isPublished: true,
};

test('isValidHttpUrl accepts http/https and rejects invalid schemes', () => {
  assert.equal(isValidHttpUrl('https://nazzel.app/file.apk'), true);
  assert.equal(isValidHttpUrl('http://localhost:3000/icon.png'), true);
  assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
  assert.equal(isValidHttpUrl('ftp://example.com/a'), false);
  assert.equal(isValidHttpUrl('not-a-url'), false);
  assert.equal(isValidHttpUrl(''), false);
});

test('validateAppForm returns no errors for valid payload and catches missing/invalid fields', () => {
  assert.deepEqual(validateAppForm(validValues), {});

  const invalid = validateAppForm({
    ...validValues,
    nameAr: '   ',
    nameEn: '',
    platform: '',
    sizeMb: '-5',
    iconUrl: 'ftp://bad',
    downloadUrl: 'not-url',
  });
  assert.ok(invalid.nameAr);
  assert.ok(invalid.nameEn);
  assert.ok(invalid.platform);
  assert.ok(invalid.sizeMb);
  assert.ok(invalid.iconUrl);
  assert.ok(invalid.downloadUrl);

  const emptyIconOk = validateAppForm({ ...validValues, iconUrl: '' });
  assert.equal(emptyIconOk.iconUrl, undefined);

  const dataIconOk = validateAppForm({
    ...validValues,
    iconUrl: 'data:image/png;base64,iVBORw0KGgo=',
  });
  assert.equal(dataIconOk.iconUrl, undefined);
});

test('downloadUrl is optional: empty means the app is coming soon', () => {
  const emptyDownload = validateAppForm({ ...validValues, downloadUrl: '' });
  assert.equal(emptyDownload.downloadUrl, undefined);

  const blankDownload = validateAppForm({ ...validValues, downloadUrl: '   ' });
  assert.equal(blankDownload.downloadUrl, undefined);

  assert.equal(isComingSoonApp({ downloadUrl: '' }), true);
  assert.equal(isComingSoonApp({ downloadUrl: '   ' }), true);
  assert.equal(isComingSoonApp({ downloadUrl: '#' }), true);
  assert.equal(isComingSoonApp({ downloadUrl: 'https://example.com/app.apk' }), false);
});

test('icon source helpers accept data URIs and http links only', () => {
  assert.equal(isDataImageUrl('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isDataImageUrl('data:image/jpeg;base64,/9j/4AAQ'), true);
  assert.equal(isDataImageUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isDataImageUrl('https://example.com/icon.png'), false);
  assert.equal(isRenderableImageSource('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isRenderableImageSource('https://example.com/icon.png'), true);
  assert.equal(isRenderableImageSource('ftp://example.com/icon.png'), false);
  assert.equal(isRenderableImageSource(''), false);
});

test('normalizeAppNameKey strips diacritics, collapses spaces, and lowercases', () => {
  assert.equal(normalizeAppNameKey('  دكتور   كاشير '), normalizeAppNameKey('دكتور كاشير'));
  assert.equal(normalizeAppNameKey('Doctor Cashier'), 'doctor cashier');
  assert.equal(normalizeAppNameKey('نَبْتَة'), normalizeAppNameKey('نبتة'));
  assert.equal(normalizeAppNameKey('   '), '');
});

test('buildAppPayload trims fields, rounds sizeMb, and drops empty features', () => {
  const payload = buildAppPayload({
    ...validValues,
    nameAr: '  محرر الصور  ',
    nameEn: '  Photo Lab ',
    features: ['  سريع ', '', '   ', 'يعمل دون إنترنت'],
    sizeMb: '42.567',
  });

  assert.equal(payload.nameAr, 'محرر الصور');
  assert.equal(payload.nameEn, 'Photo Lab');
  assert.equal(payload.platform, 'windows');
  assert.equal(payload.sizeMb, 42.57);
  assert.deepEqual(payload.features, ['سريع', 'يعمل دون إنترنت']);
  assert.equal(payload.isPublished, true);
});

test('feature helpers add unique trimmed items and remove by index', () => {
  const added = addFeatureItem(['ميزة أ'], '  ميزة ب  ');
  assert.deepEqual(added, ['ميزة أ', 'ميزة ب']);
  assert.deepEqual(addFeatureItem(added, 'ميزة ب'), ['ميزة أ', 'ميزة ب']);
  assert.deepEqual(addFeatureItem(added, '   '), ['ميزة أ', 'ميزة ب']);
  assert.deepEqual(removeFeatureItem(added, 0), ['ميزة ب']);
});

test('filterApps and computeAppStats work across search, status, and category', () => {
  const sampleApps: NazzelApp[] = [
    {
      id: '1',
      nameAr: 'مفكرة ذكية',
      nameEn: 'Smart Notes',
      taglineAr: 'تدوين سريع',
      descriptionAr: 'وصف',
      category: 'إنتاجية',
      platform: 'android',
      features: [],
      version: '1.0.0',
      sizeMb: 12,
      iconUrl: '',
      downloadUrl: 'https://example.com/1.apk',
      isPublished: true,
    },
    {
      id: '2',
      nameAr: 'آلة حاسبة',
      nameEn: 'Calc Pro',
      taglineAr: 'حسابات دقيقة',
      descriptionAr: 'وصف',
      category: 'أدوات',
      platform: 'ios',
      features: [],
      version: '3.2.1',
      sizeMb: 8.5,
      iconUrl: '',
      downloadUrl: 'https://example.com/2.apk',
      isPublished: false,
    },
  ];

  assert.deepEqual(computeAppStats(sampleApps), {
    total: 2,
    published: 1,
    hidden: 1,
    featured: 0,
  });
  assert.equal(filterApps(sampleApps, '', 'published', 'all').length, 1);
  assert.equal(filterApps(sampleApps, '', 'hidden', 'all')[0].id, '2');
  assert.equal(filterApps(sampleApps, 'calc', 'all', 'all')[0].id, '2');
  assert.equal(filterApps(sampleApps, 'مفكرة', 'all', 'إنتاجية')[0].id, '1');
  assert.equal(filterApps(sampleApps, 'مفكرة', 'hidden', 'all').length, 0);
  assert.equal(filterApps(sampleApps, '', 'all', 'all', 'ios')[0].id, '2');
  assert.equal(filterApps(sampleApps, '', 'all', 'all', 'android')[0].id, '1');
  assert.equal(filterApps(sampleApps, '', 'all', 'all', 'windows').length, 0);
});

test('getCategoryOptions preserves custom categories and appToFormValues round-trips', () => {
  const app: NazzelApp = {
    id: '9',
    nameAr: 'قارئ كتب',
    nameEn: 'Reader',
    taglineAr: 'كتب صوتية',
    descriptionAr: 'وصف كامل',
    category: 'تصنيف خاص',
    platform: 'windows',
    features: ['وضع ليلي'],
    version: '1.4',
    sizeMb: 25,
    iconUrl: '',
    downloadUrl: 'https://example.com/r.apk',
    isPublished: false,
  };
  const opts = getCategoryOptions('تصنيف خاص', [app]);
  assert.ok(opts.includes('تصنيف خاص'));
  assert.ok(opts.includes('أدوات'));

  const form = appToFormValues(app);
  assert.equal(form.sizeMb, '25');
  assert.equal(form.platform, 'windows');
  assert.deepEqual(form.features, ['وضع ليلي']);
  assert.equal(appToFormValues(null).nameAr, '');
  assert.equal(appToFormValues(null).platform, '');
});

test('formatSizeMb, mapAuthErrorToArabic, and resolveAuthGateStatus return expected outputs', () => {
  assert.equal(formatSizeMb(12), '12 MB');
  assert.equal(formatSizeMb(12.5), '12.5 MB');
  assert.equal(formatSizeMb(0), '—');

  assert.match(mapAuthErrorToArabic({ code: 'auth/invalid-credential' }), /البريد الإلكتروني/);
  assert.match(mapAuthErrorToArabic({ code: 'auth/too-many-requests' }), /محاولات كثيرة/);

  assert.equal(resolveAuthGateStatus({ authReady: false, hasUser: false, adminCheckState: 'idle' }), 'loading');
  assert.equal(resolveAuthGateStatus({ authReady: true, hasUser: false, adminCheckState: 'idle' }), 'unauthenticated');
  assert.equal(resolveAuthGateStatus({ authReady: true, hasUser: true, adminCheckState: 'loading' }), 'checking_admin');
  assert.equal(resolveAuthGateStatus({ authReady: true, hasUser: true, adminCheckState: 'denied' }), 'unauthorized');
  assert.equal(resolveAuthGateStatus({ authReady: true, hasUser: true, adminCheckState: 'error' }), 'error');
  assert.equal(resolveAuthGateStatus({ authReady: true, hasUser: true, adminCheckState: 'allowed' }), 'authorized');
});

test('featured apps helpers parse order, validate, sort, and detect changes', () => {
  assert.equal(parseFeaturedOrder(''), 0);
  assert.equal(parseFeaturedOrder('3'), 3);
  assert.equal(parseFeaturedOrder(' 12 '), 12);
  assert.equal(parseFeaturedOrder('-1'), null);
  assert.equal(parseFeaturedOrder('1.5'), null);
  assert.equal(parseFeaturedOrder('abc'), null);
  assert.equal(parseFeaturedOrder('10000'), null);

  assert.equal(validateFeaturedOrder('2'), null);
  assert.ok(validateFeaturedOrder('-3'));

  const baseApp: NazzelApp = {
    id: 'a',
    nameAr: 'ب',
    nameEn: 'B',
    taglineAr: '',
    descriptionAr: '',
    category: 'أدوات',
    platform: 'android',
    features: [],
    version: '1.0.0',
    sizeMb: 10,
    iconUrl: '',
    downloadUrl: 'https://example.com/a.apk',
    isPublished: true,
    isFeatured: false,
    featuredOrder: 0,
  };
  const featuredSecond: NazzelApp = {
    ...baseApp,
    id: 'b',
    nameAr: 'تطبيق ثانٍ',
    isFeatured: true,
    featuredOrder: 2,
  };
  const featuredFirst: NazzelApp = {
    ...baseApp,
    id: 'c',
    nameAr: 'تطبيق أول',
    isFeatured: true,
    featuredOrder: 1,
  };

  assert.deepEqual(
    sortAppsForFeatured([baseApp, featuredSecond, featuredFirst]).map((a) => a.id),
    ['c', 'b', 'a'],
  );
  assert.equal(computeAppStats([baseApp, featuredSecond, featuredFirst]).featured, 2);

  assert.equal(hasFeaturedChanges(featuredFirst, true, '1'), false);
  assert.equal(hasFeaturedChanges(featuredFirst, true, '4'), true);
  assert.equal(hasFeaturedChanges(featuredFirst, false, '1'), true);
  assert.equal(hasFeaturedChanges(featuredFirst, true, 'abc'), true);
});

test('platform helpers default legacy missing values to android and resolve Arabic labels', () => {
  assert.equal(isValidPlatform('android'), true);
  assert.equal(isValidPlatform('windows'), true);
  assert.equal(isValidPlatform('ios'), true);
  assert.equal(isValidPlatform('mac'), false);
  assert.equal(isValidPlatform(''), false);

  assert.equal(normalizePlatform(undefined), 'android');
  assert.equal(normalizePlatform(null), 'android');
  assert.equal(normalizePlatform('unknown'), 'android');
  assert.equal(normalizePlatform('windows'), 'windows');
  assert.equal(normalizePlatform('ios'), 'ios');

  assert.equal(getPlatformLabel('android'), 'أندرويد');
  assert.equal(getPlatformLabel('windows'), 'ويندوز');
  assert.equal(getPlatformLabel('ios'), 'آيفون');
  assert.equal(getPlatformLabel(undefined), 'أندرويد');
});
