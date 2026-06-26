/**
 * Product Images Service
 * Manages product images with primary selection and ordering
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import { logger } from "./logger.util.ts";
import {
  validateDTO,
  CreateProductImageDTOSchema,
  UpdateProductImageDTOSchema,
} from "./product.dto.ts";
import type {
  CreateProductImageDTO,
  UpdateProductImageDTO,
  ProductImageResponse,
} from "./product.dto.ts";

export class ProductImagesService {
  private serviceClient;

  constructor() {
    this.serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
  }

  private mapToResponse(row: any): ProductImageResponse {
    return {
      id: row.id,
      productId: row.product_id,
      url: row.url,
      altText: row.alt_text ?? null,
      isPrimary: row.is_primary ?? false,
      displayOrder: row.display_order ?? 0,
      width: row.width ?? null,
      height: row.height ?? null,
      fileSize: row.file_size ?? null,
      createdAt: row.created_at,
    };
  }

  async getByProduct(productId: string): Promise<ProductImageResponse[]> {
    const { data, error } = await this.serviceClient
      .from('product_images')
      .select('*')
      .eq('product_id', productId)
      .order('is_primary', { ascending: false })
      .order('display_order', { ascending: true });

    if (error) throw new Error(`Failed to fetch images: ${error.message}`);
    return (data ?? []).map(i => this.mapToResponse(i));
  }

  async addImage(productId: string, dto: CreateProductImageDTO, actorId?: string): Promise<ProductImageResponse> {
    const valid = validateDTO(CreateProductImageDTOSchema, dto);

    // If this is primary, clear the current primary first
    if (valid.isPrimary) {
      await this.serviceClient
        .from('product_images')
        .update({ is_primary: false })
        .eq('product_id', productId)
        .eq('is_primary', true);
    }

    // If no images exist yet, make the first one primary automatically
    const { count } = await this.serviceClient
      .from('product_images')
      .select('*', { count: 'exact', head: true })
      .eq('product_id', productId);

    const isPrimary = valid.isPrimary || count === 0;

    const { data, error } = await this.serviceClient
      .from('product_images')
      .insert({
        product_id: productId,
        url: valid.url,
        alt_text: valid.altText ?? null,
        is_primary: isPrimary,
        display_order: valid.displayOrder,
        width: valid.width ?? null,
        height: valid.height ?? null,
        file_size: valid.fileSize ?? null,
      })
      .select()
      .single();

    if (error) {
      logger.error('Failed to add image', { productId }, error);
      throw new Error(`Failed to add image: ${error.message}`);
    }

    logger.info('Product image added', { productId, imageId: data.id, isPrimary, actorId });
    return this.mapToResponse(data);
  }

  async updateImage(imageId: string, dto: UpdateProductImageDTO, actorId?: string): Promise<ProductImageResponse> {
    const valid = validateDTO(UpdateProductImageDTOSchema, dto);

    // Get current image to find productId
    const { data: existing, error: fetchError } = await this.serviceClient
      .from('product_images')
      .select('product_id, is_primary')
      .eq('id', imageId)
      .single();

    if (fetchError || !existing) throw new Error('Image not found');

    // Clear primary on siblings if promoting this one
    if (valid.isPrimary && !existing.is_primary) {
      await this.serviceClient
        .from('product_images')
        .update({ is_primary: false })
        .eq('product_id', existing.product_id)
        .eq('is_primary', true);
    }

    const updates: Record<string, unknown> = {};
    if (valid.url !== undefined) updates.url = valid.url;
    if (valid.altText !== undefined) updates.alt_text = valid.altText;
    if (valid.isPrimary !== undefined) updates.is_primary = valid.isPrimary;
    if (valid.displayOrder !== undefined) updates.display_order = valid.displayOrder;
    if (valid.width !== undefined) updates.width = valid.width;
    if (valid.height !== undefined) updates.height = valid.height;
    if (valid.fileSize !== undefined) updates.file_size = valid.fileSize;

    const { data, error } = await this.serviceClient
      .from('product_images')
      .update(updates)
      .eq('id', imageId)
      .select()
      .single();

    if (error || !data) throw new Error(`Failed to update image: ${error?.message}`);

    logger.info('Product image updated', { imageId, actorId });
    return this.mapToResponse(data);
  }

  async deleteImage(imageId: string, actorId?: string): Promise<void> {
    // Get image info before deleting
    const { data: image, error: fetchError } = await this.serviceClient
      .from('product_images')
      .select('product_id, is_primary')
      .eq('id', imageId)
      .single();

    if (fetchError || !image) throw new Error('Image not found');

    const { error } = await this.serviceClient
      .from('product_images')
      .delete()
      .eq('id', imageId);

    if (error) throw new Error(`Failed to delete image: ${error.message}`);

    // If deleted image was primary, promote the next by display_order
    if (image.is_primary) {
      const { data: next } = await this.serviceClient
        .from('product_images')
        .select('id')
        .eq('product_id', image.product_id)
        .order('display_order', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (next) {
        await this.serviceClient
          .from('product_images')
          .update({ is_primary: true })
          .eq('id', next.id);
      }
    }

    logger.info('Product image deleted', { imageId, wasPrimary: image.is_primary, actorId });
  }

  async setPrimary(imageId: string, actorId?: string): Promise<ProductImageResponse> {
    const { data: image, error: fetchError } = await this.serviceClient
      .from('product_images')
      .select('product_id')
      .eq('id', imageId)
      .single();

    if (fetchError || !image) throw new Error('Image not found');

    // Clear existing primary
    await this.serviceClient
      .from('product_images')
      .update({ is_primary: false })
      .eq('product_id', image.product_id)
      .eq('is_primary', true);

    const { data, error } = await this.serviceClient
      .from('product_images')
      .update({ is_primary: true })
      .eq('id', imageId)
      .select()
      .single();

    if (error || !data) throw new Error(`Failed to set primary image: ${error?.message}`);

    logger.info('Primary image set', { imageId, productId: image.product_id, actorId });
    return this.mapToResponse(data);
  }

  async reorder(productId: string, orderedImageIds: string[], actorId?: string): Promise<ProductImageResponse[]> {
    if (!Array.isArray(orderedImageIds) || orderedImageIds.length === 0) {
      throw new Error('orderedImageIds must be a non-empty array');
    }

    for (let i = 0; i < orderedImageIds.length; i++) {
      await this.serviceClient
        .from('product_images')
        .update({ display_order: i })
        .eq('id', orderedImageIds[i])
        .eq('product_id', productId);
    }

    logger.info('Product images reordered', { productId, count: orderedImageIds.length, actorId });
    return this.getByProduct(productId);
  }
}
