"use client";

import { useState, useEffect } from "react";
import { Loader2, Unlink } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { useAuthStore } from "@/shared/stores/auth-store";
import { createBrowserClient } from "@/shared/lib/supabase/client";

export function SpotifyConnectButton() {
  const user = useAuthStore((s) => s.user);
  const [isConnected, setIsConnected] = useState(false);
  const [spotifyUser, setSpotifyUser] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [disconnecting, setDisconnecting] = useState(false);

  useEffect(() => {
    if (!user) return;
    const supabase = createBrowserClient();
    supabase
      .from("spotify_connections")
      .select("spotify_user_id")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }: { data: { spotify_user_id: string | null } | null }) => {
        setIsConnected(!!data);
        setSpotifyUser(data?.spotify_user_id ?? null);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const handleDisconnect = async () => {
    setDisconnecting(true);
    try {
      await fetch("/api/spotify/disconnect", { method: "POST" });
      setIsConnected(false);
      setSpotifyUser(null);
    } finally {
      setDisconnecting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg border border-border">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Checking connection...</span>
      </div>
    );
  }

  if (isConnected) {
    return (
      <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1DB954]/10">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#1DB954">
              <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Spotify Connected</p>
            {spotifyUser && (
              <p className="text-xs text-muted-foreground">@{spotifyUser}</p>
            )}
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDisconnect}
          disabled={disconnecting}
          className="text-muted-foreground hover:text-destructive"
        >
          {disconnecting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Unlink className="h-4 w-4" />
          )}
        </Button>
      </div>
    );
  }

  return (
    <a
      href="/api/spotify/connect"
      className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-[#1DB954]/50 hover:bg-[#1DB954]/5 transition-colors"
    >
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1DB954]/10">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="#1DB954">
          <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
        </svg>
      </div>
      <div>
        <p className="text-sm font-medium text-foreground">Connect Spotify</p>
        <p className="text-xs text-muted-foreground">See what you&apos;re listening to</p>
      </div>
    </a>
  );
}
