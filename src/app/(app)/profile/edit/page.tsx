"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Save, X } from "lucide-react";
import { useAuthStore } from "@/shared/stores/auth-store";
import { useEditorStore } from "@/shared/stores/editor-store";
import { createBrowserClient } from "@/shared/lib/supabase/client";
import { updateProfile, updateProfileGrid } from "@/features/profile/actions/profile-actions";
import { AvatarUpload } from "@/features/profile/components/avatar-upload";
import { HeaderUpload } from "@/features/profile/components/header-upload";
import { GridBuilder } from "@/features/profile/components/grid-builder";
import { SpotifyConnectButton } from "@/features/profile/components/spotify-connect-button";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { LoadingSkeleton } from "@/shared/components/loading-spinner";
import { cn } from "@/shared/lib/utils";
import { MAX_BIO_LENGTH } from "@/shared/types/common";
import type { ProfileGridItem, GridItemContent, GridStatsData } from "@/shared/types/common";
import type { GridItemType, JsonValue } from "@/shared/types/database";

const THEME_PRESETS = [
  "#6366F1", // Indigo
  "#EC4899", // Pink
  "#8B5CF6", // Violet
  "#06B6D4", // Cyan
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#EF4444", // Red
  "#3B82F6", // Blue
];

export default function ProfileEditPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const editorIsDirty = useEditorStore((s) => s.isDirty);

  // Form state
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [headerUrl, setHeaderUrl] = useState<string | null>(null);
  const [themeColor, setThemeColor] = useState("#6366F1");
  const [gridItems, setGridItems] = useState<ProfileGridItem[]>([]);
  const [gridStatsData, setGridStatsData] = useState<GridStatsData | undefined>(undefined);

  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load profile and grid data
  useEffect(() => {
    async function loadData() {
      if (!user) return;

      try {
        const supabase = createBrowserClient();

        // Fetch grid items
        const { data: gridData } = await supabase
          .from("profile_grid_items")
          .select("*")
          .eq("profile_id", user.id)
          .order("position", { ascending: true });

        // Initialize form fields from auth store user
        setDisplayName(user.displayName);
        setBio(user.bio);
        setAvatarUrl(user.avatarUrl);
        setHeaderUrl(user.headerUrl);
        setThemeColor(user.themeColor);

        if (gridData) {
          const items: ProfileGridItem[] = gridData.map(
            (row: { id: number; position: number; type: string; content: unknown }) => {
              const raw = row.content as Record<string, unknown>;
              const { colSpan, rowSpan, ...contentFields } = raw;
              // Default embed/now_playing items to colSpan 2 for better layout
              const isWide = row.type === "embed" || row.type === "now_playing";
              const defaultColSpan = isWide ? 2 : 1;
              return {
                id: row.id,
                position: row.position,
                type: row.type as ProfileGridItem["type"],
                content: contentFields as unknown as GridItemContent,
                colSpan: (colSpan as 1 | 2) || defaultColSpan,
                rowSpan: (rowSpan as 1 | 2) || 1,
              };
            }
          );
          setGridItems(items);
        }

        // Fetch grid stats for stat widget previews
        try {
          const statsRes = await fetch("/api/profile/stats");
          if (statsRes.ok) {
            const stats = await statsRes.json();
            setGridStatsData(stats);
          }
        } catch {
          // Non-critical — stat widgets will show defaults
        }
      } catch (err) {
        console.error("Failed to load profile data:", err);
        setError("Failed to load profile data. Please try again.");
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [user]);

  const isDirty = formDirty || editorIsDirty;

  const handleFieldChange = useCallback(
    <T,>(setter: (v: T) => void) =>
      (v: T) => {
        setter(v);
        setFormDirty(true);
      },
    []
  );

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    setError(null);

    try {
      // Save profile fields
      const profileResult = await updateProfile({
        displayName,
        bio,
        avatarUrl: avatarUrl ?? undefined,
        headerUrl: headerUrl ?? undefined,
        themeColor,
      });

      if (!profileResult.success) {
        setError(profileResult.error);
        setIsSaving(false);
        return;
      }

      // Save grid items from editor store (merge spans into content JSON)
      const editorItems = useEditorStore.getState().items;
      if (editorItems.length > 0 || editorIsDirty) {
        const gridPayload = editorItems.map((item) => ({
          position: item.position,
          type: item.type as GridItemType,
          content: {
            ...(item.content as unknown as Record<string, unknown>),
            ...(item.colSpan && item.colSpan > 1 ? { colSpan: item.colSpan } : {}),
            ...(item.rowSpan && item.rowSpan > 1 ? { rowSpan: item.rowSpan } : {}),
          } as unknown as JsonValue,
        }));

        const gridResult = await updateProfileGrid(gridPayload);
        if (!gridResult.success) {
          setError(gridResult.error);
          setIsSaving(false);
          return;
        }
      }

      // Update auth store with new profile data
      useAuthStore.getState().setUser({
        ...user,
        displayName,
        bio,
        avatarUrl,
        headerUrl,
        themeColor,
      });

      // Reset dirty state
      setFormDirty(false);
      useEditorStore.getState().reset(useEditorStore.getState().items);

      router.push(`/profile/${user.username}`);
      router.refresh();
    } catch (err) {
      console.error("Save failed:", err);
      setError("Failed to save. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleGridSave = async (items: ProfileGridItem[], gridThemeColor?: string) => {
    // GridBuilder calls this on save — merge spans into content JSON
    const gridPayload = items.map((item) => ({
      position: item.position,
      type: item.type as GridItemType,
      content: {
        ...(item.content as unknown as Record<string, unknown>),
        ...(item.colSpan && item.colSpan > 1 ? { colSpan: item.colSpan } : {}),
        ...(item.rowSpan && item.rowSpan > 1 ? { rowSpan: item.rowSpan } : {}),
      } as unknown as JsonValue,
    }));

    const result = await updateProfileGrid(gridPayload);
    if (!result.success) {
      setError(result.error);
    }

    // If theme color was changed in the grid builder, persist it
    if (gridThemeColor) {
      setThemeColor(gridThemeColor);
      setFormDirty(true);
    }
  };

  const handleCancel = () => {
    if (isDirty) {
      const confirmed = window.confirm(
        "You have unsaved changes. Are you sure you want to leave?"
      );
      if (!confirmed) return;
    }
    router.back();
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSkeleton variant="profile" />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton variant="profile" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24">
      {/* Header with blue editing overlay tint */}
      <div className="relative">
        <div className="absolute inset-0 bg-primary/10 rounded-lg pointer-events-none z-10" />
        <div className="relative z-0">
          <HeaderUpload
            currentUrl={headerUrl}
            userId={user.id}
            onUpload={handleFieldChange(setHeaderUrl)}
          />
        </div>
        <div className="absolute top-3 left-3 z-20">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/90 px-2.5 py-1 text-xs font-medium text-primary-foreground">
            Editing
          </span>
        </div>
      </div>

      {/* Avatar */}
      <div className="-mt-12 ml-4 relative z-20">
        <AvatarUpload
          currentUrl={avatarUrl}
          userId={user.id}
          onUpload={handleFieldChange(setAvatarUrl)}
        />
      </div>

      {/* Error message */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-md bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </motion.div>
      )}

      {/* Profile Fields */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Display Name */}
          <div className="space-y-2">
            <label
              htmlFor="displayName"
              className="text-sm font-medium text-foreground"
            >
              Display Name
            </label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) =>
                handleFieldChange(setDisplayName)(e.target.value)
              }
              placeholder="Your display name"
              maxLength={50}
            />
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="bio"
                className="text-sm font-medium text-foreground"
              >
                Bio
              </label>
              <span
                className={cn(
                  "text-xs",
                  bio.length > MAX_BIO_LENGTH
                    ? "text-destructive"
                    : "text-muted-foreground"
                )}
              >
                {bio.length}/{MAX_BIO_LENGTH}
              </span>
            </div>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) =>
                handleFieldChange(setBio)(e.target.value)
              }
              placeholder="Tell the world what you're about..."
              maxLength={MAX_BIO_LENGTH}
              rows={3}
            />
          </div>

          {/* Theme Color */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Theme Color
            </label>
            <div className="flex flex-wrap gap-2">
              {THEME_PRESETS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={cn(
                    "h-8 w-8 rounded-full border-2 transition-all",
                    themeColor === color
                      ? "border-foreground scale-110"
                      : "border-transparent hover:scale-105"
                  )}
                  style={{ backgroundColor: color }}
                  onClick={() => handleFieldChange(setThemeColor)(color)}
                  aria-label={`Select theme color ${color}`}
                />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Connected Accounts */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Connected Accounts</CardTitle>
        </CardHeader>
        <CardContent>
          <SpotifyConnectButton />
        </CardContent>
      </Card>

      <Separator />

      {/* Grid Builder */}
      <section>
        <h2 className="font-display text-lg font-semibold mb-3">
          Profile Grid
        </h2>
        <GridBuilder initialItems={gridItems} initialThemeColor={themeColor} onSave={handleGridSave} hideActionBar gridStatsData={gridStatsData} />
      </section>

      {/* Sticky Save/Cancel Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex max-w-[600px] items-center justify-end gap-3 px-4 py-3">
          <Button variant="ghost" onClick={handleCancel} disabled={isSaving}>
            <X className="mr-1.5 h-4 w-4" />
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving || !isDirty}>
            {isSaving ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-1.5 h-4 w-4" />
            )}
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    </div>
  );
}
