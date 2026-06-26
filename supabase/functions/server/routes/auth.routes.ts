/**
 * Authentication Routes
 * Public auth endpoints for sign up, sign in, sign out
 */

import { Hono } from "npm:hono";
import { AuthService } from "../modules/index.ts";
import { requireAuth } from "../middleware/auth.middleware.ts";
import type { Context } from "npm:hono";

export const authRouter = new Hono();
const authService = new AuthService();

/**
 * POST /auth/signup
 * Register a new user
 */
authRouter.post('/signup', async (c: Context) => {
  try {
    const body = await c.req.json();
    const result = await authService.signUp(body);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Sign up error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * POST /auth/signin
 * Authenticate user
 */
authRouter.post('/signin', async (c: Context) => {
  try {
    const body = await c.req.json();
    const result = await authService.signIn(body);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Sign in error:', error);
    return c.json({ success: false, error: error.message }, 401);
  }
});

/**
 * POST /auth/signout
 * Sign out user
 */
authRouter.post('/signout', requireAuth, async (c: Context) => {
  try {
    const token = c.req.header('Authorization')?.split(' ')[1];
    if (!token) {
      return c.json({ success: false, error: 'No token provided' }, 400);
    }
    await authService.signOut(token);
    return c.json({ success: true, message: 'Signed out successfully' });
  } catch (error: any) {
    console.error('Sign out error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * POST /auth/refresh
 * Refresh access token
 */
authRouter.post('/refresh', async (c: Context) => {
  try {
    const { refresh_token } = await c.req.json();
    if (!refresh_token) {
      return c.json({ success: false, error: 'Refresh token required' }, 400);
    }
    const result = await authService.refreshToken(refresh_token);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Token refresh error:', error);
    return c.json({ success: false, error: error.message }, 401);
  }
});

/**
 * POST /auth/change-password
 * Change user password (requires authentication)
 */
authRouter.post('/change-password', requireAuth, async (c: Context) => {
  try {
    const auth = c.get('auth');
    const body = await c.req.json();
    await authService.changePassword(auth.userId, body);
    return c.json({ success: true, message: 'Password changed successfully' });
  } catch (error: any) {
    console.error('Change password error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * POST /auth/reset-password-request
 * Request password reset email
 */
authRouter.post('/reset-password-request', async (c: Context) => {
  try {
    const { email } = await c.req.json();
    if (!email) {
      return c.json({ success: false, error: 'Email required' }, 400);
    }
    await authService.requestPasswordReset(email);
    return c.json({ success: true, message: 'Password reset email sent' });
  } catch (error: any) {
    console.error('Password reset request error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * POST /auth/verify-email
 * Verify email with token
 */
authRouter.post('/verify-email', async (c: Context) => {
  try {
    const { token } = await c.req.json();
    if (!token) {
      return c.json({ success: false, error: 'Token required' }, 400);
    }
    await authService.verifyEmail(token);
    return c.json({ success: true, message: 'Email verified successfully' });
  } catch (error: any) {
    console.error('Email verification error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});
