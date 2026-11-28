export type MemberColor = 'rose' | 'sage' | 'sky' | 'lilac' | 'sand' | 'teal';
export type MemberRole = 'parent' | 'child' | 'other';

export interface FamilyMember {
  id: string;
  name: string;
  color: MemberColor;
  role: MemberRole;
  email?: string | null;
  /** Supabase auth user linked to this member, if they have a login. */
  userId?: string | null;
}

export type EventCategory =
  | 'general'
  | 'school'
  | 'work'
  | 'sport'
  | 'health'
  | 'social'
  | 'travel'
  | 'birthday'
  | 'meal';

export type EventSource = 'local' | 'google' | 'outlook';

export interface CalendarEvent {
  id: string;
  title: string;
  /** ISO 8601 date-time. For all-day events, midnight local time of the first day. */
  start: string;
  /** ISO 8601 date-time. For all-day events, midnight local time of the last day. */
  end: string;
  allDay: boolean;
  memberIds: string[];
  category: EventCategory;
  location?: string;
  notes?: string;
  source: EventSource;
  /** Id of the matching event in Google or Outlook, when synced. */
  externalId?: string | null;
}

export type NewEvent = Omit<CalendarEvent, 'id' | 'source' | 'externalId'> & {
  /** Also create the event in a connected external calendar. */
  pushTo?: Exclude<EventSource, 'local'> | null;
};

export interface AppUser {
  id: string;
  email: string | null;
  name: string;
  isDemo: boolean;
}
