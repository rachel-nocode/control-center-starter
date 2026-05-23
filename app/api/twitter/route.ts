import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type UserResp = {
  data?: {
    id?: string;
    name?: string;
    username?: string;
    public_metrics?: {
      followers_count?: number;
      following_count?: number;
      tweet_count?: number;
    };
  };
  errors?: Array<{ message?: string; title?: string }>;
};

type Tweet = {
  id?: string;
  text?: string;
  created_at?: string;
  in_reply_to_user_id?: string;
  referenced_tweets?: Array<{ type?: string; id?: string }>;
  public_metrics?: {
    retweet_count?: number;
    reply_count?: number;
    like_count?: number;
    quote_count?: number;
    impression_count?: number;
    bookmark_count?: number;
  };
};

type TweetsResp = {
  data?: Tweet[];
  errors?: Array<{ message?: string; title?: string }>;
};

const isReply = (t: Tweet) =>
  Boolean(t.in_reply_to_user_id) ||
  (t.referenced_tweets ?? []).some((r) => r.type === "replied_to");

const isToday = (iso?: string) => {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

export async function GET() {
  const bearer = process.env.TWITTER_BEARER_TOKEN || process.env.X_BEARER_TOKEN;
  const username =
    process.env.TWITTER_USERNAME || process.env.X_USERNAME || "";

  if (!bearer) return NextResponse.json({ error: "TWITTER_BEARER_TOKEN not configured" }, { status: 200 });
  if (!username) return NextResponse.json({ error: "TWITTER_USERNAME not set" }, { status: 200 });

  const headers = { Authorization: `Bearer ${bearer}` };

  try {
    const u = new URL(`https://api.twitter.com/2/users/by/username/${encodeURIComponent(username)}`);
    u.searchParams.set("user.fields", "public_metrics,name");
    const r = await fetch(u, { headers, cache: "no-store" });
    if (!r.ok) {
      const txt = await r.text();
      return NextResponse.json({ error: `X user: ${r.status} ${txt.slice(0, 120)}` }, { status: 200 });
    }
    const data = (await r.json()) as UserResp;
    const userId = data.data?.id;
    const followers = data.data?.public_metrics?.followers_count ?? null;
    const handle = data.data?.username ?? username;
    if (!userId) {
      const msg = data.errors?.[0]?.message ?? "user not found";
      return NextResponse.json({ error: `X user: ${msg}` }, { status: 200 });
    }

    const tu = new URL(`https://api.twitter.com/2/users/${userId}/tweets`);
    tu.searchParams.set("max_results", "100");
    tu.searchParams.set(
      "tweet.fields",
      "public_metrics,created_at,in_reply_to_user_id,referenced_tweets"
    );
    const tr = await fetch(tu, { headers, cache: "no-store" });

    let impressions: number | null = null;
    let engagementRate: string | null = null;
    let repliesToday = 0;

    if (tr.ok) {
      const tj = (await tr.json()) as TweetsResp;
      const list = tj.data ?? [];
      const originals = list.filter((t) => !isReply(t));

      const totalImp = originals.reduce((a, t) => a + (t.public_metrics?.impression_count ?? 0), 0);
      const totalEng = originals.reduce(
        (a, t) =>
          a +
          (t.public_metrics?.like_count ?? 0) +
          (t.public_metrics?.retweet_count ?? 0) +
          (t.public_metrics?.reply_count ?? 0) +
          (t.public_metrics?.quote_count ?? 0),
        0
      );
      impressions = totalImp || null;
      if (totalImp > 0) engagementRate = `${((totalEng / totalImp) * 100).toFixed(1)}%`;

      repliesToday = list.filter((t) => isReply(t) && isToday(t.created_at)).length;
    }

    return NextResponse.json({
      followers,
      impressions,
      engagementRate,
      repliesToday,
      username: handle,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    return NextResponse.json({ error: `X exception: ${msg}` }, { status: 200 });
  }
}
