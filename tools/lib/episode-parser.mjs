// Pure helpers for parsing episode markdown files.
// Extracted from podcraft-cli.mjs for unit testing.

/**
 * Parse a script filename like "episode-01-the-purchase.md"
 * Returns { number, slug } or null if the filename doesn't match.
 */
export function parseEpisodeFilename(filename) {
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
export function extractTitle(content, fallbackSlug) {
  const lines = content.split('\n');
  for (const line of lines) {
    const h1Match = line.match(/^#\s+Episode\s+\d+:\s*"?(.+?)"?\s*$/);
    if (h1Match) {
      return h1Match[1].trim();
    }
    // Also match simpler H1 like "# The Purchase"
    const simpleH1 = line.match(/^#\s+(.+)$/);
    if (simpleH1 && !line.startsWith('##')) {
      const epMatch = simpleH1[1].match(/Episode\s+\d+:\s*"?(.+?)"?\s*$/);
      if (epMatch) return epMatch[1].trim();
      return simpleH1[1].trim();
    }
  }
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
export function extractTeaser(content) {
  const lines = content.split('\n');
  let paragraph = '';
  let inParagraph = false;

  for (const line of lines) {
    const trimmed = line.trim();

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
    const truncated = paragraph.slice(0, 200);
    const lastSpace = truncated.lastIndexOf(' ');
    return (lastSpace > 100 ? truncated.slice(0, lastSpace) : truncated) + '...';
  }

  return paragraph || null;
}

/**
 * Estimate duration in seconds from word count (150 words/minute).
 */
export function estimateDuration(content) {
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  return Math.round((wordCount / 150) * 60);
}
