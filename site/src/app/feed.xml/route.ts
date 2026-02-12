import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SITE_NAME, SITE_DESCRIPTION } from "@/lib/constants";

export const dynamic = "force-dynamic";

export async function GET() {
  const episodes = await prisma.episode.findMany({
    where: { status: "PUBLISHED", audioUrl: { not: null } },
    include: { series: true },
    orderBy: { publishedAt: "desc" },
    take: 50,
  });

  const items = episodes
    .map(
      (ep) => `
    <item>
      <title>${escapeXml(ep.series.title)}: ${escapeXml(ep.title)}</title>
      <description>${escapeXml(ep.teaser || "")}</description>
      <enclosure url="${escapeXml(ep.audioUrl || "")}" length="0" type="audio/mpeg" />
      <guid isPermaLink="false">${ep.id}</guid>
      <pubDate>${ep.publishedAt?.toUTCString() || ""}</pubDate>
      <itunes:title>${escapeXml(ep.title)}</itunes:title>
      <itunes:duration>${ep.durationSeconds || 0}</itunes:duration>
      <itunes:episode>${ep.number || 0}</itunes:episode>
      <itunes:summary>${escapeXml(ep.teaser || "")}</itunes:summary>
    </item>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>en-us</language>
    <itunes:author>${escapeXml(SITE_NAME)}</itunes:author>
    <itunes:category text="History" />
    <itunes:explicit>false</itunes:explicit>
    ${items}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml",
    },
  });
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
