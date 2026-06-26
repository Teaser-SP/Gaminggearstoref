/**
 * RBAC (Role-Based Access Control) Service
 * Manages user roles and permissions
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";

export type UserRole = 'customer' | 'admin' | 'super_admin';

export interface RBACPermissions {
  canReadProducts: boolean;
  canManageProducts: boolean;
  canReadOrders: boolean;
  canManageOrders: boolean;
  canReadUsers: boolean;
  canManageUsers: boolean;
  canReadCoupons: boolean;
  canManageCoupons: boolean;
  canAccessAuditLogs: boolean;
  canManageRoles: boolean;
}

export class RBACService {
  private serviceClient;

  constructor() {
    this.serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
  }

  /**
   * Get permissions for a role
   */
  getPermissions(role: UserRole): RBACPermissions {
    const permissions: Record<UserRole, RBACPermissions> = {
      customer: {
        canReadProducts: true,
        canManageProducts: false,
        canReadOrders: true, // Own orders only
        canManageOrders: false,
        canReadUsers: false,
        canManageUsers: false,
        canReadCoupons: true,
        canManageCoupons: false,
        canAccessAuditLogs: false,
        canManageRoles: false,
      },
      admin: {
        canReadProducts: true,
        canManageProducts: true,
        canReadOrders: true,
        canManageOrders: true,
        canReadUsers: true,
        canManageUsers: false, // Can't change roles
        canReadCoupons: true,
        canManageCoupons: true,
        canAccessAuditLogs: true,
        canManageRoles: false,
      },
      super_admin: {
        canReadProducts: true,
        canManageProducts: true,
        canReadOrders: true,
        canManageOrders: true,
        canReadUsers: true,
        canManageUsers: true,
        canReadCoupons: true,
        canManageCoupons: true,
        canAccessAuditLogs: true,
        canManageRoles: true,
      },
    };

    return permissions[role];
  }

  /**
   * Check if user has permission
   */
  async hasPermission(userId: string, permission: keyof RBACPermissions): Promise<boolean> {
    const { data: profile } = await this.serviceClient
      .from('user_profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (!profile) return false;

    const permissions = this.getPermissions(profile.role as UserRole);
    return permissions[permission];
  }

  /**
   * Get user role
   */
  async getUserRole(userId: string): Promise<UserRole> {
    const { data: profile, error } = await this.serviceClient
      .from('user_profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      return 'customer';
    }

    return profile.role as UserRole;
  }

  /**
   * Update user role (super_admin only)
   */
  async updateUserRole(userId: string, newRole: UserRole, adminId: string): Promise<void> {
    // Verify admin has permission
    const adminRole = await this.getUserRole(adminId);
    if (adminRole !== 'super_admin') {
      throw new Error('Only super admins can change user roles');
    }

    const { error } = await this.serviceClient
      .from('user_profiles')
      .update({ role: newRole })
      .eq('id', userId);

    if (error) {
      throw new Error(`Failed to update role: ${error.message}`);
    }
  }

  /**
   * Check if user is admin
   */
  async isAdmin(userId: string): Promise<boolean> {
    const role = await this.getUserRole(userId);
    return role === 'admin' || role === 'super_admin';
  }

  /**
   * Check if user is super admin
   */
  async isSuperAdmin(userId: string): Promise<boolean> {
    const role = await this.getUserRole(userId);
    return role === 'super_admin';
  }

  /**
   * List all users with their roles (admin only)
   */
  async listUsersWithRoles(page = 1, limit = 20, roleFilter?: UserRole) {
    let query = this.serviceClient
      .from('user_profiles')
      .select('id, username, full_name, role, is_active, created_at', { count: 'exact' });

    if (roleFilter) {
      query = query.eq('role', roleFilter);
    }

    const offset = (page - 1) * limit;
    const { data, error, count } = await query
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to list users: ${error.message}`);
    }

    return {
      users: data || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    };
  }
}
