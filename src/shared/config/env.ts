/**
 * Environment Variable Validation
 *
 * Every env var is validated at import time. If any required var
 * is missing, the app throws immediately with a clear error message.
 *
 * NOTE: NEXT_PUBLIC_* vars MUST be accessed as static literals
 * (e.g., process.env.NEXT_PUBLIC_SUPABASE_URL) so Next.js can
 * inline them at compile time for the client bundle.
 *
 * Usage:
 *   import { env } from "@/shared/config/env";
 *   const url = env.NEXT_PUBLIC_SUPABASE_URL;
 */

function requireServerEnv(key: string): string {
  if (typeof window !== "undefined") {
    throw new Error(
      `Server-only env var "${key}" accessed on client. ` +
        `This variable must only be used in Server Components, ` +
        `Server Actions, or Route Handlers.`
    );
  }
  const value = process.env[key];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${key}. ` +
        `Add it to .env.local or your deployment environment.`
    );
  }
  return value;
}

function optionalServerEnv(key: string): string {
  if (typeof window !== "undefined") return "";
  return process.env[key] ?? "";
}

// Static access so Next.js inlines these at compile time
const NEXT_PUBLIC_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const NEXT_PUBLIC_SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const NEXT_PUBLIC_APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "";

if (!NEXT_PUBLIC_SUPABASE_URL && typeof window === "undefined") {
  console.warn("Warning: NEXT_PUBLIC_SUPABASE_URL is not set");
}

export const env = {
  // Supabase — available on both client and server
  NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY,

  // App URL — available on both client and server
  NEXT_PUBLIC_APP_URL,

  // Server-only vars use getters for lazy evaluation so importing
  // this module on the client side doesn't throw at module load time.
  get SUPABASE_SERVICE_ROLE_KEY(): string {
    return requireServerEnv("SUPABASE_SERVICE_ROLE_KEY");
  },
  get CRON_SECRET(): string {
    return requireServerEnv("CRON_SECRET");
  },

  // Optional external API keys — features degrade gracefully when missing
  get SPOTIFY_CLIENT_ID(): string {
    return optionalServerEnv("SPOTIFY_CLIENT_ID");
  },
  get SPOTIFY_CLIENT_SECRET(): string {
    return optionalServerEnv("SPOTIFY_CLIENT_SECRET");
  },
  get LASTFM_API_KEY(): string {
    return optionalServerEnv("LASTFM_API_KEY");
  },
  get TMDB_API_KEY(): string {
    return optionalServerEnv("TMDB_API_KEY");
  },
  get RAWG_API_KEY(): string {
    return optionalServerEnv("RAWG_API_KEY");
  },
  get YELP_API_KEY(): string {
    return optionalServerEnv("YELP_API_KEY");
  },
} as const;
