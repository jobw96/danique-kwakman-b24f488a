import { syncInstagram } from "@/lib/instagram.server";

// Scheduled runs have no signed-in user, so they use the server-only admin client.
export async function syncInstagramDaily() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return await syncInstagram(supabaseAdmin);
}
