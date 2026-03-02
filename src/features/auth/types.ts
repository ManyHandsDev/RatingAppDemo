/**
 * Auth Feature Types
 */

export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  email: string;
  password: string;
  username: string;
  displayName: string;
}

/** Combined auth form data — username/displayName are optional for login */
export interface AuthFormData {
  email: string;
  password: string;
  username?: string;
  displayName?: string;
}

export type AuthProvider = "google";
