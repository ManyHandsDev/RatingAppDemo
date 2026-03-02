/**
 * Supabase Admin Client (Service Role)
 *
 * Use this client ONLY in server-side code where elevated privileges are
 * needed (e.g., deleting auth users, bypassing RLS). It uses the
 * SUPABASE_SERVICE_ROLE_KEY which has full database access.
 *
 * NEVER import this file in client components or expose the service role key.
 */

import { createClient } from "@supabase/supabase-js";
import { env } from "@/shared/config/env";

export function createAdminClient() {
  return createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY
  );
}
