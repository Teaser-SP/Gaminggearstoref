/**
 * User Profile Service
 * Manages user profiles and preferences
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import type { UpdateProfileDTO, UserProfileResponse } from "../../dto/user.dto.ts";
import { validateDTO, UpdateProfileDTOSchema } from "../../dto/user.dto.ts";

export class UsersService {
  private serviceClient;

  constructor() {
    this.serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
  }

  /**
   * Get user profile by ID
   */
  async getProfile(userId: string): Promise<UserProfileResponse> {
    const { data, error } = await this.serviceClient
      .from('user_profiles')
      .select(`
        id,
        username,
        full_name,
        phone,
        address,
        preferences,
        role,
        is_active,
        last_login_at,
        created_at,
        updated_at
      `)
      .eq('id', userId)
      .single();

    if (error) {
      throw new Error(`Failed to fetch profile: ${error.message}`);
    }

    if (!data) {
      throw new Error('Profile not found');
    }

    // Get email from auth.users
    const { data: authUser } = await this.serviceClient.auth.admin.getUserById(userId);

    return {
      id: data.id,
      username: data.username,
      fullName: data.full_name,
      email: authUser.user?.email || '',
      phone: data.phone,
      address: data.address || {},
      preferences: data.preferences || {},
      role: data.role,
      isActive: data.is_active,
      lastLoginAt: data.last_login_at,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, dto: UpdateProfileDTO): Promise<UserProfileResponse> {
    validateDTO(UpdateProfileDTOSchema, dto);

    const updates: Record<string, unknown> = {};

    if (dto.username !== undefined) updates.username = dto.username;
    if (dto.fullName !== undefined) updates.full_name = dto.fullName;
    if (dto.phone !== undefined) updates.phone = dto.phone;
    if (dto.address !== undefined) updates.address = dto.address;
    if (dto.preferences !== undefined) updates.preferences = dto.preferences;

    const { error } = await this.serviceClient
      .from('user_profiles')
      .update(updates)
      .eq('id', userId);

    if (error) {
      throw new Error(`Failed to update profile: ${error.message}`);
    }

    return this.getProfile(userId);
  }

  /**
   * Deactivate user account
   */
  async deactivateAccount(userId: string): Promise<void> {
    const { error } = await this.serviceClient
      .from('user_profiles')
      .update({ is_active: false })
      .eq('id', userId);

    if (error) {
      throw new Error(`Failed to deactivate account: ${error.message}`);
    }
  }

  /**
   * Reactivate user account (admin only)
   */
  async reactivateAccount(userId: string): Promise<void> {
    const { error } = await this.serviceClient
      .from('user_profiles')
      .update({ is_active: true })
      .eq('id', userId);

    if (error) {
      throw new Error(`Failed to reactivate account: ${error.message}`);
    }
  }

  /**
   * List users (admin only)
   */
  async listUsers(page = 1, limit = 20, filters?: {
    role?: string;
    isActive?: boolean;
    search?: string;
  }) {
    let query = this.serviceClient
      .from('user_profiles')
      .select(`
        id,
        username,
        full_name,
        phone,
        role,
        is_active,
        last_login_at,
        created_at
      `, { count: 'exact' });

    // Apply filters
    if (filters?.role) {
      query = query.eq('role', filters.role);
    }
    if (filters?.isActive !== undefined) {
      query = query.eq('is_active', filters.isActive);
    }
    if (filters?.search) {
      query = query.or(
        `username.ilike.%${filters.search}%,full_name.ilike.%${filters.search}%`
      );
    }

    const offset = (page - 1) * limit;
    const { data, error, count } = await query
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to list users: ${error.message}`);
    }

    // Get emails for users
    const userIds = data?.map(u => u.id) || [];
    const emails: Record<string, string> = {};

    if (userIds.length > 0) {
      for (const id of userIds) {
        const { data: authUser } = await this.serviceClient.auth.admin.getUserById(id);
        if (authUser.user?.email) {
          emails[id] = authUser.user.email;
        }
      }
    }

    const users = (data || []).map(user => ({
      ...user,
      email: emails[user.id] || '',
    }));

    return {
      users,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    };
  }

  /**
   * Get user statistics (admin only)
   */
  async getUserStats() {
    const { data, error } = await this.serviceClient
      .from('user_profiles')
      .select('role, is_active');

    if (error) {
      throw new Error(`Failed to get user stats: ${error.message}`);
    }

    const stats = {
      total: data?.length || 0,
      active: data?.filter(u => u.is_active).length || 0,
      inactive: data?.filter(u => !u.is_active).length || 0,
      byRole: {
        customer: data?.filter(u => u.role === 'customer').length || 0,
        admin: data?.filter(u => u.role === 'admin').length || 0,
        super_admin: data?.filter(u => u.role === 'super_admin').length || 0,
      },
    };

    return stats;
  }
}
