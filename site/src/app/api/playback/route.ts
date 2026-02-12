import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const getSchema = z.object({
  visitorId: z.string().min(1),
  episodeId: z.string().min(1),
});

const postSchema = z.object({
  visitorId: z.string().min(1),
  episodeId: z.string().min(1),
  positionSeconds: z.number().int().min(0),
  completed: z.boolean().optional().default(false),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = getSchema.safeParse({
    visitorId: searchParams.get("visitorId"),
    episodeId: searchParams.get("episodeId"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { positionSeconds: 0, completed: false },
      { status: 400 }
    );
  }

  const progress = await prisma.playbackProgress.findUnique({
    where: {
      visitorId_episodeId: {
        visitorId: parsed.data.visitorId,
        episodeId: parsed.data.episodeId,
      },
    },
  });

  return NextResponse.json({
    positionSeconds: progress?.positionSeconds ?? 0,
    completed: progress?.completed ?? false,
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = postSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }

  await prisma.playbackProgress.upsert({
    where: {
      visitorId_episodeId: {
        visitorId: parsed.data.visitorId,
        episodeId: parsed.data.episodeId,
      },
    },
    update: {
      positionSeconds: parsed.data.positionSeconds,
      completed: parsed.data.completed,
    },
    create: {
      visitorId: parsed.data.visitorId,
      episodeId: parsed.data.episodeId,
      positionSeconds: parsed.data.positionSeconds,
      completed: parsed.data.completed,
    },
  });

  return NextResponse.json({ ok: true });
}
