#!/usr/bin/env node

/**
 * seed-dev.mjs — Development seed script.
 * Imports all series into the database and reports final counts.
 *
 * Usage:
 *   node tools/seed-dev.mjs
 */

import { createRequire } from 'module';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT_DIR = resolve(__dirname, '..');
const SITE_DIR = resolve(ROOT_DIR, 'site');

// Load env
import dotenv from 'dotenv';
dotenv.config({ path: join(SITE_DIR, '.env.local') });
dotenv.config({ path: join(ROOT_DIR, '.env') });

// Import Prisma from site's generated client
const require = createRequire(join(SITE_DIR, 'node_modules', '@prisma', 'client', 'default.js'));
const { PrismaClient } = require(join(SITE_DIR, 'node_modules', '.prisma', 'client'));

const prisma = new PrismaClient();

async function main() {
  console.log('=== Podcraft Dev Seed ===\n');
  console.log('Step 1: Import all series...\n');

  // Use dynamic import to run the CLI import-all command
  // We'll just shell out to keep it simple and reuse all the logic
  const { execSync } = await import('child_process');

  try {
    execSync(`node ${join(__dirname, 'podcraft-cli.mjs')} import-all`, {
      stdio: 'inherit',
      cwd: ROOT_DIR,
    });
  } catch (err) {
    console.error('Import failed:', err.message);
    process.exit(1);
  }

  // Report final counts
  console.log('\n=== Final Database State ===\n');

  const seriesList = await prisma.series.findMany({
    orderBy: { sortOrder: 'asc' },
    include: {
      _count: { select: { episodes: true } },
    },
  });

  let totalEpisodes = 0;

  for (const series of seriesList) {
    const episodes = await prisma.episode.groupBy({
      by: ['status'],
      where: { seriesId: series.id },
      _count: true,
    });

    const counts = {};
    for (const group of episodes) {
      counts[group.status] = group._count;
    }

    const total = series._count.episodes;
    totalEpisodes += total;
    const draftCount = counts.DRAFT || 0;
    const publishedCount = counts.PUBLISHED || 0;
    const pendingCount = counts.AUDIO_PENDING || 0;

    const durationMin = Math.round(series.totalDurationSeconds / 60);

    console.log(
      `  ${series.title}: ${total} episodes (${draftCount} draft, ${publishedCount} published, ${pendingCount} pending) — ~${durationMin} min total`
    );
  }

  console.log(`\n  Total: ${totalEpisodes} episodes across ${seriesList.length} series`);
  console.log('\nDev seed complete.');

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
