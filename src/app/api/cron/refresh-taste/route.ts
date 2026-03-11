import { createClient } from "@supabase/supabase-js";
import { env } from "@/shared/config/env";

export async function GET(request: Request): Promise<Response> {
  // Verify cron secret
  const authHeader = request.headers.get("authorization");
  const expectedToken = `Bearer ${env.CRON_SECRET}`;

  if (authHeader !== expectedToken) {
    return Response.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  // Use service role client for elevated privileges (matview refresh)
  const supabase = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY
  );

  const errors: string[] = [];

  try {
    // Refresh the main similarity matview
    const { error: mainError } = await supabase.rpc(
      "refresh_taste_similarities"
    );
    if (mainError) {
      console.error(
        "Failed to refresh user_taste_similarities:",
        mainError.message
      );
      errors.push(mainError.message);
    }

    // Refresh category-level matview
    const { error: catError } = await supabase.rpc(
      "refresh_taste_similarities_by_category"
    );
    if (catError) {
      console.error(
        "Failed to refresh user_taste_similarities_by_category:",
        catError.message
      );
      errors.push(catError.message);
    }

    // Refresh tag vectors matview
    const { error: tagError } = await supabase.rpc(
      "refresh_user_tag_vectors"
    );
    if (tagError) {
      console.error(
        "Failed to refresh user_tag_vectors:",
        tagError.message
      );
      errors.push(tagError.message);
    }

    if (errors.length > 0) {
      return Response.json(
        { success: false, errors, refreshedAt: new Date().toISOString() },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      refreshedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Cron refresh-taste failed:", message);

    return Response.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
