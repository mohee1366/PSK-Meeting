import { isValidJalaaliDate, jalaaliMonthLength, toGregorian, toJalaali } from 'jalaali-js';
import type { CalendarPreference } from './index.js';

export interface CalendarInputParts {
  date: string;
  time: string;
}

export interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

export const PERSIAN_WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'] as const;

const PERSIAN_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'] as const;

export function getLocalTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function getCalendarDateParts(date: Date, preference: CalendarPreference): CalendarDateParts {
  if (preference === 'PERSIAN') {
    const persian = toJalaali(date);
    return { year: persian.jy, month: persian.jm, day: persian.jd };
  }
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
}

export function getCalendarMonthName(year: number, month: number, preference: CalendarPreference): string {
  if (preference === 'PERSIAN') return PERSIAN_MONTHS[month - 1] ?? '';
  const date = new Date(0);
  date.setFullYear(year, month - 1, 15);
  return new Intl.DateTimeFormat('fa-IR', { calendar: 'gregory', month: 'long' }).format(date);
}

export function getCalendarMonthLength(year: number, month: number, preference: CalendarPreference): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) return 0;
  if (preference === 'PERSIAN') {
    try {
      return jalaaliMonthLength(year, month);
    } catch {
      return 0;
    }
  }
  const date = new Date(0);
  date.setFullYear(year, month, 0);
  return date.getDate();
}

export function getCalendarMonthStartOffset(year: number, month: number, preference: CalendarPreference): number {
  if (!getCalendarMonthLength(year, month, preference)) return 0;
  const gregorian = preference === 'PERSIAN'
    ? toGregorian(year, month, 1)
    : { gy: year, gm: month, gd: 1 };
  const date = new Date(0);
  date.setFullYear(gregorian.gy, gregorian.gm - 1, gregorian.gd);
  date.setHours(12, 0, 0, 0);
  return (date.getDay() + 1) % 7;
}

export function formatCalendarNumber(value: number): string {
  return new Intl.NumberFormat('fa-IR', { useGrouping: false }).format(value);
}

export function formatCalendarDateParts(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
}

function toAsciiDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, digit => String('۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(digit) % 10));
}

function parseDateParts(value: string): [number, number, number] | null {
  const match = toAsciiDigits(value.trim()).match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function makeLocalDate(year: number, month: number, day: number, hour: number, minute: number, preferredOffset?: number): Date | null {
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(hour, minute, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) return null;
  if (preferredOffset !== undefined) {
    for (let offset = -120; offset <= 120; offset += 15) {
      const candidate = new Date(date.getTime() + offset * 60_000);
      if (
        candidate.getFullYear() === year &&
        candidate.getMonth() === month - 1 &&
        candidate.getDate() === day &&
        candidate.getHours() === hour &&
        candidate.getMinutes() === minute &&
        candidate.getTimezoneOffset() === preferredOffset
      ) return candidate;
    }
  }
  return date;
}

export function parseCalendarDateTime(
  dateText: string,
  timeText: string,
  preference: CalendarPreference,
  referenceValue?: string,
): string | null {
  const parts = parseDateParts(dateText);
  const time = toAsciiDigits(timeText.trim()).match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!parts || !time) return null;

  const [year, month, day] = parts;
  let gregorian = parts;
  if (preference === 'PERSIAN') {
    try {
      if (!isValidJalaaliDate(year, month, day)) return null;
      const converted = toGregorian(year, month, day);
      gregorian = [converted.gy, converted.gm, converted.gd];
    } catch {
      return null;
    }
  }

  const referenceDate = referenceValue ? new Date(referenceValue) : null;
  const preferredOffset = referenceDate && Number.isFinite(referenceDate.getTime()) ? referenceDate.getTimezoneOffset() : undefined;
  const localDate = makeLocalDate(gregorian[0], gregorian[1], gregorian[2], Number(time[1]), Number(time[2]), preferredOffset);
  return localDate?.toISOString() ?? null;
}

export function formatCalendarInput(value: string, preference: CalendarPreference): CalendarInputParts {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return { date: '', time: '' };
  const calendarDate = preference === 'PERSIAN'
    ? toJalaali(date)
    : { jy: date.getFullYear(), jm: date.getMonth() + 1, jd: date.getDate() };
  return {
    date: `${String(calendarDate.jy).padStart(4, '0')}/${String(calendarDate.jm).padStart(2, '0')}/${String(calendarDate.jd).padStart(2, '0')}`,
    time: `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
  };
}

export function formatDateTime(value: string, preference: CalendarPreference): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const timeZone = getLocalTimeZone();
  if (preference === 'PERSIAN') {
    const persian = toJalaali(date);
    const monthNames = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
    const number = new Intl.NumberFormat('fa-IR').format;
    const time = new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' }).format(date);
    return `${number(persian.jd)} ${monthNames[persian.jm - 1]} ${number(persian.jy)}، ${time} (${timeZone})`;
  }
  const formatted = new Intl.DateTimeFormat('fa-IR', {
    calendar: 'gregory',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
  return `${formatted} (${timeZone})`;
}

export function nextLocalDay(value: string): string | null {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  date.setDate(date.getDate() + 1);
  return date.toISOString();
}
