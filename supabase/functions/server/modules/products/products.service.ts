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
} from "../../dto/product.dto.ts";
import {
  validateDTO,
  CreateProductDTOSchema,
  UpdateProductDTOSchema,
  BulkUpdateStockDTOSchema,
} from "../../dto/product.dto.ts";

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
    validateDTO(CreateProductDTOSchema, dto);

    const slug = dto.slug || this.generateSlug(dto.name);

    const { data, error } = await this.serviceClient
      .from('products')
      .insert({
        name: dto.name,
        slug,
        description: dto.description,
        short_description: dto.shortDescription,
        category_id: dto.categoryId,
        brand_id: dto.brandId,
        price: dto.price,
        stock: dto.stock ?? dto.stockQuantity ?? 0,
        image_url: dto.imageUrl,
        status: dto.status || 'draft',
        visibility: dto.visibility || 'public',
        metadata: {
          specifications: dto.specifications || {},
          features: dto.features || [],
          warranty: dto.warranty || null,
        },
      })
      .select(`
        id,
        name,
        slug,
        description,
        short_description,
        price,
        stock,
        image_url,
        category_id,
        brand_id,
        status,
        visibility,
        metadata,
        created_at,
        updated_at
      `)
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
        id,
        name,
        slug,
        description,
        short_description,
        price,
        stock,
        image_url,
        category_id,
        brand_id,
        status,
        visibility,
        metadata,
        created_at,
        updated_at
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
        id,
        name,
        slug,
        description,
        short_description,
        price,
        stock,
        image_url,
        category_id,
        brand_id,
        status,
        visibility,
        metadata,
        created_at,
        updated_at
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
    brandId?: string;
    brand?: string;
    isActive?: boolean;
    isFeatured?: boolean;
    inStock?: boolean;
    minPrice?: number;
    maxPrice?: number;
    search?: string;
    tags?: string[];
    sortBy?: 'name' | 'price' | 'created_at' | 'popularity';
    sortOrder?: 'asc' | 'desc';
  }) {
    // ── Pipeline: load → search → filters → sort → count → paginate ──

    // Stage 1: Load — fetch all products (no range yet)
    let query = this.serviceClient
      .from('products')
      .select(`
        id,
        name,
        slug,
        description,
        short_description,
        price,
        stock,
        image_url,
        category_id,
        brand_id,
        status,
        visibility,
        metadata,
        created_at,
        updated_at
      `, { count: 'exact' });

    // Stage 2: Search
    if (filters?.search) {
      query = query.or(
        `name.ilike.%${filters.search}%,description.ilike.%${filters.search}%,sku.ilike.%${filters.search}%`
      );
    }

    // Stage 3: Apply filters
    if (filters?.categoryId) {
      query = query.eq('category_id', filters.categoryId);
    }
    if (filters?.brandId) {
      query = query.eq('brand_id', filters.brandId);
    }
    if (filters?.brand) {
      query = query.ilike('brand', `%${filters.brand}%`);
    }
    if (filters?.isActive !== undefined) {
      query = query.eq('status', filters.isActive ? 'published' : 'draft');
    }
    if (filters?.isFeatured !== undefined) {
      // isFeatured maps to visibility in the real schema
      query = query.eq('visibility', filters.isFeatured ? 'featured' : 'public');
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
    // tags column does not exist in current schema — filter skipped

    // Stage 4: Apply sorting
    const sortBy = filters?.sortBy || 'created_at';
    const sortOrder = filters?.sortOrder === 'asc' ? { ascending: true } : { ascending: false };
    query = query.order(
      sortBy === 'name' ? 'name' : sortBy === 'price' ? 'price' : 'created_at',
      sortOrder
    );

    // Stage 5: Calculate total count, then paginate
    const offset = (page - 1) * limit;
    const { data, error, count } = await query.range(offset, offset + limit - 1);

    if (error) {
      throw new Error(`Failed to list products: ${error.message}`);
    }

    // Stage 6: Map and return response
    let products = (data || []) as any[];

    // In-memory fallback filters (for KV-sourced or denormalised brand field)
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      products = products.filter((p: any) =>
        p.name?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.brand_id?.toLowerCase().includes(q)
      );
    }

    if (filters?.categoryId) {
      products = products.filter(
        (p: any) => p.categoryId === filters.categoryId
      );
    }

    if (filters?.brand) {
      products = products.filter(
        (p: any) =>
          p.brand?.toLowerCase() === filters.brand!.toLowerCase()
      );
    }

    if (filters?.minPrice !== undefined) {
      products = products.filter(
        (p: any) => p.price >= filters.minPrice!
      );
    }

    if (filters?.maxPrice !== undefined) {
      products = products.filter(
        (p: any) => p.price <= filters.maxPrice!
      );
    }

    const total = count ?? products.length;

    return {
      products: products.map((product: any) => this.mapToResponse(product)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Update product
   */
  async update(id: string, dto: UpdateProductDTO): Promise<ProductResponse> {
    validateDTO(UpdateProductDTOSchema, dto);

    const updates: Record<string, unknown> = {};
    if (dto.name !== undefined) updates.name = dto.name;
    if (dto.slug !== undefined) updates.slug = dto.slug;
    if (dto.description !== undefined) updates.description = dto.description;
    if (dto.shortDescription !== undefined) updates.short_description = dto.shortDescription;
    if (dto.categoryId !== undefined) updates.category_id = dto.categoryId;
    if (dto.brandId !== undefined) updates.brand_id = dto.brandId;
    if (dto.price !== undefined) updates.price = dto.price;
    if (dto.stock !== undefined) updates.stock = dto.stock;
    else if (dto.stockQuantity !== undefined) updates.stock = dto.stockQuantity;
    if (dto.imageUrl !== undefined) updates.image_url = dto.imageUrl;
    if (dto.status !== undefined) updates.status = dto.status;
    if (dto.visibility !== undefined) updates.visibility = dto.visibility;
    // Pack extended fields into metadata
    if (dto.specifications !== undefined || dto.features !== undefined || dto.warranty !== undefined) {
      updates.metadata = {
        specifications: dto.specifications || {},
        features: dto.features || [],
        warranty: dto.warranty || null,
      };
    }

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
    validateDTO(BulkUpdateStockDTOSchema, dto);

    for (const item of dto.items) {
      await this.updateStock(item.productId, item.quantity, item.operation);
    }
  }

  /**
   * Get low stock products
   */
  async getLowStockProducts(limit = 50): Promise<ProductResponse[]> {
    const { data, error } = await this.serviceClient
      .from('products')
      .select(`
        id,
        name,
        slug,
        description,
        short_description,
        price,
        stock,
        image_url,
        category_id,
        brand_id,
        status,
        visibility,
        metadata,
        created_at,
        updated_at
      `)
      .gt('stock', 0)
      .lte('stock', 10)
      .eq('status', 'published')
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
        id,
        name,
        slug,
        description,
        short_description,
        price,
        stock,
        image_url,
        category_id,
        brand_id,
        status,
        visibility,
        metadata,
        created_at,
        updated_at
      `)
      .eq('status', 'published')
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
        `name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`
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
      .select('status, visibility, stock, price');

    if (error) {
      throw new Error(`Failed to get product stats: ${error.message}`);
    }

    const stats = {
      total: products?.length || 0,
      active: products?.filter(p => p.status === 'published').length || 0,
      inactive: products?.filter(p => p.status !== 'published').length || 0,
      featured: products?.filter(p => p.visibility === 'featured').length || 0,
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
      shortDescription: data.short_description,
      categoryId: data.category_id,
      brand: data.brand_id || null,
      brandId: data.brand_id,
      price: Number(data.price),
      stock: data.stock ?? 0,
      imageUrl: data.image_url,
      status: data.status,
      visibility: data.visibility,
      specifications: data.metadata?.specifications || {},
      features: data.metadata?.features || [],
      warranty: data.metadata?.warranty || null,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }
}
