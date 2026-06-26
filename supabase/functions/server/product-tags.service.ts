/**
 * Product Tags Service
 * Normalized tag management for products
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import { logger } from "./logger.util.ts";
import { validateDTO, AddProductTagsDTOSchema } from "./product.dto.ts";
import type { AddProductTagsDTO, ProductTagResponse } from "./product.dto.ts";

export class ProductTagsService {
  private serviceClient;

  constructor() {
    this.serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
  }

  async getByProduct(productId: string): Promise<ProductTagResponse[]> {
    const { data, error } = await this.serviceClient
      .from('product_tags')
      .select('*')
      .eq('product_id', productId)
      .order('tag', { ascending: true });

    if (error) throw new Error(`Failed to fetch tags: ${error.message}`);
    return (data ?? []).map(t => ({ id: t.id, productId: t.product_id, tag: t.tag }));
  }

  async addTags(productId: string, dto: AddProductTagsDTO, actorId?: string): Promise<ProductTagResponse[]> {
    const valid = validateDTO(AddProductTagsDTOSchema, dto);

    const rows = valid.tags.map(tag => ({ product_id: productId, tag }));

    const { data, error } = await this.serviceClient
      .from('product_tags')
      .upsert(rows, { onConflict: 'product_id,tag' })
      .select();

    if (error) throw new Error(`Failed to add tags: ${error.message}`);

    logger.info('Product tags added', { productId, tags: valid.tags, actorId });
    return (data ?? []).map(t => ({ id: t.id, productId: t.product_id, tag: t.tag }));
  }

  async removeTag(productId: string, tag: string, actorId?: string): Promise<void> {
    const { error } = await this.serviceClient
      .from('product_tags')
      .delete()
      .eq('product_id', productId)
      .eq('tag', tag.toLowerCase());

    if (error) throw new Error(`Failed to remove tag: ${error.message}`);
    logger.info('Product tag removed', { productId, tag, actorId });
  }

  async setTags(productId: string, tags: string[], actorId?: string): Promise<ProductTagResponse[]> {
    // Atomically replace all tags for a product
    const { error: deleteError } = await this.serviceClient
      .from('product_tags')
      .delete()
      .eq('product_id', productId);

    if (deleteError) throw new Error(`Failed to clear tags: ${deleteError.message}`);

    if (tags.length === 0) return [];

    const normalized = [...new Set(tags.map(t => t.toLowerCase().trim()).filter(t => t.length > 0))];
    const rows = normalized.map(tag => ({ product_id: productId, tag }));

    const { data, error } = await this.serviceClient
      .from('product_tags')
      .insert(rows)
      .select();

    if (error) throw new Error(`Failed to set tags: ${error.message}`);

    logger.info('Product tags replaced', { productId, count: normalized.length, actorId });
    return (data ?? []).map(t => ({ id: t.id, productId: t.product_id, tag: t.tag }));
  }
}
