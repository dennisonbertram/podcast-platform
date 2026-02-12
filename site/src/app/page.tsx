import { prisma } from "@/lib/prisma";
import { START_HERE_PICKS, SITE_DESCRIPTION } from "@/lib/constants";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import HeroSection from "@/components/HeroSection";
import SeriesList from "@/components/SeriesList";
import StartHereSection from "@/components/StartHereSection";

export const revalidate = 3600;

async function getSeries() {
  try {
    return await prisma.series.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        episodes: {
          where: { status: "PUBLISHED" },
          orderBy: { number: "asc" },
          take: 1,
          select: {
            id: true,
            title: true,
            slug: true,
            audioUrl: true,
            durationSeconds: true,
          },
        },
      },
    });
  } catch {
    return [];
  }
}

async function getStartHereEpisodes() {
  try {
    const episodes = await Promise.all(
      START_HERE_PICKS.map(async (pick) => {
        const episode = await prisma.episode.findFirst({
          where: {
            slug: pick.episodeSlug,
            series: { slug: pick.seriesSlug },
          },
          include: {
            series: {
              select: {
                title: true,
                slug: true,
                accentColor: true,
              },
            },
          },
        });
        if (!episode) return null;
        return {
          ...episode,
          reason: pick.reason,
        };
      })
    );
    return episodes.filter(Boolean) as NonNullable<(typeof episodes)[number]>[];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [series, startHereEpisodes] = await Promise.all([
    getSeries(),
    getStartHereEpisodes(),
  ]);

  return (
    <>
      <Header />
      <main className="max-w-page mx-auto px-4">
        <HeroSection />
        <SeriesList series={series} />
        <StartHereSection episodes={startHereEpisodes} />
        <section className="py-10 border-t border-border">
          <p className="text-sm text-muted max-w-content">
            {SITE_DESCRIPTION} Five series, over a hundred episodes, and
            counting. Every episode is researched, written, and produced because
            some stories deserve more than a summary.
          </p>
        </section>
      </main>
      <Footer />
    </>
  );
}
