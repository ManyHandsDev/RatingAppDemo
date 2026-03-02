/**
 * Environment Variable Validation
 *
 * Every env var is validated at import time. If any required var
 * is missing, the app throws immediately with a clear error message.
 *
 * Usage:
 *   import { env } from "@/shared/config/env";
 *   const url = env.NEXT_PUBLIC_SUPABASE_URL;
 */

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${key}. ` +
        `Add it to .env.local or your deployment environment.`
    );
  }
  return value;
}

function requireServerEnv(key: string): string {
  if (typeof window !== "undefined") {
    throw new Error(
      `Server-only env var "${key}" accessed on client. ` +
        `This variable must only be used in Server Components, ` +
        `Server Actions, or Route Handlers.`
    );
  }
  return requireEnv(key);
}

export const env = {
  // Supabase — available on both client and server
  NEXT_PUBLIC_SUPABASE_URL: requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),

  // App URL — available on both client and server
  NEXT_PUBLIC_APP_URL: requireEnv("NEXT_PUBLIC_APP_URL"),

  // Server-only vars use getters for lazy evaluation so importing
  // this module on the client side doesn't throw at module load time.
  get SUPABASE_SERVICE_ROLE_KEY(): string {
    return requireServerEnv("SUPABASE_SERVICE_ROLE_KEY");
  },
  get CRON_SECRET(): string {
    return requireServerEnv("CRON_SECRET");
  },
} as const;
