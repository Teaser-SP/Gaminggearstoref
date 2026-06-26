/**
 * Audit Log DTOs
 */

import { z } from "npm:zod";
import { commonSchemas } from "./validation.dto.ts";

/**
 * Audit action types
 */
export type AuditAction = 'INSERT' | 'UPDATE' | 'DELETE';

/**
 * Create Audit Log DTO
 */
export const CreateAuditLogDTOSchema = z.object({
  tableName: z.string().min(1).max(100),
  action: z.enum(['INSERT', 'UPDATE', 'DELETE']),
  recordId: commonSchemas.uuid,
  userId: commonSchemas.uuid.optional(),
  oldData: z.record(z.any()).optional(),
  newData: z.record(z.any()).optional(),
  ipAddress: z.string().max(45).optional(),
  userAgent: z.string().max(500).optional(),
});

export type CreateAuditLogDTO = z.infer<typeof CreateAuditLogDTOSchema>;

/**
 * Audit Log Response
 */
export interface AuditLogResponse {
  id: string;
  tableName: string;
  action: AuditAction;
  recordId: string;
  userId?: string;
  oldData?: Record<string, any>;
  newData?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

/**
 * List Audit Logs Query DTO
 */
export const ListAuditLogsQueryDTOSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
  tableName: z.string().optional(),
  action: z.enum(['INSERT', 'UPDATE', 'DELETE']).optional(),
  userId: commonSchemas.uuid.optional(),
  recordId: commonSchemas.uuid.optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

export type ListAuditLogsQueryDTO = z.infer<typeof ListAuditLogsQueryDTOSchema>;
