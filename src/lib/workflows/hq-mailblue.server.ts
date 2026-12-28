import { syncMailBlue } from "@/lib/mailblue.server";

// Scheduled runs have no signed-in user, so they use the server-only admin client.
export async function syncMailBlueDaily() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return await syncMailBlue(supabaseAdmin);
}
