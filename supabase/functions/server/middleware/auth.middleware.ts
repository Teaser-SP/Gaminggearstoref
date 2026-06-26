/**
 * Authentication Middleware
 * Validates JWT tokens and extracts user information
 */

import { Context } from "npm:hono";
import { createClient } from "jsr:@supabase/supabase-js@2.49.8";

export interface AuthContext {
  userId: string;
  email: string;
  role: string;
}

/**
 * Extract and validate auth token from request
 */
export const extractAuthToken = (c: Context): string | null => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader) return null;

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') return null;

  return parts[1];
};

/**
 * Middleware: Require authentication
 */
export const requireAuth = async (c: Context, next: () => Promise<void>) => {
  const token = extractAuthToken(c);

  if (!token) {
    return c.json({ success: false, error: 'Unauthorized - No token provided' }, 401);
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!
    );

    const { data: { user }, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return c.json({ success: false, error: 'Unauthorized - Invalid token' }, 401);
    }

    // Get user role from user_profiles
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profileError) {
      console.error('Error fetching user profile:', profileError);
      return c.json({ success: false, error: 'Error fetching user profile' }, 500);
    }

    // Attach auth context to request
    c.set('auth', {
      userId: user.id,
      email: user.email!,
      role: profile?.role || 'customer',
    } as AuthContext);

    await next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return c.json({ success: false, error: 'Authentication failed' }, 401);
  }
};

/**
 * Middleware: Require specific role(s)
 */
export const requireRole = (...allowedRoles: string[]) => {
  return async (c: Context, next: () => Promise<void>) => {
    const auth = c.get('auth') as AuthContext | undefined;

    if (!auth) {
      return c.json({ success: false, error: 'Unauthorized - No auth context' }, 401);
    }

    if (!allowedRoles.includes(auth.role)) {
      return c.json({
        success: false,
        error: `Forbidden - Requires one of: ${allowedRoles.join(', ')}`
      }, 403);
    }

    await next();
  };
};

/**
 * Middleware: Require admin role
 */
export const requireAdmin = requireRole('admin', 'super_admin');

/**
 * Get service role client (bypasses RLS)
 */
export const getServiceClient = () => {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );
};

/**
 * Get authenticated client (uses user's auth context)
 */
export const getAuthClient = (token: string) => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!
  );

  supabase.auth.setSession({ access_token: token, refresh_token: '' });
  return supabase;
};
