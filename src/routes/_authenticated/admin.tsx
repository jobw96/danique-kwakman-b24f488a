import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { HQLayout } from "@/components/hq/HQLayout";
import { hqHead } from "@/lib/hq";
export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => {
    const { data, error } = await supabase.rpc("hq_has_access");
    if (error || !data) throw redirect({ to: "/auth" });
  },
  head: () => hqHead("Privédashboard"),
  component: HQLayout,
});
