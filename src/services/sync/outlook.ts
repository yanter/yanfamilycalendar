import type { IPublicClientApplication } from '@azure/msal-browser';
import { config } from '../../config';
import { storage, uid } from '../../lib/storage';
import type { CalendarEvent } from '../../types';
import { SyncError, type CalendarProvider } from './types';

/**
 * Outlook / Microsoft 365 calendar via Microsoft Graph and MSAL (browser only).
 * Needs VITE_MICROSOFT_CLIENT_ID: see docs/SYNC_SETUP.md.
 */
const SCOPES = ['Calendars.ReadWrite'];
const GRAPH = 'https://graph.microsoft.com/v1.0/me';
const KEY = 'hearth.outlook';

let app: IPublicClientApplication | null = null;
async function msal() {
  if (!config.microsoftClientId) throw new SyncError('Add VITE_MICROSOFT_CLIENT_ID to connect Outlook.');
  if (app) return app;
  const { PublicClientApplication } = await import('@azure/msal-browser');
  app = new PublicClientApplication({
    auth: {
      clientId: config.microsoftClientId,
      authority: config.microsoftAuthority,
      redirectUri: window.location.origin,
    },
    cache: { cacheLocation: 'localStorage' },
  });
  await app.initialize();
  return app;
}

async function accessToken(): Promise<string> {
  const client = await msal();
  const account = client.getAllAccounts()[0];
  if (!account) throw new SyncError('Connect Outlook in Settings first.');
  try {
    return (await client.acquireTokenSilent({ scopes: SCOPES, account })).accessToken;
  } catch {
    return (await client.acquireTokenPopup({ scopes: SCOPES, account })).accessToken;
  }
}

async function graph<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${GRAPH}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      'Content-Type': 'application/json',
      Prefer: 'outlook.timezone="UTC"',
    },
  });
  if (!res.ok) throw new SyncError(`Outlook returned ${res.status}.`);
  return res.json() as Promise<T>;
}

interface GraphEvent {
  id: string;
  subject?: string;
  isAllDay: boolean;
  start: { dateTime: string };
  end: { dateTime: string };
  location?: { displayName?: string };
  bodyPreview?: string;
}

const utc = (s: string) => new Date(s.endsWith('Z') ? s : `${s}Z`);

const fromGraph = (g: GraphEvent): CalendarEvent => {
  const start = utc(g.start.dateTime);
  let end = utc(g.end.dateTime);
  if (g.isAllDay) end = new Date(end.getTime() - 86_400_000);
  return {
    id: uid(),
    title: g.subject || '(No title)',
    start: start.toISOString(),
    end: end.toISOString(),
    allDay: g.isAllDay,
    memberIds: [],
    category: 'general',
    location: g.location?.displayName || undefined,
    notes: g.bodyPreview || undefined,
    source: 'outlook',
    externalId: g.id,
  };
};

const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
const local = (iso: string, addDays = 0) => {
  const d = new Date(iso);
  d.setDate(d.getDate() + addDays);
  return d.toLocaleString('sv-SE').replace(' ', 'T');
};

export const outlookProvider: CalendarProvider = {
  id: 'outlook',
  label: 'Outlook',
  isConfigured: () => Boolean(config.microsoftClientId),
  isConnected: () => storage.get(KEY, false),
  canSyncQuietly: () => false,
  lastCalendars: () => ['Outlook calendar'],
  async connect() {
    const client = await msal();
    const res = await client.loginPopup({ scopes: SCOPES, prompt: 'select_account' });
    client.setActiveAccount(res.account);
    storage.set(KEY, true);
  },
  async disconnect() {
    const client = await msal();
    const account = client.getActiveAccount() ?? client.getAllAccounts()[0];
    if (account) await client.clearCache({ account });
    storage.remove(KEY);
  },
  async pull({ from, to }) {
    const q = new URLSearchParams({
      startDateTime: from.toISOString(),
      endDateTime: to.toISOString(),
      $top: '250',
      $select: 'id,subject,isAllDay,start,end,location,bodyPreview',
    });
    const data = await graph<{ value: GraphEvent[] }>(`/calendarView?${q}`);
    return data.value.map(fromGraph);
  },
  async push(e) {
    const created = await graph<GraphEvent>('/events', {
      method: 'POST',
      body: JSON.stringify({
        subject: e.title,
        body: { contentType: 'text', content: e.notes ?? '' },
        location: { displayName: e.location ?? '' },
        isAllDay: e.allDay,
        start: { dateTime: e.allDay ? local(e.start).slice(0, 10) + 'T00:00:00' : local(e.start), timeZone: tz },
        end: {
          dateTime: e.allDay ? local(e.end, 1).slice(0, 10) + 'T00:00:00' : local(e.end),
          timeZone: tz,
        },
      }),
    });
    return created.id;
  },
};
