// Integration test for podcraft-cli import-series against a dedicated test DB.
// Requires postgres reachable and schema already synced to podcraft_test.
// Run with: node --test tools/import-series.test.mjs

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readdirSync } from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, '..');
const SITE = join(ROOT, 'site');

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ||
  'postgresql://podcraft:podcraft@localhost:5432/podcraft_test';

const require = createRequire(join(SITE, 'node_modules', '@prisma', 'client', 'default.js'));
const { PrismaClient } = require(join(SITE, 'node_modules', '.prisma', 'client'));

const prisma = new PrismaClient({ datasources: { db: { url: TEST_DB_URL } } });

before(async () => {
  // Clean slate
  await prisma.playbackProgress.deleteMany();
  await prisma.episode.deleteMany();
  await prisma.series.deleteMany();
});

function runImport(seriesSlug) {
  return execFileSync(
    'node',
    ['tools/podcraft-cli.mjs', 'import-series', '--series', seriesSlug],
    {
      cwd: ROOT,
      env: { ...process.env, DATABASE_URL: TEST_DB_URL },
      encoding: 'utf-8',
    }
  );
}

function countScriptFiles(seriesSlug) {
  const scriptsDir = join(ROOT, 'podcasts', seriesSlug, 'scripts');
  const researchDir = join(ROOT, 'podcasts', seriesSlug, 'research');
  const fromScripts = readdirSync(scriptsDir).filter(
    (f) => /^episode-\d+-.+\.md$/.test(f)
  );
  if (fromScripts.length > 0) return fromScripts.length;
  return readdirSync(researchDir).filter((f) => /^episode-\d+-.+\.md$/.test(f)).length;
}

test('import-series creates series and episode rows for nat-turner', async () => {
  const expectedCount = countScriptFiles('nat-turner');
  assert.ok(expectedCount > 0, 'expected some nat-turner files on disk');

  const output = runImport('nat-turner');
  assert.match(output, /Importing series: Nat Turner/);

  const series = await prisma.series.findUnique({
    where: { slug: 'nat-turner' },
    include: { episodes: { orderBy: { number: 'asc' } } },
  });
  assert.ok(series, 'series row was not created');
  assert.equal(series.title, 'Nat Turner');
  assert.equal(series.subtitle, 'The Prophet');
  assert.equal(series.episodeCount, expectedCount);
  assert.equal(series.episodes.length, expectedCount);

  // Episode invariants
  for (const ep of series.episodes) {
    assert.ok(ep.title && ep.title.length > 0, `empty title ep ${ep.number}`);
    assert.ok(ep.slug && ep.slug.length > 0, `empty slug ep ${ep.number}`);
    assert.ok(ep.transcript && ep.transcript.length > 100, `short transcript ep ${ep.number}`);
    assert.ok(ep.durationSeconds > 0, `zero duration ep ${ep.number}`);
    assert.equal(ep.status, 'DRAFT'); // no audio yet
    assert.equal(ep.audioUrl, null);
  }

  // Numbers are sequential starting at 1
  series.episodes.forEach((ep, idx) => {
    assert.equal(ep.number, idx + 1, `expected ep ${idx + 1}, got ${ep.number}`);
  });

  // totalDurationSeconds == sum of episode durations
  const sum = series.episodes.reduce((a, e) => a + e.durationSeconds, 0);
  assert.equal(series.totalDurationSeconds, sum);
});

test('import-series is idempotent (re-running does not duplicate)', async () => {
  runImport('nat-turner');
  runImport('nat-turner');

  const seriesRows = await prisma.series.findMany({ where: { slug: 'nat-turner' } });
  assert.equal(seriesRows.length, 1);

  const epCount = await prisma.episode.count({
    where: { series: { slug: 'nat-turner' } },
  });
  assert.equal(epCount, countScriptFiles('nat-turner'));
});

test.after(async () => {
  await prisma.$disconnect();
});
