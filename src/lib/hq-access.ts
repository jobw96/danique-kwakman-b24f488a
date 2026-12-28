import { createMiddleware } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Every private HQ action passes this check: owner role, pinned owner and MFA. */
export const requireHQ = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ context, next }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { data, error } = await context.supabase.rpc("hq_has_access");
    if (error || !data)
      throw new Error(
        "Geen toegang tot Danique HQ. Controleer je account en tweestapsverificatie.",
      );
    return next();
  });

export { readAll } from "./hq-read";
