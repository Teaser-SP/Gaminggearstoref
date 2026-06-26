/**
 * Categories Routes
 * Product category management endpoints
 */

import { Hono } from "npm:hono";
import { CategoriesService } from "../modules/index.ts";
import { requireAuth, requireAdmin } from "../middleware/auth.middleware.ts";
import type { Context } from "npm:hono";

export const categoriesRouter = new Hono();
const categoriesService = new CategoriesService();

/**
 * GET /categories
 * List all categories (public)
 */
categoriesRouter.get('/', async (c: Context) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');
    const parentId = c.req.query('parentId');
    const isActive = c.req.query('isActive');
    const search = c.req.query('search');

    const filters = {
      parentId: parentId === 'null' ? null : parentId,
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
      search,
    };

    const result = await categoriesService.list(page, limit, filters);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    console.error('List categories error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /categories/tree
 * Get hierarchical category tree (public)
 */
categoriesRouter.get('/tree', async (c: Context) => {
  try {
    const tree = await categoriesService.getTree();
    return c.json({ success: true, data: tree });
  } catch (error: any) {
    console.error('Get category tree error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /categories/:id
 * Get category by ID (public)
 */
categoriesRouter.get('/:id', async (c: Context) => {
  try {
    const id = c.req.param('id');
    const category = await categoriesService.getById(id);
    return c.json({ success: true, data: category });
  } catch (error: any) {
    console.error('Get category error:', error);
    return c.json({ success: false, error: error.message }, 404);
  }
});

/**
 * GET /categories/slug/:slug
 * Get category by slug (public)
 */
categoriesRouter.get('/slug/:slug', async (c: Context) => {
  try {
    const slug = c.req.param('slug');
    const category = await categoriesService.getBySlug(slug);
    return c.json({ success: true, data: category });
  } catch (error: any) {
    console.error('Get category by slug error:', error);
    return c.json({ success: false, error: error.message }, 404);
  }
});

/**
 * POST /categories (Admin only)
 * Create new category
 */
categoriesRouter.post('/', requireAdmin, async (c: Context) => {
  try {
    const body = await c.req.json();
    const category = await categoriesService.create(body);
    return c.json({ success: true, data: category }, 201);
  } catch (error: any) {
    console.error('Create category error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * PUT /categories/:id (Admin only)
 * Update category
 */
categoriesRouter.put('/:id', requireAdmin, async (c: Context) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const category = await categoriesService.update(id, body);
    return c.json({ success: true, data: category });
  } catch (error: any) {
    console.error('Update category error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * DELETE /categories/:id (Admin only)
 * Delete category
 */
categoriesRouter.delete('/:id', requireAdmin, async (c: Context) => {
  try {
    const id = c.req.param('id');
    await categoriesService.delete(id);
    return c.json({ success: true, message: 'Category deleted successfully' });
  } catch (error: any) {
    console.error('Delete category error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

