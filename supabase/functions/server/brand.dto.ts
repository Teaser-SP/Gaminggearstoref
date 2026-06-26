/**
 * Brand DTOs
 */

import { z } from "npm:zod";
import { commonSchemas } from "./validation.dto.ts";

/**
 * Create Brand DTO
 */
export const CreateBrandDTOSchema = z.object({
  name: z.string().min(1).max(100),
  slug: commonSchemas.slug.optional(),
  description: z.string().max(500).optional(),
  logoUrl: commonSchemas.url.optional(),
  websiteUrl: commonSchemas.url.optional(),
  displayOrder: z.number().int().min(0).default(0),
});

export type CreateBrandDTO = z.infer<typeof CreateBrandDTOSchema>;

/**
 * Update Brand DTO
 */
export const UpdateBrandDTOSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  slug: commonSchemas.slug.optional(),
  description: z.string().max(500).optional(),
  logoUrl: commonSchemas.url.optional(),
  websiteUrl: commonSchemas.url.optional(),
  displayOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export type UpdateBrandDTO = z.infer<typeof UpdateBrandDTOSchema>;

/**
 * Brand Response
 */
export interface BrandResponse {
  id: string;
  name: string;
  slug: string;
  description?: string;
  logoUrl?: string;
  websiteUrl?: string;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  productCount?: number;
}

/**
 * List Brands Query DTO
 */
export const ListBrandsQueryDTOSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
  isActive: z.boolean().optional(),
  search: z.string().optional(),
});

export type ListBrandsQueryDTO = z.infer<typeof ListBrandsQueryDTOSchema>;
