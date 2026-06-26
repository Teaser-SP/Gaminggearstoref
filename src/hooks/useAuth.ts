/**
 * useAuth — public-facing hook for Supabase auth operations.
 *
 * Combines AuthContext state with authService actions into a single
 * ergonomic API. Components import only this hook and never interact
 * directly with supabase.auth.* or authService.
 *
 * Usage:
 *   const { user, profile, loading, signUp, login, logout } = useAuth();
 *
 * The hook re-exports everything from AuthContext so callers have a
 * single import for both state and actions.
 *
 * Phase 4A.3 — additive only, no existing files modified.
 */

import { useAuthContext } from '../contexts/AuthContext';
import {
  signUp   as _signUp,
  login    as _login,
  logout   as _logout,
  forgotPassword as _forgotPassword,
  type SignUpParams,
  type LoginParams,
  type AuthResult,
} from '../services/authService';

export type { SignUpParams, LoginParams, AuthResult };

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth() {
  const { user, profile, session, loading, refreshProfile } = useAuthContext();

  return {
    // ── State ──────────────────────────────────────────────────────────────
    /** Supabase Auth user. null when signed out. */
    user,
    /** Row from public.user_profiles. null when signed out. */
    profile,
    /** Raw session object — useful when you need the access_token JWT. */
    session,
    /** True until the initial session check has resolved. */
    loading,
    /** Derived convenience flag — true when there is a live session. */
    isAuthenticated: !!user,

    // ── Profile ────────────────────────────────────────────────────────────
    /** Force a fresh fetch of the profile row from the database. */
    refreshProfile,

    // ── Auth actions ───────────────────────────────────────────────────────
    /**
     * Register a new account with Supabase Auth.
     * The database trigger (migration 002) auto-creates the user_profiles row.
     */
    signUp: (params: SignUpParams): Promise<AuthResult> => _signUp(params),

    /**
     * Sign in with email + password.
     * On success, AuthContext updates automatically via onAuthStateChange.
     */
    login: (params: LoginParams): Promise<AuthResult> => _login(params),

    /**
     * Sign out the current user.
     * Clears the 'sb-session' localStorage key managed by supabase-js.
     * Legacy localStorage keys (isLoggedIn, username, etc.) are NOT
     * affected — they remain under the control of the existing auth system.
     */
    logout: (): Promise<AuthResult> => _logout(),

    /**
     * Send a password reset email.
     * Supabase emails a magic link; the user clicks it and lands back on
     * the app, where the SIGNED_IN event updates AuthContext automatically.
     */
    forgotPassword: (email: string): Promise<AuthResult> => _forgotPassword(email),
  };
}
