# Podcast Site Architecture

## Overview

A Next.js 14 podcast platform hosting 5 series (170 episodes) with a minimal, editorial, NPR-inspired design. Audio stored on Cloudflare R2, metadata in Postgres via Prisma, deployed on Railway.

---

## 1. Project Structure

```
the-crusades/
├── podcasts/                          # Existing content (unchanged)
│   ├── the-crusades/
│   ├── george-washington/
│   ├── the-slave-trade/
│   ├── lewis-and-clark/
│   └── nat-turner/
├── site/                              # Next.js 14 app
│   ├── next.config.mjs
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── postcss.config.mjs
│   ├── .env.local                     # Local env vars (gitignored)
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts                    # Optional seed script
│   ├── public/
│   │   ├── fonts/
│   │   │   ├── PlayfairDisplay-Regular.woff2
│   │   │   ├── PlayfairDisplay-Bold.woff2
│   │   │   ├── PlayfairDisplay-Italic.woff2
│   │   │   ├── Inter-Regular.woff2
│   │   │   ├── Inter-Medium.woff2
│   │   │   └── Inter-SemiBold.woff2
│   │   └── og-image.png
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx             # Root layout: fonts, metadata, AudioProvider, StickyPlayer
│   │   │   ├── page.tsx               # Landing page (/)
│   │   │   ├── about/
│   │   │   │   └── page.tsx           # About page (/about)
│   │   │   ├── series/
│   │   │   │   └── [slug]/
│   │   │   │       ├── page.tsx       # Series page (/series/[slug])
│   │   │   │       └── [episodeSlug]/
│   │   │   │           └── page.tsx   # Episode page (/series/[slug]/[episodeSlug])
│   │   │   └── api/
│   │   │       ├── playback/
│   │   │       │   └── route.ts       # GET & POST playback progress
│   │   │       └── search/
│   │   │           └── route.ts       # GET search
│   │   ├── components/
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── HeroSection.tsx
│   │   │   ├── SeriesCard.tsx
│   │   │   ├── SeriesList.tsx
│   │   │   ├── StartHereSection.tsx
│   │   │   ├── EpisodeRow.tsx
│   │   │   ├── EpisodeList.tsx
│   │   │   ├── TranscriptView.tsx
│   │   │   ├── AudioPlayer.tsx        # The full inline player on episode pages
│   │   │   ├── StickyPlayer.tsx       # The persistent bottom bar
│   │   │   ├── PlayButton.tsx         # Reusable play/pause button
│   │   │   └── SearchDialog.tsx       # Modal search overlay
│   │   ├── context/
│   │   │   └── AudioContext.tsx        # React context + provider for player state
│   │   ├── lib/
│   │   │   ├── prisma.ts              # Singleton Prisma client
│   │   │   ├── utils.ts               # formatDuration, slugify, etc.
│   │   │   └── constants.ts           # Site name, description, curated picks
│   │   └── styles/
│   │       └── globals.css            # Tailwind directives, font-face, custom props
│   └── .gitignore
├── tools/
│   ├── generate-podcast.mjs           # Existing TTS tool
│   ├── tavily-research.mjs            # Existing research tool
│   └── podcraft-cli.mjs              # NEW: Import/sync CLI
├── docs/
├── package.json                       # Root workspace package.json
└── .env                               # Root env (existing, Tavily key)
```

---

## 2. Prisma Schema

