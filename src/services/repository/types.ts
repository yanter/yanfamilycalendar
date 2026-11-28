import type { CalendarEvent, FamilyMember } from '../../types';

/**
 * Storage contract for the app. Two implementations:
 *  - localRepository: browser storage, used in demo mode and the in-chat preview
 *  - supabaseRepository: Postgres via Supabase, shared across the family's devices
 */
export interface Repository {
  listMembers(): Promise<FamilyMember[]>;
  saveMember(member: FamilyMember): Promise<FamilyMember>;
  deleteMember(id: string): Promise<void>;

  listEvents(range: { from: Date; to: Date }): Promise<CalendarEvent[]>;
  saveEvent(event: CalendarEvent): Promise<CalendarEvent>;
  deleteEvent(id: string): Promise<void>;
  /** Insert or update events pulled from Google or Outlook, keyed by source + externalId. */
  upsertExternal(events: CalendarEvent[]): Promise<void>;
}
