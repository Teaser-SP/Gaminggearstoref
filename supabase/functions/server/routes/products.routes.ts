/**
 * Products Routes
 * Product management endpoints
 */

import { Hono } from "npm:hono";
import { ProductsService } from "../modules/index.ts";
import { requireAuth, requireAdmin } from "../middleware/auth.middleware.ts";
import type { Context } from "npm:hono";

export const productsRouter = new Hono();
const productsService = new ProductsService();

/**
 * GET /products
 * List all products with filters (public)
 */
productsRouter.get('/', async (c: Context) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');

    const filters = {
      categoryId: c.req.query('categoryId'),
      brandId: c.req.query('brandId'),
      isActive: c.req.query('isActive') === 'true',
      isFeatured: c.req.query('isFeatured') === 'true',
      inStock: c.req.query('inStock') === 'true',
      minPrice: c.req.query('minPrice') ? parseFloat(c.req.query('minPrice')!) : undefined,
      maxPrice: c.req.query('maxPrice') ? parseFloat(c.req.query('maxPrice')!) : undefined,
      search: c.req.query('search'),
      tags: c.req.query('tags')?.split(','),
      sortBy: c.req.query('sortBy') as 'name' | 'price' | 'created_at' | 'popularity' | undefined,
      sortOrder: c.req.query('sortOrder') as 'asc' | 'desc' | undefined,
    };

    const result = await productsService.list(page, limit, filters);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    console.error('List products error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /products/search
 * Full-text search products (public)
 */
productsRouter.get('/search', async (c: Context) => {
  try {
    const searchTerm = c.req.query('q');
    if (!searchTerm) {
      return c.json({ success: false, error: 'Search term required' }, 400);
    }

    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');

    const result = await productsService.search(searchTerm, page, limit);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Search products error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /products/featured
 * Get featured products (public)
 */
productsRouter.get('/featured', async (c: Context) => {
  try {
    const limit = parseInt(c.req.query('limit') || '10');
    const products = await productsService.getFeaturedProducts(limit);
    return c.json({ success: true, data: products });
  } catch (error: any) {
    console.error('Get featured products error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /products/low-stock (Admin only)
 * Get low stock products
 */
productsRouter.get('/low-stock', requireAdmin, async (c: Context) => {
  try {
    const limit = parseInt(c.req.query('limit') || '50');
    const products = await productsService.getLowStockProducts(limit);
    return c.json({ success: true, data: products });
  } catch (error: any) {
    console.error('Get low stock products error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /products/stats (Admin only)
 * Get product statistics
 */
productsRouter.get('/stats', requireAdmin, async (c: Context) => {
  try {
    const stats = await productsService.getProductStats();
    return c.json({ success: true, data: stats });
  } catch (error: any) {
    console.error('Get product stats error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /products/:id
 * Get product by ID (public)
 */
productsRouter.get('/:id', async (c: Context) => {
  try {
    const id = c.req.param('id');
    const product = await productsService.getById(id);
    return c.json({ success: true, data: product });
  } catch (error: any) {
    console.error('Get product error:', error);
    return c.json({ success: false, error: error.message }, 404);
  }
});

/**
 * GET /products/slug/:slug
 * Get product by slug (public)
 */
productsRouter.get('/slug/:slug', async (c: Context) => {
  try {
    const slug = c.req.param('slug');
    const product = await productsService.getBySlug(slug);
    return c.json({ success: true, data: product });
  } catch (error: any) {
    console.error('Get product by slug error:', error);
    return c.json({ success: false, error: error.message }, 404);
  }
});

/**
 * POST /products (Admin only)
 * Create new product
 */
productsRouter.post('/', requireAdmin, async (c: Context) => {
  try {
    const body = await c.req.json();
    const product = await productsService.create(body);
    return c.json({ success: true, data: product }, 201);
  } catch (error: any) {
    console.error('Create product error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * PUT /products/:id (Admin only)
 * Update product
 */
productsRouter.put('/:id', requireAdmin, async (c: Context) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const product = await productsService.update(id, body);
    return c.json({ success: true, data: product });
  } catch (error: any) {
    console.error('Update product error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * DELETE /products/:id (Admin only)
 * Delete product
 */
productsRouter.delete('/:id', requireAdmin, async (c: Context) => {
  try {
    const id = c.req.param('id');
    await productsService.delete(id);
    return c.json({ success: true, message: 'Product deleted successfully' });
  } catch (error: any) {
    console.error('Delete product error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * POST /products/:id/stock (Admin only)
 * Update product stock
 */
productsRouter.post('/:id/stock', requireAdmin, async (c: Context) => {
  try {
    const id = c.req.param('id');
    const { quantity, operation } = await c.req.json();

    if (quantity === undefined || !operation) {
      return c.json({ success: false, error: 'Quantity and operation required' }, 400);
    }

    await productsService.updateStock(id, quantity, operation);
    return c.json({ success: true, message: 'Stock updated successfully' });
  } catch (error: any) {
    console.error('Update stock error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * POST /products/bulk-stock (Admin only)
 * Bulk update product stock
 */
productsRouter.post('/bulk-stock', requireAdmin, async (c: Context) => {
  try {
    const body = await c.req.json();
    await productsService.bulkUpdateStock(body);
    return c.json({ success: true, message: 'Bulk stock update completed' });
  } catch (error: any) {
    console.error('Bulk stock update error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

