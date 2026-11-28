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
  /** Events from the person's main calendar in the range, mapped to app events. */
  pull(range: { from: Date; to: Date }): Promise<CalendarEvent[]>;
  /** Creates the event in the external calendar and returns its external id. */
  push(event: CalendarEvent): Promise<string>;
}

export class SyncError extends Error {}
