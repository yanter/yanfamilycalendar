import {
  addDays,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  format,
  isSameDay,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { enAU } from 'date-fns/locale';
import { config } from '../config';
import type { CalendarEvent } from '../types';

export const locale = enAU;
const weekOpts = { weekStartsOn: config.weekStartsOn };

/** Always 6 rows so the month grid never jumps in height. */
export function monthGrid(month: Date): Date[] {
  const start = startOfWeek(startOfMonth(month), weekOpts);
  return eachDayOfInterval({ start, end: addDays(start, 41) });
}

export function weekdayLabels(): string[] {
  const start = startOfWeek(new Date(), weekOpts);
  return Array.from({ length: 7 }, (_, i) => format(addDays(start, i), 'EEE', { locale }));
}

export function monthRange(month: Date) {
  const days = monthGrid(month);
  return { from: startOfDay(days[0]), to: endOfDay(days[days.length - 1]) };
}

export function eventOccursOn(event: CalendarEvent, day: Date): boolean {
  const s = parseISO(event.start);
  const e = parseISO(event.end);
  if (isSameDay(s, day)) return true;
  return isWithinInterval(day, { start: startOfDay(s), end: endOfDay(e) });
}

export function sortEvents(a: CalendarEvent, b: CalendarEvent) {
  if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
  return a.start.localeCompare(b.start);
}

export function timeLabel(event: CalendarEvent): string {
  if (event.allDay) return 'All day';
  const s = parseISO(event.start);
  const e = parseISO(event.end);
  const fmt = (d: Date) => format(d, d.getMinutes() ? 'h:mm' : 'h', { locale }) + format(d, 'aaa', { locale });
  return isSameDay(s, e) ? `${fmt(s)} – ${fmt(e)}` : `${fmt(s)} – ${format(e, 'd MMM', { locale })}`;
}

export function shortTime(event: CalendarEvent): string {
  if (event.allDay) return '';
  const s = parseISO(event.start);
  return format(s, s.getMinutes() ? 'h:mm' : 'h', { locale }) + format(s, 'aaa', { locale }).replace('m', '');
}

export const toDateInput = (d: Date) => format(d, 'yyyy-MM-dd');
export const toTimeInput = (d: Date) => format(d, 'HH:mm');
export const fromInputs = (date: string, time: string) => new Date(`${date}T${time || '00:00'}`);
export { endOfMonth };
