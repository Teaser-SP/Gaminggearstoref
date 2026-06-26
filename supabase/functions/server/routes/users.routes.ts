/**
 * Users Routes
 * User profile management endpoints
 */

import { Hono } from "npm:hono";
import { UsersService } from "../modules/index.ts";
import { requireAuth, requireAdmin } from "../middleware/auth.middleware.ts";
import type { Context } from "npm:hono";

export const usersRouter = new Hono();
const usersService = new UsersService();

/**
 * GET /users/profile
 * Get authenticated user's profile
 */
usersRouter.get('/profile', requireAuth, async (c: Context) => {
  try {
    const auth = c.get('auth');
    const profile = await usersService.getProfile(auth.userId);
    return c.json({ success: true, data: profile });
  } catch (error: any) {
    console.error('Get profile error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * PUT /users/profile
 * Update authenticated user's profile
 */
usersRouter.put('/profile', requireAuth, async (c: Context) => {
  try {
    const auth = c.get('auth');
    const body = await c.req.json();
    const profile = await usersService.updateProfile(auth.userId, body);
    return c.json({ success: true, data: profile });
  } catch (error: any) {
    console.error('Update profile error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * POST /users/deactivate
 * Deactivate authenticated user's account
 */
usersRouter.post('/deactivate', requireAuth, async (c: Context) => {
  try {
    const auth = c.get('auth');
    await usersService.deactivateAccount(auth.userId);
    return c.json({ success: true, message: 'Account deactivated successfully' });
  } catch (error: any) {
    console.error('Deactivate account error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /users (Admin only)
 * List all users
 */
usersRouter.get('/', requireAdmin, async (c: Context) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');
    const role = c.req.query('role');
    const isActive = c.req.query('isActive');
    const search = c.req.query('search');

    const filters = {
      role,
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
      search,
    };

    const result = await usersService.listUsers(page, limit, filters);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    console.error('List users error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /users/stats (Admin only)
 * Get user statistics
 */
usersRouter.get('/stats', requireAdmin, async (c: Context) => {
  try {
    const stats = await usersService.getUserStats();
    return c.json({ success: true, data: stats });
  } catch (error: any) {
    console.error('Get user stats error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * POST /users/:id/reactivate (Admin only)
 * Reactivate a user account
 */
usersRouter.post('/:id/reactivate', requireAdmin, async (c: Context) => {
  try {
    const userId = c.req.param('id');
    await usersService.reactivateAccount(userId);
    return c.json({ success: true, message: 'Account reactivated successfully' });
  } catch (error: any) {
    console.error('Reactivate account error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

