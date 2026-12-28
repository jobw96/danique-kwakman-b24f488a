import { dutchToday, nextWeekStart, previousWeekStart } from "@/lib/hq";

// Scheduled runs have no signed-in user, so they use the server-only admin client.
export async function planNextWeek() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const week = nextWeekStart(dutchToday());
  const { data, error } = await supabaseAdmin.rpc("hq_plan_week", {
    _week_start: week,
    _source: "Automatisch",
  });
  if (error) throw new Error("De weekplanning kon niet worden aangemaakt.");
  const result = data as { created: boolean; moved: number };
  return { week, created: result.created, moved: result.moved };
}
export async function savePreviousWeekReview() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const week = previousWeekStart(dutchToday());
  const { data, error } = await supabaseAdmin.rpc("hq_save_week_review", {
    _week_start: week,
    _source: "Automatisch",
  });
  if (error) throw new Error("Het weekoverzicht kon niet worden opgeslagen.");
  return { week, created: (data as { created: boolean }).created };
}
