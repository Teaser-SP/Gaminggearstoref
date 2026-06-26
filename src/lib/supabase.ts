/**
 * Supabase Client — single source of truth for the frontend.
 *
 * Import `supabase` from this file anywhere in src/ that needs
 * Supabase access. Do not construct additional clients or inline
 * credentials elsewhere.
 *
 * Credentials are read from utils/supabase/info.tsx which is the
 * canonical credential store for this project.
 *
 * Current usage pattern in the rest of the codebase is raw fetch()
 * calls against the REST API. Those files do not need to change until
 * they are individually migrated — this client is additive only.
 *
 * Phase 4A.2 — Supabase client foundation.
 */

import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from '../../utils/supabase/info';

const supabaseUrl = `https://${projectId}.supabase.co`;

export const supabase = createClient(supabaseUrl, publicAnonKey, {
  auth: {
    // Store the session in localStorage under a namespaced key so it
    // does not collide with the existing hand-rolled auth keys
    // ('isLoggedIn', 'isAdmin', 'adminSession') that the current
    // implementation uses.
    storageKey: 'sb-session',
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
  global: {
    headers: {
      // Tag all Supabase-js requests so they are distinguishable from
      // the raw fetch() REST calls already in the codebase.
      'x-client-source': 'gaming-gear-frontend',
    },
  },
});

/**
 * Convenience re-exports so callers can import everything from one place.
 *
 *   import { supabase, SUPABASE_URL, sbHeaders } from '@/lib/supabase';
 *
 * SUPABASE_URL and sbHeaders are the raw-fetch constants used throughout
 * the existing codebase. Exporting them here means future migrations can
 * update a single import line rather than touching credential definitions.
 */
export const SUPABASE_URL = `https://${projectId}.supabase.co/rest/v1`;

export const sbHeaders: Record<string, string> = {
  apikey:        publicAnonKey,
  Authorization: `Bearer ${publicAnonKey}`,
  'Content-Type': 'application/json',
  Prefer:         'return=representation',
};
