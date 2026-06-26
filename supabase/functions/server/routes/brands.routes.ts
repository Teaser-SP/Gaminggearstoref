/**
 * Brands Routes
 * Product brand management endpoints
 */

import { Hono } from "npm:hono";
import { BrandsService } from "../modules/index.ts";
import { requireAuth, requireAdmin } from "../middleware/auth.middleware.ts";
import type { Context } from "npm:hono";

export const brandsRouter = new Hono();
const brandsService = new BrandsService();

/**
 * GET /brands
 * List all brands (public)
 */
brandsRouter.get('/', async (c: Context) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');
    const isActive = c.req.query('isActive');
    const search = c.req.query('search');

    const filters = {
      isActive: isActive !== undefined ? isActive === 'true' : undefined,
      search,
    };

    const result = await brandsService.list(page, limit, filters);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    console.error('List brands error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /brands/popular
 * Get popular brands by product count (public)
 */
brandsRouter.get('/popular', async (c: Context) => {
  try {
    const limit = parseInt(c.req.query('limit') || '10');
    const brands = await brandsService.getPopularBrands(limit);
    return c.json({ success: true, data: brands });
  } catch (error: any) {
    console.error('Get popular brands error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /brands/:id
 * Get brand by ID (public)
 */
brandsRouter.get('/:id', async (c: Context) => {
  try {
    const id = c.req.param('id');
    const brand = await brandsService.getById(id);
    return c.json({ success: true, data: brand });
  } catch (error: any) {
    console.error('Get brand error:', error);
    return c.json({ success: false, error: error.message }, 404);
  }
});

/**
 * GET /brands/slug/:slug
 * Get brand by slug (public)
 */
brandsRouter.get('/slug/:slug', async (c: Context) => {
  try {
    const slug = c.req.param('slug');
    const brand = await brandsService.getBySlug(slug);
    return c.json({ success: true, data: brand });
  } catch (error: any) {
    console.error('Get brand by slug error:', error);
    return c.json({ success: false, error: error.message }, 404);
  }
});

/**
 * POST /brands (Admin only)
 * Create new brand
 */
brandsRouter.post('/', requireAdmin, async (c: Context) => {
  try {
    const body = await c.req.json();
    const brand = await brandsService.create(body);
    return c.json({ success: true, data: brand }, 201);
  } catch (error: any) {
    console.error('Create brand error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * PUT /brands/:id (Admin only)
 * Update brand
 */
brandsRouter.put('/:id', requireAdmin, async (c: Context) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const brand = await brandsService.update(id, body);
    return c.json({ success: true, data: brand });
  } catch (error: any) {
    console.error('Update brand error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * DELETE /brands/:id (Admin only)
 * Delete brand
 */
brandsRouter.delete('/:id', requireAdmin, async (c: Context) => {
  try {
    const id = c.req.param('id');
    await brandsService.delete(id);
    return c.json({ success: true, message: 'Brand deleted successfully' });
  } catch (error: any) {
    console.error('Delete brand error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

