# Master Control — Template Setup Guide

This repo is a **blank-slate command center dashboard**. No personal data, no API keys, no secrets. Your AI agent can walk you through making it yours.

## Quick start (human)

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000 — you'll see the cyberpunk UI with placeholder data and offline analytics tiles until you add API keys.

---

## Agent onboarding flow

When a user opens this folder and asks you to help set it up, follow these steps **in order**. Ask one question at a time; confirm before writing secrets to disk.

### Step 1 — Learn their identity

Ask:

- What name or brand should appear on the dashboard? (e.g. "ACME OPS", "JANE DEV")
- Preferred callsign? (e.g. "BUILDER-1", "ALPHA-7")
- Node ID for the status strip? (e.g. "AC-001")

Update **either**:

- `.env.local` → `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_APP_SHORT`, `NEXT_PUBLIC_CALLSIGN`, `NEXT_PUBLIC_NODE_ID`, `NEXT_PUBLIC_FOOTER_ID`, `NEXT_PUBLIC_TAGLINE`
- **or** defaults in `lib/config.ts`

If they want custom ASCII banner art, edit `BANNER` and `ROCKET` in `lib/config.ts`.

### Step 2 — Replace placeholder content

Edit `lib/dashboard-types.ts` (seed data) and reset `data/dashboard.json` to match:

- **DEFAULT_BUILDS** → their real projects (name + version tag + status)
- **DEFAULT_TODOS** → their actual objectives for today/this week
- **DEFAULT_LOGS** → optional boot message (keep it generic or personalized)

The UI auto-syncs to `data/dashboard.json` after first load; resetting that file gives a clean slate.

### Step 3 — YouTube analytics (optional)

1. User creates a project in [Google Cloud Console](https://console.cloud.google.com/) and enables **YouTube Data API v3**.
2. Create an API key (restrict to YouTube Data API if possible).
3. Find their **Channel ID** (`UC…`) or **@handle**.

Add to `.env.local`:

```
YOUTUBE_API_KEY=...
YOUTUBE_CHANNEL_ID=UC...
# or YOUTUBE_HANDLE=@handle
```

Restart dev server. The YouTube tile should show "RX LIVE" with subscriber count.

### Step 4 — X / Twitter analytics (optional)

1. User needs an X Developer account and a project with **Bearer Token** access.
2. Free tier is enough for follower count and basic tweet metrics.

Add to `.env.local`:

```
TWITTER_BEARER_TOKEN=...
TWITTER_USERNAME=handle_without_at
```

Restart dev server. The X tile should show "CHANNEL OPEN".

### Step 5 — Visual tweaks (optional)

- **Colors**: CSS variables in `app/globals.css` (`--orange`, `--cyan`, `--violet`, etc.)
- **Fonts**: `app/layout.tsx` uses Orbitron + JetBrains Mono via Google Fonts
- **Metadata**: `app/layout.tsx` → `title` and `description`

### Step 6 — Verify

Run:

```bash
pnpm dev
```

Checklist:

- [ ] Banner shows their branding
- [ ] Todos and projects reflect their work
- [ ] YouTube tile live or gracefully offline
- [ ] X tile live or gracefully offline
- [ ] Edits persist after page refresh (`data/dashboard.json` updates)
- [ ] No secrets committed to git (`.env.local` is gitignored)

---

## Architecture (for agents editing code)

| Path | Purpose |
|------|---------|
| `app/components/CommandCenter.tsx` | Main dashboard UI (client component) |
| `app/api/youtube/route.ts` | YouTube Data API proxy |
| `app/api/twitter/route.ts` | X API v2 proxy |
| `app/api/state/route.ts` | GET/PUT dashboard state |
| `lib/config.ts` | Branding + ASCII art |
| `lib/dashboard-types.ts` | Types + default seed data |
| `lib/storage.ts` | Reads/writes `data/dashboard.json` |
| `data/dashboard.json` | Persisted todos, projects, ship log |

**Persistence note:** File-based storage works locally. On Vercel serverless, writes to the filesystem won't persist — use Vercel Blob, KV, or a database for production.

**Security note:** API keys live only in `.env.local` (server-side). Never put secrets in `NEXT_PUBLIC_*` vars.

---

## Common user prompts

| User says | You do |
|-----------|--------|
| "Make this mine" | Run Steps 1–2 |
| "Connect YouTube" | Step 3 |
| "Connect X/Twitter" | Step 4 |
| "Change colors to blue" | Edit `app/globals.css` variables |
| "Add a third analytics tile" | New route under `app/api/` + new tile in `CommandCenter.tsx` |
| "Deploy to Vercel" | Push repo, add env vars in Vercel dashboard, note persistence limitation |

<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->
