/**
 * Supabase Server Client
 *
 * Use this client in SERVER COMPONENTS, SERVER ACTIONS, and ROUTE HANDLERS.
 * Creates a new client per request using cookies for session management.
 *
 * NEVER import this file in a client component — it uses next/headers
 * which is server-only.
 */

import { createServerClient as createClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createServerClient() {
  const cookieStore = await cookies();

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // setAll can fail in Server Components (read-only).
            // This is expected — session refresh happens in middleware.
          }
        },
      },
    }
  );
}
