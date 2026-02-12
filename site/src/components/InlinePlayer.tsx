"use client";

import { useAudio, EpisodePlayData } from "@/context/AudioContext";
import { formatTime } from "@/lib/utils";

interface InlinePlayerProps {
  episode: EpisodePlayData;
  accentColor: string;
}

export default function InlinePlayer({ episode, accentColor }: InlinePlayerProps) {
  const {
    currentEpisode,
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    play,
    pause,
    resume,
    seek,
    skipBack,
    skipForward,
    setPlaybackRate,
  } = useAudio();

  const isThisEpisode = currentEpisode?.episodeId === episode.episodeId;
  const isThisPlaying = isThisEpisode && isPlaying;
  const displayTime = isThisEpisode ? currentTime : 0;
  const displayDuration = isThisEpisode && duration > 0 ? duration : episode.durationSeconds;
  const progress = displayDuration > 0 ? (displayTime / displayDuration) * 100 : 0;
  const disabled = !episode.audioUrl;

  const handlePlayPause = () => {
    if (disabled) return;
    if (isThisPlaying) {
      pause();
    } else if (isThisEpisode) {
      resume();
    } else {
      play(episode);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (!isThisEpisode) {
      play(episode);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = x / rect.width;
    seek(pct * displayDuration);
  };

  const speeds = [1, 1.25, 1.5, 2];

  return (
    <div className="border border-border rounded-lg p-4 my-8">
      <div className="flex items-center gap-3 mb-3">
        {/* Skip back */}
        <button
          onClick={() => {
            if (!isThisEpisode && !disabled) play(episode);
            else skipBack();
          }}
          disabled={disabled}
          className="text-muted hover:text-foreground transition-colors disabled:opacity-30"
          aria-label="Skip back 15 seconds"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M1 4v6h6" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            <text x="12" y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7" fontWeight="bold">15</text>
          </svg>
        </button>

        {/* Play/pause */}
        <button
          onClick={handlePlayPause}
          disabled={disabled}
          className="w-10 h-10 flex items-center justify-center rounded-full flex-shrink-0 disabled:opacity-30"
          style={{ backgroundColor: disabled ? "#ccc" : accentColor }}
          aria-label={isThisPlaying ? "Pause" : "Play"}
        >
          {isThisPlaying ? (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="white">
              <rect x="3" y="2" width="2.5" height="10" />
              <rect x="8.5" y="2" width="2.5" height="10" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14" fill="white">
              <polygon points="3,1 13,7 3,13" />
            </svg>
          )}
        </button>

        {/* Skip forward */}
        <button
          onClick={() => {
            if (!isThisEpisode && !disabled) play(episode);
            else skipForward();
          }}
          disabled={disabled}
          className="text-muted hover:text-foreground transition-colors disabled:opacity-30"
          aria-label="Skip forward 30 seconds"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            <text x="12" y="15.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7" fontWeight="bold">30</text>
          </svg>
        </button>

        {/* Speed control */}
        <div className="ml-auto">
          <button
            onClick={() => {
              const idx = speeds.indexOf(playbackRate);
              const next = speeds[(idx + 1) % speeds.length];
              setPlaybackRate(next);
            }}
            className="text-xs font-medium text-muted hover:text-foreground transition-colors border border-border rounded px-2 py-1"
          >
            {playbackRate}x
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div
        className="h-1.5 bg-border rounded-full cursor-pointer overflow-hidden"
        onClick={handleSeek}
      >
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${progress}%`,
            backgroundColor: accentColor,
          }}
        />
      </div>

      {/* Time */}
      <div className="flex justify-between mt-2">
        <span className="text-xs text-muted tabular-nums">
          {formatTime(displayTime)}
        </span>
        <span className="text-xs text-muted tabular-nums">
          {formatTime(displayDuration)}
        </span>
      </div>
    </div>
  );
}
