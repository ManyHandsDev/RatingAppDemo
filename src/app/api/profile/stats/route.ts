import { NextResponse } from "next/server";
import { createServerClient } from "@/shared/lib/supabase/server";
import { getGridStatsData } from "@/features/profile/lib/profile-queries";
import { getTasteProfile } from "@/features/taste/lib/taste-queries";

export async function GET() {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const tasteProfile = await getTasteProfile(user.id);
    const stats = await getGridStatsData(user.id, tasteProfile);

    return NextResponse.json(stats);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
