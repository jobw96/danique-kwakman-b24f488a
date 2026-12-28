import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { requireHQ, readAll } from "./hq-access";
import { dutchToday } from "./hq";
import { emptyState, importKinds, planImport, type ImportState } from "./hq-import";

const input = z.object({
  kind: z.enum(importKinds),
  rows: z.array(z.record(z.string().max(40), z.string().max(2000))).min(1).max(200),
  decisions: z.record(z.string().max(20), z.string().max(60)).default({}),
});
type DB = SupabaseClient<Database>;

async function loadState(db: DB, kind: z.infer<typeof input>["kind"]): Promise<ImportState> {
  const fail = "De bestaande gegevens konden niet worden geladen.";
  const state = emptyState();
  state.clients = await readAll(
    (from, to) => db.from("hq_clients").select("id,name,email,status").order("id").range(from, to),
    fail,
  );
  if (kind === "klanten") {
    state.purchases = await readAll(
      (from, to) =>
        db.from("hq_purchases").select("id,client_id,offer,start_date,end_date").order("id").range(from, to),
      fail,
    );
  }
  if (kind !== "taken") {
    state.leads = await readAll(
      (from, to) =>
        db
          .from("hq_leads")
          .select("id,name,email,instagram,warmth,status,client_id,kind,bought,last_bought")
          .order("id")
          .range(from, to),
      fail,
      10000,
    );
  }
  if (kind === "leads") {
    state.downloads = await readAll(
      (from, to) => db.from("hq_downloads").select("id,name").order("id").range(from, to),
      fail,
    );
    state.leadDownloads = await readAll(
      (from, to) =>
        db.from("hq_lead_downloads").select("id,lead_id,download_id,requested_at").order("id").range(from, to),
      fail,
      20000,
    );
  }
  if (kind === "taken") {
    state.tasks = await readAll(
      (from, to) =>
        db
          .from("hq_tasks")
          .select("id,title,client_id,planned_date,deadline,estimate,status")
          .order("created_at")
          .order("id")
          .range(from, to),
      fail,
      10000,
    );
  }
  return state;
}

/** Shows what an import would do. Nothing is saved. */
export const previewHQImport = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ context, data }) => {
    const state = await loadState(context.supabase, data.kind);
    const plan = planImport(data.kind, data.rows, state, {
      decisions: data.decisions,
      today: dutchToday(),
      newId: () => crypto.randomUUID(),
    });
    return { lines: plan.lines, doubts: plan.doubts, counts: plan.counts };
  });

/** Saves the import in one go and keeps what it changed, so it can be undone. Sends nothing anywhere. */
export const confirmHQImport = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ context, data }) => {
    const state = await loadState(context.supabase, data.kind);
    const plan = planImport(data.kind, data.rows, state, {
      decisions: data.decisions,
      today: dutchToday(),
      newId: () => crypto.randomUUID(),
    });
    if (plan.doubts.length) throw new Error("Beantwoord eerst de vragen bij het voorbeeld.");
    const counts = { new: plan.counts.new, updated: plan.counts.updated, skipped: plan.counts.skipped };
    if (plan.ops.length) {
      const { error } = await context.supabase.rpc("hq_import_apply", {
        _kind: data.kind,
        _counts: counts,
        _ops: plan.ops as unknown as Json,
      });
      if (error)
        throw new Error("De import is niet opgeslagen; er is niets gewijzigd. Maak een nieuw voorbeeld en probeer opnieuw.");
    }
    return counts;
  });

export const getHQLastImport = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("hq_imports")
      .select("id,kind,counts,created_at")
      .is("undone_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error("De laatste import kon niet worden geladen.");
    if (!data) return null;
    const c = (data.counts ?? {}) as Record<string, unknown>;
    return {
      id: data.id,
      kind: data.kind,
      created_at: data.created_at,
      new: Number(c["new"] ?? 0),
      updated: Number(c["updated"] ?? 0),
    };
  });

export const undoHQImport = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("hq_import_undo");
    if (error) throw new Error("Ongedaan maken lukte niet; er is niets gewijzigd.");
    return { kind: data };
  });