File: `site/prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Series {
  id                   String    @id @default(cuid())
  title                String
  subtitle             String?
  slug                 String    @unique
  description          String?
  hook                 String    // One-line teaser shown on landing page
  accentColor          String    @default("#999999") // Hex color for the dot
  episodeCount         Int       @default(0)
  totalDurationSeconds Int       @default(0)
  coverImageUrl        String?
  sortOrder            Int       @default(0)
  createdAt            DateTime  @default(now())
  updatedAt            DateTime  @updatedAt
  episodes             Episode[]

  @@map("series")
}

model Episode {
  id               String             @id @default(cuid())
  seriesId         String
  series           Series             @relation(fields: [seriesId], references: [id], onDelete: Cascade)
  number           Int
  title            String
  slug             String
  teaser           String?            // 1-2 sentence preview
  transcript       String?            // Full markdown transcript
  durationSeconds  Int                @default(0)
  audioUrl         String?            // R2 public URL
  audioUploadedAt  DateTime?
  status           EpisodeStatus      @default(DRAFT)
  publishedAt      DateTime?
  sortOrder        Int                @default(0)
  createdAt        DateTime           @default(now())
  updatedAt        DateTime           @updatedAt
  playbackProgress PlaybackProgress[]

  @@unique([seriesId, slug])
  @@unique([seriesId, number])
  @@map("episodes")
}

enum EpisodeStatus {
  DRAFT
  AUDIO_PENDING
  PUBLISHED
}

model PlaybackProgress {
  id              String   @id @default(cuid())
  visitorId       String   // Anonymous cookie-based ID
  episodeId       String
  episode         Episode  @relation(fields: [episodeId], references: [id], onDelete: Cascade)
  positionSeconds Int      @default(0)
  completed       Boolean  @default(false)
  updatedAt       DateTime @updatedAt

  @@unique([visitorId, episodeId])
  @@index([visitorId])
  @@map("playback_progress")
}
```

### Schema Notes

- `Series.hook` is the short one-liner shown in the horizontal series card on the landing page (e.g., "The 200-year collision between Christianity and Islam").
- `Episode.slug` is derived from the markdown filename: `episode-01-the-purchase.md` becomes `the-purchase`. The episode number prefix is stripped since `number` is a separate field.
- `Episode.transcript` stores the full markdown text of the script file. Rendered on the episode page.
- `Episode.status` tracks the content pipeline: DRAFT (script imported, no audio), AUDIO_PENDING (script imported, audio not yet uploaded), PUBLISHED (audio uploaded, ready to play).
- `Episode.audioUrl` is the full public R2 URL (e.g., `https://audio.podcraft.fm/george-washington/episode-01-the-river.mp3`).
- `PlaybackProgress.visitorId` is a UUID stored in a cookie. No user accounts needed.

---

## 3. Page Routes

| Route | Type | Description |
|---|---|---|
| `/` | SSG (revalidate) | Landing page: hero, series list, "start here" picks, about line |
| `/series/[slug]` | SSG (revalidate) | Series page: title, description, vertical episode list |
| `/series/[slug]/[episodeSlug]` | SSG (revalidate) | Episode page: title, player, transcript |
| `/about` | Static | About page with site/host description |
| `/api/playback` | API Route | GET/POST playback progress |
| `/api/search` | API Route | GET full-text search across episodes |

All content pages use `generateStaticParams` for build-time generation and `revalidate = 3600` (1 hour) for ISR.

### Route Details

#### `/` (Landing Page)

Data fetching: Server component queries all series (ordered by `sortOrder`) with episode counts. Also fetches 2-3 curated "Start Here" episodes defined in `constants.ts`.

```
<Header />
<HeroSection />
<SeriesList>
  <SeriesCard /> x 5
</SeriesList>
<StartHereSection />
<AboutLine />
<Footer />
```

#### `/series/[slug]`

Data fetching: Server component queries the series by slug with all episodes (ordered by `number`). Only shows episodes with status `PUBLISHED` or `AUDIO_PENDING` (showing "Coming soon" for pending).

```
<Header />
<SeriesHeader>        // Title, subtitle, episode count, total duration, description
<EpisodeList>
  <EpisodeRow /> x N  // Number, title, teaser, duration, play button
</EpisodeList>
<Footer />
```

#### `/series/[slug]/[episodeSlug]`

Data fetching: Server component queries the episode by series slug + episode slug. Includes series info for breadcrumb.

