# Control Center Starter

A cyberpunk terminal-style **personal command center** template cloned from a real mission-control dashboard. Live YouTube + X analytics, daily objectives, project fleet tracker, and ship log — no personal data included.

Built with Next.js 16 (App Router) + React 19.

## What's included

- **Channel Analytics** — YouTube subscribers/views + X followers/engagement (optional, env-driven)
- **Daily Objectives** — priority todo list with progress bar
- **Projects** — fleet status board (active / standby / paused)
- **Ship Log** — auto-logged events + manual entries
- **Agent-ready** — see `AGENTS.md` for step-by-step AI setup guide

## Get started

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000.

Then tell your agent: **"Help me set up my command center"** — it will read `AGENTS.md` and walk you through branding, projects, and API keys.

## Customize branding

Edit defaults in `lib/config.ts` or set env vars in `.env.local`:

| Variable | Example | Purpose |
|----------|---------|---------|
| `NEXT_PUBLIC_APP_NAME` | `MY STUDIO` | Display name |
| `NEXT_PUBLIC_APP_SHORT` | `MS` | Rocket badge (2 chars) |
| `NEXT_PUBLIC_CALLSIGN` | `BUILDER-1` | Header callsign |
| `NEXT_PUBLIC_NODE_ID` | `MS-001` | Status strip node ID |
| `NEXT_PUBLIC_TAGLINE` | `DEV COMMAND CENTER` | Subtitle under banner |

## API keys (optional)

Missing keys → tiles show **RX OFFLINE** / **CHANNEL DOWN**. The app still works for todos, projects, and logs.

| Variable | Purpose |
|----------|---------|
| `YOUTUBE_API_KEY` | YouTube Data API v3 key |
| `YOUTUBE_CHANNEL_ID` | `UC…` channel id |
| `YOUTUBE_HANDLE` | `@handle` (fallback if no channel id) |
| `TWITTER_BEARER_TOKEN` | X API v2 bearer token |
| `TWITTER_USERNAME` | Handle without `@` |

Aliases: `GOOGLE_API_KEY`, `X_BEARER_TOKEN`, `X_USERNAME`.

## Routes

| Route | Method | Returns |
|-------|--------|---------|
| `/api/youtube` | GET | Channel stats or `{ error }` |
| `/api/twitter` | GET | Follower/engagement stats or `{ error }` |
| `/api/state` | GET/PUT | Dashboard JSON state |

## Persistence

State saves to `data/dashboard.json` on every edit (debounced 350ms). Works great locally.

For Vercel deployment, swap file storage for Blob/KV/database — serverless can't write to disk persistently.

## Stack

- Next.js 16 App Router
- React 19 client component dashboard
- TypeScript, no UI library — pure CSS cyberpunk aesthetic
- pnpm

## License

Use freely for personal projects. Customize, ship, make it yours.
