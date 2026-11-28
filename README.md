# Yan Family Calendar

A calm, shared calendar for a family of five. Big month view, a pop-up for adding events,
colour-coded family members, and two-way links to Google Calendar and Outlook.

Built with React 19, TypeScript, Vite, React Router, Supabase (login + storage), date-fns and
Lucide icons. It ships as an installable web app (PWA), so the same build runs in any browser,
installs to the home screen on iPhone and Android, and installs as a desktop app from Chrome or Edge.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173 — runs in demo mode with an example family
```

Demo mode keeps everything in the browser. To share the calendar across the family's devices,
connect Supabase (below).

| Command | What it does |
| --- | --- |
| `npm run dev` | Local development server |
| `npm run build` | Production build of the installable web app into `dist/` |
| `npm run build:preview` | One self-contained HTML file with demo data, into `dist-preview/` |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |

## Folder structure

```
src/
  App.tsx                 routes and providers
  config.ts               reads .env values, decides demo vs Supabase mode
  types.ts                FamilyMember, CalendarEvent, …
  components/
    calendar/             MonthView, EventModal (the add/edit pop-up), DayPanel, EventRow, EventChip
    layout/               AppShell, Sidebar (desktop), BottomNav (phone), Logo
    ui/                   Button, IconButton, Modal, Avatar
  constants/              event categories with icons, member colours
  context/                Auth, Calendar data, Event editor, Theme, Toasts
  lib/                    supabase client, date helpers, safe storage, demo data
  pages/                  Calendar, Agenda, Family, Settings, Login
  services/
    repository/           storage layer: localRepository (demo) and supabaseRepository
    sync/                 google.ts and outlook.ts calendar providers
  styles/                 design tokens (light + dark) and component styles
supabase/migrations/      database tables, security policies and helper functions
docs/SYNC_SETUP.md        how to create the Google and Microsoft sign-in apps
```

## Connecting Supabase

1. Create a Supabase project (the free tier is enough for one family).
2. Run `supabase/migrations/20261119000000_init.sql` (SQL editor, or `supabase db push`).
3. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. In Supabase → Authentication → URL Configuration, add your site URL (and `http://localhost:5173`).
5. Optional: enable the Google and Azure (Microsoft) providers under Authentication → Providers
   so people can sign in with those accounts.

The first person to sign in gets a new family. Add the other four on the Family page; give
anyone who should log in their email address, and they join the same family the first time
they sign in with that email. Children can be members without a login.

## Google and Outlook sync

See [docs/SYNC_SETUP.md](docs/SYNC_SETUP.md). Once the client ids are in `.env.local`,
each person connects their own calendar under Settings → Calendar sync. "Sync now" pulls the
past month and the next six months; new events can also be sent to Google or Outlook from the pop-up.

## Deploying

Any static host works. On Vercel: import the repo, framework preset "Vite", add the
`VITE_*` variables, deploy. Add the deployed URL to Supabase, Google and Microsoft redirect lists.
