import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/shared/lib/supabase/server";

/**
 * OAuth Callback Route Handler
 *
 * After a user completes OAuth (e.g. Google sign-in), Supabase redirects
 * here with an authorization code. This handler exchanges the code for
 * a session, then redirects the user to the app.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const redirectTo = searchParams.get("redirect") ?? "/";

  if (code) {
    const supabase = await createServerClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  return NextResponse.redirect(new URL(redirectTo, request.url));
}
