import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { isSupabaseConfigured } from '../config';
import { storage } from '../lib/storage';
import { supabase } from '../lib/supabase';
import { clearFamilyCache } from '../services/repository/supabaseRepository';
import type { AppUser } from '../types';

interface AuthState {
  user: AppUser | null;
  loading: boolean;
  /** Sends a one-time sign-in link by email. */
  signInWithEmail(email: string): Promise<void>;
  signInWithProvider(provider: 'google' | 'azure'): Promise<void>;
  continueAsDemo(): void;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);
const DEMO_KEY = 'hearth.demo-session';
const demoUser: AppUser = { id: 'demo', email: null, name: 'Terry', isDemo: true };

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(() =>
    !isSupabaseConfigured && storage.get(DEMO_KEY, true) ? demoUser : null,
  );
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) return;
    const toUser = (u: { id: string; email?: string; user_metadata?: Record<string, string> } | undefined) =>
      u
        ? {
            id: u.id,
            email: u.email ?? null,
            name: u.user_metadata?.full_name ?? u.email?.split('@')[0] ?? 'You',
            isDemo: false,
          }
        : null;
    supabase.auth.getSession().then(({ data }) => {
      setUser(toUser(data.session?.user));
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      clearFamilyCache();
      setUser(toUser(session?.user));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      async signInWithEmail(email) {
        if (!supabase) throw new Error('Sign-in needs Supabase. Use demo mode for now.');
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
      },
      async signInWithProvider(provider) {
        if (!supabase) throw new Error('Sign-in needs Supabase. Use demo mode for now.');
        const { error } = await supabase.auth.signInWithOAuth({
          provider,
          options: {
            redirectTo: window.location.origin,
            scopes: provider === 'azure' ? 'email offline_access' : undefined,
          },
        });
        if (error) throw error;
      },
      continueAsDemo() {
        storage.set(DEMO_KEY, true);
        setUser(demoUser);
      },
      async signOut() {
        if (supabase) await supabase.auth.signOut();
        storage.set(DEMO_KEY, false);
        setUser(null);
      },
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
