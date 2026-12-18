import { Cloud, CloudOff, LogOut, Monitor, Moon, RefreshCw, RotateCcw, ShieldCheck, Sun } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { config, isSupabaseConfigured } from '../config';
import { useAuth } from '../context/AuthContext';
import { useCalendar } from '../context/CalendarContext';
import { useTheme, type ThemeChoice } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { resetLocalData } from '../services/repository';
import { providers, type CalendarProvider } from '../services/sync';

const THEMES: { id: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { id: 'system', label: 'Automatic', icon: Monitor },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
];

export function SettingsPage() {
  const { user, signOut } = useAuth();
  const { reload } = useCalendar();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  return (
    <div className="page page--narrow">
      <header className="page__header">
        <p className="eyebrow">Preferences</p>
        <h1>Settings</h1>
      </header>

      <section className="settings-section">
        <h2>Calendar sync</h2>
        <p className="muted">Bring in events from the calendars your family already uses, and send new ones back.</p>
        <div className="settings-list">
          {Object.values(providers).map((p) => (
            <ProviderRow key={p.id} provider={p} />
          ))}
        </div>
      </section>

      <section className="settings-section">
        <h2>Appearance</h2>
        <div className="segmented segmented--icons">
          {THEMES.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" className={theme === id ? 'is-on' : ''} onClick={() => setTheme(id)}>
              <Icon size={16} aria-hidden />
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="settings-section">
        <h2>Account</h2>
        <div className="settings-list">
          <div className="settings-row">
            <ShieldCheck size={20} aria-hidden />
            <div className="settings-row__text">
              <strong>{user?.isDemo ? 'Demo mode' : user?.email}</strong>
              <small>
                {isSupabaseConfigured
                  ? 'Signed in. Your family calendar is stored securely in Supabase.'
                  : config.isPreview
                    ? 'This preview keeps everything in this browser. The full app stores it in Supabase.'
                    : 'Add your Supabase keys to .env.local to enable sign-in and shared storage.'}
              </small>
            </div>
          </div>
        </div>
        <div className="button-row">
          {!isSupabaseConfigured && (
            <Button
              icon={RotateCcw}
              onClick={async () => {
                resetLocalData();
                await reload();
                toast('Example family restored');
              }}
            >
              Reset example data
            </Button>
          )}
          <Button icon={LogOut} onClick={signOut}>
            Sign out
          </Button>
        </div>
      </section>
    </div>
  );
}

function ProviderRow({ provider }: { provider: CalendarProvider }) {
  const { syncFrom } = useCalendar();
  const toast = useToast();
  const [connected, setConnected] = useState(provider.isConnected());
  const [busy, setBusy] = useState(false);
  const ready = provider.isConfigured() && !config.isPreview;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Something went wrong.', 'error');
    } finally {
      setBusy(false);
      setConnected(provider.isConnected());
    }
  };

  const status = connected
    ? 'Connected'
    : config.isPreview
      ? 'Works in the installed app. The chat preview cannot open sign-in pop-ups.'
      : ready
        ? 'Not connected'
        : `Needs a ${provider.id === 'google' ? 'Google' : 'Microsoft'} client id. See docs/SYNC_SETUP.md.`;

  return (
    <div className="settings-row">
      <span className={`provider-mark provider-mark--${provider.id}`} aria-hidden>
        {connected ? <Cloud size={18} /> : <CloudOff size={18} />}
      </span>
      <div className="settings-row__text">
        <strong>{provider.label}</strong>
        <small>{status}</small>
      </div>
      <div className="settings-row__actions">
        {connected ? (
          <>
            <Button
              size="sm"
              icon={RefreshCw}
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const n = await syncFrom(provider.id);
                  const cals = provider.lastCalendars();
                  toast(`${n} events synced from ${cals.length} calendar${cals.length === 1 ? '' : 's'}: ${cals.join(', ')}`);
                })
              }
            >
              Sync now
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(provider.disconnect)}>
              Disconnect
            </Button>
          </>
        ) : (
          <Button size="sm" variant="primary" disabled={!ready || busy} onClick={() => run(provider.connect)}>
            Connect
          </Button>
        )}
      </div>
    </div>
  );
}
