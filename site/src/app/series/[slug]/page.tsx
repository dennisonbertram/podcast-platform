import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { formatDuration } from "@/lib/utils";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EpisodeList from "@/components/EpisodeList";
import type { Metadata } from "next";

export const revalidate = 3600;

interface SeriesPageProps {
  params: { slug: string };
}

async function getSeries(slug: string) {
  const series = await prisma.series.findUnique({
    where: { slug },
    include: {
      episodes: {
        where: {
          status: { in: ["PUBLISHED", "AUDIO_PENDING"] },
        },
        orderBy: { number: "asc" },
        select: {
          id: true,
          number: true,
          title: true,
          slug: true,
          teaser: true,
          durationSeconds: true,
          audioUrl: true,
          status: true,
        },
      },
    },
  });
  return series;
}

export async function generateMetadata({
  params,
}: SeriesPageProps): Promise<Metadata> {
  const series = await getSeries(params.slug);
  if (!series) return { title: "Series Not Found" };
  return {
    title: `${series.title} — Podcraft`,
    description: series.hook,
  };
}

export async function generateStaticParams() {
  try {
    const allSeries = await prisma.series.findMany({
      select: { slug: true },
    });
    return allSeries.map((s) => ({ slug: s.slug }));
  } catch {
    return [];
  }
}

export default async function SeriesPage({ params }: SeriesPageProps) {
  const series = await getSeries(params.slug);
  if (!series) notFound();

  const firstPublishedEpisode = series.episodes.find(
    (ep) => ep.status === "PUBLISHED" && ep.audioUrl
  );

  return (
    <>
      <Header />
      <main className="max-w-page mx-auto px-4 py-12">
        <div className="flex items-start gap-3 mb-2">
          <div
            className="w-5 h-5 rounded-full flex-shrink-0 mt-2"
            style={{ backgroundColor: series.accentColor }}
          />
          <div>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold leading-tight">
              {series.title}
            </h1>
            {series.subtitle && (
              <p className="text-lg text-muted mt-2">{series.subtitle}</p>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <span className="text-[10px] font-bold uppercase tracking-[0.5px] text-muted">
            {series.episodeCount} Episodes
          </span>
          {series.totalDurationSeconds > 0 && (
            <span className="text-[10px] font-bold uppercase tracking-[0.5px] text-muted">
              {formatDuration(series.totalDurationSeconds)} total
            </span>
          )}
        </div>

        {firstPublishedEpisode && (
          <a
            href={`/series/${series.slug}/${firstPublishedEpisode.slug}`}
            className="inline-block mt-6 text-sm font-medium px-4 py-2 rounded border border-foreground text-foreground hover:bg-foreground hover:text-white transition-colors"
          >
            Play Episode 1
          </a>
        )}

        {series.description && (
          <div className="mt-8 max-w-content text-base leading-[1.8] text-foreground/80 space-y-4">
            {series.description.split("\n\n").map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        )}

        <section className="mt-12">
          <h2 className="text-[10px] font-bold uppercase tracking-[0.5px] text-muted mb-2">
            Episodes
          </h2>
          <EpisodeList
            episodes={series.episodes}
            seriesSlug={series.slug}
            seriesTitle={series.title}
            accentColor={series.accentColor}
          />
        </section>
      </main>
      <Footer />
    </>
  );
}
