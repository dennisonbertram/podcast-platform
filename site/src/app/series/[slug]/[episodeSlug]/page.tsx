import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { formatDuration } from "@/lib/utils";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EpisodeBreadcrumb from "@/components/EpisodeBreadcrumb";
import InlinePlayer from "@/components/InlinePlayer";
import TranscriptView from "@/components/TranscriptView";
import EpisodeNav from "@/components/EpisodeNav";
import type { Metadata } from "next";

export const revalidate = 3600;

interface EpisodePageProps {
  params: { slug: string; episodeSlug: string };
}

async function getEpisode(seriesSlug: string, episodeSlug: string) {
  const episode = await prisma.episode.findFirst({
    where: {
      slug: episodeSlug,
      series: { slug: seriesSlug },
      status: { in: ["PUBLISHED", "AUDIO_PENDING"] },
    },
    include: {
      series: {
        select: {
          id: true,
          title: true,
          slug: true,
          accentColor: true,
        },
      },
    },
  });
  return episode;
}

async function getAdjacentEpisodes(seriesId: string, episodeNumber: number) {
  const [prev, next] = await Promise.all([
    prisma.episode.findFirst({
      where: {
        seriesId,
        number: { lt: episodeNumber },
        status: { in: ["PUBLISHED", "AUDIO_PENDING"] },
      },
      orderBy: { number: "desc" },
      select: { slug: true, number: true, title: true },
    }),
    prisma.episode.findFirst({
      where: {
        seriesId,
        number: { gt: episodeNumber },
        status: { in: ["PUBLISHED", "AUDIO_PENDING"] },
      },
      orderBy: { number: "asc" },
      select: { slug: true, number: true, title: true },
    }),
  ]);
  return { prev, next };
}

export async function generateMetadata({
  params,
}: EpisodePageProps): Promise<Metadata> {
  const episode = await getEpisode(params.slug, params.episodeSlug);
  if (!episode) return { title: "Episode Not Found" };
  return {
    title: `${episode.title} — ${episode.series.title} — Podcraft`,
    description: episode.teaser || undefined,
  };
}

export async function generateStaticParams() {
  try {
    const episodes = await prisma.episode.findMany({
      where: { status: { in: ["PUBLISHED", "AUDIO_PENDING"] } },
      select: {
        slug: true,
        series: { select: { slug: true } },
      },
    });
    return episodes.map((ep) => ({
      slug: ep.series.slug,
      episodeSlug: ep.slug,
    }));
  } catch {
    return [];
  }
}

export default async function EpisodePage({ params }: EpisodePageProps) {
  const episode = await getEpisode(params.slug, params.episodeSlug);
  if (!episode) notFound();

  const { prev, next } = await getAdjacentEpisodes(
    episode.series.id,
    episode.number
  );

  const playData = {
    episodeId: episode.id,
    audioUrl: episode.audioUrl || "",
    title: episode.title,
    seriesTitle: episode.series.title,
    seriesSlug: episode.series.slug,
    episodeSlug: episode.slug,
    durationSeconds: episode.durationSeconds,
  };

  return (
    <>
      <Header />
      <main className="max-w-content mx-auto px-4 py-12">
        <EpisodeBreadcrumb
          seriesTitle={episode.series.title}
          seriesSlug={episode.series.slug}
          episodeNumber={episode.number}
        />

        <span className="text-muted text-sm">
          Episode {episode.number}
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold leading-tight mt-1">
          {episode.title}
        </h1>
        <div className="flex items-center gap-4 mt-3">
          <a
            href={`/series/${episode.series.slug}`}
            className="text-sm text-muted hover:text-foreground transition-colors"
          >
            {episode.series.title}
          </a>
          {episode.durationSeconds > 0 && (
            <span className="text-sm text-muted">
              {formatDuration(episode.durationSeconds)}
            </span>
          )}
        </div>

        <InlinePlayer
          episode={playData}
          accentColor={episode.series.accentColor}
        />

        {episode.transcript && (
          <TranscriptView
            transcript={episode.transcript}
            accentColor={episode.series.accentColor}
          />
        )}

        <EpisodeNav
          seriesSlug={episode.series.slug}
          previousEpisode={prev}
          nextEpisode={next}
        />
      </main>
      <Footer />
    </>
  );
}
