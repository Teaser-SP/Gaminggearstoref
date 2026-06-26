/**
 * Audit Logs Routes
 * Audit log viewing endpoints (Admin only)
 */

import { Hono } from "npm:hono";
import { AuditService } from "../modules/index.ts";
import { requireAdmin } from "../middleware/auth.middleware.ts";
import type { Context } from "npm:hono";

export const auditRouter = new Hono();
const auditService = new AuditService();

// All audit routes require admin access
auditRouter.use('*', requireAdmin);

/**
 * GET /audit
 * List audit logs with filters
 */
auditRouter.get('/', async (c: Context) => {
  try {
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');

    const filters = {
      tableName: c.req.query('tableName'),
      action: c.req.query('action') as 'INSERT' | 'UPDATE' | 'DELETE' | undefined,
      userId: c.req.query('userId'),
      recordId: c.req.query('recordId'),
      startDate: c.req.query('startDate'),
      endDate: c.req.query('endDate'),
    };

    const result = await auditService.list(page, limit, filters);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    console.error('List audit logs error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /audit/recent
 * Get recent changes
 */
auditRouter.get('/recent', async (c: Context) => {
  try {
    const limit = parseInt(c.req.query('limit') || '50');
    const tableName = c.req.query('tableName');

    const logs = await auditService.getRecentChanges(limit, tableName);
    return c.json({ success: true, data: logs });
  } catch (error: any) {
    console.error('Get recent changes error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /audit/stats
 * Get audit statistics
 */
auditRouter.get('/stats', async (c: Context) => {
  try {
    const filters = {
      startDate: c.req.query('startDate'),
      endDate: c.req.query('endDate'),
      tableName: c.req.query('tableName'),
    };

    const stats = await auditService.getStats(filters);
    return c.json({ success: true, data: stats });
  } catch (error: any) {
    console.error('Get audit stats error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /audit/:id
 * Get audit log by ID
 */
auditRouter.get('/:id', async (c: Context) => {
  try {
    const id = c.req.param('id');
    const log = await auditService.getById(id);
    return c.json({ success: true, data: log });
  } catch (error: any) {
    console.error('Get audit log error:', error);
    return c.json({ success: false, error: error.message }, 404);
  }
});

/**
 * GET /audit/record/:tableName/:recordId
 * Get audit trail for specific record
 */
auditRouter.get('/record/:tableName/:recordId', async (c: Context) => {
  try {
    const tableName = c.req.param('tableName');
    const recordId = c.req.param('recordId');

    const history = await auditService.getRecordHistory(tableName, recordId);
    return c.json({ success: true, data: history });
  } catch (error: any) {
    console.error('Get record history error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /audit/user/:userId
 * Get user activity logs
 */
auditRouter.get('/user/:userId', async (c: Context) => {
  try {
    const userId = c.req.param('userId');
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');

    const result = await auditService.getUserActivity(userId, page, limit);
    return c.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Get user activity error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * GET /audit/export
 * Export audit logs
 */
auditRouter.get('/export', async (c: Context) => {
  try {
    const filters = {
      startDate: c.req.query('startDate'),
      endDate: c.req.query('endDate'),
      tableName: c.req.query('tableName'),
      userId: c.req.query('userId'),
    };

    const logs = await auditService.exportLogs(filters);
    return c.json({ success: true, data: logs });
  } catch (error: any) {
    console.error('Export audit logs error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * POST /audit
 * Create audit log manually (for custom events)
 */
auditRouter.post('/', async (c: Context) => {
  try {
    const body = await c.req.json();
    const log = await auditService.create(body);
    return c.json({ success: true, data: log }, 201);
  } catch (error: any) {
    console.error('Create audit log error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

/**
 * DELETE /audit/purge
 * Purge old audit logs (use with caution)
 */
auditRouter.delete('/purge', async (c: Context) => {
  try {
    const olderThanDays = parseInt(c.req.query('olderThanDays') || '365');

    if (olderThanDays < 90) {
      return c.json({ success: false, error: 'Cannot purge logs newer than 90 days' }, 400);
    }

    const deletedCount = await auditService.purgeOldLogs(olderThanDays);
    return c.json({ success: true, message: `Purged ${deletedCount} old logs` });
  } catch (error: any) {
    console.error('Purge audit logs error:', error);
    return c.json({ success: false, error: error.message }, 400);
  }
});

