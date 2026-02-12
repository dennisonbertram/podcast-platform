"use client";

import Link from "next/link";
import { formatDuration } from "@/lib/utils";
import PlayButton from "./PlayButton";
import { EpisodePlayData } from "@/context/AudioContext";

interface SeriesCardProps {
  series: {
    title: string;
    slug: string;
    hook: string;
    accentColor: string;
    episodeCount: number;
    totalDurationSeconds: number;
  };
  firstEpisode?: {
    id: string;
    title: string;
    slug: string;
    audioUrl: string | null;
    durationSeconds: number;
  } | null;
}

export default function SeriesCard({ series, firstEpisode }: SeriesCardProps) {
  const episodePlayData: EpisodePlayData | null = firstEpisode?.audioUrl
    ? {
        episodeId: firstEpisode.id,
        audioUrl: firstEpisode.audioUrl,
        title: firstEpisode.title,
        seriesTitle: series.title,
        seriesSlug: series.slug,
        episodeSlug: firstEpisode.slug,
        durationSeconds: firstEpisode.durationSeconds,
      }
    : null;

  return (
    <Link
      href={`/series/${series.slug}`}
      className="group flex items-center gap-4 py-5 border-b border-border hover:bg-gray-50 transition-colors -mx-4 px-4"
    >
      <div
        className="w-5 h-5 rounded-full flex-shrink-0"
        style={{ backgroundColor: series.accentColor }}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-3">
          <h3 className="font-serif text-[22px] leading-tight">
            {series.title}
          </h3>
          <span className="text-[10px] font-bold uppercase tracking-[0.5px] text-muted whitespace-nowrap">
            {series.episodeCount} EP &middot;{" "}
            {formatDuration(series.totalDurationSeconds)}
          </span>
        </div>
        <p className="text-sm text-muted mt-1 truncate">{series.hook}</p>
      </div>
      <div className="flex-shrink-0 flex items-center gap-3">
        <span className="text-xs text-muted opacity-0 group-hover:opacity-100 transition-opacity hidden sm:inline">
          Play Now
        </span>
        {episodePlayData && (
          <PlayButton episode={episodePlayData} accentColor={series.accentColor} />
        )}
      </div>
    </Link>
  );
}
