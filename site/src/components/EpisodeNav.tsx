import Link from "next/link";

interface EpisodeNavProps {
  seriesSlug: string;
  previousEpisode?: {
    slug: string;
    number: number;
    title: string;
  } | null;
  nextEpisode?: {
    slug: string;
    number: number;
    title: string;
  } | null;
}

export default function EpisodeNav({
  seriesSlug,
  previousEpisode,
  nextEpisode,
}: EpisodeNavProps) {
  if (!previousEpisode && !nextEpisode) return null;

  return (
    <nav className="flex items-start justify-between py-10 border-t border-border mt-10">
      <div className="flex-1">
        {previousEpisode && (
          <Link
            href={`/series/${seriesSlug}/${previousEpisode.slug}`}
            className="group"
          >
            <span className="text-xs text-muted block mb-1">
              &larr; Previous
            </span>
            <span className="text-sm font-medium group-hover:underline">
              Ep. {previousEpisode.number}: {previousEpisode.title}
            </span>
          </Link>
        )}
      </div>
      <div className="flex-1 text-right">
        {nextEpisode && (
          <Link
            href={`/series/${seriesSlug}/${nextEpisode.slug}`}
            className="group"
          >
            <span className="text-xs text-muted block mb-1">
              Next &rarr;
            </span>
            <span className="text-sm font-medium group-hover:underline">
              Ep. {nextEpisode.number}: {nextEpisode.title}
            </span>
          </Link>
        )}
      </div>
    </nav>
  );
}
