/**
 * Product Moderation Service
 * Status workflow: draft → pending → approved → published → archived
 * Each transition is gated, audited, and stored in product_status_history
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import { logger } from "./logger.util.ts";
import {
  validateDTO,
  StatusTransitionDTOSchema,
  ProductStatus,
  VALID_STATUS_TRANSITIONS,
} from "./product.dto.ts";
import type {
  StatusTransitionDTO,
  ProductStatusType,
  ProductStatusHistoryResponse,
} from "./product.dto.ts";

export class ProductModerationService {
  private serviceClient;

  constructor() {
    this.serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
  }

  // ─── Internal ────────────────────────────────────────────────────────────────

  private async getCurrentProduct(productId: string) {
    const { data, error } = await this.serviceClient
      .from('products')
      .select('id, status, name')
      .eq('id', productId)
      .is('deleted_at', null)
      .single();

    if (error || !data) throw new Error('Product not found');
    return data;
  }

  private async applyTransition(
    productId: string,
    fromStatus: ProductStatusType,
    toStatus: ProductStatusType,
    actorId: string,
    dto: StatusTransitionDTO,
    extraUpdates: Record<string, unknown> = {}
  ): Promise<void> {
    const allowed = VALID_STATUS_TRANSITIONS[fromStatus] ?? [];
    if (!allowed.includes(toStatus)) {
      throw new Error(
        `Invalid status transition: ${fromStatus} → ${toStatus}. Allowed: [${allowed.join(', ')}]`
      );
    }

    const updates: Record<string, unknown> = {
      status: toStatus,
      updated_by: actorId,
      ...extraUpdates,
    };

    const { error: updateError } = await this.serviceClient
      .from('products')
      .update(updates)
      .eq('id', productId);

    if (updateError) throw new Error(`Status update failed: ${updateError.message}`);

    // Record history
    const { error: historyError } = await this.serviceClient
      .from('product_status_history')
      .insert({
        product_id: productId,
        from_status: fromStatus,
        to_status: toStatus,
        changed_by: actorId,
        reason: dto.reason ?? null,
        moderator_notes: dto.moderatorNotes ?? null,
      });

    if (historyError) {
      // Don't fail the transition just because history failed, but log it
      logger.warn('Failed to record status history', { productId, toStatus }, historyError);
    }

    logger.info('Product status changed', {
      productId,
      fromStatus,
      toStatus,
      actorId,
      reason: dto.reason,
    });
  }

  // ─── Workflow Steps ───────────────────────────────────────────────────────────

  /** Admin submits a draft product for moderator review */
  async submitForReview(productId: string, actorId: string, dto: StatusTransitionDTO = {}): Promise<void> {
    validateDTO(StatusTransitionDTOSchema, dto);
    const product = await this.getCurrentProduct(productId);
    await this.applyTransition(
      productId,
      product.status as ProductStatusType,
      ProductStatus.PENDING,
      actorId,
      dto
    );
  }

  /** Moderator or admin approves a pending product */
  async approve(productId: string, actorId: string, dto: StatusTransitionDTO = {}): Promise<void> {
    validateDTO(StatusTransitionDTOSchema, dto);
    const product = await this.getCurrentProduct(productId);
    await this.applyTransition(
      productId,
      product.status as ProductStatusType,
      ProductStatus.APPROVED,
      actorId,
      dto
    );
  }

  /** Moderator or admin rejects a pending product, sending it back to draft */
  async reject(productId: string, actorId: string, dto: StatusTransitionDTO = {}): Promise<void> {
    validateDTO(StatusTransitionDTOSchema, dto);
    if (!dto.reason && !dto.moderatorNotes) {
      throw new Error('A reason or moderator notes are required when rejecting a product');
    }
    const product = await this.getCurrentProduct(productId);
    await this.applyTransition(
      productId,
      product.status as ProductStatusType,
      ProductStatus.DRAFT,
      actorId,
      dto
    );
  }

  /** Admin publishes an approved product (makes it visible to customers) */
  async publish(productId: string, actorId: string, dto: StatusTransitionDTO = {}): Promise<void> {
    validateDTO(StatusTransitionDTOSchema, dto);
    const product = await this.getCurrentProduct(productId);
    await this.applyTransition(
      productId,
      product.status as ProductStatusType,
      ProductStatus.PUBLISHED,
      actorId,
      dto,
      { published_at: new Date().toISOString() }
    );
  }

  /** Admin archives a published product (hides from customers without deleting) */
  async archive(productId: string, actorId: string, dto: StatusTransitionDTO = {}): Promise<void> {
    validateDTO(StatusTransitionDTOSchema, dto);
    const product = await this.getCurrentProduct(productId);
    await this.applyTransition(
      productId,
      product.status as ProductStatusType,
      ProductStatus.ARCHIVED,
      actorId,
      dto,
      { is_active: false }
    );
  }

  /** Admin override: reset any product to draft regardless of current status */
  async resetToDraft(productId: string, actorId: string, dto: StatusTransitionDTO = {}): Promise<void> {
    validateDTO(StatusTransitionDTOSchema, dto);
    const product = await this.getCurrentProduct(productId);

    if (product.status === ProductStatus.DRAFT) {
      throw new Error('Product is already in draft status');
    }

    // Bypass normal transition rules for admin override
    const { error } = await this.serviceClient
      .from('products')
      .update({
        status: ProductStatus.DRAFT,
        is_active: true,
        published_at: null,
        updated_by: actorId,
      })
      .eq('id', productId);

    if (error) throw new Error(`Reset failed: ${error.message}`);

    const { error: historyError } = await this.serviceClient
      .from('product_status_history')
      .insert({
        product_id: productId,
        from_status: product.status,
        to_status: ProductStatus.DRAFT,
        changed_by: actorId,
        reason: dto.reason ?? 'Admin reset to draft',
        moderator_notes: dto.moderatorNotes ?? null,
      });

    if (historyError) {
      logger.warn('Failed to record reset history', { productId }, historyError);
    }

    logger.info('Product reset to draft', { productId, fromStatus: product.status, actorId });
  }

  // ─── History ─────────────────────────────────────────────────────────────────

  async getStatusHistory(productId: string): Promise<ProductStatusHistoryResponse[]> {
    const { data, error } = await this.serviceClient
      .from('product_status_history')
      .select('*')
      .eq('product_id', productId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch status history: ${error.message}`);

    return (data ?? []).map(row => ({
      id: row.id,
      productId: row.product_id,
      fromStatus: row.from_status ?? null,
      toStatus: row.to_status,
      changedBy: row.changed_by,
      reason: row.reason ?? null,
      moderatorNotes: row.moderator_notes ?? null,
      createdAt: row.created_at,
    }));
  }

  async getPendingProducts(page = 1, limit = 20) {
    const offset = (page - 1) * limit;

    const { data, error, count } = await this.serviceClient
      .from('products')
      .select('id, name, slug, price, category_id, brand_id, created_at, updated_at, created_by', { count: 'exact' })
      .eq('status', ProductStatus.PENDING)
      .is('deleted_at', null)
      .order('updated_at', { ascending: true })
      .range(offset, offset + limit - 1);

    if (error) throw new Error(`Failed to fetch pending products: ${error.message}`);

    return {
      products: data ?? [],
      pagination: { page, limit, total: count ?? 0, totalPages: Math.ceil((count ?? 0) / limit) },
    };
  }
}
