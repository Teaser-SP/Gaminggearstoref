/**
 * Category DTOs
 */

import { z } from "npm:zod@3.22.4";
import { commonSchemas } from "./validation.dto.ts";

// Create Category DTO
export const CreateCategoryDTOSchema = z.object({
  name: commonSchemas.nonEmptyString.max(100),
  slug: commonSchemas.slug.max(100).optional(),
  description: z.string().max(500).optional(),
  parentId: commonSchemas.uuid.optional(),
  imageUrl: commonSchemas.url.optional(),
  displayOrder: z.number().int().nonnegative().default(0),
});

export type CreateCategoryDTO = z.infer<typeof CreateCategoryDTOSchema>;

// Update Category DTO
export const UpdateCategoryDTOSchema = z.object({
  name: commonSchemas.nonEmptyString.max(100).optional(),
  slug: commonSchemas.slug.max(100).optional(),
  description: z.string().max(500).optional(),
  parentId: commonSchemas.uuid.nullable().optional(),
  imageUrl: commonSchemas.url.nullable().optional(),
  displayOrder: z.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
});

export type UpdateCategoryDTO = z.infer<typeof UpdateCategoryDTOSchema>;

// Category Response
export interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  imageUrl: string | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  // Computed fields
  productCount?: number;
  children?: CategoryResponse[];
}

// List Categories Query DTO
export const ListCategoriesQueryDTOSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
  parentId: commonSchemas.uuid.optional(),
  isActive: z.boolean().optional(),
  search: z.string().optional(),
});

export type ListCategoriesQueryDTO = z.infer<typeof ListCategoriesQueryDTOSchema>;
