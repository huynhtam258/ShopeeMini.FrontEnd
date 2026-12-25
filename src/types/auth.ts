import { UserRole } from "./enums";

export interface RegisterRequestDto {
  email: string;
  password: string;
  fullName: string;
  phone?: string | null;
}

export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface ChangePasswordRequestDto {
  currentPassword: string;
  newPassword: string;
}

/** Body của POST /api/auth/cognito/sync. */
export interface CognitoSyncRequestDto {
  idToken: string;
}

export interface UserProfileDto {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  createdAt: string;
}
