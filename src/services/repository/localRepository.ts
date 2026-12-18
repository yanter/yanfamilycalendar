import { demoEvents, demoMembers } from '../../lib/demoData';
import { storage } from '../../lib/storage';
import type { CalendarEvent, FamilyMember } from '../../types';
import type { Repository } from './types';

const KEYS = { members: 'yan.members', events: 'yan.events' };

let members: FamilyMember[] = storage.get(KEYS.members, demoMembers);
let events: CalendarEvent[] = storage.get(KEYS.events, demoEvents());

const persist = () => {
  storage.set(KEYS.members, members);
  storage.set(KEYS.events, events);
};

export const localRepository: Repository = {
  async listMembers() {
    return [...members];
  },
  async saveMember(member) {
    members = members.some((m) => m.id === member.id)
      ? members.map((m) => (m.id === member.id ? member : m))
      : [...members, member];
    persist();
    return member;
  },
  async deleteMember(id) {
    members = members.filter((m) => m.id !== id);
    events = events.map((e) => ({ ...e, memberIds: e.memberIds.filter((x) => x !== id) }));
    persist();
  },
  async listEvents({ from, to }) {
    const f = from.toISOString();
    const t = to.toISOString();
    return events.filter((e) => e.end >= f && e.start <= t);
  },
  async saveEvent(event) {
    events = events.some((e) => e.id === event.id)
      ? events.map((e) => (e.id === event.id ? event : e))
      : [...events, event];
    persist();
    return event;
  },
  async deleteEvent(id) {
    events = events.filter((e) => e.id !== id);
    persist();
  },
  async upsertExternal(incoming) {
    for (const ev of incoming) {
      const idx = events.findIndex((e) => e.source === ev.source && e.externalId === ev.externalId);
      if (idx >= 0) events[idx] = { ...ev, id: events[idx].id, memberIds: ev.memberIds.length ? ev.memberIds : events[idx].memberIds };
      else events.push(ev);
    }
    persist();
  },
};

/** Restore the example family and events. */
export function resetLocalData() {
  members = demoMembers;
  events = demoEvents();
  persist();
}
