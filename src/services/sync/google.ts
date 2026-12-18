import { config } from '../../config';
import { storage, uid } from '../../lib/storage';
import { SyncError, type CalendarProvider, type PulledEvent } from './types';

/**
 * Google Calendar via Google Identity Services (token model, browser only).
 * Needs VITE_GOOGLE_CLIENT_ID: see docs/SYNC_SETUP.md.
 */
const EVENTS_SCOPE = 'https://www.googleapis.com/auth/calendar.events';
// Lets sync see every calendar the person shows in Google (Family, shared ones, etc.).
const LIST_SCOPE = 'https://www.googleapis.com/auth/calendar.calendarlist.readonly';
const SCOPE = `${EVENTS_SCOPE} ${LIST_SCOPE}`;
const BASE = 'https://www.googleapis.com/calendar/v3';
const API = `${BASE}/calendars/primary/events`;
const KEY = 'hearth.google';

interface TokenClient {
  requestAccessToken(opts?: { prompt?: string }): void;
}
interface GoogleOAuth {
  initTokenClient(cfg: {
    client_id: string;
    scope: string;
    callback: (r: { access_token?: string; expires_in?: number; scope?: string; error?: string }) => void;
  }): TokenClient;
  revoke(token: string, cb: () => void): void;
}
declare global {
  interface Window {
    google?: { accounts: { oauth2: GoogleOAuth } };
  }
}

let token: { value: string; expires: number; scope?: string } | null = storage.get(KEY, null);

function loadGis(): Promise<GoogleOAuth> {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google.accounts.oauth2);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve(window.google!.accounts.oauth2);
    s.onerror = () => reject(new SyncError('Could not reach Google. Check your connection.'));
    document.head.appendChild(s);
  });
}

async function requestToken(prompt: '' | 'consent'): Promise<string> {
  if (!config.googleClientId) throw new SyncError('Add VITE_GOOGLE_CLIENT_ID to connect Google Calendar.');
  const oauth = await loadGis();
  return new Promise((resolve, reject) => {
    const client = oauth.initTokenClient({
      client_id: config.googleClientId!,
      scope: SCOPE,
      callback: (r) => {
        if (r.error || !r.access_token) return reject(new SyncError(r.error ?? 'Google sign-in was cancelled.'));
        token = {
          value: r.access_token,
          expires: Date.now() + (r.expires_in ?? 3600) * 1000 - 60_000,
          scope: r.scope,
        };
        storage.set(KEY, token);
        resolve(token.value);
      },
    });
    client.requestAccessToken({ prompt });
  });
}

async function accessToken() {
  // People who connected before all calendars were synced must grant the extra scope once.
  if (token && !token.scope?.includes(LIST_SCOPE)) return requestToken('consent');
  if (token && token.expires > Date.now()) return token.value;
  return requestToken('');
}

async function api<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new SyncError(`Google Calendar returned ${res.status}.`);
  return res.json() as Promise<T>;
}

interface GEvent {
  id: string;
  summary?: string;
  location?: string;
  description?: string;
  start: { date?: string; dateTime?: string };
  end: { date?: string; dateTime?: string };
}

interface GCalendar {
  id: string;
  summary?: string;
  summaryOverride?: string;
  primary?: boolean;
  selected?: boolean;
  hidden?: boolean;
  deleted?: boolean;
}

/**
 * Every calendar in the person's Google calendar list, ticked in the sidebar or not.
 * Only deleted ones are skipped: an unticked family member's calendar should still sync.
 */
async function visibleCalendars(): Promise<GCalendar[]> {
  const out: GCalendar[] = [];
  let pageToken: string | undefined;
  do {
    const q = new URLSearchParams({ minAccessRole: 'reader', maxResults: '250' });
    if (pageToken) q.set('pageToken', pageToken);
    const data = await api<{ items?: GCalendar[]; nextPageToken?: string }>(`${BASE}/users/me/calendarList?${q}`);
    out.push(...(data.items ?? []));
    pageToken = data.nextPageToken;
  } while (pageToken);
  return out.filter((c) => c.primary || !c.deleted);
}

const fromGoogle = (g: GEvent, cal?: GCalendar): PulledEvent => {
  const allDay = Boolean(g.start.date);
  // Google all-day end dates are exclusive; store the last day instead.
  const end = allDay ? new Date(new Date(`${g.end.date}T00:00`).getTime() - 86_400_000) : new Date(g.end.dateTime!);
  return {
    id: uid(),
    title: g.summary ?? '(No title)',
    start: allDay ? new Date(`${g.start.date}T00:00`).toISOString() : new Date(g.start.dateTime!).toISOString(),
    end: end.toISOString(),
    allDay,
    memberIds: [],
    category: 'general',
    location: g.location,
    notes:
      cal && !cal.primary
        ? [`From the "${cal.summaryOverride ?? cal.summary ?? 'shared'}" calendar`, g.description].filter(Boolean).join('\n\n')
        : g.description,
    source: 'google',
    calendarName: cal?.summaryOverride ?? cal?.summary,
    // Primary-calendar ids stay unprefixed so events synced before keep updating in place.
    externalId: !cal || cal.primary ? g.id : `${cal.id}|${g.id}`,
  };
};

const ymd = (iso: string, addDays = 0) => {
  const d = new Date(iso);
  d.setDate(d.getDate() + addDays);
  return d.toLocaleDateString('en-CA');
};

let lastCalendars: string[] = [];

export const googleProvider: CalendarProvider = {
  id: 'google',
  label: 'Google Calendar',
  isConfigured: () => Boolean(config.googleClientId),
  isConnected: () => Boolean(token),
  canSyncQuietly: () => Boolean(token && token.scope?.includes(LIST_SCOPE) && token.expires > Date.now()),
  lastCalendars: () => lastCalendars,
  async connect() {
    await requestToken('consent');
  },
  async disconnect() {
    if (token && window.google) window.google.accounts.oauth2.revoke(token.value, () => {});
    token = null;
    storage.remove(KEY);
  },
  async pull({ from, to }) {
    const events: PulledEvent[] = [];
    const calendars = await visibleCalendars();
    lastCalendars = calendars.map((c) => c.summaryOverride ?? c.summary ?? c.id);
    for (const cal of calendars) {
      let pageToken: string | undefined;
      do {
        const q = new URLSearchParams({
          timeMin: from.toISOString(),
          timeMax: to.toISOString(),
          singleEvents: 'true',
          orderBy: 'startTime',
          maxResults: '250',
        });
        if (pageToken) q.set('pageToken', pageToken);
        const data = await api<{ items?: GEvent[]; nextPageToken?: string }>(
          `${BASE}/calendars/${encodeURIComponent(cal.id)}/events?${q}`,
        );
        events.push(...(data.items ?? []).filter((g) => g.start).map((g) => fromGoogle(g, cal)));
        pageToken = data.nextPageToken;
      } while (pageToken);
    }
    return events;
  },
  async push(e) {
    const body = e.allDay
      ? { start: { date: ymd(e.start) }, end: { date: ymd(e.end, 1) } }
      : { start: { dateTime: e.start }, end: { dateTime: e.end } };
    const created = await api<GEvent>(API, {
      method: 'POST',
      body: JSON.stringify({ summary: e.title, location: e.location, description: e.notes, ...body }),
    });
    return created.id;
  },
};
