import React from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import type { CalendarPreference } from '@psk/contracts';
import {
  formatCalendarDateParts,
  formatCalendarInput,
  formatCalendarNumber,
  getCalendarDateParts,
  getCalendarMonthLength,
  getCalendarMonthName,
  getCalendarMonthStartOffset,
  getLocalTimeZone,
  PERSIAN_WEEKDAYS,
  parseCalendarDateTime,
} from '@psk/contracts/calendar';

type Props = {
  label: string;
  value: string;
  preference: CalendarPreference;
  onChange: (value: string) => void;
};

function localizeDate(date: string): string {
  return date.replace(/\d/g, digit => formatCalendarNumber(Number(digit)));
}

function CalendarPicker({ label, date, preference, onChange }: {
  label: string;
  date: string;
  preference: CalendarPreference;
  onChange: (date: string) => void;
}) {
  const parsedDate = date ? date.split(/[/-]/).map(Number) : [];
  const today = getCalendarDateParts(new Date(), preference);
  const [year, setYear] = React.useState(parsedDate.length === 3 ? parsedDate[0] : today.year);
  const [month, setMonth] = React.useState(parsedDate.length === 3 ? parsedDate[1] : today.month);
  const [open, setOpen] = React.useState(false);
  const monthLength = getCalendarMonthLength(year, month, preference);
  const leadingDays = getCalendarMonthStartOffset(year, month, preference);
  const cells = Array.from({ length: leadingDays + monthLength }, (_, index) => index < leadingDays ? null : index - leadingDays + 1);
  const selected = date ? date.split(/[/-]/).map(Number) : [];

  function shiftMonth(amount: number) {
    let nextYear = year;
    let nextMonth = month + amount;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear--;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear++;
    }
    setYear(nextYear);
    setMonth(nextMonth);
  }

  return (
    <div className="calendar-picker">
      <button
        type="button"
        className="calendar-trigger"
        aria-label={`${label} - تاریخ`}
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
      >
        <CalendarDays size={16} />
        <span>{date ? localizeDate(date) : 'انتخاب تاریخ'}</span>
      </button>
      {open && <div className="calendar-popover" role="dialog" aria-label={`تقویم ${label}`}>
        <div className="calendar-heading">
          <button type="button" aria-label="ماه قبل" onClick={() => shiftMonth(-1)}><ChevronRight size={17} /></button>
          <strong>{getCalendarMonthName(year, month, preference)} {formatCalendarNumber(year)}</strong>
          <button type="button" aria-label="ماه بعد" onClick={() => shiftMonth(1)}><ChevronLeft size={17} /></button>
        </div>
        <div className="calendar-grid calendar-weekdays" aria-hidden="true">
          {PERSIAN_WEEKDAYS.map(day => <span key={day}>{day}</span>)}
        </div>
        <div className="calendar-grid calendar-days">
          {cells.map((day, index) => day === null
            ? <span className="calendar-empty" key={`empty-${index}`} />
            : <button
                type="button"
                key={day}
                aria-label={`${formatCalendarNumber(day)} ${getCalendarMonthName(year, month, preference)} ${formatCalendarNumber(year)}`}
                aria-pressed={selected[0] === year && selected[1] === month && selected[2] === day}
                onClick={() => {
                  onChange(formatCalendarDateParts(year, month, day));
                  setOpen(false);
                }}
              >
                {formatCalendarNumber(day)}
              </button>)}
        </div>
      </div>}
    </div>
  );
}

function CalendarDateTimeInput({ label, value, preference, onChange }: Props) {
  const initial = formatCalendarInput(value, preference);
  const [date, setDate] = React.useState(initial.date);
  const initialTime = initial.time.split(':');
  const [hour, setHour] = React.useState(initialTime[0] ?? '');
  const [minute, setMinute] = React.useState(initialTime[1] ?? '');

  React.useEffect(() => {
    const next = formatCalendarInput(value, preference);
    setDate(next.date);
    const nextTime = next.time.split(':');
    setHour(nextTime[0] ?? '');
    setMinute(nextTime[1] ?? '');
  }, [value, preference]);

  function update(nextDate: string, nextHour: string, nextMinute: string) {
    setDate(nextDate);
    setHour(nextHour);
    setMinute(nextMinute);
    const time = nextHour && nextMinute ? `${nextHour}:${nextMinute}` : '';
    onChange(parseCalendarDateTime(nextDate, time, preference, value || undefined) ?? '');
  }

  return (
    <div className="calendar-field">
      <span className="calendar-field-label">{label}</span>
      <div className="calendar-input">
        <CalendarPicker
          key={`${preference}-${date || 'current'}`}
          label={label}
          date={date}
          preference={preference}
          onChange={nextDate => update(nextDate, hour, minute)}
        />
        <div className="calendar-time">
          <label>
            <span>ساعت</span>
            <select
              aria-label={`${label} - ساعت`}
              value={hour}
              onChange={event => update(date, event.target.value, minute)}
              required
            >
              <option value="">--</option>
              {Array.from({ length: 24 }, (_, item) => {
                const value = String(item).padStart(2, '0');
                return <option key={value} value={value}>{formatCalendarNumber(item).padStart(2, '۰')}</option>;
              })}
            </select>
          </label>
          <span className="calendar-time-separator">:</span>
          <label>
            <span>دقیقه</span>
            <select
              aria-label={`${label} - دقیقه`}
              value={minute}
              onChange={event => update(date, hour, event.target.value)}
              required
            >
              <option value="">--</option>
              {Array.from({ length: 60 }, (_, item) => {
                const value = String(item).padStart(2, '0');
                return <option key={value} value={value}>{formatCalendarNumber(item).padStart(2, '۰')}</option>;
              })}
            </select>
          </label>
        </div>
      </div>
      <small>{preference === 'PERSIAN' ? 'تقویم شمسی جلالی' : 'تقویم میلادی'} · ساعت محلی دستگاه ({getLocalTimeZone()})</small>
    </div>
  );
}

export function CalendarDateInput({ label, value, preference, onChange }: Props) {
  const initial = formatCalendarInput(value, preference);
  const [date, setDate] = React.useState(initial.date);

  function update(nextDate: string) {
    setDate(nextDate);
    onChange(parseCalendarDateTime(nextDate, '00:00', preference, value || undefined) ?? '');
  }

  return (
    <div className="calendar-field">
      <span className="calendar-field-label">{label}</span>
      <CalendarPicker label={label} date={date} preference={preference} onChange={update} />
      <small>{preference === 'PERSIAN' ? 'تقویم شمسی جلالی' : 'تقویم میلادی'}</small>
    </div>
  );
}

export default CalendarDateTimeInput;
