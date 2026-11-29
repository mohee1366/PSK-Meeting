import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatCalendarInput,
  formatDateTime,
  formatCalendarNumber,
  getCalendarMonthLength,
  getCalendarMonthName,
  getCalendarMonthStartOffset,
  getLocalTimeZone,
  nextLocalDay,
  parseCalendarDateTime,
} from '../packages/contracts/src/calendar.ts';

process.env.TZ = 'America/New_York';

test('Jalali and Gregorian inputs resolve to the same instant at Nowruz', () => {
  const jalali = parseCalendarDateTime('1403/01/01', '09:30', 'PERSIAN');
  const gregorian = parseCalendarDateTime('2024/03/20', '09:30', 'GREGORIAN');
  assert.ok(jalali);
  assert.equal(jalali, gregorian);
  assert.deepEqual(formatCalendarInput(jalali, 'PERSIAN'), { date: '1403/01/01', time: '09:30' });
  assert.match(formatDateTime(jalali, 'PERSIAN'), /09:30|۰۹:۳۰/);
  assert.match(formatDateTime(jalali, 'PERSIAN'), new RegExp(getLocalTimeZone().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(formatDateTime(jalali, 'GREGORIAN'), new RegExp(getLocalTimeZone().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});

test('Jalali leap days and year boundaries are validated by the calendar library', () => {
  assert.ok(parseCalendarDateTime('1399/12/30', '12:00', 'PERSIAN'));
  assert.equal(parseCalendarDateTime('1400/12/30', '12:00', 'PERSIAN'), null);
  assert.ok(parseCalendarDateTime('1400/01/01', '00:00', 'PERSIAN'));
  assert.ok(parseCalendarDateTime('1399/12/30', '23:59', 'PERSIAN'));
});

test('calendar picker uses localized month names, Persian digits, and correct month grids', () => {
  assert.equal(getCalendarMonthName(1403, 1, 'PERSIAN'), 'فروردین');
  assert.equal(getCalendarMonthLength(1399, 12, 'PERSIAN'), 30);
  assert.equal(getCalendarMonthLength(1400, 12, 'PERSIAN'), 29);
  assert.equal(getCalendarMonthStartOffset(1403, 1, 'PERSIAN'), 4);
  assert.equal(getCalendarMonthLength(2024, 2, 'GREGORIAN'), 29);
  assert.equal(getCalendarMonthStartOffset(2024, 2, 'GREGORIAN'), 5);
  assert.match(getCalendarMonthName(2024, 2, 'GREGORIAN'), /فوریه/);
  assert.equal(formatCalendarNumber(1403), '۱۴۰۳');
});

test('invalid local dates, times, and Persian digits are handled safely', () => {
  assert.equal(parseCalendarDateTime('۱۴۰۰/۰۱/۳۲', '09:00', 'PERSIAN'), null);
  assert.equal(parseCalendarDateTime('1400/01/01', '24:00', 'PERSIAN'), null);
  assert.equal(parseCalendarDateTime('2024/02/30', '10:00', 'GREGORIAN'), null);
  assert.ok(parseCalendarDateTime('۱۴۰۳/۰۱/۰۱', '۰۹:۳۰', 'PERSIAN'));
});

test('report date boundaries advance by a local calendar day across DST changes', () => {
  const from = parseCalendarDateTime('2024/03/10', '00:00', 'GREGORIAN');
  assert.ok(from);
  const to = nextLocalDay(from);
  assert.ok(to);
  assert.equal((new Date(to).getTime() - new Date(from).getTime()) / 3_600_000, 23);
});

test('nonexistent local wall times during the DST spring transition are rejected', () => {
  assert.equal(parseCalendarDateTime('2024/03/10', '02:30', 'GREGORIAN'), null);
});

test('editing a repeated DST wall time preserves the original instant when the offset is known', () => {
  const instant = '2024-11-03T06:30:00.000Z';
  const parts = formatCalendarInput(instant, 'GREGORIAN');
  assert.equal(parseCalendarDateTime(parts.date, parts.time, 'GREGORIAN', instant), instant);
});
