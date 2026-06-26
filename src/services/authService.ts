/**
 * authService — Supabase Auth operations.
 *
 * Wraps supabase.auth.* calls so that components never import the
 * Supabase client directly for authentication concerns.
 *
 * Phase 4A.3 — additive only, no existing files modified.
 */

import { supabase } from '../lib/supabase';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  username?: string;
}

export interface LoginParams {
  email: string;
  password: string;
}

export interface AuthResult {
  success: boolean;
  error?: string;
  /** True when the project requires email confirmation before the account is active.
   *  In this case data.session is null and the user must click the verification
   *  link before they can sign in. Only populated by signUp(). */
  requiresEmailConfirmation?: boolean;
}

// ─── signUp ───────────────────────────────────────────────────────────────────

/**
 * Register a new user with Supabase Auth.
 *
 * Supabase will fire the `trigger_create_user_profile` database trigger
 * (migration 002) which auto-inserts a row into `public.user_profiles`
 * with the full_name from raw_user_meta_data.
 *
 * If an email confirmation flow is enabled on the project, the user
 * will receive a verification email and the returned session will be
 * null until they confirm. The caller should handle that case.
 */
export async function signUp(params: SignUpParams): Promise<AuthResult> {
  const { data, error } = await supabase.auth.signUp({
    email: params.email,
    password: params.password,
    options: {
      data: {
        full_name: params.fullName,
        username:  params.username ?? '',
      },
    },
  });

  if (error) return { success: false, error: error.message };

  // session is null when the Supabase project requires email confirmation.
  // The account is created and the verification email is sent, but the user
  // cannot sign in until they click the link.
  const requiresEmailConfirmation = data.session === null;
  return { success: true, requiresEmailConfirmation };
}

// ─── login ────────────────────────────────────────────────────────────────────

/**
 * Sign in with email + password.
 *
 * On success, supabase-js persists the session to localStorage under the
 * key 'sb-session' (configured in src/lib/supabase.ts) and the client
 * auto-refreshes the token. The AuthContext listener picks up the change
 * via onAuthStateChange.
 */
export async function login(params: LoginParams): Promise<AuthResult> {
  const { error } = await supabase.auth.signInWithPassword({
    email:    params.email,
    password: params.password,
  });

  if (error) return { success: false, error: error.message };
  return { success: true };
}

// ─── logout ───────────────────────────────────────────────────────────────────

/**
 * Sign out the current user.
 *
 * Clears the Supabase session from localStorage ('sb-session').
 * Does NOT touch any of the legacy localStorage keys used by the existing
 * auth system (isLoggedIn, username, currentUserId, etc.) — those remain
 * the responsibility of the existing Login/Signup/App.tsx flow until
 * Phase 4B migrates them.
 */
export async function logout(): Promise<AuthResult> {
  const { error } = await supabase.auth.signOut();
  if (error) return { success: false, error: error.message };
  return { success: true };
}

// ─── forgotPassword ───────────────────────────────────────────────────────────

/**
 * Send a password reset email via Supabase Auth.
 *
 * The redirect URL is the current page origin so the user lands back on
 * the app after clicking the link. In production this should be
 * configured to a specific /reset-password route once that page exists.
 */
export async function forgotPassword(email: string): Promise<AuthResult> {
  const redirectTo = `${window.location.origin}/`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
  });

  if (error) return { success: false, error: error.message };
  return { success: true };
}

// ─── getSession (utility) ────────────────────────────────────────────────────

/**
 * Retrieve the current session without subscribing to changes.
 * Used during one-time initialisation in AuthContext.
 */
export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data.session;
}
