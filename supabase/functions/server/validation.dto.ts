/**
 * DTO Validation Utilities
 * Uses Zod for runtime type validation
 */

import { z } from "npm:zod@3.22.4";

/**
 * Base response wrapper
 */
export const createSuccessResponse = <T>(data: T, message?: string) => ({
  success: true,
  data,
  message,
});

export const createErrorResponse = (message: string, errors?: unknown) => ({
  success: false,
  error: message,
  errors,
});

/**
 * Validation helper
 */
export const validateDTO = <T>(schema: z.ZodSchema<T>, data: unknown): T => {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error(JSON.stringify({
        message: "Validation failed",
        errors: error.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message,
        })),
      }));
    }
    throw error;
  }
};

/**
 * Common validation schemas
 */
export const commonSchemas = {
  uuid: z.string().uuid(),
  email: z.string().email(),
  password: z.string().min(12).regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    "Password must contain uppercase, lowercase, number, and special character"
  ),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number"),
  url: z.string().url(),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format"),
  nonEmptyString: z.string().min(1, "Cannot be empty"),
  positiveNumber: z.number().positive(),
  nonNegativeNumber: z.number().nonnegative(),
  pagination: z.object({
    page: z.number().int().positive().default(1),
    limit: z.number().int().positive().max(100).default(20),
  }),
};

/**
 * Date validation helpers
 */
export const dateSchemas = {
  futureDate: z.string().datetime().refine(
    (date) => new Date(date) > new Date(),
    "Date must be in the future"
  ),
  pastDate: z.string().datetime().refine(
    (date) => new Date(date) < new Date(),
    "Date must be in the past"
  ),
};