```
<Header />
<EpisodeBreadcrumb />  // Series title > Episode N
<EpisodeHeader />      // Title, series name, duration
<AudioPlayer />        // Inline player (also triggers StickyPlayer)
<TranscriptView />     // Rendered markdown transcript
<EpisodeNav />         // Previous / Next episode links
<Footer />
```

---

## 4. API Routes

### `GET /api/playback?visitorId={id}&episodeId={id}`

Returns playback progress for a specific visitor+episode pair.

**Response:**
```json
{
  "positionSeconds": 342,
  "completed": false
}
```

Returns `{ "positionSeconds": 0, "completed": false }` if no record exists.

### `POST /api/playback`

Saves or updates playback progress. Called by the audio player every 10 seconds during playback and on pause/close.

**Request body:**
```json
{
  "visitorId": "uuid-string",
  "episodeId": "cuid-string",
  "positionSeconds": 342,
  "completed": false
}
```

**Response:** `{ "ok": true }`

Uses Prisma `upsert` on the `[visitorId, episodeId]` unique constraint.

### `GET /api/search?q={query}`

Full-text search across episode titles, teasers, and transcripts.

**Implementation:** Uses Postgres `ILIKE` for simplicity (adequate for 170 episodes). Searches `Episode.title`, `Episode.teaser`, and `Episode.transcript` fields. Returns matches with series info.

**Response:**
```json
{
  "results": [
    {
      "episodeId": "...",
      "episodeTitle": "The Purchase",
      "episodeSlug": "the-purchase",
      "episodeNumber": 1,
      "seriesTitle": "Lewis and Clark",
      "seriesSlug": "lewis-and-clark",
      "teaser": "...",
      "snippet": "...matched text fragment..."
    }
  ]
}
```

The `snippet` field returns a ~200 character window around the first match in the transcript, with the search term highlighted. Limited to 20 results.

---

## 5. Component Tree

### Layout Components

#### `Header.tsx`
- Logo/site name on the left (link to `/`)
- Search button (opens `SearchDialog`) and "Subscribe" link on the right
- Fixed at top, white background, subtle bottom border

#### `Footer.tsx`
- Minimal: Home, About, Subscribe links
- Copyright line
- Bottom padding to account for StickyPlayer height (80px)

#### `SearchDialog.tsx`
- Modal overlay triggered by search button in Header
- Text input with debounced search (300ms)
- Calls `GET /api/search?q=...`
- Displays results as clickable links (series title + episode title + snippet)
- Closes on Escape or click outside

### Landing Page Components

#### `HeroSection.tsx`
- Large serif headline (Playfair Display)
- One sans-serif subline (Inter)
- "Start Listening" link pointing to first series or curated episode
- Clean whitespace, minimal

#### `SeriesCard.tsx`
Props: `series: { title, slug, hook, accentColor, episodeCount, totalDurationSeconds }`
- Horizontal row layout
- Colored accent dot (rendered as a small circle with `accentColor`)
- Series title in serif (Playfair Display), linked to `/series/[slug]`
- Episode count and total duration in gray metadata text
- One-line hook text
- Play button on the right (plays first published episode of series)

#### `SeriesList.tsx`
- Maps over series array, renders `<SeriesCard />` for each
- Ordered by `sortOrder`

#### `StartHereSection.tsx`
- "Start Here" heading
- 2-3 curated episode picks (defined in `constants.ts`)
- Each pick: series title, episode title, teaser, play button
- Links to the episode page

### Series Page Components

#### `EpisodeRow.tsx`
Props: `episode: { number, title, slug, teaser, durationSeconds, status, audioUrl }, seriesSlug: string, accentColor: string`
- Episode number (left-aligned, monospace or tabular)
- Episode title (linked to `/series/[seriesSlug]/[episode.slug]`)
- Teaser text (truncated to 1 line on mobile, 2 on desktop)
- Duration in gray
- Play button on the right (calls `play()` from AudioContext)
- If `status === AUDIO_PENDING`: shows "Coming soon" badge, play button disabled

#### `EpisodeList.tsx`
- Vertical list of `<EpisodeRow />` components
- Dividers between rows (subtle gray line)

