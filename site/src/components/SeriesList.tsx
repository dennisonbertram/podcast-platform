import SeriesCard from "./SeriesCard";

interface SeriesWithFirstEpisode {
  id: string;
  title: string;
  slug: string;
  hook: string;
  accentColor: string;
  episodeCount: number;
  totalDurationSeconds: number;
  episodes: {
    id: string;
    title: string;
    slug: string;
    audioUrl: string | null;
    durationSeconds: number;
  }[];
}

interface SeriesListProps {
  series: SeriesWithFirstEpisode[];
}

export default function SeriesList({ series }: SeriesListProps) {
  return (
    <section className="py-10">
      <h2 className="text-[10px] font-bold uppercase tracking-[0.5px] text-muted mb-2">
        Series
      </h2>
      <div>
        {series.map((s) => (
          <SeriesCard
            key={s.id}
            series={s}
            firstEpisode={s.episodes[0] ?? null}
          />
        ))}
      </div>
    </section>
  );
}
