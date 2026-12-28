import { syncPlugPay } from "@/lib/plugpay.server";

// Scheduled runs have no signed-in user, so they use the server-only admin client.
export async function syncPlugPayDaily() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return await syncPlugPay(supabaseAdmin);
}