### Episode Page Components

#### `AudioPlayer.tsx`
- Inline player shown on the episode page
- Play/pause button, progress bar (seekable), current time / total time
- Playback speed selector: 1x, 1.25x, 1.5x, 2x
- Skip back 15s / skip forward 30s buttons
- On play: also activates the StickyPlayer via AudioContext

#### `TranscriptView.tsx`
Props: `transcript: string`
- Renders the markdown transcript as HTML
- Uses a lightweight markdown-to-HTML renderer (e.g., `react-markdown` or `next-mdx-remote` for simple rendering)
- Styled with readable typography: max-width ~680px, generous line height, Playfair for any headings, Inter for body
- Horizontal rules rendered as subtle dividers
- `[pause]` and `[beat]` markers stripped or rendered as extra whitespace

#### `StickyPlayer.tsx`
- Fixed to bottom of viewport, 80px height
- Only visible when audio is actively loaded (hidden otherwise)
- Shows: episode title, series title, play/pause, progress bar, current time
- Compact mobile layout
- Persists across all page navigations (lives in root layout)
- Clicking episode title links to the episode page

#### `PlayButton.tsx`
Props: `episodeId: string, audioUrl: string, title: string, seriesTitle: string`
- Reusable play/pause circle button
- If this episode is currently playing: shows pause icon
- If another episode is playing or nothing: shows play icon
- On click: calls `play(episode)` or `pause()` from AudioContext

### Shared

#### `EpisodeBreadcrumb.tsx`
- `Series Title > Episode N: Title`
- Series title links back to series page

#### `EpisodeNav.tsx`
- Previous / Next episode links at bottom of episode page
- Shows episode number and title for each

---

## 6. Audio Player Architecture

### AudioContext (`src/context/AudioContext.tsx`)

A React context provider that wraps the entire app (in root `layout.tsx`). Manages all audio playback state.

**State:**

```typescript
interface AudioState {
  currentEpisode: {
    episodeId: string;
    audioUrl: string;
    title: string;
    seriesTitle: string;
    seriesSlug: string;
    episodeSlug: string;
    durationSeconds: number;
  } | null;
  isPlaying: boolean;
  currentTime: number;      // seconds
  duration: number;          // seconds (from audio element)
  playbackRate: number;      // 1, 1.25, 1.5, 2
  isLoading: boolean;        // true while audio is buffering
}
```

**Actions:**

```typescript
interface AudioActions {
  play: (episode: EpisodePlayData) => void;    // Load + play an episode
  pause: () => void;
  resume: () => void;
  seek: (seconds: number) => void;
  skipBack: (seconds?: number) => void;        // Default 15s
  skipForward: (seconds?: number) => void;     // Default 30s
  setPlaybackRate: (rate: number) => void;
}
```

**Implementation details:**

1. Uses a single `<audio>` element created via `useRef` inside the provider. The element is never unmounted (lives for the lifetime of the app).
2. `play(episode)` sets the `src` on the audio element and calls `.play()`. If the same episode is already loaded, it just resumes.
3. `timeupdate` event on the audio element updates `currentTime` in state (throttled to every 250ms to avoid excessive re-renders).
4. The provider handles saving/loading playback progress:
   - On `play()`: fetches saved position from `/api/playback` and seeks to it.
   - Every 10 seconds during playback: POSTs current position to `/api/playback`.
   - On `pause()` and `beforeunload`: saves current position.

### localStorage Backup

In addition to server-side playback progress, the AudioContext also saves to `localStorage` as a fallback for immediate resume:

```typescript
// Key: "podcraft_last_played"
// Value:
{
  episodeId: string;
  audioUrl: string;
  title: string;
  seriesTitle: string;
  seriesSlug: string;
  episodeSlug: string;
  positionSeconds: number;
  savedAt: number; // Date.now()
}
```

On initial mount, if `localStorage` has a saved episode, the StickyPlayer shows it in a paused state so the user can resume with one click. The server-side progress is the source of truth for position; localStorage is only used to pre-populate the player UI before the API call returns.

