/**
 * Product DTOs
 */

import { z } from "npm:zod@3.22.4";
import { commonSchemas } from "./validation.dto.ts";

// Create Product DTO
export const CreateProductDTOSchema = z.object({
  name: commonSchemas.nonEmptyString.max(200),
  slug: commonSchemas.slug.max(200).optional(),
  description: z.string().optional(),
  shortDescription: z.string().max(500).optional(),

  // Pricing
  price: commonSchemas.positiveNumber,
  compareAtPrice: commonSchemas.positiveNumber.optional(),
  costPrice: commonSchemas.nonNegativeNumber.optional(),

  // Inventory
  sku: z.string().max(100).optional(),
  stock: commonSchemas.nonNegativeNumber.default(0),
  lowStockThreshold: commonSchemas.nonNegativeNumber.default(10),
  trackInventory: z.boolean().default(true),
  allowBackorder: z.boolean().default(false),

  // Media
  imageUrl: commonSchemas.url.optional(),
  images: z.array(commonSchemas.url).default([]),

  // Categorization
  categoryId: commonSchemas.uuid.optional(),
  brand: z.string().max(100).optional(),
  tags: z.array(z.string()).default([]),

  // Specifications
  specifications: z.record(z.string()).default({}),
  features: z.array(z.string()).default([]),
  inTheBox: z.array(z.string()).default([]),

  // Details
  warranty: z.string().optional(),
  compatibility: z.array(z.string()).default([]),
  highlights: z.array(z.string()).default([]),

  // SEO
  metaTitle: z.string().max(100).optional(),
  metaDescription: z.string().max(200).optional(),
  metaKeywords: z.array(z.string()).default([]),

  // Status
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export type CreateProductDTO = z.infer<typeof CreateProductDTOSchema>;

// Update Product DTO
export const UpdateProductDTOSchema = CreateProductDTOSchema.partial();

export type UpdateProductDTO = z.infer<typeof UpdateProductDTOSchema>;

// Product Response
export interface ProductResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  shortDescription: string | null;
  price: number;
  compareAtPrice: number | null;
  costPrice: number | null;
  sku: string | null;
  stock: number;
  lowStockThreshold: number;
  trackInventory: boolean;
  allowBackorder: boolean;
  imageUrl: string | null;
  images: string[];
  categoryId: string | null;
  brand: string | null;
  tags: string[];
  specifications: Record<string, string>;
  features: string[];
  inTheBox: string[];
  warranty: string | null;
  compatibility: string[];
  highlights: string[];
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string[];
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  // Computed
  category?: {
    id: string;
    name: string;
    slug: string;
  };
  inStock?: boolean;
  discountPercentage?: number;
}

// List Products Query DTO
export const ListProductsQueryDTOSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
  categoryId: commonSchemas.uuid.optional(),
  brand: z.string().optional(),
  minPrice: commonSchemas.nonNegativeNumber.optional(),
  maxPrice: commonSchemas.nonNegativeNumber.optional(),
  inStock: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  search: z.string().optional(),
  sortBy: z.enum(['name', 'price', 'createdAt', 'stock']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type ListProductsQueryDTO = z.infer<typeof ListProductsQueryDTOSchema>;

// Bulk Update Stock DTO
export const BulkUpdateStockDTOSchema = z.object({
  updates: z.array(z.object({
    productId: commonSchemas.uuid,
    stock: commonSchemas.nonNegativeNumber,
  })),
});

export type BulkUpdateStockDTO = z.infer<typeof BulkUpdateStockDTOSchema>;
