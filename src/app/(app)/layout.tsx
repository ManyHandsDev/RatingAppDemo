import { redirect } from "next/navigation";
import { createServerClient } from "@/shared/lib/supabase/server";
import { AppShell } from "@/shared/components/app-shell";
import { AuthProvider } from "./auth-provider";
import { DEFAULT_THEME_COLOR } from "@/shared/types/common";
import type { ProfileWithStats } from "@/shared/types/common";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch the user's profile to hydrate auth-store
  const { data: profileRow } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, bio, avatar_url, header_url, theme_color, created_at"
    )
    .eq("id", user.id)
    .single();

  // Fetch follower/following/review counts
  const [
    { count: reviewCount },
    { count: followerCount },
    { count: followingCount },
    { count: unreadNotifications },
  ] = await Promise.all([
    supabase
      .from("reviews")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("follows")
      .select("*", { count: "exact", head: true })
      .eq("following_id", user.id),
    supabase
      .from("follows")
      .select("*", { count: "exact", head: true })
      .eq("follower_id", user.id),
    supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("read", false),
  ]);

  const profile: ProfileWithStats | null = profileRow
    ? {
        id: profileRow.id,
        username: profileRow.username,
        displayName: profileRow.display_name ?? profileRow.username,
        bio: profileRow.bio ?? "",
        avatarUrl: profileRow.avatar_url,
        headerUrl: profileRow.header_url,
        themeColor: profileRow.theme_color ?? DEFAULT_THEME_COLOR,
        reviewCount: reviewCount ?? 0,
        followerCount: followerCount ?? 0,
        followingCount: followingCount ?? 0,
        createdAt: new Date(profileRow.created_at),
      }
    : null;

  return (
    <AuthProvider profile={profile} initialNotificationCount={unreadNotifications ?? 0}>
      <AppShell>{children}</AppShell>
    </AuthProvider>
  );
}