### Visitor ID

A UUID generated on first visit and stored in a cookie (`podcraft_visitor`, httpOnly=false, maxAge=2 years, SameSite=Lax). The AudioContext reads this cookie to include in playback progress API calls. If no cookie exists, it generates one via `crypto.randomUUID()` and sets it.

---

## 7. CLI Tool: `podcraft-cli.mjs`

File: `tools/podcraft-cli.mjs`

A single Node.js script with subcommands for importing content and syncing audio. Uses `@aws-sdk/client-s3` for R2 uploads and `@prisma/client` (generated from `site/prisma/schema.prisma`) for database access.

### Dependencies

Added to root `package.json`:
```json
{
  "dependencies": {
    "@aws-sdk/client-s3": "^3.x",
    "@prisma/client": "^6.x"
  }
}
```

The CLI imports `@prisma/client` which reads the generated client from `site/node_modules/.prisma/client`. The root `package.json` scripts include:

```json
{
  "scripts": {
    "cli": "node tools/podcraft-cli.mjs",
    "prisma:generate": "cd site && npx prisma generate"
  }
}
```

Before running the CLI, `prisma generate` must have been run in `site/`.

### Commands

#### `node tools/podcraft-cli.mjs import-series <series-dir> [options]`

Imports a single series from a podcast directory into the database.

**Process:**
1. Reads the directory name as the series slug (e.g., `podcasts/george-washington/` -> `george-washington`).
2. Looks for scripts in `<series-dir>/scripts/`. If no `scripts/` directory exists, falls back to `<series-dir>/research/` (for series like the-crusades that only have research files — these can serve as placeholder transcripts).
3. For each markdown file matching `episode-NN-*.md`:
   - Extracts episode number from filename (the `NN` part).
   - Extracts episode title from the first `# ` heading in the file, or from the filename (e.g., `the-purchase` -> `The Purchase`).
   - Extracts teaser: first non-heading, non-empty paragraph of the script (truncated to 200 chars).
   - Reads the full file content as `transcript`.
   - Generates episode slug from filename: strips `episode-NN-` prefix, keeps the rest (e.g., `the-purchase`).
4. Upserts the `Series` record (matched on `slug`).
5. Upserts each `Episode` record (matched on `[seriesId, number]`).
6. Updates `Series.episodeCount` with actual count.

**Options:**
- `--title "George Washington"` — Override series title (default: titleCase of slug)
- `--hook "The man who could have been king"` — Set the hook text
- `--color "#E63946"` — Set accent color
- `--sort-order 2` — Set display order

**Example:**
```bash
node tools/podcraft-cli.mjs import-series podcasts/george-washington \
  --title "George Washington" \
  --hook "The man who could have been king" \
  --color "#E63946" \
  --sort-order 2
```

#### `node tools/podcraft-cli.mjs import-all`

Batch import all series. Internally calls `import-series` for each directory in `podcasts/`. Uses a hardcoded config map:

```javascript
const SERIES_CONFIG = {
  "the-crusades": {
    title: "The Crusades",
    hook: "Two hundred years of holy war that shaped the modern world",
    color: "#C9A962",
    sortOrder: 1,
  },
  "george-washington": {
    title: "George Washington",
    hook: "The man who could have been king chose to be a citizen",
    color: "#E63946",
    sortOrder: 2,
  },
  "the-slave-trade": {
    title: "The Slave Trade",
    hook: "The forced migration that built the modern economy",
    color: "#457B9D",
    sortOrder: 3,
  },
  "lewis-and-clark": {
    title: "Lewis and Clark",
    hook: "Two thousand miles into the unknown heart of a continent",
    color: "#2A9D8F",
    sortOrder: 4,
  },
  "nat-turner": {
    title: "Nat Turner",
    hook: "The prophet who shook the foundations of American slavery",
    color: "#6B4C9A",
    sortOrder: 5,
  },
};
```

