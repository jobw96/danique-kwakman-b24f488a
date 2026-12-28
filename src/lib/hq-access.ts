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

/** Reads every matching row in pages, because one response can be capped. */
export async function readAll<T>(
  read: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown; error: unknown }>,
  message: string,
  max = 3000,
): Promise<T[]> {
  const rows: T[] = [];
  while (rows.length < max) {
    const result = await read(rows.length, Math.min(rows.length + 499, max - 1));
    if (result.error) throw new Error(message);
    const batch = (result.data ?? []) as T[];
    if (!batch.length) break;
    rows.push(...batch);
  }
  return rows;
}
