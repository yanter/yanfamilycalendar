/** Central place for environment-driven settings. See .env.example. */
const env = import.meta.env;

export const config = {
  supabaseUrl: env.VITE_SUPABASE_URL as string | undefined,
  supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY as string | undefined,
  googleClientId: env.VITE_GOOGLE_CLIENT_ID as string | undefined,
  microsoftClientId: env.VITE_MICROSOFT_CLIENT_ID as string | undefined,
  microsoftAuthority:
    (env.VITE_MICROSOFT_AUTHORITY as string | undefined) ?? 'https://login.microsoftonline.com/common',
  /** Set by `npm run build:preview`: runs fully offline with demo data. */
  isPreview: env.MODE === 'preview',
  /** 1 = Monday. Australian calendars start the week on Monday. */
  weekStartsOn: 1 as 0 | 1,
  appName: 'Yan Family Calendar',
  familyName: 'Yan Family',
};

export const isSupabaseConfigured = Boolean(config.supabaseUrl && config.supabaseAnonKey) && !config.isPreview;
