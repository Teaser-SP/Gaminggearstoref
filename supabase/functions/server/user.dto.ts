/**
 * User Profile DTOs
 */

import { z } from "npm:zod@3.22.4";
import { commonSchemas } from "./validation.dto.ts";

// Update Profile DTO
export const UpdateProfileDTOSchema = z.object({
  username: z.string().min(3).max(50).regex(/^[a-zA-Z0-9_]+$/).optional(),
  fullName: z.string().min(2).max(100).optional(),
  phone: commonSchemas.phone.optional(),
  address: z.object({
    street: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    postalCode: z.string().optional(),
  }).optional(),
  preferences: z.object({
    newsletter: z.boolean().optional(),
    notifications: z.boolean().optional(),
    theme: z.enum(['light', 'dark']).optional(),
  }).optional(),
});

export type UpdateProfileDTO = z.infer<typeof UpdateProfileDTOSchema>;

// User Profile Response
export interface UserProfileResponse {
  id: string;
  username: string | null;
  fullName: string | null;
  email: string;
  phone: string | null;
  address: Record<string, string>;
  preferences: Record<string, unknown>;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// List Users Query DTO (Admin)
export const ListUsersQueryDTOSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
  role: z.enum(['customer', 'admin', 'super_admin']).optional(),
  isActive: z.boolean().optional(),
  search: z.string().optional(),
});

export type ListUsersQueryDTO = z.infer<typeof ListUsersQueryDTOSchema>;
