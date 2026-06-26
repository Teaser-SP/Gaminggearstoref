/**
 * Brands Service
 * Manages product brands
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import type { CreateBrandDTO, UpdateBrandDTO, BrandResponse } from "../../dto/brand.dto.ts";
import { validateDTO, CreateBrandDTOSchema, UpdateBrandDTOSchema } from "../../dto/brand.dto.ts";

export class BrandsService {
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
   * Create new brand
   */
  async create(dto: CreateBrandDTO): Promise<BrandResponse> {
    validateDTO(CreateBrandDTOSchema, dto);

    const slug = dto.slug || this.generateSlug(dto.name);

    const { data, error } = await this.serviceClient
      .from('brands')
      .insert({
        name: dto.name,
        slug,
        description: dto.description,
        logo_url: dto.logoUrl,
        website_url: dto.websiteUrl,
        display_order: dto.displayOrder,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create brand: ${error.message}`);
    }

    return this.mapToResponse(data);
  }

  /**
   * Get brand by ID
   */
  async getById(id: string): Promise<BrandResponse> {
    const { data, error } = await this.serviceClient
      .from('brands')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      throw new Error(`Failed to fetch brand: ${error.message}`);
    }

    if (!data) {
      throw new Error('Brand not found');
    }

    // Get product count
    const { count } = await this.serviceClient
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('brand_id', id);

    return {
      ...this.mapToResponse(data),
      productCount: count || 0,
    };
  }

  /**
   * Get brand by slug
   */
  async getBySlug(slug: string): Promise<BrandResponse> {
    const { data, error } = await this.serviceClient
      .from('brands')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error) {
      throw new Error(`Failed to fetch brand: ${error.message}`);
    }

    if (!data) {
      throw new Error('Brand not found');
    }

    return this.mapToResponse(data);
  }

  /**
   * List brands with filters
   */
  async list(page = 1, limit = 20, filters?: {
    isActive?: boolean;
    search?: string;
  }) {
    let query = this.serviceClient
      .from('brands')
      .select('*', { count: 'exact' });

    // Apply filters
    if (filters?.isActive !== undefined) {
      query = query.eq('is_active', filters.isActive);
    }
    if (filters?.search) {
      query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }

    const offset = (page - 1) * limit;
    const { data, error, count } = await query
      .range(offset, offset + limit - 1)
      .order('display_order')
      .order('name');

    if (error) {
      throw new Error(`Failed to list brands: ${error.message}`);
    }

    return {
      brands: (data || []).map(brand => this.mapToResponse(brand)),
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    };
  }

  /**
   * Update brand
   */
  async update(id: string, dto: UpdateBrandDTO): Promise<BrandResponse> {
    validateDTO(UpdateBrandDTOSchema, dto);

    const updates: Record<string, unknown> = {};
    if (dto.name !== undefined) updates.name = dto.name;
    if (dto.slug !== undefined) updates.slug = dto.slug;
    if (dto.description !== undefined) updates.description = dto.description;
    if (dto.logoUrl !== undefined) updates.logo_url = dto.logoUrl;
    if (dto.websiteUrl !== undefined) updates.website_url = dto.websiteUrl;
    if (dto.displayOrder !== undefined) updates.display_order = dto.displayOrder;
    if (dto.isActive !== undefined) updates.is_active = dto.isActive;

    const { error } = await this.serviceClient
      .from('brands')
      .update(updates)
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to update brand: ${error.message}`);
    }

    return this.getById(id);
  }

  /**
   * Delete brand
   */
  async delete(id: string): Promise<void> {
    // Check if brand has products
    const { count } = await this.serviceClient
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('brand_id', id);

    if (count && count > 0) {
      throw new Error('Cannot delete brand with products');
    }

    const { error } = await this.serviceClient
      .from('brands')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete brand: ${error.message}`);
    }
  }

  /**
   * Get popular brands (most products)
   */
  async getPopularBrands(limit = 10): Promise<BrandResponse[]> {
    const { data, error } = await this.serviceClient
      .from('brands')
      .select(`
        *,
        products:products(count)
      `)
      .eq('is_active', true)
      .order('products.count', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to fetch popular brands: ${error.message}`);
    }

    return (data || []).map(brand => ({
      ...this.mapToResponse(brand),
      productCount: brand.products?.[0]?.count || 0,
    }));
  }

  /**
   * Map database record to response
   */
  private mapToResponse(data: any): BrandResponse {
    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description,
      logoUrl: data.logo_url,
      websiteUrl: data.website_url,
      isActive: data.is_active,
      displayOrder: data.display_order,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }
}
