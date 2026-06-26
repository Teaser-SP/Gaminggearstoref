/**
 * Audit Logs Service
 * Manages audit logs and compliance tracking
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import type { CreateAuditLogDTO, AuditLogResponse, AuditAction } from "../../dto/audit.dto.ts";
import { validateDTO, CreateAuditLogDTOSchema } from "../../dto/audit.dto.ts";

export class AuditService {
  private serviceClient;

  constructor() {
    this.serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
  }

  /**
   * Create audit log entry manually
   * Note: Most audit logs are created automatically via database triggers
   */
  async create(dto: CreateAuditLogDTO): Promise<AuditLogResponse> {
    validateDTO(CreateAuditLogDTOSchema, dto);

    const { data, error } = await this.serviceClient
      .from('audit_logs')
      .insert({
        table_name: dto.tableName,
        action: dto.action,
        record_id: dto.recordId,
        user_id: dto.userId,
        old_data: dto.oldData,
        new_data: dto.newData,
        ip_address: dto.ipAddress,
        user_agent: dto.userAgent,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create audit log: ${error.message}`);
    }

    return this.mapToResponse(data);
  }

  /**
   * Get audit log by ID
   */
  async getById(id: string): Promise<AuditLogResponse> {
    const { data, error } = await this.serviceClient
      .from('audit_logs')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      throw new Error(`Failed to fetch audit log: ${error.message}`);
    }

    if (!data) {
      throw new Error('Audit log not found');
    }

    return this.mapToResponse(data);
  }

  /**
   * List audit logs with filters
   */
  async list(page = 1, limit = 20, filters?: {
    tableName?: string;
    action?: AuditAction;
    userId?: string;
    recordId?: string;
    startDate?: string;
    endDate?: string;
  }) {
    let query = this.serviceClient
      .from('audit_logs')
      .select('*', { count: 'exact' });

    // Apply filters
    if (filters?.tableName) {
      query = query.eq('table_name', filters.tableName);
    }
    if (filters?.action) {
      query = query.eq('action', filters.action);
    }
    if (filters?.userId) {
      query = query.eq('user_id', filters.userId);
    }
    if (filters?.recordId) {
      query = query.eq('record_id', filters.recordId);
    }
    if (filters?.startDate) {
      query = query.gte('created_at', filters.startDate);
    }
    if (filters?.endDate) {
      query = query.lte('created_at', filters.endDate);
    }

    const offset = (page - 1) * limit;
    const { data, error, count } = await query
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to list audit logs: ${error.message}`);
    }

    return {
      logs: (data || []).map(log => this.mapToResponse(log)),
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    };
  }

  /**
   * Get audit trail for a specific record
   */
  async getRecordHistory(tableName: string, recordId: string): Promise<AuditLogResponse[]> {
    const { data, error } = await this.serviceClient
      .from('audit_logs')
      .select('*')
      .eq('table_name', tableName)
      .eq('record_id', recordId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch record history: ${error.message}`);
    }

    return (data || []).map(log => this.mapToResponse(log));
  }

  /**
   * Get user activity logs
   */
  async getUserActivity(userId: string, page = 1, limit = 20): Promise<{
    logs: AuditLogResponse[];
    pagination: any;
  }> {
    const offset = (page - 1) * limit;
    const { data, error, count } = await this.serviceClient
      .from('audit_logs')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch user activity: ${error.message}`);
    }

    return {
      logs: (data || []).map(log => this.mapToResponse(log)),
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    };
  }

  /**
   * Get audit statistics
   */
  async getStats(filters?: {
    startDate?: string;
    endDate?: string;
    tableName?: string;
  }) {
    let query = this.serviceClient
      .from('audit_logs')
      .select('action, table_name, user_id');

    if (filters?.startDate) {
      query = query.gte('created_at', filters.startDate);
    }
    if (filters?.endDate) {
      query = query.lte('created_at', filters.endDate);
    }
    if (filters?.tableName) {
      query = query.eq('table_name', filters.tableName);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get audit stats: ${error.message}`);
    }

    const stats = {
      total: data?.length || 0,
      byAction: {
        INSERT: data?.filter(l => l.action === 'INSERT').length || 0,
        UPDATE: data?.filter(l => l.action === 'UPDATE').length || 0,
        DELETE: data?.filter(l => l.action === 'DELETE').length || 0,
      },
      byTable: {} as Record<string, number>,
      uniqueUsers: new Set(data?.map(l => l.user_id).filter(Boolean)).size,
    };

    // Count by table
    data?.forEach(log => {
      stats.byTable[log.table_name] = (stats.byTable[log.table_name] || 0) + 1;
    });

    return stats;
  }

  /**
   * Get recent changes (last N records)
   */
  async getRecentChanges(limit = 50, tableName?: string): Promise<AuditLogResponse[]> {
    let query = this.serviceClient
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (tableName) {
      query = query.eq('table_name', tableName);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch recent changes: ${error.message}`);
    }

    return (data || []).map(log => this.mapToResponse(log));
  }

  /**
   * Delete old audit logs (data retention)
   * Caution: This permanently removes audit history
   */
  async purgeOldLogs(olderThanDays: number): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const { data, error } = await this.serviceClient
      .from('audit_logs')
      .delete()
      .lt('created_at', cutoffDate.toISOString())
      .select('id');

    if (error) {
      throw new Error(`Failed to purge old logs: ${error.message}`);
    }

    return data?.length || 0;
  }

  /**
   * Export audit logs to JSON
   */
  async exportLogs(filters?: {
    startDate?: string;
    endDate?: string;
    tableName?: string;
    userId?: string;
  }): Promise<AuditLogResponse[]> {
    let query = this.serviceClient
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters?.startDate) {
      query = query.gte('created_at', filters.startDate);
    }
    if (filters?.endDate) {
      query = query.lte('created_at', filters.endDate);
    }
    if (filters?.tableName) {
      query = query.eq('table_name', filters.tableName);
    }
    if (filters?.userId) {
      query = query.eq('user_id', filters.userId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to export logs: ${error.message}`);
    }

    return (data || []).map(log => this.mapToResponse(log));
  }

  /**
   * Map database record to response
   */
  private mapToResponse(data: any): AuditLogResponse {
    return {
      id: data.id,
      tableName: data.table_name,
      action: data.action,
      recordId: data.record_id,
      userId: data.user_id,
      oldData: data.old_data,
      newData: data.new_data,
      ipAddress: data.ip_address,
      userAgent: data.user_agent,
      createdAt: data.created_at,
    };
  }
}
