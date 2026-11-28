import { config } from '../../config';
import { storage, uid } from '../../lib/storage';
import type { CalendarEvent } from '../../types';
import { SyncError, type CalendarProvider } from './types';

/**
 * Google Calendar via Google Identity Services (token model, browser only).
 * Needs VITE_GOOGLE_CLIENT_ID: see docs/SYNC_SETUP.md.
 */
const SCOPE = 'https://www.googleapis.com/auth/calendar.events';
const API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const KEY = 'hearth.google';

interface TokenClient {
  requestAccessToken(opts?: { prompt?: string }): void;
}
interface GoogleOAuth {
  initTokenClient(cfg: {
    client_id: string;
    scope: string;
    callback: (r: { access_token?: string; expires_in?: number; error?: string }) => void;
  }): TokenClient;
  revoke(token: string, cb: () => void): void;
}
declare global {
  interface Window {
    google?: { accounts: { oauth2: GoogleOAuth } };
  }
}

let token: { value: string; expires: number } | null = storage.get(KEY, null);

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
        token = { value: r.access_token, expires: Date.now() + (r.expires_in ?? 3600) * 1000 - 60_000 };
        storage.set(KEY, token);
        resolve(token.value);
      },
    });
    client.requestAccessToken({ prompt });
  });
}

async function accessToken() {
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

const fromGoogle = (g: GEvent): CalendarEvent => {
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
    notes: g.description,
    source: 'google',
    externalId: g.id,
  };
};

const ymd = (iso: string, addDays = 0) => {
  const d = new Date(iso);
  d.setDate(d.getDate() + addDays);
  return d.toLocaleDateString('en-CA');
};

export const googleProvider: CalendarProvider = {
  id: 'google',
  label: 'Google Calendar',
  isConfigured: () => Boolean(config.googleClientId),
  isConnected: () => Boolean(token),
  async connect() {
    await requestToken('consent');
  },
  async disconnect() {
    if (token && window.google) window.google.accounts.oauth2.revoke(token.value, () => {});
    token = null;
    storage.remove(KEY);
  },
  async pull({ from, to }) {
    const q = new URLSearchParams({
      timeMin: from.toISOString(),
      timeMax: to.toISOString(),
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults: '250',
    });
    const data = await api<{ items: GEvent[] }>(`${API}?${q}`);
    return data.items.map(fromGoogle);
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
