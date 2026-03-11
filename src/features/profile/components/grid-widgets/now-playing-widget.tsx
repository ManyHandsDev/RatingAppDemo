"use client";

import { useEffect, useState } from "react";
import { Music, Radio } from "lucide-react";
import { cn } from "@/shared/lib/utils";

interface SpotifyTrack {
  spotifyId: string;
  name: string;
  artist: string;
  albumName: string;
  albumArt: string | null;
  isPlaying?: boolean;
  playedAt?: string;
}

interface NowPlayingData {
  connected: boolean;
  currentTrack: SpotifyTrack | null;
  recentTracks: SpotifyTrack[];
}

function EqBars() {
  return (
    <span className="flex gap-[2px] items-end h-3">
      <span className="w-[3px] bg-[#1DB954] rounded-full animate-pulse" style={{ height: "8px", animationDelay: "0ms" }} />
      <span className="w-[3px] bg-[#1DB954] rounded-full animate-pulse" style={{ height: "12px", animationDelay: "150ms" }} />
      <span className="w-[3px] bg-[#1DB954] rounded-full animate-pulse" style={{ height: "6px", animationDelay: "300ms" }} />
    </span>
  );
}

export function NowPlayingWidget({ profileUserId }: { profileUserId?: string }) {
  const [data, setData] = useState<NowPlayingData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = () => {
    const url = profileUserId
      ? `/api/spotify/now-playing?userId=${profileUserId}`
      : "/api/spotify/now-playing";
    fetch(url)
      .then((res) => res.json())
      .then((d: NowPlayingData) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, [profileUserId]);

  // Refresh every 30s
  useEffect(() => {
    if (!data?.connected) return;
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [data?.connected, profileUserId]);

  // Loading state
  if (loading) {
    return (
      <div className="h-full flex items-center justify-center p-3">
        <div className="h-5 w-5 rounded-full border-2 border-[#1DB954] border-t-transparent animate-spin" />
      </div>
    );
  }

  // Not connected
  if (!data?.connected) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-2 p-3 text-muted-foreground">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className="opacity-40">
          <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
        </svg>
        <span className="text-xs">Spotify not connected</span>
      </div>
    );
  }

  const track = data.currentTrack ?? data.recentTracks?.[0];
  const isPlaying = data.currentTrack?.isPlaying ?? false;

  // Connected but no tracks
  if (!track) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-2 p-3 text-muted-foreground">
        <Music className="h-6 w-6 opacity-40" />
        <span className="text-xs">No recent tracks</span>
      </div>
    );
  }

  return (
    <div className="h-full flex items-center gap-3 p-3 overflow-hidden">
      {/* Album art */}
      {track.albumArt ? (
        <img
          src={track.albumArt}
          alt=""
          className={cn(
            "h-full max-h-[120px] aspect-square rounded-lg object-cover shrink-0",
            isPlaying && "ring-2 ring-[#1DB954] ring-offset-2 ring-offset-card"
          )}
        />
      ) : (
        <div className={cn(
          "h-full max-h-[120px] aspect-square rounded-lg bg-muted flex items-center justify-center shrink-0",
          isPlaying && "ring-2 ring-[#1DB954] ring-offset-2 ring-offset-card"
        )}>
          <Music className="h-8 w-8 text-muted-foreground" />
        </div>
      )}

      {/* Track info */}
      <div className="min-w-0 flex-1 flex flex-col justify-center gap-1">
        <div className="flex items-center gap-1.5">
          {isPlaying ? <EqBars /> : <Radio size={12} className="text-muted-foreground shrink-0" />}
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {isPlaying ? "Now Playing" : "Last Played"}
          </span>
        </div>
        <p className="text-sm font-semibold text-foreground truncate leading-tight">
          {track.name}
        </p>
        <p className="text-xs text-muted-foreground truncate">
          {track.artist}
        </p>
      </div>
    </div>
  );
}
