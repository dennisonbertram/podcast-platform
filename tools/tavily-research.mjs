#!/usr/bin/env node
/**
 * Tavily Research Script for The Crusades Podcast
 *
 * Usage:
 *   node tools/tavily-research.mjs search "Battle of Hattin 1187 Saladin tactics"
 *   node tools/tavily-research.mjs scholar "Battle of Manzikert primary sources Byzantine"
 *   node tools/tavily-research.mjs research "Comprehensive analysis of the First Crusade"
 *   node tools/tavily-research.mjs extract "https://example.com/article"
 */

import { tavily } from '@tavily/core';
import { config } from 'dotenv';

config(); // Load .env

const client = tavily({ apiKey: process.env.TAVILY_API_KEY });

const command = process.argv[2];
const query = process.argv.slice(3).join(' ');

if (!command || !query) {
  console.error('Usage:');
  console.error('  node tools/tavily-research.mjs search "query"        # General web search');
  console.error('  node tools/tavily-research.mjs scholar "query"       # Academic sources only');
  console.error('  node tools/tavily-research.mjs primary "query"       # Primary source archives');
  console.error('  node tools/tavily-research.mjs research "query"      # Deep research report');
  console.error('  node tools/tavily-research.mjs extract "url"         # Extract URL content');
  process.exit(1);
}

// Academic and scholarly domains for history research
const SCHOLAR_DOMAINS = [
  'jstor.org',
  'academia.edu',
  'cambridge.org',
  'oxfordacademic.com',
  'tandfonline.com',
  'brill.com',
  'degruyter.com',
  'muse.jhu.edu',
  'scholar.google.com',
  'persee.fr',
  'erudit.org',
  'researchgate.net',
  'medievalists.net',
  'academic.oup.com',
  'journals.uchicago.edu',
  'link.springer.com',
  'wiley.com',
  'escholarship.org',
  'dlib.si',
  'archiv.ub.uni-heidelberg.de',
];

// Primary source and archive domains
const PRIMARY_SOURCE_DOMAINS = [
  'sourcebooks.fordham.edu',     // Internet Medieval Sourcebook (Fordham)
  'avalon.law.yale.edu',         // Avalon Project (Yale)
  'gutenberg.org',               // Project Gutenberg
  'sacred-texts.com',
  'archive.org',
  'bl.uk',                       // British Library
  'gallica.bnf.fr',             // French National Library
  'manuscripts.thewalters.org',
  'dlib.si',
  'thelatinlibrary.com',
  'remacle.org',                 // Latin/Greek texts
  'en.wikisource.org',
  'medievalsourcesbibliography.org',
  'crusades-encyclopedia.com',
  'deremilitari.org',            // Medieval military history
];

// Domains to exclude (low-quality for academic research)
const EXCLUDE_DOMAINS = [
  'simple.wikipedia.org',
  'quora.com',
  'reddit.com',
  'yahoo.com',
  'answers.com',
  'wikihow.com',
  'about.com',
];

function printResult(result) {
  console.log(`\n--- ${result.title} (score: ${result.score?.toFixed(2)}) ---`);
  console.log(`URL: ${result.url}`);
  console.log(result.content);
  if (result.rawContent) {
    // Print first 3000 chars of raw content for academic papers
    const preview = result.rawContent.substring(0, 3000);
    console.log('\n[RAW CONTENT PREVIEW]');
    console.log(preview);
    if (result.rawContent.length > 3000) {
      console.log(`\n[... ${result.rawContent.length - 3000} more chars available]`);
    }
  }
}

async function doSearch(query) {
  const response = await client.search(query, {
    searchDepth: 'advanced',
    maxResults: 10,
    includeAnswer: true,
    includeRawContent: 'markdown',
    chunksPerSource: 3,
    excludeDomains: EXCLUDE_DOMAINS,
  });

  console.log('=== ANSWER ===');
  console.log(response.answer || '(no answer)');
  console.log('\n=== RESULTS ===');

  for (const result of response.results) {
    printResult(result);
  }

  return response;
}