#### `node tools/podcraft-cli.mjs sync-audio <series-slug> [--dir <local-audio-dir>]`

Uploads audio files from local disk to R2 and updates episode records.

**Process:**
1. Scans `podcasts/<series-slug>/audio/` (or `--dir` override) for `.mp3` files matching `episode-NN-*.mp3`.
2. For each file:
   - Extracts episode number from filename.
   - Reads file duration using `ffprobe` (via `child_process`).
   - Uploads to R2 at key `<series-slug>/episode-NN-<slug>.mp3`.
   - Updates the `Episode` record: sets `audioUrl`, `durationSeconds`, `audioUploadedAt`, `status = PUBLISHED`.
3. After all uploads, recalculates `Series.totalDurationSeconds` from episode durations.

**Example:**
```bash
node tools/podcraft-cli.mjs sync-audio george-washington
```

#### `node tools/podcraft-cli.mjs sync-transcript <series-slug>`

Re-syncs transcript content from markdown files into existing database records. Useful after editing a script.

**Process:**
1. Reads all markdown files from `podcasts/<series-slug>/scripts/`.
2. For each file, matches to existing episode by number.
3. Updates `Episode.transcript` and `Episode.teaser`.

---

## 8. R2 Integration

### Bucket Configuration

- **Bucket name:** `podcraft-audio`
- **Region:** Auto (Cloudflare selects nearest)
- **Custom domain:** `audio.podcraft.fm` (or similar, configured in Cloudflare DNS as a CNAME to the R2 bucket's public URL)
- **Public access:** Enabled via custom domain (R2 public bucket or Cloudflare Worker for custom headers)

### Key Structure

```
podcraft-audio/
├── the-crusades/
│   ├── episode-01-house-of-wisdom.mp3
│   ├── episode-02-the-fracture.mp3
│   └── ...
├── george-washington/
│   ├── episode-01-the-river.mp3
│   └── ...
├── the-slave-trade/
│   └── ...
├── lewis-and-clark/
│   └── ...
└── nat-turner/
    └── ...
```

### URL Pattern

```
https://audio.podcraft.fm/<series-slug>/<episode-filename>.mp3
```

Example: `https://audio.podcraft.fm/george-washington/episode-01-the-river.mp3`

### Upload Flow (in `sync-audio`)

```javascript
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const r2 = new S3Client({
  region: "auto",
  endpoint: process.env.R2_ENDPOINT,        // https://<account-id>.r2.cloudflarestorage.com
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

await r2.send(new PutObjectCommand({
  Bucket: "podcraft-audio",
  Key: `${seriesSlug}/${filename}`,
  Body: fileBuffer,
  ContentType: "audio/mpeg",
  CacheControl: "public, max-age=31536000, immutable",
}));
```

### Cache Headers

Audio files are immutable (same filename = same content). Set `Cache-Control: public, max-age=31536000, immutable` on upload. If an episode is re-recorded, upload with a new filename or bust the cache by appending a version query param.

---

## 9. Import Pipeline

Step-by-step from existing markdown to live website:

### Step 1: Initialize Database

```bash
cd site
npx prisma migrate dev --name init
```

Creates all tables in the Railway Postgres instance.

### Step 2: Import All Series

```bash
node tools/podcraft-cli.mjs import-all
```

This creates:
- 5 `Series` records with titles, hooks, colors, sort orders
- 170 `Episode` records with numbers, titles, slugs, teasers, full transcripts
- All episodes start with `status: DRAFT`

### Step 3: Generate Audio (per episode)

Using the existing `generate-podcast.mjs` tool:

```bash
node tools/generate-podcast.mjs podcasts/george-washington/scripts/episode-01-the-river.md
```

This creates MP3 files in `podcasts/<series>/audio/`.

### Step 4: Upload Audio to R2

```bash
node tools/podcraft-cli.mjs sync-audio george-washington
```

This uploads each MP3 to R2, sets `audioUrl`, `durationSeconds`, and `status: PUBLISHED` on each episode.

### Step 5: Verify

Visit the site. Episodes with `status: PUBLISHED` show audio players. Episodes with `status: DRAFT` show as "Coming soon" or are hidden depending on the page.

### Pipeline Summary

```
Markdown scripts (local)
    ↓ import-all
Database records (Postgres) — status: DRAFT, transcript filled
    ↓ generate-podcast.mjs
Local MP3 files (podcasts/<series>/audio/)
    ↓ sync-audio
R2 bucket (audio.podcraft.fm) + DB updated — status: PUBLISHED
    ↓
Live on website
```

---

## 10. Environment Variables

### `site/.env.local` (Next.js app)

```bash
# Database
DATABASE_URL="postgresql://user:pass@host:5432/podcraft?sslmode=require"

# R2 (only needed if Next.js app ever needs direct R2 access — usually not)
# R2_ENDPOINT="https://<account-id>.r2.cloudflarestorage.com"
# R2_ACCESS_KEY_ID="..."
# R2_SECRET_ACCESS_KEY="..."

# Audio CDN base URL (used to construct audio URLs in the app)
NEXT_PUBLIC_AUDIO_BASE_URL="https://audio.podcraft.fm"
```

### Root `.env` (CLI tools)

```bash
# Existing
TAVILY_API_KEY="..."

# Database (same as site, for CLI access)
DATABASE_URL="postgresql://user:pass@host:5432/podcraft?sslmode=require"

# R2 credentials (for CLI uploads)
R2_ENDPOINT="https://<account-id>.r2.cloudflarestorage.com"
R2_ACCESS_KEY_ID="..."
R2_SECRET_ACCESS_KEY="..."
R2_BUCKET="podcraft-audio"
R2_PUBLIC_URL="https://audio.podcraft.fm"

# ElevenLabs (for TTS generation, already in zshrc)
# ELEVENLABS_API_KEY="..."
```

---

## 11. Deployment

### Railway

Two services in one Railway project:

#### 1. Next.js App

- **Service type:** Web
- **Root directory:** `site/`
- **Build command:** `npx prisma generate && npm run build`
- **Start command:** `npm start`
- **Port:** 3000 (Railway auto-detects)
- **Environment variables:** `DATABASE_URL`, `NEXT_PUBLIC_AUDIO_BASE_URL`
- **Deploy trigger:** Push to `main` branch

#### 2. Postgres Database

- **Service type:** Railway Postgres plugin
- **Provisioned automatically** by Railway
- **Connection string** injected as `DATABASE_URL` into the Next.js service via Railway's reference variables

### Cloudflare R2

- Create bucket `podcraft-audio` in Cloudflare dashboard
- Enable public access via custom domain
- Add CNAME record: `audio.podcraft.fm` -> R2 bucket endpoint
- Generate API tokens (R2 read/write) for CLI tool credentials

### Domain

- Primary domain for the site (e.g., `podcraft.fm`) pointed to Railway via CNAME
- Audio subdomain (`audio.podcraft.fm`) pointed to Cloudflare R2

### Build & Deploy Flow

```
git push origin main
    ↓
Railway detects push
    ↓
Runs: cd site && npx prisma generate && npm run build
    ↓
Runs: npm start (next start)
    ↓
Live at podcraft.fm
```

---

## 12. Key Dependencies (`site/package.json`)

```json
{
  "dependencies": {
    "next": "^14.2",
    "@prisma/client": "^6",
    "react": "^18",
    "react-dom": "^18",
    "react-markdown": "^9"
  },
  "devDependencies": {
    "prisma": "^6",
    "typescript": "^5",
    "@types/react": "^18",
    "@types/node": "^20",
    "tailwindcss": "^3.4",
    "postcss": "^8",
    "autoprefixer": "^10"
  }
}
```

### Root `package.json` additions

```json
{
  "dependencies": {
    "@aws-sdk/client-s3": "^3",
    "@prisma/client": "^6",
    "@tavily/core": "^0.7.1",
    "dotenv": "^17.2.4"
  }
}
```

---

## 13. Tailwind & Typography Config

### `site/tailwind.config.ts`

```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ["Playfair Display", "Georgia", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        background: "#FFFFFF",
        foreground: "#1A1A1A",
        muted: "#6B7280",
        border: "#E5E7EB",
      },
      maxWidth: {
        content: "720px",
        page: "1080px",
      },
    },
  },
  plugins: [],
};

export default config;
```

### Font Loading

Fonts are self-hosted in `public/fonts/` and loaded via `@font-face` in `globals.css`. Next.js `next/font` can also be used with `next/font/google` for Playfair Display and Inter (simplifies the setup):

```typescript
// layout.tsx
import { Playfair_Display, Inter } from "next/font/google";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});
```

---

## 14. Data Flow Diagram

```
┌─────────────────────────────────────────────────────────┐
│                      User's Browser                      │
│                                                          │
│  ┌──────────┐  ┌──────────┐  ┌────────────────────────┐ │
│  │  Pages   │  │  Search  │  │   AudioContext          │ │
│  │ (SSG)    │  │  Dialog  │  │   ├── <audio> element   │ │
│  │          │  │          │  │   ├── StickyPlayer       │ │
│  └────┬─────┘  └────┬─────┘  │   └── localStorage      │ │
│       │              │        └──────────┬───────────────┘ │
│       │              │                   │                 │
└───────┼──────────────┼───────────────────┼─────────────────┘
        │              │                   │
        │         GET /api/search    POST /api/playback
        │              │                   │
┌───────┼──────────────┼───────────────────┼─────────────────┐
│       │         Next.js API Routes       │                 │
│       │              │                   │                 │
│       │              ▼                   ▼                 │
│       │         ┌─────────────────────────────┐            │
│       │         │        Prisma Client        │            │
│       │         └──────────┬──────────────────┘            │
│       │                    │                               │
│  Railway Next.js           │                               │
└────────────────────────────┼───────────────────────────────┘
                             │
                    ┌────────▼────────┐
                    │   Railway       │
                    │   Postgres      │
                    └─────────────────┘

                    ┌─────────────────┐
Audio files ------->│  Cloudflare R2  │<------- Browser <audio>
(via CLI upload)    │  audio.podcraft │         fetches directly
                    └─────────────────┘
```

---

## 15. Series Metadata Reference

| Slug | Title | Episodes | Has Scripts | Has Audio | Accent Color |
|---|---|---|---|---|---|
| `the-crusades` | The Crusades | 40 | 1 (partial) | 1 (ep 1) | `#C9A962` (gold) |
| `george-washington` | George Washington | 40 | 40 | 0 | `#E63946` (red) |
| `the-slave-trade` | The Slave Trade | 40 | 40 | 0 | `#457B9D` (blue) |
| `lewis-and-clark` | Lewis and Clark | 40 | 40 | 0 | `#2A9D8F` (teal) |
| `nat-turner` | Nat Turner | 10 | 10 | 0 | `#6B4C9A` (purple) |

**Content state at time of writing:**
- All 5 series have research files for every episode.
- George Washington, The Slave Trade, Lewis and Clark, and Nat Turner have complete scripts for all episodes.
- The Crusades has only 1 script (episode 01) and 1 audio file generated.
- The CLI `import-all` command will import scripts where available, falling back to research files where scripts don't exist.

---

## 16. Curated "Start Here" Picks

Defined in `src/lib/constants.ts`:

```typescript
export const START_HERE_PICKS = [
  {
    seriesSlug: "lewis-and-clark",
    episodeSlug: "the-purchase",
    reason: "The deal that doubled America — and nobody saw it coming",
  },
  {
    seriesSlug: "nat-turner",
    episodeSlug: "southampton-county",
    reason: "Step into the world that created a prophet",
  },
  {
    seriesSlug: "the-crusades",
    episodeSlug: "house-of-wisdom",
    reason: "Before the wars began, there was a golden age",
  },
];
```

These are fetched at build time by the landing page to render the Start Here section.
