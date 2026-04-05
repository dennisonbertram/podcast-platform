-- CreateEnum
CREATE TYPE "EpisodeStatus" AS ENUM ('DRAFT', 'AUDIO_PENDING', 'PUBLISHED');

-- CreateTable
CREATE TABLE "series" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "hook" TEXT NOT NULL,
    "accentColor" TEXT NOT NULL DEFAULT '#999999',
    "episodeCount" INTEGER NOT NULL DEFAULT 0,
    "totalDurationSeconds" INTEGER NOT NULL DEFAULT 0,
    "coverImageUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "series_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "episodes" (
    "id" TEXT NOT NULL,
    "seriesId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "teaser" TEXT,
    "transcript" TEXT,
    "durationSeconds" INTEGER NOT NULL DEFAULT 0,
    "audioUrl" TEXT,
    "audioUploadedAt" TIMESTAMP(3),
    "status" "EpisodeStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "episodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playback_progress" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "episodeId" TEXT NOT NULL,
    "positionSeconds" INTEGER NOT NULL DEFAULT 0,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "playback_progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "series_slug_key" ON "series"("slug");

-- CreateIndex
CREATE INDEX "episodes_seriesId_status_number_idx" ON "episodes"("seriesId", "status", "number");

-- CreateIndex
CREATE UNIQUE INDEX "episodes_seriesId_slug_key" ON "episodes"("seriesId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "episodes_seriesId_number_key" ON "episodes"("seriesId", "number");

-- CreateIndex
CREATE INDEX "playback_progress_visitorId_episodeId_idx" ON "playback_progress"("visitorId", "episodeId");

-- CreateIndex
CREATE UNIQUE INDEX "playback_progress_visitorId_episodeId_key" ON "playback_progress"("visitorId", "episodeId");

-- AddForeignKey
ALTER TABLE "episodes" ADD CONSTRAINT "episodes_seriesId_fkey" FOREIGN KEY ("seriesId") REFERENCES "series"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playback_progress" ADD CONSTRAINT "playback_progress_episodeId_fkey" FOREIGN KEY ("episodeId") REFERENCES "episodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
