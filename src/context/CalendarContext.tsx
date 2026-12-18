import { addMonths, subMonths } from 'date-fns';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { monthRange } from '../lib/dates';
import { uid } from '../lib/storage';
import { repository } from '../services/repository';
import { providers, type Provider } from '../services/sync';
import type { PulledEvent } from '../services/sync/types';
import type { CalendarEvent, FamilyMember, NewEvent } from '../types';
import { useAuth } from './AuthContext';

interface CalendarState {
  month: Date;
  setMonth(d: Date): void;
  nextMonth(): void;
  prevMonth(): void;
  members: FamilyMember[];
  events: CalendarEvent[];
  loading: boolean;
  /** Member ids hidden by the sidebar filter. */
  hidden: Set<string>;
  toggleMember(id: string): void;
  visibleEvents: CalendarEvent[];
  saveEvent(input: NewEvent, id?: string): Promise<CalendarEvent>;
  deleteEvent(id: string): Promise<void>;
  saveMember(m: FamilyMember): Promise<void>;
  deleteMember(id: string): Promise<void>;
  syncFrom(provider: Provider): Promise<number>;
  reload(): Promise<void>;
}

/**
 * A synced calendar named after a family member ("Katie", "Katie's school") belongs to that member,
 * so its events get their colour and respond to the sidebar filter.
 */
function tagByCalendar(events: PulledEvent[], members: FamilyMember[]): CalendarEvent[] {
  const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).map((w) => w.replace(/s$/, ''));
  return events.map(({ calendarName, ...e }) => {
    if (!calendarName || e.memberIds.length) return e;
    const name = words(calendarName);
    const match = members.filter((m) => {
      const first = m.name.toLowerCase().split(/\s+/)[0];
      return first && name.includes(first.replace(/s$/, ''));
    });
    return match.length === 1 ? { ...e, memberIds: [match[0].id] } : e;
  });
}

const CalendarContext = createContext<CalendarState | null>(null);

export function CalendarProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [month, setMonth] = useState(() => new Date());
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [hidden, setHidden] = useState<Set<string>>(new Set());

  const reload = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [m, e] = await Promise.all([repository.listMembers(), repository.listEvents(monthRange(month))]);
      setMembers(m);
      setEvents(e);
    } finally {
      setLoading(false);
    }
  }, [month, user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const syncFrom = useCallback(
    async (provider: Provider) => {
      const range = { from: subMonths(new Date(), 1), to: addMonths(new Date(), 6) };
      const [pulled, people] = await Promise.all([providers[provider].pull(range), repository.listMembers()]);
      await repository.upsertExternal(tagByCalendar(pulled, people));
      await reload();
      return pulled.length;
    },
    [reload],
  );

  // Pull from connected calendars when the app opens, so new Google events show up without "Sync now".
  const autoSynced = useRef(false);
  useEffect(() => {
    if (!user || autoSynced.current) return;
    autoSynced.current = true;
    for (const p of Object.values(providers)) {
      if (p.canSyncQuietly()) syncFrom(p.id).catch(() => {});
    }
  }, [user, syncFrom]);

  const visibleEvents = useMemo(
    () =>
      events.filter((e) => e.memberIds.length === 0 || e.memberIds.some((id) => !hidden.has(id))),
    [events, hidden],
  );

  const value: CalendarState = {
    month,
    setMonth,
    nextMonth: () => setMonth((m) => addMonths(m, 1)),
    prevMonth: () => setMonth((m) => subMonths(m, 1)),
    members,
    events,
    loading,
    hidden,
    toggleMember: (id) =>
      setHidden((h) => {
        const next = new Set(h);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    visibleEvents,
    async saveEvent({ pushTo, ...input }, id) {
      const existing = events.find((e) => e.id === id);
      let event: CalendarEvent = {
        ...input,
        id: id ?? uid(),
        source: existing?.source ?? 'local',
        externalId: existing?.externalId ?? null,
      };
      if (pushTo && !existing?.externalId) {
        const externalId = await providers[pushTo].push(event);
        event = { ...event, source: pushTo, externalId };
      }
      const saved = await repository.saveEvent(event);
      setEvents((list) => (list.some((e) => e.id === saved.id) ? list.map((e) => (e.id === saved.id ? saved : e)) : [...list, saved]));
      return saved;
    },
    async deleteEvent(id) {
      await repository.deleteEvent(id);
      setEvents((list) => list.filter((e) => e.id !== id));
    },
    async saveMember(m) {
      const saved = await repository.saveMember(m);
      setMembers((list) => (list.some((x) => x.id === saved.id) ? list.map((x) => (x.id === saved.id ? saved : x)) : [...list, saved]));
    },
    async deleteMember(id) {
      await repository.deleteMember(id);
      setMembers((list) => list.filter((m) => m.id !== id));
      setEvents((list) => list.map((e) => ({ ...e, memberIds: e.memberIds.filter((x) => x !== id) })));
    },
    syncFrom,
    reload,
  };

  return <CalendarContext.Provider value={value}>{children}</CalendarContext.Provider>;
}

export function useCalendar() {
  const ctx = useContext(CalendarContext);
  if (!ctx) throw new Error('useCalendar must be used inside CalendarProvider');
  return ctx;
}
