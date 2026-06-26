/**
 * Authentication DTOs
 */

import { z } from "npm:zod@3.22.4";
import { commonSchemas } from "./validation.dto.ts";

// Sign Up DTO
export const SignUpDTOSchema = z.object({
  email: commonSchemas.email,
  password: commonSchemas.password,
  fullName: z.string().min(2).max(100),
  phone: commonSchemas.phone.optional(),
});

export type SignUpDTO = z.infer<typeof SignUpDTOSchema>;

// Sign In DTO
export const SignInDTOSchema = z.object({
  email: commonSchemas.email,
  password: z.string().min(1, "Password is required"),
});

export type SignInDTO = z.infer<typeof SignInDTOSchema>;

// Reset Password Request DTO
export const ResetPasswordRequestDTOSchema = z.object({
  email: commonSchemas.email,
});

export type ResetPasswordRequestDTO = z.infer<typeof ResetPasswordRequestDTOSchema>;

// Reset Password DTO
export const ResetPasswordDTOSchema = z.object({
  token: z.string().min(1),
  password: commonSchemas.password,
});

export type ResetPasswordDTO = z.infer<typeof ResetPasswordDTOSchema>;

// Change Password DTO
export const ChangePasswordDTOSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: commonSchemas.password,
});

export type ChangePasswordDTO = z.infer<typeof ChangePasswordDTOSchema>;

// Refresh Token DTO
export const RefreshTokenDTOSchema = z.object({
  refreshToken: z.string().min(1),
});

export type RefreshTokenDTO = z.infer<typeof RefreshTokenDTOSchema>;

// Auth Response
export interface AuthResponse {
  user: {
    id: string;
    email: string;
    role: string;
  };
  session: {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    expires_at: number;
  };
}
