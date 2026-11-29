import React, { useState } from 'react';
import { Pressable, Text, TextInput, View, StyleSheet } from 'react-native';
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

export function CalendarDateTimeInput({ label, value, preference, onChange }: {
  label: string;
  value: string;
  preference: CalendarPreference;
  onChange: (value: string) => void;
}) {
  const initial = formatCalendarInput(value, preference);
  const initialDate = initial.date.split(/[/-]/).map(Number);
  const today = getCalendarDateParts(new Date(), preference);
  const [date, setDate] = useState(initial.date);
  const [timeParts, setTimeParts] = useState(initial.time.split(':'));
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [viewYear, setViewYear] = useState(initialDate.length === 3 ? initialDate[0] : today.year);
  const [viewMonth, setViewMonth] = useState(initialDate.length === 3 ? initialDate[1] : today.month);
  const monthLength = getCalendarMonthLength(viewYear, viewMonth, preference);
  const leadingDays = getCalendarMonthStartOffset(viewYear, viewMonth, preference);
  const cells = Array.from({ length: leadingDays + monthLength }, (_, index) => index < leadingDays ? null : index - leadingDays + 1);
  const selectedDate = date ? date.split(/[/-]/).map(Number) : [];
  const hour = timeParts[0] ?? '';
  const minute = timeParts[1] ?? '';

  function update(nextDate: string, nextHour: string, nextMinute: string) {
    setDate(nextDate);
    setTimeParts([nextHour, nextMinute]);
    const time = nextHour && nextMinute ? `${nextHour}:${nextMinute}` : '';
    onChange(parseCalendarDateTime(nextDate, time, preference, value || undefined) ?? '');
  }

  function changeMonth(amount: number) {
    let year = viewYear;
    let month = viewMonth + amount;
    if (month < 1) {
      year--;
      month = 12;
    } else if (month > 12) {
      year++;
      month = 1;
    }
    setViewYear(year);
    setViewMonth(month);
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label} · {preference === 'PERSIAN' ? 'تقویم شمسی جلالی' : 'تقویم میلادی'}</Text>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label} - تاریخ`}
          accessibilityState={{ expanded: calendarVisible }}
          style={[styles.input, styles.date]}
          onPress={() => setCalendarVisible(current => !current)}
        >
          <Text style={date ? styles.value : styles.placeholder}>{date ? date.replace(/\d/g, digit => formatCalendarNumber(Number(digit))) : 'انتخاب تاریخ'}</Text>
          <Text style={styles.calendarIcon}>▦</Text>
        </Pressable>
        <View style={styles.timeRow}>
          <View style={styles.timeField}>
            <Text style={styles.timeLabel}>ساعت</Text>
            <TextInput
              accessibilityLabel={`${label} - ساعت`}
              style={[styles.input, styles.time]}
              value={hour}
              onChangeText={next => update(date, next.replace(/[^0-9۰-۹٠-٩]/g, '').slice(0, 2), minute)}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="۰۰"
              textAlign="center"
            />
          </View>
          <Text style={styles.separator}>:</Text>
          <View style={styles.timeField}>
            <Text style={styles.timeLabel}>دقیقه</Text>
            <TextInput
              accessibilityLabel={`${label} - دقیقه`}
              style={[styles.input, styles.time]}
              value={minute}
              onChangeText={next => update(date, hour, next.replace(/[^0-9۰-۹٠-٩]/g, '').slice(0, 2))}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="۰۰"
              textAlign="center"
            />
          </View>
        </View>
      </View>
      {calendarVisible && <View style={styles.calendar}>
        <View style={styles.calendarHeading}>
          <Pressable accessibilityRole="button" accessibilityLabel="ماه قبل" onPress={() => changeMonth(-1)}><Text style={styles.monthArrow}>›</Text></Pressable>
          <Text style={styles.monthTitle}>{getCalendarMonthName(viewYear, viewMonth, preference)} {formatCalendarNumber(viewYear)}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="ماه بعد" onPress={() => changeMonth(1)}><Text style={styles.monthArrow}>‹</Text></Pressable>
        </View>
        <View style={styles.weekRow}>
          {PERSIAN_WEEKDAYS.map(day => <Text style={styles.weekday} key={day}>{day}</Text>)}
        </View>
        <View style={styles.daysGrid}>
          {cells.map((day, index) => day === null
            ? <View style={styles.emptyDay} key={`empty-${index}`} />
            : <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${formatCalendarNumber(day)} ${getCalendarMonthName(viewYear, viewMonth, preference)} ${formatCalendarNumber(viewYear)}`}
                accessibilityState={{ selected: selectedDate[0] === viewYear && selectedDate[1] === viewMonth && selectedDate[2] === day }}
                style={[styles.day, selectedDate[0] === viewYear && selectedDate[1] === viewMonth && selectedDate[2] === day && styles.selectedDay]}
                key={day}
                onPress={() => {
                  update(formatCalendarDateParts(viewYear, viewMonth, day), hour, minute);
                  setCalendarVisible(false);
                }}
              >
                <Text style={selectedDate[0] === viewYear && selectedDate[1] === viewMonth && selectedDate[2] === day ? styles.selectedDayText : styles.dayText}>{formatCalendarNumber(day)}</Text>
              </Pressable>)}
        </View>
      </View>}
      <Text style={styles.hint}>ساعت محلی دستگاه ({getLocalTimeZone()}) · تاریخ با تقویم انتخاب‌شده ذخیره می‌شود</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 10 },
  label: { color: '#52677b', fontSize: 12, marginBottom: 6, textAlign: 'right' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  input: { borderWidth: 1, borderColor: '#dfe8ef', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 11, fontSize: 14, color: '#243e55', backgroundColor: '#fff' },
  date: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  value: { color: '#243e55', fontSize: 13 },
  placeholder: { color: '#8797a9', fontSize: 12 },
  calendarIcon: { color: '#315e7b', fontSize: 18 },
  timeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 5 },
  timeField: { alignItems: 'center' },
  timeLabel: { color: '#52677b', fontSize: 10, marginBottom: 4 },
  time: { width: 48, paddingHorizontal: 4, paddingVertical: 10, fontSize: 13 },
  separator: { color: '#52677b', marginBottom: 12 },
  calendar: { marginTop: 8, padding: 10, borderWidth: 1, borderColor: '#dfe8ef', borderRadius: 12, backgroundColor: '#fff' },
  calendarHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  monthTitle: { color: '#244760', fontSize: 13, fontWeight: '700' },
  monthArrow: { color: '#31536e', fontSize: 22, paddingHorizontal: 10 },
  weekRow: { flexDirection: 'row' },
  weekday: { width: '14.285%', textAlign: 'center', color: '#77899b', fontSize: 9, paddingVertical: 6 },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  day: { width: '14.285%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  dayText: { color: '#344f65', fontSize: 12 },
  selectedDay: { backgroundColor: '#244f6b' },
  selectedDayText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  emptyDay: { width: '14.285%', aspectRatio: 1 },
  hint: { color: '#8797a9', fontSize: 10, marginTop: 4, textAlign: 'right' },
});
