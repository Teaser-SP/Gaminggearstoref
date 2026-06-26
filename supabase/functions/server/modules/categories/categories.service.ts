/**
 * Categories Service
 * Manages product categories
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import type { CreateCategoryDTO, UpdateCategoryDTO, CategoryResponse } from "../../dto/category.dto.ts";
import { validateDTO, CreateCategoryDTOSchema, UpdateCategoryDTOSchema } from "../../dto/category.dto.ts";

export class CategoriesService {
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
   * Create new category
   */
  async create(dto: CreateCategoryDTO): Promise<CategoryResponse> {
    validateDTO(CreateCategoryDTOSchema, dto);

    const slug = dto.slug || this.generateSlug(dto.name);

    const { data, error } = await this.serviceClient
      .from('categories')
      .insert({
        name: dto.name,
        slug,
        description: dto.description,
        parent_id: dto.parentId,
        image_url: dto.imageUrl,
        display_order: dto.displayOrder,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create category: ${error.message}`);
    }

    return this.mapToResponse(data);
  }

  /**
   * Get category by ID
   */
  async getById(id: string): Promise<CategoryResponse> {
    const { data, error } = await this.serviceClient
      .from('categories')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      throw new Error(`Failed to fetch category: ${error.message}`);
    }

    if (!data) {
      throw new Error('Category not found');
    }

    // Get product count
    const { count } = await this.serviceClient
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('category_id', id);

    return {
      ...this.mapToResponse(data),
      productCount: count || 0,
    };
  }

  /**
   * Get category by slug
   */
  async getBySlug(slug: string): Promise<CategoryResponse> {
    const { data, error } = await this.serviceClient
      .from('categories')
      .select('*')
      .eq('slug', slug)
      .single();

    if (error) {
      throw new Error(`Failed to fetch category: ${error.message}`);
    }

    if (!data) {
      throw new Error('Category not found');
    }

    return this.mapToResponse(data);
  }

  /**
   * List categories with filters
   */
  async list(page = 1, limit = 20, filters?: {
    parentId?: string;
    isActive?: boolean;
    search?: string;
  }) {
    let query = this.serviceClient
      .from('categories')
      .select('*', { count: 'exact' });

    // Apply filters
    if (filters?.parentId !== undefined) {
      if (filters.parentId === null) {
        query = query.is('parent_id', null);
      } else {
        query = query.eq('parent_id', filters.parentId);
      }
    }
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
      throw new Error(`Failed to list categories: ${error.message}`);
    }

    return {
      categories: (data || []).map(cat => this.mapToResponse(cat)),
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    };
  }

  /**
   * Update category
   */
  async update(id: string, dto: UpdateCategoryDTO): Promise<CategoryResponse> {
    validateDTO(UpdateCategoryDTOSchema, dto);

    const updates: Record<string, unknown> = {};
    if (dto.name !== undefined) updates.name = dto.name;
    if (dto.slug !== undefined) updates.slug = dto.slug;
    if (dto.description !== undefined) updates.description = dto.description;
    if (dto.parentId !== undefined) updates.parent_id = dto.parentId;
    if (dto.imageUrl !== undefined) updates.image_url = dto.imageUrl;
    if (dto.displayOrder !== undefined) updates.display_order = dto.displayOrder;
    if (dto.isActive !== undefined) updates.is_active = dto.isActive;

    const { error } = await this.serviceClient
      .from('categories')
      .update(updates)
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to update category: ${error.message}`);
    }

    return this.getById(id);
  }

  /**
   * Delete category
   */
  async delete(id: string): Promise<void> {
    // Check if category has products
    const { count } = await this.serviceClient
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('category_id', id);

    if (count && count > 0) {
      throw new Error('Cannot delete category with products');
    }

    // Check if category has children
    const { count: childCount } = await this.serviceClient
      .from('categories')
      .select('*', { count: 'exact', head: true })
      .eq('parent_id', id);

    if (childCount && childCount > 0) {
      throw new Error('Cannot delete category with subcategories');
    }

    const { error } = await this.serviceClient
      .from('categories')
      .delete()
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to delete category: ${error.message}`);
    }
  }

  /**
   * Get category tree (hierarchical structure)
   */
  async getTree(): Promise<CategoryResponse[]> {
    const { data, error } = await this.serviceClient
      .from('categories')
      .select('*')
      .is('parent_id', null)
      .eq('is_active', true)
      .order('display_order')
      .order('name');

    if (error) {
      throw new Error(`Failed to fetch category tree: ${error.message}`);
    }

    const categories = await Promise.all(
      (data || []).map(async (cat) => {
        const children = await this.getChildren(cat.id);
        return {
          ...this.mapToResponse(cat),
          children,
        };
      })
    );

    return categories;
  }

  /**
   * Get child categories
   */
  private async getChildren(parentId: string): Promise<CategoryResponse[]> {
    const { data, error } = await this.serviceClient
      .from('categories')
      .select('*')
      .eq('parent_id', parentId)
      .eq('is_active', true)
      .order('display_order')
      .order('name');

    if (error) return [];

    return (data || []).map(cat => this.mapToResponse(cat));
  }

  /**
   * Map database record to response
   */
  private mapToResponse(data: any): CategoryResponse {
    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description,
      parentId: data.parent_id,
      imageUrl: data.image_url,
      isActive: data.is_active,
      displayOrder: data.display_order,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }
}
