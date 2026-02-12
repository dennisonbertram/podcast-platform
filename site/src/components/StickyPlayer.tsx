"use client";

import { useAudio } from "@/context/AudioContext";
import { formatTime } from "@/lib/utils";
import Link from "next/link";

export default function StickyPlayer() {
  const { currentEpisode, isPlaying, currentTime, duration, pause, resume } =
    useAudio();

  if (!currentEpisode) return null;

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="fixed bottom-0 left-0 right-0 h-20 bg-white border-t border-border z-50 flex items-center px-4 gap-4">
      <button
        onClick={() => (isPlaying ? pause() : resume())}
        className="w-10 h-10 flex items-center justify-center rounded-full bg-foreground text-white flex-shrink-0"
        aria-label={isPlaying ? "Pause" : "Play"}
      >
        {isPlaying ? (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
            <rect x="2" y="1" width="3" height="12" />
            <rect x="9" y="1" width="3" height="12" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
            <polygon points="2,1 13,7 2,13" />
          </svg>
        )}
      </button>

      <div className="flex-1 min-w-0">
        <Link
          href={`/series/${currentEpisode.seriesSlug}/${currentEpisode.episodeSlug}`}
          className="text-sm font-medium truncate block hover:underline"
        >
          {currentEpisode.title}
        </Link>
        <p className="text-xs text-muted truncate">
          {currentEpisode.seriesTitle}
        </p>
      </div>

      <div className="hidden sm:flex items-center gap-2 flex-shrink-0">
        <span className="text-xs text-muted tabular-nums">
          {formatTime(currentTime)}
        </span>
        <div className="w-32 h-1 bg-border rounded-full overflow-hidden">
          <div
            className="h-full bg-foreground rounded-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-xs text-muted tabular-nums">
          {formatTime(duration)}
        </span>
      </div>
    </div>
  );
}
