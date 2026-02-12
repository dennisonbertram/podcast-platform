"use client";

import { useAudio, EpisodePlayData } from "@/context/AudioContext";

interface PlayButtonProps {
  episode: EpisodePlayData;
  accentColor: string;
  size?: "sm" | "md";
}

export default function PlayButton({
  episode,
  accentColor,
  size = "sm",
}: PlayButtonProps) {
  const { currentEpisode, isPlaying, play, pause } = useAudio();

  const isThisPlaying =
    isPlaying && currentEpisode?.episodeId === episode.episodeId;
  const disabled = !episode.audioUrl;

  const dim = size === "sm" ? "w-8 h-8" : "w-10 h-10";
  const iconSize = size === "sm" ? 10 : 14;

  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (disabled) return;
        if (isThisPlaying) {
          pause();
        } else {
          play(episode);
        }
      }}
      disabled={disabled}
      className={`${dim} flex items-center justify-center rounded-full flex-shrink-0 transition-opacity ${
        disabled ? "opacity-30 cursor-not-allowed" : "opacity-100 hover:opacity-80 cursor-pointer"
      }`}
      style={{ backgroundColor: disabled ? "#ccc" : accentColor }}
      aria-label={isThisPlaying ? "Pause" : "Play"}
    >
      {isThisPlaying ? (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 14 14"
          fill="white"
        >
          <rect x="3" y="2" width="2.5" height="10" />
          <rect x="8.5" y="2" width="2.5" height="10" />
        </svg>
      ) : (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 14 14"
          fill="white"
        >
          <polygon points="3,1 13,7 3,13" />
        </svg>
      )}
    </button>
  );
}
