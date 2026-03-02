/**
 * Auth Validation Utilities
 *
 * Client-safe validation functions and error mapping for auth forms.
 * These run on both client and server — no server-only imports.
 */

import { USERNAME_PATTERN } from "@/shared/types/common";
import type { AuthError } from "@supabase/supabase-js";

/**
 * Validates an email address.
 * Returns an error message string if invalid, or null if valid.
 */
export function validateEmail(email: string): string | null {
  if (!email || email.trim().length === 0) {
    return "Email is required";
  }

  // Basic email format check: something@something.something
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return "Please enter a valid email address";
  }

  return null;
}

/**
 * Validates a password.
 * Returns an error message string if invalid, or null if valid.
 */
export function validatePassword(password: string): string | null {
  if (!password || password.length === 0) {
    return "Password is required";
  }

  if (password.length < 6) {
    return "Password must be at least 6 characters";
  }

  return null;
}

/**
 * Validates a username against USERNAME_PATTERN (3-20 chars, alphanumeric + underscore).
 * Returns an error message string if invalid, or null if valid.
 */
export function validateUsername(username: string): string | null {
  if (!username || username.trim().length === 0) {
    return "Username is required";
  }

  if (!USERNAME_PATTERN.test(username)) {
    if (username.length < 3 || username.length > 20) {
      return "Username must be 3-20 characters";
    }
    return "Username can only contain letters, numbers, and underscores";
  }

  return null;
}

/**
 * Maps Supabase AuthError codes to user-friendly messages.
 * Falls back to the original error message if no mapping is found.
 */
export function mapAuthError(error: AuthError): string {
  const message = error.message?.toLowerCase() ?? "";

  // Map specific Supabase error messages/codes
  if (message.includes("invalid login credentials")) {
    return "Invalid email or password";
  }

  if (message.includes("email not confirmed")) {
    return "Please check your email and confirm your account before signing in";
  }

  if (message.includes("user already registered") || message.includes("already been registered")) {
    return "An account with this email already exists";
  }

  if (message.includes("email rate limit exceeded") || message.includes("rate limit")) {
    return "Too many attempts. Please try again later";
  }

  if (message.includes("signup is disabled") || message.includes("signups not allowed")) {
    return "New registrations are currently disabled";
  }

  if (message.includes("password") && message.includes("weak")) {
    return "Password is too weak. Please choose a stronger password";
  }

  if (message.includes("email") && message.includes("invalid")) {
    return "Please enter a valid email address";
  }

  if (message.includes("session_not_found") || message.includes("no session")) {
    return "Your session has expired. Please sign in again";
  }

  if (message.includes("user not found")) {
    return "No account found with this email";
  }

  // Fallback: return the original error message
  return error.message || "An unexpected error occurred";
}
