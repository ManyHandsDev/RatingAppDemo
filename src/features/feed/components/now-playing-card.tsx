"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Music, Radio, ExternalLink, ChevronRight } from "lucide-react";
import { Card } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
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

function TrackRow({
  track,
  isNowPlaying,
}: {
  track: SpotifyTrack;
  isNowPlaying?: boolean;
}) {
  const reviewUrl = `/review/new?category=music&spotifyId=${track.spotifyId}&name=${encodeURIComponent(track.name)}&artist=${encodeURIComponent(track.artist)}&albumArt=${encodeURIComponent(track.albumArt ?? "")}`;

  return (
    <div className="flex items-center gap-3 py-2">
      {track.albumArt ? (
        <img
          src={track.albumArt}
          alt=""
          className={cn(
            "h-11 w-11 rounded object-cover shrink-0",
            isNowPlaying && "ring-2 ring-[#1DB954] ring-offset-1 ring-offset-background"
          )}
        />
      ) : (
        <div className="h-11 w-11 rounded bg-muted flex items-center justify-center shrink-0">
          <Music size={18} className="text-muted-foreground" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          {isNowPlaying && (
            <span className="flex gap-[2px] items-end h-3">
              <span className="w-[3px] bg-[#1DB954] rounded-full animate-pulse" style={{ height: "8px", animationDelay: "0ms" }} />
              <span className="w-[3px] bg-[#1DB954] rounded-full animate-pulse" style={{ height: "12px", animationDelay: "150ms" }} />
              <span className="w-[3px] bg-[#1DB954] rounded-full animate-pulse" style={{ height: "6px", animationDelay: "300ms" }} />
            </span>
          )}
          <p className="text-sm font-medium truncate">{track.name}</p>
        </div>
        <p className="text-xs text-muted-foreground truncate">{track.artist}</p>
      </div>
      <Link
        href={reviewUrl}
        className="shrink-0 text-xs font-medium px-3 py-1.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
      >
        Rate
      </Link>
    </div>
  );
}

export function NowPlayingCard() {
  const [data, setData] = useState<NowPlayingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    fetch("/api/spotify/now-playing")
      .then((res) => res.json())
      .then((d: NowPlayingData) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  // Refresh every 30s if connected
  useEffect(() => {
    if (!data?.connected) return;
    const interval = setInterval(() => {
      fetch("/api/spotify/now-playing")
        .then((res) => res.json())
        .then((d: NowPlayingData) => setData(d))
        .catch(() => {});
    }, 30000);
    return () => clearInterval(interval);
  }, [data?.connected]);

  if (loading || dismissed) return null;

  // Not connected — show connect prompt
  if (data && !data.connected) {
    return (
      <Card className="mb-4 overflow-hidden">
        <div className="flex items-center gap-4 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1DB954]/10 shrink-0">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#1DB954">
              <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">Connect Spotify</p>
            <p className="text-xs text-muted-foreground">
              See what you&apos;re listening to and rate tracks
            </p>
          </div>
          <a
            href="/api/spotify/connect"
            className="shrink-0 text-xs font-medium px-3 py-1.5 rounded-full bg-[#1DB954] text-white hover:bg-[#1DB954]/90 transition-colors"
          >
            Connect
          </a>
        </div>
      </Card>
    );
  }

  // Connected but nothing to show
  if (!data?.currentTrack && (!data?.recentTracks || data.recentTracks.length === 0)) {
    return null;
  }

  const tracks = [
    ...(data?.currentTrack ? [data.currentTrack] : []),
    ...(data?.recentTracks?.filter(
      (t) => t.spotifyId !== data?.currentTrack?.spotifyId
    ) ?? []),
  ].slice(0, 5);

  // Deduplicate by spotifyId
  const seen = new Set<string>();
  const uniqueTracks = tracks.filter((t) => {
    if (seen.has(t.spotifyId)) return false;
    seen.add(t.spotifyId);
    return true;
  });

  if (uniqueTracks.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4"
      >
        <Card className="overflow-hidden">
          <div className="px-4 pt-3 pb-1 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Radio size={14} className="text-[#1DB954]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {data?.currentTrack?.isPlaying ? "Now Playing" : "Recently Played"}
              </span>
            </div>
          </div>
          <div className="px-4 pb-3 divide-y divide-border/50">
            {uniqueTracks.map((track, i) => (
              <TrackRow
                key={track.spotifyId + (track.playedAt ?? "")}
                track={track}
                isNowPlaying={i === 0 && data?.currentTrack?.isPlaying}
              />
            ))}
          </div>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
}
