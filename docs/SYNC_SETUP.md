# Setting up Google Calendar and Outlook sync

Both providers need a free "app registration" that only the calendar owner can create.
Each one gives you a client id to paste into `.env.local`. No client secrets are needed:
the app uses the browser sign-in flows (Google Identity Services and MSAL).

Replace `https://your-domain` below with where the app is hosted. Keep `http://localhost:5173`
for local development.

## Google Calendar

1. Go to https://console.cloud.google.com and create a project (for example "Yan Family Calendar").
2. APIs & Services → Library → enable **Google Calendar API**.
3. APIs & Services → OAuth consent screen: user type **External**, app name "Yan Family Calendar",
   your email as support and developer contact. Add the scopes
   `https://www.googleapis.com/auth/calendar.events` and
   `https://www.googleapis.com/auth/calendar.calendarlist.readonly` (the second lets sync see
   every calendar, such as shared family calendars).
4. While the app is in **Testing**, add each family member's Google address under **Test users**
   (up to 100 allowed). This avoids Google's app verification for a private family app.
5. APIs & Services → Credentials → Create credentials → **OAuth client ID** → Web application.
   - Authorised JavaScript origins: `http://localhost:5173`, `https://your-domain`
6. Copy the client id into `VITE_GOOGLE_CLIENT_ID`.

Note: in Testing mode Google asks people to reconnect about once a week. Publishing the app
removes that but needs Google's verification for the calendar scope.

## Outlook (Outlook.com, Hotmail and Microsoft 365)

1. Go to https://entra.microsoft.com → App registrations → **New registration**.
   - Name: Yan Family Calendar
   - Supported account types: **Accounts in any organizational directory and personal Microsoft accounts**
   - Redirect URI: platform **Single-page application (SPA)**, `http://localhost:5173`
2. In the new app → Authentication → add `https://your-domain` as another SPA redirect URI.
3. API permissions → Add → Microsoft Graph → Delegated → **Calendars.ReadWrite** (and keep `User.Read`).
4. Copy the **Application (client) ID** into `VITE_MICROSOFT_CLIENT_ID`.

## Signing in to the calendar itself with Google or Microsoft (optional)

This is separate from calendar sync. In Supabase → Authentication → Providers:
- Google: reuse the Google project above, create a second OAuth client of type Web application with
  redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`, and paste its id and secret.
- Azure: in the Entra app, add a **Web** redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`,
  create a client secret, and paste the id, secret and `https://login.microsoftonline.com/common` URL.

## How syncing works

- **Pull:** "Sync now" reads every calendar the person has ticked in Google Calendar's sidebar
  (Outlook: the main calendar) for the past month and next six months
  and stores those events in the family calendar, marked with a Google or Outlook badge.
  Running it again updates them instead of duplicating them.
- **Push:** when adding an event, choose "Also add to Google Calendar / Outlook" to create it there too.
- Sync runs in the browser while the app is open. Automatic background sync would need a
  Supabase Edge Function with stored refresh tokens; that is a sensible next step.
