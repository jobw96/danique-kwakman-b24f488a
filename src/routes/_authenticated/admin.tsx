import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { HQLayout } from "@/components/hq/HQLayout";
import { hqHead } from "@/lib/hq";
export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => {
    const { data, error } = await supabase.rpc("hq_has_access");
    if (error || !data) throw redirect({ to: "/auth" });
  },
  // Home-screen install for HQ only; the public site keeps its own icons and has no manifest.
  head: () => ({
    ...hqHead("Privédashboard"),
    links: [
      { rel: "manifest", href: "/hq.webmanifest" },
      { rel: "apple-touch-icon", href: "/hq-icon-180.png" },
    ],
  }),
  component: HQLayout,
});
