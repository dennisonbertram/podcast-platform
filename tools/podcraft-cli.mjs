#!/usr/bin/env node

/**
 * podcraft-cli.mjs — CLI tool for managing the podcast database and R2 storage.
 *
 * Commands:
 *   import-series --series <slug>          Import scripts for one series
 *   import-all                             Import all series
 *   sync-audio --series <slug> [--episode <n>] [--all]  Upload audio to R2
 *   sync-transcript --series <slug> [--episode <n>] [--all]  Re-sync transcripts
 *
 * Usage:
 *   node tools/podcraft-cli.mjs import-all
 *   node tools/podcraft-cli.mjs import-series --series lewis-and-clark
 *   node tools/podcraft-cli.mjs sync-audio --series the-crusades --episode 1
 *   node tools/podcraft-cli.mjs sync-transcript --series george-washington --all
 */

import { createRequire } from 'module';
import { readdir, readFile, stat } from 'fs/promises';
import { join, basename, resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

// Resolve paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT_DIR = resolve(__dirname, '..');
const SITE_DIR = resolve(ROOT_DIR, 'site');
const PODCASTS_DIR = resolve(ROOT_DIR, 'podcasts');

// Load env from site/.env.local first, then root .env as fallback
import dotenv from 'dotenv';
dotenv.config({ path: join(SITE_DIR, '.env.local') });
dotenv.config({ path: join(ROOT_DIR, '.env') });

// Import Prisma from site's generated client
const require = createRequire(join(SITE_DIR, 'node_modules', '@prisma', 'client', 'default.js'));
const { PrismaClient } = require(join(SITE_DIR, 'node_modules', '.prisma', 'client'));

const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// Series configuration
// ---------------------------------------------------------------------------

const SERIES_CONFIG = {
  'the-crusades': {
    title: 'The Crusades',
    subtitle: 'Holy War',
    hook: 'Two hundred years of holy war, told without the holiness.',
    accentColor: '#D97706',
    sortOrder: 1,
    description:
      'For two centuries, armies from Western Europe marched thousands of miles to fight for a strip of land on the eastern Mediterranean coast. They called it a holy mission. The people living there called it an invasion. Both sides were right.\n\n' +
      'The Crusades reshaped three civilizations — Latin Christendom, the Islamic world, and Byzantium — and left scars that are still visible today. This series tells that story through the people who lived it: the visionary caliphs and ruthless sultans, the pious kings and cynical mercenaries, the ordinary soldiers who marched into a world they did not understand.\n\n' +
      'From the golden age of Baghdad to the blood-soaked streets of Jerusalem, this is the story of what happens when faith becomes a weapon.',
  },
  'george-washington': {
    title: 'George Washington',
    subtitle: 'The Indispensable Man',
    hook: "Wooden teeth made of human bone. That's not even the real story.",
    accentColor: '#2563EB',
    sortOrder: 2,
    description:
      'George Washington was not born great. He was born ambitious, insecure, and desperate to matter. The man who became the father of a nation started as a backwoods surveyor who stumbled into a world war, married for money, and enslaved hundreds of human beings.\n\n' +
      'This series strips away the marble and bronze to reveal the real Washington: a man of enormous contradictions who somehow held together an impossible revolution, refused a crown, and invented the idea of the peaceful transfer of power — all while owning people.\n\n' +
      "Forty episodes. From the Virginia frontier to the presidency. The full story, told without worship or apology.",
  },
  'the-slave-trade': {
    title: 'The Slave Trade',
    subtitle: 'The Crime That Built the Modern World',
    hook: 'The crime that built everything you see around you.',
    accentColor: '#DC2626',
    sortOrder: 3,
    description:
      'Between 1500 and 1900, twelve million Africans were forced onto ships and carried across the Atlantic. Millions more died before they reached the coast. The transatlantic slave trade was the largest forced migration in human history, and its profits built the modern world — the banks, the cities, the industries, the wealth.\n\n' +
      'This series traces the full arc of that catastrophe: from the first Portuguese slave raids on the West African coast to the sugar plantations of Brazil and the Caribbean, from the Middle Passage to the abolition movements that took centuries to succeed.\n\n' +
      'It is a story of unimaginable cruelty, extraordinary resistance, and a legacy that shapes every society it touched.',
  },
  'lewis-and-clark': {
    title: 'Lewis and Clark',
    subtitle: 'Into the Unknown',
    hook: 'They crossed a continent. Then everything fell apart.',
    accentColor: '#059669',
    sortOrder: 4,
    description:
      "In 1803, the United States doubled in size overnight — and nobody in Washington had any idea what they'd bought. Thomas Jefferson sent two men to find out: Meriwether Lewis, a brilliant but troubled army officer, and William Clark, a natural leader with a gift for maps and people.\n\n" +
      'What followed was one of the greatest expeditions in history: 8,000 miles through territory no American had ever mapped, across the Great Plains, over the Rocky Mountains, and down to the Pacific Ocean. They nearly starved. They nearly drowned. They depended on the knowledge and generosity of Indigenous peoples at every turn.\n\n' +
      'And then they came home — and the real story began. What happened to the people they met along the way is the part of the story America has never wanted to tell.',
  },
  'nat-turner': {
    title: 'Nat Turner',
    subtitle: 'The Prophet',
    hook: "A prophet, a rebellion, and the question nobody wants to answer.",
    accentColor: '#7C3AED',
    sortOrder: 5,
    description:
      'In August 1831, an enslaved man named Nat Turner led the most consequential slave rebellion in American history. In less than 48 hours, Turner and his followers killed more than 50 white men, women, and children in Southampton County, Virginia. The white reprisals killed more than 200 Black people, most of whom had nothing to do with the rebellion.\n\n' +
      'Turner believed he was a prophet chosen by God. He had visions. He saw signs in the sky. And he believed — with absolute certainty — that he had been called to strike a blow against the institution that held his people in chains.\n\n' +
      "This series tells Turner's story from the ground up: the world that made him, the faith that drove him, the night that changed everything, and the aftermath that reshaped American slavery forever. Ten episodes. No easy answers.",
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Parse a script filename like "episode-01-the-purchase.md"
 * Returns { number, slug } or null if the filename doesn't match.
 */
function parseEpisodeFilename(filename) {
  const match = filename.match(/^episode-(\d+)-(.+)\.md$/);
  if (!match) return null;
  return {
    number: parseInt(match[1], 10),
    slug: match[2],
  };
}

/**
 * Extract a title from markdown content.
 * Looks for first H1 line: # Episode N: "Title" or # Episode N: Title
 * Falls back to slug-based title.
 */
function extractTitle(content, fallbackSlug) {
  const lines = content.split('\n');
  for (const line of lines) {
    const h1Match = line.match(/^#\s+Episode\s+\d+:\s*"?(.+?)"?\s*$/);
    if (h1Match) {
      return h1Match[1].trim();
    }
    // Also match simpler H1 like "# The Purchase"
    const simpleH1 = line.match(/^#\s+(.+)$/);
    if (simpleH1 && !line.startsWith('##')) {
      // If it looks like "Episode N: Title", extract title part
      const epMatch = simpleH1[1].match(/Episode\s+\d+:\s*"?(.+?)"?\s*$/);
      if (epMatch) return epMatch[1].trim();
      return simpleH1[1].trim();
    }
  }
  // Fallback: convert slug to title case
  return fallbackSlug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Extract a teaser from markdown content.
 * Finds the first compelling paragraph (non-heading, non-separator, non-metadata).
 * Truncates to 200 chars.
 */
function extractTeaser(content) {
  const lines = content.split('\n');
  let paragraph = '';
  let inParagraph = false;

  for (const line of lines) {
    const trimmed = line.trim();

    // Skip headings, separators, empty lines, metadata lines, pause/beat markers
    if (
      trimmed.startsWith('#') ||
      trimmed === '---' ||
      trimmed === '' ||
      trimmed.startsWith('**Episode') ||
      trimmed.startsWith('**Perspective') ||
      trimmed.startsWith('**Researcher') ||
      trimmed.startsWith('**Date') ||
      trimmed.startsWith('**Sources') ||
      trimmed === '[pause]' ||
      trimmed === '[beat]'
    ) {
      if (inParagraph && paragraph.length > 30) {
        break;
      }
      if (inParagraph) {
        paragraph = '';
        inParagraph = false;
      }
      continue;
    }

    inParagraph = true;
    paragraph += (paragraph ? ' ' : '') + trimmed;
  }

  if (paragraph.length > 200) {
    // Truncate at last word boundary before 200 chars
    const truncated = paragraph.slice(0, 200);
    const lastSpace = truncated.lastIndexOf(' ');
    return (lastSpace > 100 ? truncated.slice(0, lastSpace) : truncated) + '...';
  }

  return paragraph || null;
}

/**
 * Estimate duration in seconds from word count (150 words/minute).
 */
function estimateDuration(content) {
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  return Math.round((wordCount / 150) * 60);
}

/**
 * Get list of markdown files from a directory, sorted by episode number.
 */
async function getEpisodeFiles(dir) {
  try {
    const files = await readdir(dir);
    return files
      .filter((f) => f.endsWith('.md') && f.startsWith('episode-'))
      .sort((a, b) => {
        const aNum = parseInt(a.match(/episode-(\d+)/)?.[1] || '0', 10);
        const bNum = parseInt(b.match(/episode-(\d+)/)?.[1] || '0', 10);
        return aNum - bNum;
      });
  } catch {
    return [];
  }
}

/**
 * Find the scripts directory for a series. Falls back to research/ if scripts/ is empty or missing.
 */
async function findScriptsDir(seriesSlug) {
  const scriptsDir = join(PODCASTS_DIR, seriesSlug, 'scripts');
  const researchDir = join(PODCASTS_DIR, seriesSlug, 'research');

  const scriptFiles = await getEpisodeFiles(scriptsDir);
  if (scriptFiles.length > 0) {
    return { dir: scriptsDir, files: scriptFiles, source: 'scripts' };
  }

  const researchFiles = await getEpisodeFiles(researchDir);
  if (researchFiles.length > 0) {
    return { dir: researchDir, files: researchFiles, source: 'research' };
  }

  return { dir: scriptsDir, files: [], source: 'none' };
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

/**
 * import-series: Import a single series into the database.
 */
async function importSeries(seriesSlug) {
  const config = SERIES_CONFIG[seriesSlug];
  if (!config) {
    console.error(`Unknown series: "${seriesSlug}". Known series: ${Object.keys(SERIES_CONFIG).join(', ')}`);
    process.exit(1);
  }

  console.log(`\nImporting series: ${config.title} (${seriesSlug})`);

  // Find scripts
  const { dir, files, source } = await findScriptsDir(seriesSlug);
  if (files.length === 0) {
    console.error(`  No episode files found for ${seriesSlug}`);
    return { imported: 0, drafts: 0, published: 0 };
  }
  console.log(`  Found ${files.length} episodes in ${source}/`);

  // Upsert the series
  const series = await prisma.series.upsert({
    where: { slug: seriesSlug },
    create: {
      title: config.title,
      subtitle: config.subtitle || null,
      slug: seriesSlug,
      description: config.description || null,
      hook: config.hook,
      accentColor: config.accentColor,
      sortOrder: config.sortOrder,
    },
    update: {
      title: config.title,
      subtitle: config.subtitle || null,
      description: config.description || null,
      hook: config.hook,
      accentColor: config.accentColor,
      sortOrder: config.sortOrder,
    },
  });

  let imported = 0;
  let drafts = 0;
  let published = 0;
  let totalDuration = 0;
  const errors = [];

  for (const file of files) {
    const parsed = parseEpisodeFilename(file);
    if (!parsed) {
      errors.push(`  Skipping unrecognized file: ${file}`);
      continue;
    }

    try {
      const content = await readFile(join(dir, file), 'utf-8');
      const title = extractTitle(content, parsed.slug);
      const teaser = extractTeaser(content);
      const durationSeconds = estimateDuration(content);
      totalDuration += durationSeconds;

      const progressNum = String(parsed.number).padStart(2, '0');
      console.log(`  ${progressNum}/${String(files.length).padStart(2, '0')}: ${title}`);

      // Check if episode already has audio
      const existing = await prisma.episode.findUnique({
        where: { seriesId_number: { seriesId: series.id, number: parsed.number } },
        select: { audioUrl: true, status: true, durationSeconds: true },
      });

      const hasAudio = existing?.audioUrl != null;
      const status = hasAudio ? 'PUBLISHED' : 'DRAFT';

      // If already published, keep the real duration from audio
      const finalDuration = hasAudio && existing.durationSeconds > 0 ? existing.durationSeconds : durationSeconds;

      await prisma.episode.upsert({
        where: { seriesId_number: { seriesId: series.id, number: parsed.number } },
        create: {
          seriesId: series.id,
          number: parsed.number,
          title,
          slug: parsed.slug,
          teaser,
          transcript: content,
          durationSeconds: finalDuration,
          status,
          sortOrder: parsed.number,
        },
        update: {
          title,
          slug: parsed.slug,
          teaser,
          transcript: content,
          durationSeconds: finalDuration,
          sortOrder: parsed.number,
          // Don't overwrite status if already published
          ...(hasAudio ? {} : { status }),
        },
      });

      imported++;
      if (hasAudio) {
        published++;
      } else {
        drafts++;
      }
    } catch (err) {
      errors.push(`  Error importing ${file}: ${err.message}`);
    }
  }

  // Update series episode count and total duration
  const counts = await prisma.episode.aggregate({
    where: { seriesId: series.id },
    _count: true,
    _sum: { durationSeconds: true },
  });

  await prisma.series.update({
    where: { id: series.id },
    data: {
      episodeCount: counts._count,
      totalDurationSeconds: counts._sum.durationSeconds || 0,
    },
  });

  if (errors.length > 0) {
    console.log('\n  Warnings:');
    errors.forEach((e) => console.log(e));
  }

  console.log(`  Done: ${imported} episodes imported (${drafts} draft, ${published} published)`);
  return { imported, drafts, published };
}

/**
 * import-all: Import every series in SERIES_CONFIG.
 */
async function importAll() {
  console.log('=== Importing all series ===\n');

  let totalImported = 0;
  let totalDrafts = 0;
  let totalPublished = 0;

  for (const slug of Object.keys(SERIES_CONFIG)) {
    const result = await importSeries(slug);
    totalImported += result.imported;
    totalDrafts += result.drafts;
    totalPublished += result.published;
  }

  console.log('\n=== Import complete ===');
  console.log(`Total: ${totalImported} episodes across ${Object.keys(SERIES_CONFIG).length} series`);
  console.log(`  ${totalDrafts} draft, ${totalPublished} published`);

  return { totalImported, totalDrafts, totalPublished };
}

/**
 * sync-audio: Upload audio files to R2 and update episode records.
 */
async function syncAudio(seriesSlug, episodeNumber) {
  const config = SERIES_CONFIG[seriesSlug];
  if (!config) {
    console.error(`Unknown series: "${seriesSlug}"`);
    process.exit(1);
  }

  // Lazy import S3 client
  const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3');

  const endpoint = process.env.R2_ENDPOINT;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET || 'podcraft-audio';
  const publicUrl = process.env.R2_PUBLIC_URL || 'https://audio.podcraft.fm';

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    console.error('Missing R2 credentials. Set R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY in .env');
    process.exit(1);
  }

  const s3 = new S3Client({
    region: 'auto',
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
  });

  const audioDir = join(PODCASTS_DIR, seriesSlug, 'audio');
  let files;

  try {
    const allFiles = await readdir(audioDir);
    files = allFiles
      .filter((f) => f.endsWith('.mp3') && f.startsWith('episode-'))
      .sort();
  } catch {
    console.error(`No audio directory found at ${audioDir}`);
    process.exit(1);
  }

  // Filter to specific episode if requested
  if (episodeNumber !== null && episodeNumber !== undefined) {
    const padded = String(episodeNumber).padStart(2, '0');
    files = files.filter((f) => f.match(new RegExp(`^episode-${padded}-`)));
    if (files.length === 0) {
      console.error(`No audio file found for episode ${episodeNumber} in ${audioDir}`);
      process.exit(1);
    }
  }

  console.log(`\nSyncing audio for: ${config.title} (${files.length} files)`);

  // Find the series in DB
  const series = await prisma.series.findUnique({ where: { slug: seriesSlug } });
  if (!series) {
    console.error(`Series "${seriesSlug}" not found in database. Run import-series first.`);
    process.exit(1);
  }

  let uploaded = 0;

  for (const file of files) {
    const match = file.match(/^episode-(\d+)-(.+)\.mp3$/);
    if (!match) {
      console.log(`  Skipping: ${file} (unrecognized pattern)`);
      continue;
    }

    const epNumber = parseInt(match[1], 10);
    const key = `${seriesSlug}/${file}`;

    try {
      console.log(`  Uploading: ${file} -> ${key}`);

      const filePath = join(audioDir, file);
      const fileBuffer = await readFile(filePath);
      const fileStat = await stat(filePath);

      // Estimate duration from file size (rough: 128kbps mp3 = 16KB/sec)
      const estimatedDuration = Math.round(fileStat.size / 16000);

      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: fileBuffer,
          ContentType: 'audio/mpeg',
          CacheControl: 'public, max-age=31536000, immutable',
        })
      );

      const audioUrl = `${publicUrl}/${key}`;

      // Update episode record
      await prisma.episode.updateMany({
        where: { seriesId: series.id, number: epNumber },
        data: {
          audioUrl,
          durationSeconds: estimatedDuration,
          audioUploadedAt: new Date(),
          status: 'PUBLISHED',
          publishedAt: new Date(),
        },
      });

      uploaded++;
      console.log(`  Done: ${file} (${Math.round(fileStat.size / 1024 / 1024 * 10) / 10} MB, ~${Math.round(estimatedDuration / 60)} min)`);
    } catch (err) {
      console.error(`  Error uploading ${file}: ${err.message}`);
    }
  }

  // Recalculate series total duration
  const totals = await prisma.episode.aggregate({
    where: { seriesId: series.id },
    _sum: { durationSeconds: true },
  });

  await prisma.series.update({
    where: { id: series.id },
    data: { totalDurationSeconds: totals._sum.durationSeconds || 0 },
  });

  console.log(`\nSync complete: ${uploaded}/${files.length} files uploaded for ${config.title}`);
}

/**
 * sync-transcript: Re-read markdown files and update transcript field in DB.
 */
async function syncTranscript(seriesSlug, episodeNumber) {
  const config = SERIES_CONFIG[seriesSlug];
  if (!config) {
    console.error(`Unknown series: "${seriesSlug}"`);
    process.exit(1);
  }

  console.log(`\nSyncing transcripts for: ${config.title}`);

  const series = await prisma.series.findUnique({ where: { slug: seriesSlug } });
  if (!series) {
    console.error(`Series "${seriesSlug}" not found in database. Run import-series first.`);
    process.exit(1);
  }

  const { dir, files, source } = await findScriptsDir(seriesSlug);
  if (files.length === 0) {
    console.error(`No episode files found for ${seriesSlug}`);
    process.exit(1);
  }

  let updated = 0;

  for (const file of files) {
    const parsed = parseEpisodeFilename(file);
    if (!parsed) continue;

    // Filter to specific episode if requested
    if (episodeNumber !== null && episodeNumber !== undefined && parsed.number !== episodeNumber) {
      continue;
    }

    try {
      const content = await readFile(join(dir, file), 'utf-8');
      const title = extractTitle(content, parsed.slug);
      const teaser = extractTeaser(content);

      const result = await prisma.episode.updateMany({
        where: { seriesId: series.id, number: parsed.number },
        data: {
          transcript: content,
          teaser,
          title,
        },
      });

      if (result.count > 0) {
        console.log(`  Updated: Episode ${parsed.number} — ${title}`);
        updated++;
      } else {
        console.log(`  Not found in DB: Episode ${parsed.number} — ${title}`);
      }
    } catch (err) {
      console.error(`  Error syncing ${file}: ${err.message}`);
    }
  }

  console.log(`\nTranscript sync complete: ${updated} episodes updated for ${config.title}`);
}

// ---------------------------------------------------------------------------
// CLI argument parsing
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const args = argv.slice(2);
  const command = args[0];
  const flags = {};

  for (let i = 1; i < args.length; i++) {
    if (args[i] === '--series' && args[i + 1]) {
      flags.series = args[++i];
    } else if (args[i] === '--episode' && args[i + 1]) {
      flags.episode = parseInt(args[++i], 10);
    } else if (args[i] === '--all') {
      flags.all = true;
    }
  }

  return { command, flags };
}

function printUsage() {
  console.log(`
podcraft-cli — Podcast database and storage management

Usage:
  node tools/podcraft-cli.mjs <command> [options]

Commands:
  import-series --series <slug>                Import scripts for one series
  import-all                                   Import all series
  sync-audio --series <slug> [--episode <n>]   Upload audio to R2
  sync-transcript --series <slug> [--episode <n>]  Re-sync transcripts from markdown

Options:
  --series <slug>     Series slug (e.g., lewis-and-clark)
  --episode <number>  Specific episode number
  --all               Process all episodes (default behavior)

Available series: ${Object.keys(SERIES_CONFIG).join(', ')}
`);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const { command, flags } = parseArgs(process.argv);

  if (!command || command === 'help' || command === '--help') {
    printUsage();
    process.exit(0);
  }

  try {
    switch (command) {
      case 'import-series': {
        if (!flags.series) {
          console.error('Error: --series <slug> is required');
          printUsage();
          process.exit(1);
        }
        await importSeries(flags.series);
        break;
      }

      case 'import-all': {
        await importAll();
        break;
      }

      case 'sync-audio': {
        if (!flags.series) {
          console.error('Error: --series <slug> is required');
          printUsage();
          process.exit(1);
        }
        await syncAudio(flags.series, flags.episode ?? null);
        break;
      }

      case 'sync-transcript': {
        if (!flags.series) {
          console.error('Error: --series <slug> is required');
          printUsage();
          process.exit(1);
        }
        await syncTranscript(flags.series, flags.episode ?? null);
        break;
      }

      default:
        console.error(`Unknown command: "${command}"`);
        printUsage();
        process.exit(1);
    }
  } catch (err) {
    console.error(`\nFatal error: ${err.message}`);
    if (process.env.DEBUG) {
      console.error(err.stack);
    }
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
