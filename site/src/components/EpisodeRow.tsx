"use client";

import Link from "next/link";
import { formatDuration } from "@/lib/utils";
import PlayButton from "./PlayButton";
import { EpisodePlayData } from "@/context/AudioContext";

interface EpisodeRowProps {
  episode: {
    id: string;
    number: number;
    title: string;
    slug: string;
    teaser: string | null;
    durationSeconds: number;
    audioUrl: string | null;
    status: string;
  };
  seriesSlug: string;
  seriesTitle: string;
  accentColor: string;
}

export default function EpisodeRow({
  episode,
  seriesSlug,
  seriesTitle,
  accentColor,
}: EpisodeRowProps) {
  const playData: EpisodePlayData = {
    episodeId: episode.id,
    audioUrl: episode.audioUrl || "",
    title: episode.title,
    seriesTitle,
    seriesSlug,
    episodeSlug: episode.slug,
    durationSeconds: episode.durationSeconds,
  };

  const isPending = episode.status === "AUDIO_PENDING";

  return (
    <div className="flex items-start gap-4 py-5 border-b border-border">
      <span className="text-2xl font-sans tabular-nums text-muted/40 w-8 text-right flex-shrink-0 leading-tight pt-0.5">
        {episode.number}
      </span>
      <div className="flex-1 min-w-0">
        <Link
          href={`/series/${seriesSlug}/${episode.slug}`}
          className="font-sans font-semibold text-base hover:underline leading-tight"
        >
          {episode.title}
        </Link>
        {episode.teaser && (
          <p className="text-sm text-muted mt-1 line-clamp-1 sm:line-clamp-2">
            {episode.teaser}
          </p>
        )}
        {isPending && (
          <span className="inline-block mt-1 text-[10px] font-bold uppercase tracking-[0.5px] text-muted bg-gray-100 px-2 py-0.5 rounded">
            Coming soon
          </span>
        )}
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <span className="text-xs text-muted hidden sm:inline">
          {formatDuration(episode.durationSeconds)}
        </span>
        <PlayButton episode={playData} accentColor={accentColor} />
      </div>
    </div>
  );
}
