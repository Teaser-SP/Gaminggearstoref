/**
 * AuthContext — Supabase session and user profile state.
 *
 * Provides:
 *   user     — supabase.auth.User | null
 *   profile  — UserProfile from public.user_profiles | null
 *   loading  — true until the initial session check resolves
 *   session  — raw Session object | null (for components that need the JWT)
 *
 * Initialisation:
 *   1. supabase.auth.getSession() is called once on mount.
 *   2. supabase.auth.onAuthStateChange() keeps state in sync for the
 *      lifetime of the application.
 *   3. On SIGNED_IN, last_login_at is updated in user_profiles.
 *
 * This context is ADDITIVE. It does not touch or read any of the existing
 * localStorage keys (isLoggedIn, isAdmin, username, currentUserId, etc.).
 * The existing App.tsx auth system continues to work independently.
 *
 * Phase 4A.3 — additive only, no existing files modified.
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type { User, Session } from '@supabase/supabase-js';

import { supabase } from '../lib/supabase';
import { getProfile, touchLastLogin, type UserProfile } from '../services/profileService';

// ─── Context shape ────────────────────────────────────────────────────────────

export interface AuthContextValue {
  /** Supabase Auth user object. null when signed out. */
  user: User | null;
  /** Row from public.user_profiles. null when signed out or profile not yet loaded. */
  profile: UserProfile | null;
  /** Raw Supabase session (contains access_token, refresh_token, expires_at). */
  session: Session | null;
  /** True until the initial getSession() call resolves. */
  loading: boolean;
  /**
   * Manually refresh the profile from the database.
   * Call this after a profile update so the context stays in sync.
   */
  refreshProfile: () => Promise<void>;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue>({
  user:           null,
  profile:        null,
  session:        null,
  loading:        true,
  refreshProfile: async () => {},
});

// ─── Provider ─────────────────────────────────────────────────────────────────

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user,    setUser]    = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  // Load profile for the given user ID
  const loadProfile = useCallback(async (userId: string) => {
    const prof = await getProfile(userId);
    setProfile(prof);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user?.id) await loadProfile(user.id);
  }, [user, loadProfile]);

  useEffect(() => {
    let mounted = true;

    // ── Step 1: check for an existing session on mount ────────────────────
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const sess = data.session;
      setSession(sess);
      setUser(sess?.user ?? null);
      if (sess?.user) {
        loadProfile(sess.user.id).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    // ── Step 2: subscribe to future auth state changes ───────────────────
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, sess) => {
        if (!mounted) return;

        setSession(sess);
        setUser(sess?.user ?? null);

        if (sess?.user) {
          // Load / refresh the profile whenever the user signs in or the
          // token is refreshed.
          loadProfile(sess.user.id);

          // Update last_login_at on a real sign-in event (not token refresh).
          if (event === 'SIGNED_IN') {
            touchLastLogin(sess.user.id);
          }
        } else {
          // Signed out — clear profile
          setProfile(null);
        }

        // Once we have a definitive auth event, loading is complete.
        setLoading(false);
      },
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  return (
    <AuthContext.Provider value={{ user, profile, session, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

// ─── Consumer hook ────────────────────────────────────────────────────────────

/**
 * useAuthContext() — access the Supabase auth state from any component
 * wrapped inside <AuthProvider>.
 *
 * Throws a clear error if called outside the provider so misconfigured
 * component trees fail fast during development.
 */
export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return ctx;
}

export default AuthContext;
