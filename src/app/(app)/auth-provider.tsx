"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/shared/stores/auth-store";
import type { ProfileWithStats } from "@/shared/types/common";

interface AuthProviderProps {
  profile: ProfileWithStats | null;
  children: React.ReactNode;
}

/**
 * Hydrates the auth-store with the server-fetched profile.
 * Placed in the (app) layout so every authenticated page has access.
 * Re-syncs whenever the server provides updated profile data.
 */
export function AuthProvider({ profile, children }: AuthProviderProps) {
  const setUser = useAuthStore((s) => s.setUser);

  useEffect(() => {
    setUser(profile);
  }, [profile, setUser]);

  return <>{children}</>;
}
