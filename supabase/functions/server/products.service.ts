/**
 * Products Service
 * Manages products and inventory
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import type {
  CreateProductDTO,
  UpdateProductDTO,
  ProductResponse,
  BulkUpdateStockDTO,
} from "./product.dto.ts";
import {
  CreateProductDTOSchema,
  UpdateProductDTOSchema,
  BulkUpdateStockDTOSchema,
} from "./product.dto.ts";

export class ProductsService {
  private serviceClient;

  constructor() {
    this.serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
  }

  /**
   * Generate slug from name
   */
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  /**
   * Create new product
   */
  async create(dto: CreateProductDTO): Promise<ProductResponse> {
    const validatedDto = CreateProductDTOSchema.parse(dto);
dto = validatedDto;

    const slug = dto.slug || this.generateSlug(dto.name);

    const { data, error } = await this.serviceClient
      .from('products')
      .insert({
        name: dto.name,
        slug,
        description: dto.description,
        category_id: dto.categoryId,
        brand_id: null,
        sku: dto.sku,
        price: dto.price,
        compare_at_price: dto.compareAtPrice,
        cost_price: dto.costPrice,
        stock: dto.stock,
        low_stock_threshold: dto.lowStockThreshold,
        images: dto.images,
        specifications: dto.specifications,
        features: dto.features,
        tags: dto.tags,
        meta_title: dto.metaTitle,
        meta_description: dto.metaDescription,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create product: ${error.message}`);
    }

    return this.mapToResponse(data);
  }

  /**
   * Get product by ID
   */
  async getById(id: string): Promise<ProductResponse> {
    const { data, error } = await this.serviceClient
      .from('products')
      .select(`
        *,
        category:categories(id, name, slug),
        brand:brands(id, name, slug, logo_url)
      `)
      .eq('id', id)
      .single();

    if (error) {
      throw new Error(`Failed to fetch product: ${error.message}`);
    }

    if (!data) {
      throw new Error('Product not found');
    }

    return this.mapToResponse(data);
  }

  /**
   * Get product by slug
   */
  async getBySlug(slug: string): Promise<ProductResponse> {
    const { data, error } = await this.serviceClient
      .from('products')
      .select(`
        *,
        category:categories(id, name, slug),
        brand:brands(id, name, slug, logo_url)
      `)
      .eq('slug', slug)
      .single();

    if (error) {
      throw new Error(`Failed to fetch product: ${error.message}`);
    }

    if (!data) {
      throw new Error('Product not found');
    }

    return this.mapToResponse(data);
  }

  /**
   * List products with filters
   */
  async list(page = 1, limit = 20, filters?: {
    categoryId?: string;
    brand?: string;
    inStock?: boolean;
    minPrice?: number;
    maxPrice?: number;
    search?: string;
    tags?: string[];
    sortBy?: 'name' | 'price' | 'created_at' | 'popularity';
    sortOrder?: 'asc' | 'desc';
  }) {
    let query = this.serviceClient
      .from('products')
      .select(`
        *,
        category:categories(id, name, slug),
        brand:brands(id, name, slug, logo_url)
      `, { count: 'exact' });

    // Apply filters
    if (filters?.categoryId) {
      query = query.eq('category_id', filters.categoryId);
    }
    if (filters?.brand) {
      query = query.ilike('brand', filters.brand);
    }
    if (filters?.inStock) {
      query = query.gt('stock', 0);
    }
    if (filters?.minPrice !== undefined) {
      query = query.gte('price', filters.minPrice);
    }
    if (filters?.maxPrice !== undefined) {
      query = query.lte('price', filters.maxPrice);
    }
    if (filters?.search) {
      query = query.or(
        `name.ilike.%${filters.search}%,description.ilike.%${filters.search}%,sku.ilike.%${filters.search}%`
      );
    }
    if (filters?.tags && filters.tags.length > 0) {
      query = query.contains('tags', filters.tags);
    }

    // Apply sorting
    const sortBy = filters?.sortBy || 'created_at';
    const sortOrder = filters?.sortOrder === 'asc' ? { ascending: true } : { ascending: false };

    const offset = (page - 1) * limit;
    const { data, error, count } = await query
      .range(offset, offset + limit - 1)
      .order(sortBy === 'name' ? 'name' : sortBy === 'price' ? 'price' : 'created_at', sortOrder);

    if (error) {
      throw new Error(`Failed to list products: ${error.message}`);
    }

    return {
      products: (data || []).map(product => this.mapToResponse(product)),
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    };
  }

  /**
   * Update product
   */
  async update(id: string, dto: UpdateProductDTO): Promise<ProductResponse> {
    const validatedDto = UpdateProductDTOSchema.parse(dto);
dto = validatedDto;

    const updates: Record<string, unknown> = {};
    if (dto.name !== undefined) updates.name = dto.name;
    if (dto.slug !== undefined) updates.slug = dto.slug;
    if (dto.description !== undefined) updates.description = dto.description;
    if (dto.categoryId !== undefined) updates.category_id = dto.categoryId;
    if (dto.sku !== undefined) updates.sku = dto.sku;
    if (dto.price !== undefined) updates.price = dto.price;
    if (dto.compareAtPrice !== undefined) updates.compare_at_price = dto.compareAtPrice;
    if (dto.costPrice !== undefined) updates.cost_price = dto.costPrice;
    if (dto.stock !== undefined) updates.stock = dto.stock;
    if (dto.lowStockThreshold !== undefined) updates.low_stock_threshold = dto.lowStockThreshold;
    if (dto.images !== undefined) updates.images = dto.images;
    if (dto.specifications !== undefined) updates.specifications = dto.specifications;
    if (dto.features !== undefined) updates.features = dto.features;
    if (dto.tags !== undefined) updates.tags = dto.tags;
    if (dto.metaTitle !== undefined) updates.meta_title = dto.metaTitle;
    if (dto.metaDescription !== undefined) updates.meta_description = dto.metaDescription;

    const { error } = await this.serviceClient
      .from('products')
      .update(updates)
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to update product: ${error.message}`);
    }

    return this.getById(id);
  }

  /**
   * Delete product
   */
  async delete(id: string): Promise<void> {
    // Check if product is in any orders
    const { count: orderItemCount } = await this.serviceClient
      .from('order_items')
      .select('*', { count: 'exact', head: true })
      .eq('product_id', id);

    if (orderItemCount && orderItemCount > 0) {
      throw new Error('Cannot delete product that is part of existing orders');
    }

    // Delete cart items first
    await this.serviceClient
      .from('cart_items')
      .delete()
      .eq('product_id', id);

    // Delete product variants
    await this.serviceClient
      .from('product_variants')
      .delete()
      .eq('product_id', id);

    // Delete product
    const { error } = await this.serviceClient
      .from('products')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete product: ${error.message}`);
    }
  }

  /**
   * Update stock quantity
   */
  async updateStock(id: string, quantity: number, operation: 'set' | 'increase' | 'decrease'): Promise<void> {
    if (operation === 'set') {
      const { error } = await this.serviceClient
        .from('products')
        .update({ stock: quantity })
        .eq('id', id);

      if (error) {
        throw new Error(`Failed to set stock: ${error.message}`);
      }
    } else if (operation === 'increase') {
      const { error } = await this.serviceClient.rpc('increase_product_stock', {
        product_id: id,
        quantity,
      });

      if (error) {
        throw new Error(`Failed to increase stock: ${error.message}`);
      }
    } else if (operation === 'decrease') {
      const { error } = await this.serviceClient.rpc('decrease_product_stock', {
        product_id: id,
        quantity,
      });

      if (error) {
        throw new Error(`Failed to decrease stock: ${error.message}`);
      }
    }
  }

  /**
   * Bulk update stock
   */
  async bulkUpdateStock(dto: BulkUpdateStockDTO): Promise<void> {
    const validatedDto = BulkUpdateStockDTOSchema.parse(dto);
dto = validatedDto;

    for (const item of dto.updates) {
      await this.updateStock(item.productId, item.stock, "set");
    }
  }

  /**
   * Get low stock products
   */
  async getLowStockProducts(limit = 50): Promise<ProductResponse[]> {
    const { data, error } = await this.serviceClient
      .from('products')
      .select(`
        *,
        category:categories(id, name, slug),
        brand:brands(id, name, slug, logo_url)
      `)
      .lte('stock', 10)
      .order('stock')
      .limit(limit);

    if (error) {
      throw new Error(`Failed to fetch low stock products: ${error.message}`);
    }

    return (data || []).map(product => this.mapToResponse(product));
  }

  /**
   * Get featured products
   */
  async getFeaturedProducts(limit = 10): Promise<ProductResponse[]> {
    const { data, error } = await this.serviceClient
      .from('products')
      .select(`
        *,
        category:categories(id, name, slug),
        brand:brands(id, name, slug, logo_url)
      `)
      .gt('stock', 0)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to fetch featured products: ${error.message}`);
    }

    return (data || []).map(product => this.mapToResponse(product));
  }

  /**
   * Search products using full-text search
   */
  async search(searchTerm: string, page = 1, limit = 20): Promise<{
    products: ProductResponse[];
    pagination: any;
  }> {
    const { data, error } = await this.serviceClient.rpc('search_products', {
      search_term: searchTerm,
      result_limit: limit,
      result_offset: (page - 1) * limit,
    });

    if (error) {
      throw new Error(`Failed to search products: ${error.message}`);
    }

    // Get total count for pagination
    const { count } = await this.serviceClient
      .from('products')
      .select('*', { count: 'exact', head: true })
      .or(
        `name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%`
      );

    const products = await Promise.all(
      (data || []).map(async (item: any) => {
        const product = await this.getById(item.id);
        return product;
      })
    );

    return {
      products,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    };
  }

  /**
   * Get product statistics
   */
  async getProductStats() {
    const { data: products, error } = await this.serviceClient
      .from('products')
      .select('stock, price');

    if (error) {
      throw new Error(`Failed to get product stats: ${error.message}`);
    }

    const stats = {
      total: products?.length || 0,
      inStock: products?.filter(p => p.stock > 0).length || 0,
      outOfStock: products?.filter(p => p.stock === 0).length || 0,
      lowStock: products?.filter(p => p.stock > 0 && p.stock <= 10).length || 0,
      averagePrice: products?.length
        ? products.reduce((sum, p) => sum + Number(p.price), 0) / products.length
        : 0,
    };

    return stats;
  }

  /**
   * Map database record to response
   */
  private mapToResponse(data: any): ProductResponse {
    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description,
      categoryId: data.category_id,
      category: data.category,
      brand: data.brand ?? null,
      sku: data.sku,
      price: Number(data.price),
      compareAtPrice: data.compare_at_price ? Number(data.compare_at_price) : null,
      costPrice: data.cost_price ? Number(data.cost_price) : null,
      stock: data.stock ?? 0,
      lowStockThreshold: data.low_stock_threshold,
      images: data.images || [],
      specifications: data.specifications || {},
      features: data.features || [],
      tags: data.tags || [],
      metaTitle: data.meta_title,
      metaDescription: data.meta_description,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }
}
