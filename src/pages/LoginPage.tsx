import { ArrowRight, Mail, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Logo } from '../components/layout/Logo';
import { Button } from '../components/ui/Button';
import { config, isSupabaseConfigured } from '../config';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { user, signInWithEmail, signInWithProvider, continueAsDemo } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await signInWithEmail(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the link.');
    }
  };

  return (
    <div className="login">
      <div className="login__card">
        <Logo size={48} />
        <h1>{config.appName}</h1>
        <p className="muted">One calm calendar for the whole family.</p>

        {sent ? (
          <p className="login__sent">
            <Mail size={18} aria-hidden /> Check {email} for your sign-in link.
          </p>
        ) : (
          <form onSubmit={submit} className="login__form">
            <label className="sr-only" htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!isSupabaseConfigured}
            />
            <Button type="submit" variant="primary" icon={ArrowRight} disabled={!isSupabaseConfigured}>
              Email me a sign-in link
            </Button>
          </form>
        )}

        <div className="login__divider">
          <span>or</span>
        </div>
        <div className="login__providers">
          <Button onClick={() => signInWithProvider('google').catch((e) => setError(e.message))} disabled={!isSupabaseConfigured}>
            <GoogleMark /> Continue with Google
          </Button>
          <Button onClick={() => signInWithProvider('azure').catch((e) => setError(e.message))} disabled={!isSupabaseConfigured}>
            <MicrosoftMark /> Continue with Microsoft
          </Button>
        </div>
        {error && <p className="form-error">{error}</p>}

        {!isSupabaseConfigured && (
          <>
            <p className="muted small">Sign-in turns on once Supabase is connected.</p>
            <Button variant="ghost" icon={Sparkles} onClick={continueAsDemo}>
              Explore with the example family
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

const GoogleMark = () => (
  <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);
const MicrosoftMark = () => (
  <svg width="16" height="16" viewBox="0 0 23 23" aria-hidden>
    <path fill="#f35325" d="M1 1h10v10H1z" />
    <path fill="#81bc06" d="M12 1h10v10H12z" />
    <path fill="#05a6f0" d="M1 12h10v10H1z" />
    <path fill="#ffba08" d="M12 12h10v10H12z" />
  </svg>
);
