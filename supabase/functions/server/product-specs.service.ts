/**
 * Product Specifications Service
 * Key-value specs with optional grouping and ordering
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import { logger } from "./logger.util.ts";
import {
  validateDTO,
  CreateProductSpecDTOSchema,
  UpdateProductSpecDTOSchema,
  SetProductSpecsDTOSchema,
} from "./product.dto.ts";
import type {
  CreateProductSpecDTO,
  UpdateProductSpecDTO,
  SetProductSpecsDTO,
  ProductSpecResponse,
} from "./product.dto.ts";

export class ProductSpecsService {
  private serviceClient;

  constructor() {
    this.serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
  }

  private mapToResponse(row: any): ProductSpecResponse {
    return {
      id: row.id,
      productId: row.product_id,
      specKey: row.spec_key,
      specValue: row.spec_value,
      specGroup: row.spec_group ?? null,
      displayOrder: row.display_order ?? 0,
      createdAt: row.created_at,
    };
  }

  async getByProduct(productId: string): Promise<ProductSpecResponse[]> {
    const { data, error } = await this.serviceClient
      .from('product_specs')
      .select('*')
      .eq('product_id', productId)
      .order('spec_group', { ascending: true, nullsFirst: true })
      .order('display_order', { ascending: true });

    if (error) throw new Error(`Failed to fetch specs: ${error.message}`);
    return (data ?? []).map(s => this.mapToResponse(s));
  }

  async getGrouped(productId: string): Promise<Record<string, ProductSpecResponse[]>> {
    const specs = await this.getByProduct(productId);
    const grouped: Record<string, ProductSpecResponse[]> = {};

    for (const spec of specs) {
      const group = spec.specGroup ?? 'General';
      if (!grouped[group]) grouped[group] = [];
      grouped[group].push(spec);
    }

    return grouped;
  }

  async addSpec(productId: string, dto: CreateProductSpecDTO, actorId?: string): Promise<ProductSpecResponse> {
    const valid = validateDTO(CreateProductSpecDTOSchema, dto);

    const { data, error } = await this.serviceClient
      .from('product_specs')
      .insert({
        product_id: productId,
        spec_key: valid.specKey,
        spec_value: valid.specValue,
        spec_group: valid.specGroup ?? null,
        display_order: valid.displayOrder,
      })
      .select()
      .single();

    if (error) {
      logger.error('Failed to add spec', { productId }, error);
      throw new Error(`Failed to add spec: ${error.message}`);
    }

    logger.info('Product spec added', { productId, specKey: valid.specKey, actorId });
    return this.mapToResponse(data);
  }

  async updateSpec(specId: string, dto: UpdateProductSpecDTO, actorId?: string): Promise<ProductSpecResponse> {
    const valid = validateDTO(UpdateProductSpecDTOSchema, dto);

    const updates: Record<string, unknown> = {};
    if (valid.specKey !== undefined) updates.spec_key = valid.specKey;
    if (valid.specValue !== undefined) updates.spec_value = valid.specValue;
    if (valid.specGroup !== undefined) updates.spec_group = valid.specGroup;
    if (valid.displayOrder !== undefined) updates.display_order = valid.displayOrder;

    const { data, error } = await this.serviceClient
      .from('product_specs')
      .update(updates)
      .eq('id', specId)
      .select()
      .single();

    if (error || !data) throw new Error(`Spec not found or update failed: ${error?.message}`);

    logger.info('Product spec updated', { specId, actorId });
    return this.mapToResponse(data);
  }

  async deleteSpec(specId: string, actorId?: string): Promise<void> {
    const { error } = await this.serviceClient
      .from('product_specs')
      .delete()
      .eq('id', specId);

    if (error) throw new Error(`Failed to delete spec: ${error.message}`);
    logger.info('Product spec deleted', { specId, actorId });
  }

  // Replace all specs for a product atomically
  async setSpecs(productId: string, dto: SetProductSpecsDTO, actorId?: string): Promise<ProductSpecResponse[]> {
    const valid = validateDTO(SetProductSpecsDTOSchema, dto);

    // Delete all existing specs first
    const { error: deleteError } = await this.serviceClient
      .from('product_specs')
      .delete()
      .eq('product_id', productId);

    if (deleteError) throw new Error(`Failed to clear specs: ${deleteError.message}`);

    if (valid.specs.length === 0) return [];

    const rows = valid.specs.map(s => ({
      product_id: productId,
      spec_key: s.specKey,
      spec_value: s.specValue,
      spec_group: s.specGroup ?? null,
      display_order: s.displayOrder,
    }));

    const { data, error } = await this.serviceClient
      .from('product_specs')
      .insert(rows)
      .select();

    if (error) throw new Error(`Failed to insert specs: ${error.message}`);

    logger.info('Product specs replaced', { productId, count: valid.specs.length, actorId });
    return (data ?? []).map(s => this.mapToResponse(s));
  }
}
