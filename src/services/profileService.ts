/**
 * profileService — CRUD against public.user_profiles.
 *
 * The user_profiles table schema (migration 002):
 *   id           UUID  PK → auth.users.id
 *   username     VARCHAR(30) UNIQUE
 *   full_name    VARCHAR(100)
 *   phone        VARCHAR(20)
 *   address      JSONB   { country, state, district, address, house_no, landmark, pincode }
 *   preferences  JSONB
 *   role         VARCHAR(20)  'customer' | 'admin' | 'super_admin'
 *   is_active    BOOLEAN
 *   last_login_at TIMESTAMPTZ
 *   created_at   TIMESTAMPTZ
 *   updated_at   TIMESTAMPTZ
 *   deleted_at   TIMESTAMPTZ  (soft delete)
 *
 * Phase 4A.3 — additive only, no existing files modified.
 */

import { supabase } from '../lib/supabase';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UserAddress {
  country?:      string;
  country_code?: string;
  state?:        string;
  district?:     string;
  address?:      string;
  house_no?:     string;
  landmark?:     string;
  pincode?:      string;
}

export interface UserProfile {
  id:            string;
  username:      string | null;
  full_name:     string;
  phone:         string | null;
  address:       UserAddress;
  preferences:   Record<string, unknown>;
  role:          'customer' | 'admin' | 'super_admin';
  is_active:     boolean;
  last_login_at: string | null;
  created_at:    string;
  updated_at:    string;
  avatar_url:    string | null;
  deleted_at:    string | null;
}

export interface UpdateProfileParams {
  username?:    string;
  full_name?:   string;
  phone?:       string;
  address?:     UserAddress;
  preferences?: Record<string, unknown>;
  avatar_url?:  string;
}

// ─── getProfile ───────────────────────────────────────────────────────────────

/**
 * Fetch the profile row for a given user ID.
 *
 * Returns null if no row exists (e.g. the trigger hasn't run yet for
 * very new accounts) or if the query fails.
 */
export async function getProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) {
    // PGRST116 = no rows returned — not an application error
    if (error.code !== 'PGRST116') {
      console.error('[profileService] getProfile error:', error.message);
    }
    return null;
  }

  return data as UserProfile;
}

// ─── updateProfile ────────────────────────────────────────────────────────────

/**
 * Update writable profile fields for a given user ID.
 *
 * Only the keys present in `params` are updated — undefined fields are
 * excluded from the PATCH payload so they are not accidentally cleared.
 *
 * Returns the updated profile row, or null on failure.
 */
export async function updateProfile(
  userId: string,
  params: UpdateProfileParams,
): Promise<UserProfile | null> {
  // Build a partial object with only the fields that were provided
  const patch: Record<string, unknown> = {};
  if (params.username    !== undefined) patch.username    = params.username;
  if (params.full_name   !== undefined) patch.full_name   = params.full_name;
  if (params.phone       !== undefined) patch.phone       = params.phone;
  if (params.address     !== undefined) patch.address     = params.address;
  if (params.preferences !== undefined) patch.preferences = params.preferences;
  if (params.avatar_url  !== undefined) patch.avatar_url  = params.avatar_url;

  if (Object.keys(patch).length === 0) return getProfile(userId);

  const { data, error } = await supabase
    .from('user_profiles')
    .update(patch)
    .eq('id', userId)
    .select()
    .single();

  if (error) {
    console.error('[profileService] updateProfile error:', error.message);
    return null;
  }

  return data as UserProfile;
}

// ─── touchLastLogin ───────────────────────────────────────────────────────────

/**
 * Update last_login_at to now.
 * Called by AuthContext after a successful sign-in event.
 * Fire-and-forget — failure does not affect the auth flow.
 */
export async function touchLastLogin(userId: string): Promise<void> {
  await supabase
    .from('user_profiles')
    .update({ last_login_at: new Date().toISOString() })
    .eq('id', userId);
}

// ─── Translation helpers ──────────────────────────────────────────────────────
// These are the ONLY place in the codebase where frontend key names are mapped
// to database key names. No other component needs to change its key names.

/**
 * Frontend shape — the flat object that Profile.tsx, Checkout.tsx, UserMenu.tsx
 * and other components produce and consume. Key names match the existing
 * localStorage schema so no other file needs to be modified.
 */
export interface FrontendProfileData {
  name:            string;    // → full_name
  phone?:          string;    // → phone  (preferred key)
  mobile?:         string;    // → phone  (fallback — profileData from Profile.tsx uses "mobile")
  profilePicture?: string;    // → avatar_url
  country?:        string;    // → address.country
  countryCode?:    string;    // → address.country_code
  state?:          string;    // → address.state
  district?:       string;    // → address.district
  address?:        string;    // → address.address
  houseNumber?:    string;    // → address.house_no
  landmark?:       string;    // → address.landmark
  pincode?:        string;    // → address.pincode
}

/**
 * toUpdateParams — translate a frontend data object into UpdateProfileParams
 * ready for updateProfile(). Applies all key renames at this boundary.
 *
 * Frontend key  →  DB key
 * name          →  full_name
 * profilePicture→  avatar_url
 * houseNumber   →  address.house_no
 * countryCode   →  address.country_code
 */
export function toUpdateParams(f: FrontendProfileData): UpdateProfileParams {
  return {
    full_name:  f.name,
    phone:      f.phone ?? f.mobile,
    avatar_url: f.profilePicture,
    address: {
      country:      f.country,
      country_code: f.countryCode,
      state:        f.state,
      district:     f.district,
      address:      f.address,
      house_no:     f.houseNumber,
      landmark:     f.landmark,
      pincode:      f.pincode,
    },
  };
}

/**
 * fromUserProfile — translate a Supabase UserProfile row into the frontend
 * shape that Profile.tsx state variables expect. Reverses all key renames.
 *
 * DB key             →  Frontend key
 * full_name          →  name
 * avatar_url         →  profilePicture
 * address.house_no   →  houseNumber
 * address.country_code → countryCode
 */
export function fromUserProfile(p: UserProfile): FrontendProfileData {
  return {
    name:           p.full_name,
    phone:          p.phone          ?? '',
    profilePicture: p.avatar_url     ?? '',
    country:        p.address.country      ?? '',
    countryCode:    p.address.country_code ?? '',
    state:          p.address.state        ?? '',
    district:       p.address.district     ?? '',
    address:        p.address.address      ?? '',
    houseNumber:    p.address.house_no     ?? '',
    landmark:       p.address.landmark     ?? '',
    pincode:        p.address.pincode      ?? '',
  };
}
