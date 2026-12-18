import type { CalendarEvent } from '../../types';

export type Provider = 'google' | 'outlook';

export interface CalendarProvider {
  id: Provider;
  label: string;
  /** False when the OAuth client id is missing from .env.local. */
  isConfigured(): boolean;
  /** Opens the provider's sign-in pop-up and asks for calendar access. */
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
  /** True when a sync can run now without a sign-in pop-up (used for sync on open). */
  canSyncQuietly(): boolean;
  /** Names of the calendars read by the last pull. */
  lastCalendars(): string[];
  /** Events from the person's calendars in the range, mapped to app events. */
  pull(range: { from: Date; to: Date }): Promise<PulledEvent[]>;
  /** Creates the event in the external calendar and returns its external id. */
  push(event: CalendarEvent): Promise<string>;
}

/** An event from an external calendar, with the name of the calendar it came from. */
export type PulledEvent = CalendarEvent & { calendarName?: string };

export class SyncError extends Error {}
