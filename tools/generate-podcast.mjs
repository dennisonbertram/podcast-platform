#!/usr/bin/env node

/**
 * generate-podcast.mjs
 *
 * Generates a podcast episode from a markdown script using ElevenLabs TTS.
 *
 * Usage:
 *   node tools/generate-podcast.mjs <path-to-script>
 *
 * Example:
 *   node tools/generate-podcast.mjs podcasts/the-crusades/scripts/episode-01-house-of-wisdom.md
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { basename, dirname, join, resolve } from "node:path";

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const VOICE_ID = "fk3xptXYgBbBN7NYLfhj"; // Dennison Bertram Clone
const MODEL_ID = "eleven_multilingual_v2";
const VOICE_SETTINGS = { stability: 0.3, similarity_boost: 0.75 };
const OUTPUT_FORMAT = "mp3_44100_128";
const CHUNK_SIZE = 4000; // approximate max characters per chunk
const DELAY_MS = 1000; // delay between API calls

const API_URL = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`;
const API_KEY = process.env.ELEVENLABS_API_KEY;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function stripMarkdown(text) {
  return (
    text
      // Remove headers (# ... ######)
      .replace(/^#{1,6}\s+/gm, "")
      // Remove bold / italic markers
      .replace(/\*{1,3}([^*]+)\*{1,3}/g, "$1")
      .replace(/_{1,3}([^_]+)_{1,3}/g, "$1")
      // Remove inline code
      .replace(/`([^`]+)`/g, "$1")
      // Remove images ![alt](url)
      .replace(/!\[.*?\]\(.*?\)/g, "")
      // Remove links but keep text [text](url)
      .replace(/\[([^\]]+)\]\(.*?\)/g, "$1")
      // Remove blockquote markers
      .replace(/^>\s?/gm, "")
      // Remove horizontal rules
      .replace(/^[-*_]{3,}\s*$/gm, "")
      // Remove HTML tags
      .replace(/<[^>]+>/g, "")
      // Collapse excessive blank lines into double newlines
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

/**
 * Split text into chunks of approximately `maxLen` characters,
 * breaking at paragraph boundaries (double newlines).
 */
function chunkText(text, maxLen = CHUNK_SIZE) {
  const paragraphs = text.split(/\n\n+/);
  const chunks = [];
  let current = "";

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    // If adding this paragraph would exceed the limit, flush current chunk
    if (current.length > 0 && current.length + trimmed.length + 2 > maxLen) {
      chunks.push(current.trim());
      current = "";
    }

    // If a single paragraph exceeds maxLen, push it as its own chunk
    if (trimmed.length > maxLen) {
      if (current.length > 0) {
        chunks.push(current.trim());
        current = "";
      }
      chunks.push(trimmed);
      continue;
    }

    current += (current.length > 0 ? "\n\n" : "") + trimmed;
  }

  if (current.trim().length > 0) {
    chunks.push(current.trim());
  }

  return chunks;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function pad(n, width = 3) {
  return String(n).padStart(width, "0");
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  // 1. Validate API key
  if (!API_KEY) {
    console.error(
      "Error: ELEVENLABS_API_KEY environment variable is not set."
    );
    process.exit(1);
  }

  // 2. Resolve input file
  if (!process.argv[2]) {
    console.error("Usage: node tools/generate-podcast.mjs <path-to-script>");
    console.error("Example: node tools/generate-podcast.mjs podcasts/the-crusades/scripts/episode-01-house-of-wisdom.md");
    process.exit(1);
  }
  const inputPath = resolve(process.argv[2]);

  if (!existsSync(inputPath)) {
    console.error(`Error: Input file not found: ${inputPath}`);
    process.exit(1);
  }

  console.log(`Reading script: ${inputPath}`);
  const rawText = readFileSync(inputPath, "utf-8");

  // 3. Strip markdown and chunk
  const plainText = stripMarkdown(rawText);
  const chunks = chunkText(plainText);

  console.log(
    `Stripped markdown. Total characters: ${plainText.length}. Chunks: ${chunks.length}`
  );

  // 4. Determine output directories from input path
  // Auto-detect podcast root: walk up from input to find the podcast directory
  // Expected structure: podcasts/<name>/scripts/<file>.md → podcasts/<name>/audio/
  const scriptDir = dirname(inputPath);
  const podcastRoot = dirname(scriptDir); // Go up from scripts/ to podcast root
  const audioDir = join(podcastRoot, "audio");
  const segmentsDir = join(audioDir, "segments");
  mkdirSync(segmentsDir, { recursive: true });

  // 5. Generate audio for each chunk sequentially
  const segmentFiles = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunkNum = i + 1;
    const segmentName = `segment-${pad(chunkNum)}.mp3`;
    const segmentPath = join(segmentsDir, segmentName);

    console.log(
      `Generating chunk ${chunkNum}/${chunks.length} (${chunks[i].length} chars)...`
    );

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "xi-api-key": API_KEY,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text: chunks[i],
        model_id: MODEL_ID,
        voice_settings: VOICE_SETTINGS,
        output_format: OUTPUT_FORMAT,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(
        `Error from ElevenLabs API (HTTP ${response.status}): ${errorBody}`
      );
      process.exit(1);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    writeFileSync(segmentPath, buffer);

    console.log(`  Saved: ${segmentPath} (${buffer.length} bytes)`);
    segmentFiles.push(segmentName);

    // Small delay between calls to avoid rate limiting
    if (i < chunks.length - 1) {
      await sleep(DELAY_MS);
    }
  }

  // 6. Build concat list for ffmpeg
  const concatListPath = join(segmentsDir, "concat.txt");
  const concatContent = segmentFiles.map((f) => `file '${f}'`).join("\n");
  writeFileSync(concatListPath, concatContent, "utf-8");
  console.log(`\nWrote concat list: ${concatListPath}`);

  // 7. Derive output filename from input
  const inputBasename = basename(inputPath, ".md");
  const outputPath = join(audioDir, `${inputBasename}.mp3`);

  console.log(`Concatenating segments into: ${outputPath}`);

  try {
    execSync(
      `ffmpeg -y -f concat -safe 0 -i "${concatListPath}" -c copy "${outputPath}"`,
      { stdio: "inherit" }
    );
  } catch (err) {
    console.error("Error running ffmpeg. Make sure ffmpeg is installed.");
    console.error(err.message);
    process.exit(1);
  }

  console.log(`\nDone! Final podcast episode: ${outputPath}`);
}

main();
