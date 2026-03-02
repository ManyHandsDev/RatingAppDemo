"use server";

/**
 * Auth Server Actions
 *
 * Server-side actions for authentication: sign in, sign up, and sign out.
 * All actions use the Supabase server client and return ActionResult<T>.
 */

import { createServerClient } from "@/shared/lib/supabase/server";
import { createAdminClient } from "@/shared/lib/supabase/admin";
import { USERNAME_PATTERN } from "@/shared/types/common";
import type { ActionResult } from "@/shared/types/common";
import { mapAuthError } from "@/features/auth/lib/auth-helpers";

/**
 * Sign in with email and password.
 *
 * Calls supabase.auth.signInWithPassword and returns the user's ID on success.
 * Handles the 'Invalid login credentials' error specifically.
 */
export async function signInWithEmail(
  email: string,
  password: string
): Promise<ActionResult<{ userId: string }>> {
  try {
    const supabase = await createServerClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { success: false, error: mapAuthError(error) };
    }

    if (!data.user) {
      return { success: false, error: "Sign in failed. Please try again." };
    }

    return { success: true, data: { userId: data.user.id } };
  } catch {
    return { success: false, error: "An unexpected error occurred during sign in" };
  }
}

/**
 * Sign up with email, password, username, and display name.
 *
 * 1. Validates username against USERNAME_PATTERN
 * 2. Checks username uniqueness via profiles table query
 * 3. Creates auth user via supabase.auth.signUp
 * 4. Inserts profile row (id=auth user id, username, display_name)
 * 5. If profile insert fails, attempts cleanup by deleting the auth user
 */
export async function signUpWithEmail(
  email: string,
  password: string,
  username: string,
  displayName: string
): Promise<ActionResult<{ userId: string }>> {
  try {
    // Validate username format
    if (!USERNAME_PATTERN.test(username)) {
      if (username.length < 3 || username.length > 20) {
        return { success: false, error: "Username must be 3-20 characters" };
      }
      return {
        success: false,
        error: "Username can only contain letters, numbers, and underscores",
      };
    }

    const supabase = await createServerClient();

    // Check username uniqueness
    const { data: existingProfile, error: lookupError } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", username.toLowerCase())
      .maybeSingle();

    if (lookupError) {
      return { success: false, error: "Unable to verify username availability. Please try again." };
    }

    if (existingProfile) {
      return { success: false, error: "This username is already taken" };
    }

    // Create auth user
    const { data: authData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (signUpError) {
      return { success: false, error: mapAuthError(signUpError) };
    }

    if (!authData.user) {
      return { success: false, error: "Sign up failed. Please try again." };
    }

    const userId = authData.user.id;

    // Insert profile row
    const { error: profileError } = await supabase.from("profiles").insert({
      id: userId,
      username: username.toLowerCase(),
      display_name: displayName,
    });

    if (profileError) {
      // Cleanup: delete the orphaned auth user using a service-role client,
      // since the anon-key client lacks admin permissions for deleteUser.
      try {
        const adminClient = createAdminClient();
        await adminClient.auth.admin.deleteUser(userId);
      } catch {
        console.error(`Failed to clean up orphaned auth user ${userId} after profile creation failure`);
      }

      return {
        success: false,
        error: "Account created but profile setup failed. Please contact support.",
      };
    }

    return { success: true, data: { userId } };
  } catch {
    return { success: false, error: "An unexpected error occurred during sign up" };
  }
}

/**
 * Sign out the current user.
 *
 * Calls supabase.auth.signOut() and returns success.
 */
export async function signOut(): Promise<ActionResult> {
  try {
    const supabase = await createServerClient();

    const { error } = await supabase.auth.signOut();

    if (error) {
      return { success: false, error: mapAuthError(error) };
    }

    return { success: true, data: undefined };
  } catch {
    return { success: false, error: "An unexpected error occurred during sign out" };
  }
}
