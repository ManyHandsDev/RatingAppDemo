/**
 * Auth Store (Zustand)
 *
 * OWNER OF: Current user session and profile data.
 *
 * Written by: auth actions (signIn, signUp), session refresh in layout.
 * Read by: any component needing current user info.
 *
 * This store is hydrated from the server on initial page load —
 * the (app)/layout.tsx fetches the profile and passes it to a
 * client-side provider that calls setUser().
 */

import { create } from "zustand";
import type { ProfileWithStats } from "@/shared/types/common";

interface AuthState {
  /** The currently authenticated user's profile, or null if not logged in */
  user: ProfileWithStats | null;

  /** True during initial session hydration */
  isLoading: boolean;

  /** Set the current user profile after authentication or session refresh */
  setUser: (user: ProfileWithStats | null) => void;

  /** Set loading state during session hydration */
  setLoading: (loading: boolean) => void;

  /** Clear all auth state (called on sign out) */
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,

  setUser: (user) => set({ user, isLoading: false }),
  setLoading: (isLoading) => set({ isLoading }),
  clear: () => set({ user: null, isLoading: false }),
}));
