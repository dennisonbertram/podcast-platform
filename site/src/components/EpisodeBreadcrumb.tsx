import Link from "next/link";

interface EpisodeBreadcrumbProps {
  seriesTitle: string;
  seriesSlug: string;
  episodeNumber: number;
}

export default function EpisodeBreadcrumb({
  seriesTitle,
  seriesSlug,
  episodeNumber,
}: EpisodeBreadcrumbProps) {
  return (
    <nav className="text-sm text-muted mb-6">
      <Link
        href={`/series/${seriesSlug}`}
        className="hover:text-foreground transition-colors"
      >
        {seriesTitle}
      </Link>
      <span className="mx-2">&gt;</span>
      <span>Episode {episodeNumber}</span>
    </nav>
  );
}