async function doScholar(query) {
  console.log('=== SEARCHING ACADEMIC SOURCES ===\n');

  // Run two searches in parallel: one with includeDomains, one with scholarly query terms
  const [domainResults, queryResults] = await Promise.all([
    client.search(query, {
      searchDepth: 'advanced',
      maxResults: 10,
      includeAnswer: true,
      includeRawContent: 'markdown',
      chunksPerSource: 3,
      includeDomains: SCHOLAR_DOMAINS,
    }),
    client.search(`${query} site:jstor.org OR site:academia.edu OR site:cambridge.org OR scholarly article peer-reviewed`, {
      searchDepth: 'advanced',
      maxResults: 10,
      includeAnswer: true,
      includeRawContent: 'markdown',
      chunksPerSource: 3,
      excludeDomains: EXCLUDE_DOMAINS,
    }),
  ]);

  // Deduplicate by URL
  const seen = new Set();
  const allResults = [];

  for (const result of [...domainResults.results, ...queryResults.results]) {
    if (!seen.has(result.url)) {
      seen.add(result.url);
      allResults.push(result);
    }
  }

  // Sort by score
  allResults.sort((a, b) => (b.score || 0) - (a.score || 0));

  console.log(`Found ${allResults.length} unique academic sources\n`);

  if (domainResults.answer) {
    console.log('=== ANSWER ===');
    console.log(domainResults.answer);
  }

  console.log('\n=== ACADEMIC RESULTS ===');
  for (const result of allResults) {
    printResult(result);
  }

  return { results: allResults };
}

async function doPrimary(query) {
  console.log('=== SEARCHING PRIMARY SOURCE ARCHIVES ===\n');

  const [archiveResults, fordhamResults] = await Promise.all([
    client.search(query, {
      searchDepth: 'advanced',
      maxResults: 10,
      includeAnswer: true,
      includeRawContent: 'markdown',
      chunksPerSource: 3,
      includeDomains: PRIMARY_SOURCE_DOMAINS,
    }),
    client.search(`${query} medieval primary source translation original text chronicle`, {
      searchDepth: 'advanced',
      maxResults: 10,
      includeAnswer: true,
      includeRawContent: 'markdown',
      chunksPerSource: 3,
      excludeDomains: EXCLUDE_DOMAINS,
    }),
  ]);

  const seen = new Set();
  const allResults = [];

  for (const result of [...archiveResults.results, ...fordhamResults.results]) {
    if (!seen.has(result.url)) {
      seen.add(result.url);
      allResults.push(result);
    }
  }

  allResults.sort((a, b) => (b.score || 0) - (a.score || 0));

  console.log(`Found ${allResults.length} unique primary source results\n`);

  if (archiveResults.answer) {
    console.log('=== ANSWER ===');
    console.log(archiveResults.answer);
  }

  console.log('\n=== PRIMARY SOURCE RESULTS ===');
  for (const result of allResults) {
    printResult(result);
  }

  return { results: allResults };
}

async function doResearch(query) {
  console.log('Starting research task (this may take a minute)...');

  const response = await client.research(query, {
    model: 'pro',
    citationFormat: 'chicago',
  });

  const requestId = response.requestId;
  console.log(`Research task created: ${requestId}`);
  console.log(`Status: ${response.status}`);

  // Poll for results
  let result;
  let attempts = 0;
  const maxAttempts = 60;

  while (attempts < maxAttempts) {
    await new Promise(r => setTimeout(r, 5000));
    attempts++;

    try {
      result = await client.getResearch(requestId);
      if (result.status === 'completed') {
        console.log('\n=== RESEARCH COMPLETE ===\n');
        console.log(result.content || result.answer || JSON.stringify(result, null, 2));

        if (result.sources && result.sources.length > 0) {
          console.log('\n=== SOURCES ===');
          for (const source of result.sources) {
            console.log(`- ${source.title}: ${source.url}`);
          }
        }
        return result;
      }
      console.log(`Polling... (attempt ${attempts}, status: ${result.status})`);
    } catch (e) {
      console.log(`Polling... (attempt ${attempts}, waiting...)`);
    }
  }

  console.error('Research task timed out after 5 minutes');
  return null;
}

async function doExtract(url) {
  const response = await client.extract([url]);

  for (const result of response.results) {
    console.log(`=== ${result.url} ===`);
    console.log(result.rawContent || result.text || JSON.stringify(result));
  }

  return response;
}

try {
  switch (command) {
    case 'search':
      await doSearch(query);
      break;
    case 'scholar':
      await doScholar(query);
      break;
    case 'primary':
      await doPrimary(query);
      break;
    case 'research':
      await doResearch(query);
      break;
    case 'extract':
      await doExtract(query);
      break;
    default:
      console.error(`Unknown command: ${command}`);
      process.exit(1);
  }
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
