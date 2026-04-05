// Unit tests for episode parser helpers.
// Run with: node --test tools/lib/episode-parser.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseEpisodeFilename,
  extractTitle,
  extractTeaser,
  estimateDuration,
} from './episode-parser.mjs';

test('parseEpisodeFilename: standard two-digit episode', () => {
  assert.deepEqual(parseEpisodeFilename('episode-01-the-river.md'), {
    number: 1,
    slug: 'the-river',
  });
});

test('parseEpisodeFilename: multi-word slug with hyphens', () => {
  assert.deepEqual(parseEpisodeFilename('episode-25-the-newburgh-conspiracy.md'), {
    number: 25,
    slug: 'the-newburgh-conspiracy',
  });
});

test('parseEpisodeFilename: returns null for non-matching files', () => {
  assert.equal(parseEpisodeFilename('README.md'), null);
  assert.equal(parseEpisodeFilename('series-outline.md'), null);
  assert.equal(parseEpisodeFilename('episode-foo.md'), null);
});

test('extractTitle: quoted title in standard format', () => {
  const md = '# Episode 1: "The River"\n## George Washington: The Indispensable Man\n';
  assert.equal(extractTitle(md, 'the-river'), 'The River');
});

test('extractTitle: unquoted title', () => {
  const md = '# Episode 11: Sacagawea\n';
  assert.equal(extractTitle(md, 'sacagawea'), 'Sacagawea');
});

test('extractTitle: title with em-dash suffix', () => {
  const md = '# Episode 1: Southampton County — Research File\n';
  assert.equal(extractTitle(md, 'southampton-county'), 'Southampton County — Research File');
});

test('extractTitle: falls back to slug-based title when no H1 present', () => {
  const md = "It's the year 807, and you're standing in Aachen.\n\nNo header here.";
  assert.equal(extractTitle(md, 'house-of-wisdom'), 'House Of Wisdom');
});

test('extractTeaser: returns first real paragraph, skipping metadata', () => {
  const md =
    '# Episode 1: "The River"\n## Series Title\n\n---\n\n' +
    '[pause]\n\n' +
    'Conotocarious. Say it out loud. It means Town Taker.';
  const teaser = extractTeaser(md);
  assert.ok(teaser);
  assert.ok(teaser.startsWith('Conotocarious.'), `got: ${teaser}`);
});

test('extractTeaser: truncates long paragraphs around 200 chars with ellipsis', () => {
  const long =
    'A '.repeat(300) + 'end.'; // ~600 chars
  const md = `# Episode 1: "X"\n\n${long}`;
  const teaser = extractTeaser(md);
  assert.ok(teaser.endsWith('...'), `expected ellipsis, got: ${teaser}`);
  assert.ok(teaser.length <= 204, `too long: ${teaser.length}`);
});

test('extractTeaser: returns null for empty content', () => {
  assert.equal(extractTeaser('# Episode 1: "X"\n\n---\n'), null);
});

test('estimateDuration: 150 words ≈ 60 seconds', () => {
  const words = Array.from({ length: 150 }, () => 'word').join(' ');
  assert.equal(estimateDuration(words), 60);
});

test('estimateDuration: 300 words ≈ 120 seconds', () => {
  const words = Array.from({ length: 300 }, () => 'hi').join(' ');
  assert.equal(estimateDuration(words), 120);
});

test('estimateDuration: empty string is 0', () => {
  assert.equal(estimateDuration(''), 0);
});
