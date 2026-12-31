import { expect, it } from 'vitest';
import { makeI18n } from '../src/i18n';

it('translates opening hours, including split shifts', () => {
  expect(makeI18n('ar').hours('07:00 to 17:00')).toBe('07:00 إلى 17:00');
  expect(makeI18n('ar').hours('12:00 to 15:00, 19:00 to 23:00')).toBe('12:00 إلى 15:00, 19:00 إلى 23:00');
  expect(makeI18n('en').hours('07:00 to 17:00')).toBe('07:00 to 17:00');
});
