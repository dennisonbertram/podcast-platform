import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();

  if (!q || q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const episodes = await prisma.episode.findMany({
    where: {
      status: "PUBLISHED",
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { teaser: { contains: q, mode: "insensitive" } },
        { transcript: { contains: q, mode: "insensitive" } },
      ],
    },
    include: {
      series: { select: { title: true, slug: true } },
    },
    take: 20,
    orderBy: [{ series: { title: "asc" } }, { number: "asc" }],
  });

  const results = episodes.map((ep) => {
    let snippet = "";
    if (ep.transcript) {
      const idx = ep.transcript.toLowerCase().indexOf(q.toLowerCase());
      if (idx !== -1) {
        const start = Math.max(0, idx - 100);
        const end = Math.min(ep.transcript.length, idx + q.length + 100);
        snippet = (start > 0 ? "..." : "") + ep.transcript.slice(start, end) + (end < ep.transcript.length ? "..." : "");
      }
    }

    return {
      episodeId: ep.id,
      episodeTitle: ep.title,
      episodeSlug: ep.slug,
      episodeNumber: ep.number,
      seriesTitle: ep.series.title,
      seriesSlug: ep.series.slug,
      teaser: ep.teaser,
      snippet,
    };
  });

  return NextResponse.json({ results });
}
