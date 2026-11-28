import { addDays, setHours, setMinutes, startOfDay, startOfWeek } from 'date-fns';
import type { CalendarEvent, FamilyMember } from '../types';

/** The Yan family, used in demo mode until Supabase is connected. Edit on the Family page. */
export const demoMembers: FamilyMember[] = [
  { id: 'm1', name: 'Terry', color: 'rose', role: 'parent' },
  { id: 'm2', name: 'Ling', color: 'sky', role: 'parent' },
  { id: 'm3', name: 'Katie', color: 'lilac', role: 'child' },
  { id: 'm4', name: 'Emily', color: 'sage', role: 'child' },
  { id: 'm5', name: 'Ollie', color: 'sand', role: 'child' },
];

const at = (day: Date, h: number, m = 0) => setMinutes(setHours(day, h), m).toISOString();

/** Example events spread around today so the month view opens looking lived-in. */
export function demoEvents(today = new Date()): CalendarEvent[] {
  const week = startOfWeek(startOfDay(today), { weekStartsOn: 1 });
  const d = (offset: number) => addDays(week, offset);
  const ev = (
    id: string,
    title: string,
    day: Date,
    from: [number, number] | null,
    to: [number, number] | null,
    memberIds: string[],
    category: CalendarEvent['category'],
    extra: Partial<CalendarEvent> = {},
  ): CalendarEvent => ({
    id,
    title,
    start: from ? at(day, ...from) : startOfDay(day).toISOString(),
    end: to ? at(day, ...to) : startOfDay(extra.end ? new Date(extra.end) : day).toISOString(),
    allDay: !from,
    memberIds,
    category,
    source: 'local',
    ...extra,
  });

  return [
    ev('e1', 'Swim squad', d(0), [7, 0], [8, 0], ['m3'], 'sport', { location: 'Aquatic Centre' }),
    ev('e2', 'Parent–teacher night', d(1), [18, 30], [19, 30], ['m1', 'm2'], 'school', { location: 'Room 4B' }),
    ev('e3', 'Dentist', d(2), [15, 45], [16, 30], ['m4'], 'health', { location: 'Smile Dental' }),
    ev('e4', 'Family pizza night', d(4), [18, 0], [20, 0], ['m1', 'm2', 'm3', 'm4', 'm5'], 'meal'),
    ev('e5', "Birthday party", d(5), null, null, ['m1', 'm2', 'm3', 'm4', 'm5'], 'birthday'),
    ev('e6', 'Soccer finals', d(6), [9, 0], [11, 0], ['m4', 'm2'], 'sport', { location: 'Oval 2' }),
    ev('e7', 'Quarterly review', d(8), [10, 0], [11, 30], ['m2'], 'work', { source: 'outlook' }),
    ev('e8', 'Piano lesson', d(9), [16, 0], [16, 45], ['m3'], 'school'),
    ev('e9', 'Book club', d(10), [19, 30], [21, 0], ['m1'], 'social', { source: 'google' }),
    ev('e10', 'Weekend at the coast', d(12), null, null, ['m1', 'm2', 'm3', 'm4', 'm5'], 'travel', {
      end: d(13).toISOString(),
      location: 'Byron Bay',
    }),
    ev('e11', 'School excursion', d(-3), null, null, ['m5'], 'school', { location: 'Museum' }),
    ev('e12', 'Yoga', d(-5), [6, 30], [7, 30], ['m1'], 'health'),
    ev('e13', 'Grandma visits', d(15), [12, 0], [15, 0], ['m1', 'm2', 'm3', 'm4', 'm5'], 'social'),
    ev('e14', 'Swim squad', d(7), [7, 0], [8, 0], ['m3'], 'sport', { location: 'Aquatic Centre' }),
    ev('e15', 'Science fair', d(17), [9, 0], [12, 0], ['m4', 'm5'], 'school'),
    ev('e17', 'School pickup', startOfDay(today), [15, 0], [15, 30], ['m2', 'm4'], 'school'),
    ev('e18', 'Ballet', startOfDay(today), [16, 30], [17, 30], ['m5'], 'sport', { location: 'Studio One' }),
    ev('e19', 'Family dinner', startOfDay(today), [18, 30], [20, 0], ['m1', 'm2', 'm3', 'm4', 'm5'], 'meal'),
    ev('e16', 'Date night', d(19), [19, 0], [22, 0], ['m1', 'm2'], 'social'),
  ];
}
