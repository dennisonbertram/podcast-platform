import EpisodeRow from "./EpisodeRow";

interface EpisodeListProps {
  episodes: {
    id: string;
    number: number;
    title: string;
    slug: string;
    teaser: string | null;
    durationSeconds: number;
    audioUrl: string | null;
    status: string;
  }[];
  seriesSlug: string;
  seriesTitle: string;
  accentColor: string;
}

export default function EpisodeList({
  episodes,
  seriesSlug,
  seriesTitle,
  accentColor,
}: EpisodeListProps) {
  return (
    <div>
      {episodes.map((episode) => (
        <EpisodeRow
          key={episode.id}
          episode={episode}
          seriesSlug={seriesSlug}
          seriesTitle={seriesTitle}
          accentColor={accentColor}
        />
      ))}
    </div>
  );
}
