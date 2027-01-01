import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getSeasonOption,
  isValidSeasonalTheme,
  isValidSeasonYear,
  normalizeSeasonalTheme,
  normalizeSeasonYear,
  parseSeasonYearInput,
  SEASON_OPTIONS,
  SEASON_YEAR_MAX,
  SEASON_YEAR_MIN,
} from './themeLogic';

test('SEASON_OPTIONS contains the exact 5 required season keys and Arabic labels', () => {
  assert.deepEqual(
    SEASON_OPTIONS.map((opt) => opt.value),
    ['default', 'ramadan', 'eid_fitr', 'eid_adha', 'newyear'],
  );
  assert.deepEqual(
    SEASON_OPTIONS.map((opt) => opt.labelAr),
    ['عادي', 'رمضان', 'عيد الفطر', 'عيد الأضحى', 'رأس السنة'],
  );
});

test('isValidSeasonalTheme accepts only valid season values', () => {
  assert.equal(isValidSeasonalTheme('default'), true);
  assert.equal(isValidSeasonalTheme('ramadan'), true);
  assert.equal(isValidSeasonalTheme('eid_fitr'), true);
  assert.equal(isValidSeasonalTheme('eid_adha'), true);
  assert.equal(isValidSeasonalTheme('newyear'), true);
  assert.equal(isValidSeasonalTheme('winter'), false);
  assert.equal(isValidSeasonalTheme(''), false);
  assert.equal(isValidSeasonalTheme(null), false);
});

test('normalizeSeasonalTheme falls back to default and getSeasonOption resolves metadata', () => {
  assert.equal(normalizeSeasonalTheme('ramadan'), 'ramadan');
  assert.equal(normalizeSeasonalTheme('invalid'), 'default');
  assert.equal(normalizeSeasonalTheme(undefined), 'default');

  assert.equal(getSeasonOption('eid_fitr').labelAr, 'عيد الفطر');
  assert.equal(getSeasonOption('eid_adha').labelAr, 'عيد الأضحى');
  assert.equal(getSeasonOption('newyear').labelAr, 'رأس السنة');
  assert.equal(getSeasonOption('default').labelAr, 'عادي');
});

test('seasonYear validation accepts only integers inside the allowed range', () => {
  assert.equal(isValidSeasonYear(2027), true);
  assert.equal(isValidSeasonYear(SEASON_YEAR_MIN), true);
  assert.equal(isValidSeasonYear(SEASON_YEAR_MAX), true);
  assert.equal(isValidSeasonYear(1999), false);
  assert.equal(isValidSeasonYear(2101), false);
  assert.equal(isValidSeasonYear(2027.5), false);
  assert.equal(isValidSeasonYear('2027'), false);
  assert.equal(isValidSeasonYear(null), false);

  assert.equal(normalizeSeasonYear(2027), 2027);
  assert.equal(normalizeSeasonYear(undefined), null);
  assert.equal(normalizeSeasonYear('bad'), null);
});

test('parseSeasonYearInput reads the year field text safely', () => {
  assert.equal(parseSeasonYearInput('2027'), 2027);
  assert.equal(parseSeasonYearInput(' 2027 '), 2027);
  assert.equal(parseSeasonYearInput(''), null);
  assert.equal(parseSeasonYearInput('27'), null);
  assert.equal(parseSeasonYearInput('abcd'), null);
  assert.equal(parseSeasonYearInput('1999'), null);
  assert.equal(parseSeasonYearInput('2101'), null);
});
