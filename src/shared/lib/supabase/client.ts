/**
 * Supabase Browser Client
 *
 * Use this client in CLIENT COMPONENTS only.
 * For Server Components, Server Actions, and Route Handlers,
 * use the server client from ./server.ts instead.
 *
 * This is a singleton — calling createBrowserClient() multiple
 * times returns the same instance.
 */

import { createBrowserClient as createClient } from "@supabase/ssr";
import { env } from "@/shared/config/env";

let client: ReturnType<typeof createClient> | null = null;

export function createBrowserClient() {
  if (client) return client;

  client = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  return client;
}
