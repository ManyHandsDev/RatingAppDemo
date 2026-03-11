import { NextResponse } from "next/server";
import { createServerClient } from "@/shared/lib/supabase/server";
import { createAdminClient } from "@/shared/lib/supabase/admin";

export async function POST() {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const admin = createAdminClient();
  await admin.from("spotify_connections").delete().eq("user_id", user.id);

  return NextResponse.json({ success: true });
}
