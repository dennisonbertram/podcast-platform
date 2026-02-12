"use client";

import Link from "next/link";
import { formatDuration } from "@/lib/utils";
import PlayButton from "./PlayButton";
import { EpisodePlayData } from "@/context/AudioContext";

interface StartHereEpisode {
  id: string;
  title: string;
  slug: string;
  durationSeconds: number;
  audioUrl: string | null;
  series: {
    title: string;
    slug: string;
    accentColor: string;
  };
  reason: string;
}

interface StartHereSectionProps {
  episodes: StartHereEpisode[];
}

export default function StartHereSection({ episodes }: StartHereSectionProps) {
  if (episodes.length === 0) return null;

  return (
    <section className="py-10 border-t border-border">
      <h2 className="text-[10px] font-bold uppercase tracking-[0.5px] text-muted mb-6">
        Not sure where to begin?
      </h2>
      <div className="space-y-0">
        {episodes.map((ep) => {
          const playData: EpisodePlayData = {
            episodeId: ep.id,
            audioUrl: ep.audioUrl || "",
            title: ep.title,
            seriesTitle: ep.series.title,
            seriesSlug: ep.series.slug,
            episodeSlug: ep.slug,
            durationSeconds: ep.durationSeconds,
          };

          return (
            <div
              key={ep.id}
              className="flex items-start gap-4 py-5 border-b border-border"
            >
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.5px] text-muted mb-1">
                  {ep.series.title}
                </p>
                <Link
                  href={`/series/${ep.series.slug}/${ep.slug}`}
                  className="font-serif text-lg hover:underline"
                >
                  {ep.title}
                </Link>
                <p className="text-sm text-muted mt-1">{ep.reason}</p>
                <p className="text-xs text-muted mt-1">
                  {formatDuration(ep.durationSeconds)}
                </p>
              </div>
              <PlayButton
                episode={playData}
                accentColor={ep.series.accentColor}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
