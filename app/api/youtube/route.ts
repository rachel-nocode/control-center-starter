import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type ChannelStatsResp = {
  items?: Array<{
    snippet?: { title?: string };
    statistics?: { subscriberCount?: string; viewCount?: string; videoCount?: string };
    contentDetails?: { relatedPlaylists?: { uploads?: string } };
  }>;
};

type PlaylistItemsResp = {
  items?: Array<{
    snippet?: {
      title?: string;
      resourceId?: { videoId?: string };
    };
  }>;
};

type VideoStatsResp = {
  items?: Array<{
    statistics?: { viewCount?: string };
  }>;
};

async function resolveChannelId(apiKey: string, raw: string): Promise<string | null> {
  if (raw.startsWith("UC")) return raw;
  const u = new URL("https://www.googleapis.com/youtube/v3/channels");
  u.searchParams.set("part", "id");
  u.searchParams.set("forHandle", raw.startsWith("@") ? raw : `@${raw}`);
  u.searchParams.set("key", apiKey);
  const r = await fetch(u, { cache: "no-store" });
  if (!r.ok) return null;
  const j = (await r.json()) as { items?: Array<{ id?: string }> };
  return j.items?.[0]?.id ?? null;
}

export async function GET() {
  const apiKey = process.env.YOUTUBE_API_KEY || process.env.GOOGLE_API_KEY;
  const channelRaw =
    process.env.YOUTUBE_CHANNEL_ID ||
    process.env.YOUTUBE_HANDLE ||
    "";

  if (!apiKey) return NextResponse.json({ error: "YOUTUBE_API_KEY not configured" }, { status: 200 });
  if (!channelRaw) return NextResponse.json({ error: "YOUTUBE_CHANNEL_ID / YOUTUBE_HANDLE not set" }, { status: 200 });

  try {
    const channelId = await resolveChannelId(apiKey, channelRaw);
    if (!channelId) return NextResponse.json({ error: `channel '${channelRaw}' not found` }, { status: 200 });

    const u = new URL("https://www.googleapis.com/youtube/v3/channels");
    u.searchParams.set("part", "snippet,statistics,contentDetails");
    u.searchParams.set("id", channelId);
    u.searchParams.set("key", apiKey);
    const r = await fetch(u, { cache: "no-store" });
    if (!r.ok) {
      const txt = await r.text();
      return NextResponse.json({ error: `YT channels: ${r.status} ${txt.slice(0, 120)}` }, { status: 200 });
    }
    const data = (await r.json()) as ChannelStatsResp;
    const item = data.items?.[0];
    if (!item) return NextResponse.json({ error: "channel returned no data" }, { status: 200 });

    const subscribers = item.statistics?.subscriberCount ? Number(item.statistics.subscriberCount) : null;
    const totalViews = item.statistics?.viewCount ? Number(item.statistics.viewCount) : null;
    const channelTitle = item.snippet?.title ?? null;
    const uploads = item.contentDetails?.relatedPlaylists?.uploads;

    let latestTitle: string | null = null;
    let weeklyViews: number | null = null;
    if (uploads) {
      const pu = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
      pu.searchParams.set("part", "snippet");
      pu.searchParams.set("playlistId", uploads);
      pu.searchParams.set("maxResults", "10");
      pu.searchParams.set("key", apiKey);
      const pr = await fetch(pu, { cache: "no-store" });
      if (pr.ok) {
        const pj = (await pr.json()) as PlaylistItemsResp;
        const first = pj.items?.[0];
        latestTitle = first?.snippet?.title ?? null;
        const ids = (pj.items ?? [])
          .map((i) => i.snippet?.resourceId?.videoId)
          .filter((v): v is string => Boolean(v));
        if (ids.length) {
          const vu = new URL("https://www.googleapis.com/youtube/v3/videos");
          vu.searchParams.set("part", "statistics");
          vu.searchParams.set("id", ids.join(","));
          vu.searchParams.set("key", apiKey);
          const vr = await fetch(vu, { cache: "no-store" });
          if (vr.ok) {
            const vj = (await vr.json()) as VideoStatsResp;
            weeklyViews = (vj.items ?? []).reduce(
              (acc, v) => acc + (v.statistics?.viewCount ? Number(v.statistics.viewCount) : 0),
              0
            );
          }
        }
      }
    }

    return NextResponse.json({
      subscribers,
      views: weeklyViews ?? totalViews,
      latestTitle,
      ctr: null,
      channelTitle,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    return NextResponse.json({ error: `YT exception: ${msg}` }, { status: 200 });
  }
}
