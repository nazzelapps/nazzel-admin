import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getSeasonOption,
  isValidSeasonalTheme,
  normalizeSeasonalTheme,
  SEASON_OPTIONS,
} from './themeLogic';

test('SEASON_OPTIONS contains the exact 5 required season keys', () => {
  assert.deepEqual(
    SEASON_OPTIONS.map((opt) => opt.value),
    ['default', 'ramadan', 'eid_fitr', 'eid_adha', 'newyear'],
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
  assert.equal(getSeasonOption('default').labelAr, 'افتراضي');
});
