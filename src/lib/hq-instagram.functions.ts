import { createServerFn } from "@tanstack/react-start";
import { requireHQ } from "./hq-access";
import { goalSchema, linkWarning, weekGrowth } from "./hq-instagram";

export const getHQInstagram = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const [state, days, weeks, posts] = await Promise.all([
      context.supabase
        .from("hq_ig_state")
        .select("username,followers,goal,token_kind,token_expires_at,problem,synced_at")
        .single(),
      context.supabase
        .from("hq_ig_days")
        .select("day,followers")
        .order("day", { ascending: false })
        .limit(200),
      context.supabase
        .from("hq_ig_weeks")
        .select("week_start,reach,views")
        .order("week_start", { ascending: false })
        .limit(26),
      context.supabase
        .from("hq_ig_posts")
        .select("media_id,posted_at,kind,caption,permalink,likes,comments,saves,shares,reach,views")
        .order("posted_at", { ascending: false })
        .order("media_id")
        .limit(20),
    ]);
    if (state.error || days.error || weeks.error || posts.error)
      throw new Error("De Instagram-cijfers konden niet worden geladen.");
    return {
      configured: Boolean((process.env["INSTAGRAM_ACCESS_TOKEN"] ?? "").trim()),
      state: state.data,
      warning: linkWarning(state.data, Date.now()),
      weeks: (weeks.data ?? []).map((w) => ({
        ...w,
        ...weekGrowth(days.data ?? [], w.week_start),
      })),
      posts: posts.data ?? [],
    };
  });
export const syncHQInstagram = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .handler(async () => {
    // The access token is readable by the server only, so this runs with the admin client
    // after requireHQ has verified the owner.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { syncInstagram } = await import("./instagram.server");
    return await syncInstagram(supabaseAdmin);
  });
export const saveHQInstagramGoal = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => goalSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_ig_state")
      .update({ goal: data.goal })
      .eq("singleton", true);
    if (error) throw new Error("Het doel kon niet worden opgeslagen.");
    return { ok: true };
  });
