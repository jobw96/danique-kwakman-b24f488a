import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { addDays, dutchToday, mondayOf } from "./hq";
import {
  insightTotals,
  shortCaption,
  shouldRefresh,
  tokenKind,
  weekRange,
  type TokenKind,
} from "./hq-instagram";

// Read-only on purpose: HQ never posts, replies or changes anything on Instagram.
// The only non-insight call is Meta's own token renewal.
type DB = SupabaseClient<Database>;
const VERSION = "v27.0";
const hosts: Record<TokenKind, string> = {
  Instagram: `https://graph.instagram.com/${VERSION}`,
  Meta: `https://graph.facebook.com/${VERSION}`,
};
class LinkError extends Error {}

async function igGet(url: string, token?: string) {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const json = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const code = Number((json["error"] as { code?: unknown } | undefined)?.code);
    // 190: token invalid or expired; 10 and 200: account or permission no longer shared.
    if (response.status === 401 || [190, 10, 200].includes(code)) throw new LinkError();
    throw new Error(`Instagram is nu niet bereikbaar (${response.status}).`);
  }
  return json;
}
async function sha256(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const num = (value: unknown) => {
  const n = Number(value);
  return value === null || value === undefined || !Number.isFinite(n) ? null : n;
};

/** Uses the stored token, renewing it when due; a newly entered secret replaces it. */
async function currentToken(db: DB, now: number) {
  const seed = (process.env["INSTAGRAM_ACCESS_TOKEN"] ?? "").trim();
  if (!seed) throw new Error("De Instagram-koppeling is nog niet ingesteld.");
  const seedHash = await sha256(seed);
  const stored = await db
    .from("hq_ig_token")
    .select("token,seed_hash,expires_at,refreshed_at")
    .maybeSingle();
  if (stored.error) throw new Error("De Instagram-koppeling kon niet worden geladen.");
  let row =
    stored.data && stored.data.seed_hash === seedHash
      ? stored.data
      : { token: seed, seed_hash: seedHash, expires_at: null, refreshed_at: new Date(now).toISOString() };
  let changed = row !== stored.data;
  const kind = tokenKind(row.token);
  if (shouldRefresh(kind, row.refreshed_at, row.expires_at, now)) {
    try {
      const json = await igGet(
        `https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(row.token)}`,
      );
      const token = typeof json["access_token"] === "string" ? json["access_token"] : "";
      const seconds = Number(json["expires_in"]);
      if (token && Number.isFinite(seconds)) {
        row = {
          ...row,
          token,
          expires_at: new Date(now + seconds * 1000).toISOString(),
          refreshed_at: new Date(now).toISOString(),
        };
        changed = true;
      }
    } catch (error) {
      // A dead token must surface; a passing outage is retried at the next run.
      if (error instanceof LinkError) throw error;
    }
  }
  if (changed) {
    const { error } = await db.from("hq_ig_token").upsert({ singleton: true, ...row });
    if (error) throw new Error("De Instagram-koppeling kon niet worden bewaard.");
  }
  return { token: row.token, kind, expiresAt: row.expires_at };
}

async function readInstagram(db: DB, now: number) {
  const { token, kind, expiresAt } = await currentToken(db, now);
  const host = hosts[kind];
  let account = "";
  let username = "";
  let followers: number | null = null;
  if (kind === "Instagram") {
    const me = await igGet(`${host}/me?fields=user_id,username,followers_count`, token);
    account = String(me["user_id"] ?? "");
    username = String(me["username"] ?? "");
    followers = num(me["followers_count"]);
  } else {
    const list = await igGet(`${host}/me/assigned_instagram_accounts?fields=id,username`, token);
    const first = (list["data"] as { id?: unknown }[] | undefined)?.[0];
    account = String(first?.id ?? "");
    if (!account) throw new LinkError();
    const profile = await igGet(`${host}/${account}?fields=username,followers_count`, token);
    username = String(profile["username"] ?? "");
    followers = num(profile["followers_count"]);
  }
  if (!/^\d+$/.test(account) || followers === null) throw new LinkError();

  const today = dutchToday();
  const stamp = new Date(now).toISOString();
  const weeks = [addDays(mondayOf(today), -7), mondayOf(today)];
  const weekRows = await Promise.all(
    weeks.map(async (week_start) => {
      const { since, until } = weekRange(week_start, now);
      const totals = insightTotals(
        await igGet(
          `${host}/${account}/insights?metric=reach,views&period=day&metric_type=total_value&since=${since}&until=${until}`,
          token,
        ),
      );
      return {
        week_start,
        reach: totals["reach"] ?? null,
        views: totals["views"] ?? null,
        updated_at: stamp,
      };
    }),
  );
  const media = await igGet(
    `${host}/${account}/media?fields=id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count&limit=20`,
    token,
  );
  const items = (Array.isArray(media["data"]) ? media["data"] : []) as Record<string, unknown>[];
  const posts = [];
  for (let i = 0; i < items.length; i += 5) {
    posts.push(
      ...(await Promise.all(
        items.slice(i, i + 5).map(async (m) => {
          // One post without insights (too new, or an old format) must not stop the rest.
          const totals = await igGet(
            `${host}/${String(m["id"])}/insights?metric=reach,saved,shares,views`,
            token,
          )
            .then(insightTotals)
            .catch(() => ({}) as Record<string, number>);
          const product = String(m["media_product_type"] ?? "");
          const type = String(m["media_type"] ?? "");
          return {
            media_id: String(m["id"]),
            posted_at: new Date(String(m["timestamp"])).toISOString(),
            kind: product === "REELS" ? "Reel" : type === "CAROUSEL_ALBUM" ? "Carrousel" : type === "VIDEO" ? "Video" : "Foto",
            caption: shortCaption(m["caption"]),
            permalink: String(m["permalink"] ?? "").slice(0, 300),
            likes: num(m["like_count"]),
            comments: num(m["comments_count"]),
            saves: totals["saved"] ?? null,
            shares: totals["shares"] ?? null,
            reach: totals["reach"] ?? null,
            views: totals["views"] ?? null,
            updated_at: stamp,
          };
        }),
      )),
    );
  }
  const saved = await Promise.all([
    db.from("hq_ig_days").upsert({ day: today, followers }),
    db.from("hq_ig_weeks").upsert(weekRows),
    posts.length ? db.from("hq_ig_posts").upsert(posts) : { error: null },
    db
      .from("hq_ig_state")
      .update({
        username: username.slice(0, 60),
        followers,
        token_kind: kind,
        token_expires_at: expiresAt,
        problem: "",
        synced_at: stamp,
      })
      .eq("singleton", true),
  ]);
  if (saved.some((s) => s.error)) throw new Error("De Instagram-cijfers konden niet worden bewaard.");
  return { username, followers, posts: posts.length };
}

/** Saves today's followers, this and last week's reach and views, and the latest posts. */
export async function syncInstagram(db: DB) {
  try {
    return await readInstagram(db, Date.now());
  } catch (error) {
    const link = error instanceof LinkError;
    if (link || !(error instanceof Error && error.message.includes("nog niet ingesteld")))
      await db
        .from("hq_ig_state")
        .update({ problem: link ? "Koppeling" : "Anders" })
        .eq("singleton", true);
    throw link
      ? new Error(
          "Instagram weigert de koppeling. Controleer of de toegangscode nog geldig is en of je account en de rechten voor inzichten zijn gedeeld.",
        )
      : error;
  }
}
