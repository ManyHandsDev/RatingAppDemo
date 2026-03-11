"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/shared/stores/auth-store";
import { useUiStore } from "@/shared/stores/ui-store";
import type { ProfileWithStats } from "@/shared/types/common";

interface AuthProviderProps {
  profile: ProfileWithStats | null;
  initialNotificationCount?: number;
  children: React.ReactNode;
}

/**
 * Hydrates the auth-store with the server-fetched profile.
 * Placed in the (app) layout so every authenticated page has access.
 * Re-syncs whenever the server provides updated profile data.
 */
export function AuthProvider({ profile, initialNotificationCount = 0, children }: AuthProviderProps) {
  const setUser = useAuthStore((s) => s.setUser);
  const setNotificationCount = useUiStore((s) => s.setNotificationCount);

  useEffect(() => {
    setUser(profile);
  }, [profile, setUser]);

  useEffect(() => {
    setNotificationCount(initialNotificationCount);
  }, [initialNotificationCount, setNotificationCount]);

  return <>{children}</>;
}
