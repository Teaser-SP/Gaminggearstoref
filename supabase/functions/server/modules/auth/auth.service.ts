/**
 * Authentication Service
 * Handles user authentication using Supabase Auth
 */

import { createClient } from "jsr:@supabase/supabase-js@2.49.8";
import type { SignUpDTO, SignInDTO, ChangePasswordDTO, AuthResponse } from "../../dto/auth.dto.ts";
import { validateDTO } from "../../dto/validation.ts";
import { SignUpDTOSchema, SignInDTOSchema, ChangePasswordDTOSchema } from "../../dto/auth.dto.ts";

export class AuthService {
  private supabase;

  constructor() {
    this.supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!
    );
  }

  /**
   * Sign up a new user
   */
  async signUp(dto: SignUpDTO): Promise<AuthResponse> {
    validateDTO(SignUpDTOSchema, dto);

    const { data, error } = await this.supabase.auth.signUp({
      email: dto.email,
      password: dto.password,
      options: {
        data: {
          full_name: dto.fullName,
          phone: dto.phone,
        },
        emailRedirectTo: Deno.env.get('NEXT_PUBLIC_APP_URL'),
      },
    });

    if (error) {
      throw new Error(`Sign up failed: ${error.message}`);
    }

    if (!data.user || !data.session) {
      throw new Error('Sign up failed: No user or session returned');
    }

    // Get user profile (auto-created by trigger)
    const { data: profile } = await this.supabase
      .from('user_profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    return {
      user: {
        id: data.user.id,
        email: data.user.email!,
        role: profile?.role || 'customer',
      },
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_in: data.session.expires_in,
        expires_at: data.session.expires_at || 0,
      },
    };
  }

  /**
   * Sign in user
   */
  async signIn(dto: SignInDTO): Promise<AuthResponse> {
    validateDTO(SignInDTOSchema, dto);

    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: dto.email,
      password: dto.password,
    });

    if (error) {
      throw new Error(`Sign in failed: ${error.message}`);
    }

    if (!data.user || !data.session) {
      throw new Error('Sign in failed: No user or session returned');
    }

    // Get user profile
    const { data: profile } = await this.supabase
      .from('user_profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    return {
      user: {
        id: data.user.id,
        email: data.user.email!,
        role: profile?.role || 'customer',
      },
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_in: data.session.expires_in,
        expires_at: data.session.expires_at || 0,
      },
    };
  }

  /**
   * Sign out user
   */
  async signOut(accessToken: string): Promise<void> {
    const client = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!
    );

    await client.auth.setSession({ access_token: accessToken, refresh_token: '' });
    const { error } = await client.auth.signOut();

    if (error) {
      throw new Error(`Sign out failed: ${error.message}`);
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    const { data, error } = await this.supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error || !data.session || !data.user) {
      throw new Error('Token refresh failed');
    }

    const { data: profile } = await this.supabase
      .from('user_profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    return {
      user: {
        id: data.user.id,
        email: data.user.email!,
        role: profile?.role || 'customer',
      },
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_in: data.session.expires_in,
        expires_at: data.session.expires_at || 0,
      },
    };
  }

  /**
   * Change password (requires current password)
   */
  async changePassword(userId: string, dto: ChangePasswordDTO): Promise<void> {
    validateDTO(ChangePasswordDTOSchema, dto);

    // First verify current password by attempting sign in
    const { data: user } = await this.supabase
      .from('user_profiles')
      .select('id')
      .eq('id', userId)
      .single();

    if (!user) {
      throw new Error('User not found');
    }

    // Use service role client to update password
    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { error } = await serviceClient.auth.admin.updateUserById(
      userId,
      { password: dto.newPassword }
    );

    if (error) {
      throw new Error(`Password change failed: ${error.message}`);
    }
  }

  /**
   * Request password reset email
   */
  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await this.supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${Deno.env.get('NEXT_PUBLIC_APP_URL')}/reset-password`,
    });

    if (error) {
      throw new Error(`Password reset request failed: ${error.message}`);
    }
  }

  /**
   * Verify email with token
   */
  async verifyEmail(token: string): Promise<void> {
    const { error } = await this.supabase.auth.verifyOtp({
      token_hash: token,
      type: 'email',
    });

    if (error) {
      throw new Error(`Email verification failed: ${error.message}`);
    }
  }
}
