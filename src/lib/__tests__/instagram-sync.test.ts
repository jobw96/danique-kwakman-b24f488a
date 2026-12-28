import { afterEach, describe, expect, it, vi } from "vitest";
import { syncInstagram } from "../instagram.server";

type Call = { table: string; op: string; values: unknown };
function fakeDb(token: Record<string, unknown> | null) {
  const calls: Call[] = [];
  const db = {
    from: (table: string) => ({
      select: () => ({ maybeSingle: async () => ({ data: token, error: null }) }),
      upsert: async (values: unknown) => {
        calls.push({ table, op: "upsert", values });
        return { error: null };
      },
      update: (values: unknown) => ({
        eq: async () => {
          calls.push({ table, op: "update", values });
          return { error: null };
        },
      }),
    }),
  };
  return { db: db as never, calls };
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Instagram ophalen", () => {
  it("leest alleen (GET), stuurt de code als header en bewaart volgers, weken en posts", async () => {
    vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "EAAproef");
    const requests: { url: string; method: string; auth: string | null }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      requests.push({
        url,
        method: init.method ?? "",
        auth: new Headers(init.headers).get("Authorization"),
      });
      if (url.includes("/me/assigned_instagram_accounts"))
        return json({ data: [{ id: "1784", username: "daniquekwakman" }] });
      if (url.includes("/1784/insights"))
        return json({ data: [{ name: "reach", total_value: { value: 900 } }, { name: "views", total_value: { value: 4000 } }] });
      if (url.includes("/1784/media"))
        return json({ data: [{ id: "55", caption: "Recept\nmeer", media_type: "IMAGE", permalink: "https://www.instagram.com/p/x/", timestamp: "2026-12-27T10:00:00+0000", like_count: 12, comments_count: 3 }] });
      if (url.includes("/55/insights"))
        return json({ data: [{ name: "saved", values: [{ value: 7 }] }, { name: "shares", values: [{ value: 2 }] }] });
      return json({ username: "daniquekwakman", followers_count: 3100 });
    });
    const { db, calls } = fakeDb(null);
    const result = await syncInstagram(db);
    expect(result).toEqual({ username: "daniquekwakman", followers: 3100, posts: 1 });
    expect(requests.every((r) => r.method === "GET" && r.auth === "Bearer EAAproef")).toBe(true);
    expect(requests.every((r) => !r.url.includes("EAAproef"))).toBe(true);
    expect(requests.every((r) => r.url.startsWith("https://graph.facebook.com/"))).toBe(true);
    const saved = (table: string) => calls.find((c) => c.table === table)?.values;
    expect(saved("hq_ig_days")).toMatchObject({ followers: 3100 });
    expect(saved("hq_ig_weeks")).toHaveLength(2);
    expect(saved("hq_ig_posts")).toMatchObject([
      { media_id: "55", kind: "Foto", caption: "Recept", likes: 12, comments: 3, saves: 7, shares: 2, reach: null },
    ]);
    expect(saved("hq_ig_state")).toMatchObject({ problem: "", token_kind: "Meta", followers: 3100 });
  });
  it("meldt een geweigerde code als koppelingsprobleem", async () => {
    vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "EAAproef");
    vi.stubGlobal("fetch", async () => json({ error: { code: 190 } }, 400));
    const { db, calls } = fakeDb(null);
    await expect(syncInstagram(db)).rejects.toThrow("Instagram weigert de koppeling");
    expect(calls.at(-1)).toMatchObject({ table: "hq_ig_state", values: { problem: "Koppeling" } });
  });
  it("vernieuwt een Instagram-code van meer dan een week oud en bewaart de nieuwe", async () => {
    vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "IGoud");
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("IGoud")))]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const seen: (string | null)[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      if (url.includes("refresh_access_token"))
        return json({ access_token: "IGnieuw", token_type: "bearer", expires_in: 5184000 });
      seen.push(new Headers(init.headers).get("Authorization"));
      if (url.includes("/me?")) return json({ user_id: "99", username: "dk", followers_count: 10 });
      return json({ data: [] });
    });
    const { db, calls } = fakeDb({
      token: "IGoud",
      seed_hash: hash,
      expires_at: null,
      refreshed_at: new Date(Date.now() - 8 * 86400000).toISOString(),
    });
    await syncInstagram(db);
    expect(calls.find((c) => c.table === "hq_ig_token")?.values).toMatchObject({ token: "IGnieuw" });
    expect(seen.every((a) => a === "Bearer IGnieuw")).toBe(true);
  });
  it("zegt het als de koppeling nog niet is ingesteld", async () => {
    vi.stubEnv("INSTAGRAM_ACCESS_TOKEN", "");
    const { db, calls } = fakeDb(null);
    await expect(syncInstagram(db)).rejects.toThrow("nog niet ingesteld");
    expect(calls).toHaveLength(0);
  });
});
