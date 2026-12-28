import { runMorning } from "@/lib/hq-mail.server";

// Scheduled runs have no signed-in user, so they use the server-only admin client.
export async function runMorningHourly() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return await runMorning(supabaseAdmin);
}
