/**
 * Environment Variable Utilities
 * Handles parsing and fallback for Supabase authentication keys
 */

/**
 * Parse key from various formats that Supabase might provide:
 *
 * Format 1 - Direct string:
 *   "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 *
 * Format 2 - JSON array:
 *   ["eyJhbGci...", "eyJhbGci..."]
 *
 * Format 3 - Comma-separated string:
 *   "key1,key2,key3"
 *
 * Format 4 - JSON object with named keys:
 *   {"anon": "eyJhbGci...", "service_role": "eyJhbGci..."}
 */
export function parseKey(envValue: string | undefined, keyName?: string): string | undefined {
  if (!envValue) return undefined;

  // Try parsing as JSON
  try {
    const parsed = JSON.parse(envValue);

    // JSON array - return first element
    if (Array.isArray(parsed)) {
      return parsed.length > 0 ? parsed[0] : undefined;
    }

    // JSON object - try to find named key
    if (typeof parsed === 'object' && parsed !== null) {
      // Try common key names
      const possibleKeys = [
        keyName,
        'anon',
        'anonKey',
        'anon_key',
        'public',
        'publishable',
        'service_role',
        'serviceRole',
        'service',
        'secret'
      ].filter(Boolean);

      for (const key of possibleKeys) {
        if (parsed[key]) return parsed[key];
      }

      // Return first value if no named key matches
      const values = Object.values(parsed);
      return values.length > 0 ? String(values[0]) : undefined;
    }
  } catch {
    // Not JSON, continue to other formats
  }

  // Try comma-separated string
  if (envValue.includes(',')) {
    const keys = envValue.split(',').map(k => k.trim()).filter(Boolean);
    return keys.length > 0 ? keys[0] : undefined;
  }

  // Return as-is (direct string)
  return envValue.trim();
}

/**
 * Get Supabase URL with fallback resolution
 */
export function getSupabaseUrl(): string {
  const url = Deno.env.get("SUPABASE_URL");

  if (!url) {
    throw new Error(
      "SUPABASE_URL environment variable is required but not set. " +
      "This should be automatically provided by Supabase Edge Functions."
    );
  }

  return url;
}

/**
 * Get anon key with fallback to SUPABASE_PUBLISHABLE_KEYS
 */
export function getAnonKey(): string {
  // Try direct env var first
  let key = Deno.env.get("SUPABASE_ANON_KEY");

  if (!key) {
    // Try parsing from publishable keys
    const publishableKeys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
    if (publishableKeys) {
      key = parseKey(publishableKeys, 'anon');
    }
  }

  if (!key) {
    throw new Error(
      "SUPABASE_ANON_KEY not found. Tried:\n" +
      "  - SUPABASE_ANON_KEY (direct)\n" +
      "  - SUPABASE_PUBLISHABLE_KEYS (parsed)\n" +
      "These should be automatically provided by Supabase Edge Functions."
    );
  }

  return key;
}

/**
 * Get service role key with fallback to SUPABASE_SECRET_KEYS
 */
export function getServiceRoleKey(): string {
  // Try direct env var first
  let key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!key) {
    // Try parsing from secret keys
    const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
    if (secretKeys) {
      key = parseKey(secretKeys, 'service_role');
    }
  }

  if (!key) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY not found. Tried:\n" +
      "  - SUPABASE_SERVICE_ROLE_KEY (direct)\n" +
      "  - SUPABASE_SECRET_KEYS (parsed)\n" +
      "These should be automatically provided by Supabase Edge Functions."
    );
  }

  return key;
}

/**
 * Diagnostic function to inspect all Supabase-related environment variables
 */
export function diagnoseEnvironment(): {
  direct: Record<string, boolean>;
  alternative: Record<string, boolean>;
  resolved: {
    url: string | null;
    anonKey: string | null;
    serviceRoleKey: string | null;
  };
  raw: {
    publishableKeys: string | null;
    secretKeys: string | null;
  };
} {
  const publishableKeys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  const secretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");

  return {
    direct: {
      hasUrl: !!Deno.env.get("SUPABASE_URL"),
      hasAnonKey: !!Deno.env.get("SUPABASE_ANON_KEY"),
      hasServiceRoleKey: !!Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
    },
    alternative: {
      hasPublishableKeys: !!publishableKeys,
      hasSecretKeys: !!secretKeys,
    },
    resolved: {
      url: Deno.env.get("SUPABASE_URL") || null,
      anonKey: parseKey(publishableKeys || Deno.env.get("SUPABASE_ANON_KEY")),
      serviceRoleKey: parseKey(secretKeys || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")),
    },
    raw: {
      publishableKeys: publishableKeys || null,
      secretKeys: secretKeys || null,
    }
  };
}
