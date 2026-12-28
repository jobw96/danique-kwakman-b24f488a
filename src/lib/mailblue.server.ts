import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildRequests, type MailBlueData } from "./hq-leads";

// MailBlue is ActiveCampaign API v3. Read-only on purpose: HQ never changes
// contacts, tags, lists or automations, so this file only sends GET requests.
type DB = SupabaseClient<Database>;

async function mbList<T>(path: string, key: string): Promise<T[]> {
  const base = (process.env["MAILBLUE_API_URL"] ?? "").trim().replace(/\/+$/, "");
  const token = process.env["MAILBLUE_API_KEY"];
  if (!base || !token) throw new Error("De MailBlue-gegevens ontbreken.");
  const root = base.endsWith("/api/3") ? base : `${base}/api/3`;
  const rows: T[] = [];
  for (let page = 0; page < 100; page++) {
    const response = await fetch(
      `${root}${path}${path.includes("?") ? "&" : "?"}limit=100&offset=${page * 100}`,
      { method: "GET", headers: { "Api-Token": token, Accept: "application/json" } },
    );
    if (response.status === 401 || response.status === 403)
      throw new Error("MailBlue weigert de sleutel. Controleer je API-gegevens.");
    if (!response.ok)
      throw new Error(`MailBlue is nu niet bereikbaar (${response.status}).`);
    const json = (await response.json()) as Record<string, unknown>;
    const batch = Array.isArray(json[key]) ? (json[key] as T[]) : [];
    rows.push(...batch);
    const total = Number((json["meta"] as { total?: unknown } | undefined)?.total);
    if (batch.length < 100 || (Number.isFinite(total) && rows.length >= total))
      break;
  }
  return rows;
}

/** Refreshes tags and lists, then adds the download requests of mapped ones as leads. */
export async function syncMailBlue(db: DB) {
  const [tags, lists] = await Promise.all([
    mbList<{ id?: unknown; tag?: unknown }>("/tags", "tags"),
    mbList<{ id?: unknown; name?: unknown }>("/lists", "lists"),
  ]);
  const now = new Date().toISOString();
  const sources = [
    ...tags.map((t) => ({ kind: "Tag", mb_id: Number(t.id), name: String(t.tag ?? "") })),
    ...lists.map((l) => ({ kind: "Lijst", mb_id: Number(l.id), name: String(l.name ?? "") })),
  ]
    .filter((s) => Number.isInteger(s.mb_id) && s.mb_id > 0)
    .map((s) => ({ ...s, name: s.name.trim().slice(0, 200), updated_at: now }));
  // download_id is left out, so what Danique chose per tag or list survives.
  if (sources.length) {
    const { error } = await db
      .from("hq_mb_sources")
      .upsert(sources, { onConflict: "kind,mb_id" });
    if (error) throw new Error("De tags en lijsten konden niet worden bewaard.");
  }
  const mapped = await db
    .from("hq_mb_sources")
    .select("kind,mb_id,download_id")
    .not("download_id", "is", null)
    .limit(1000);
  if (mapped.error) throw new Error("De koppeling kon niet worden geladen.");
  let result = { leads: 0, requests: 0 };
  if (mapped.data?.length) {
    const useTags = mapped.data.some((s) => s.kind === "Tag");
    const useLists = mapped.data.some((s) => s.kind === "Lijst");
    const [contactTags, contactLists, contacts, fields] = await Promise.all([
      useTags ? mbList<MailBlueData["contactTags"][number]>("/contactTags", "contactTags") : [],
      useLists ? mbList<MailBlueData["contactLists"][number]>("/contactLists", "contactLists") : [],
      mbList<MailBlueData["contacts"][number]>("/contacts", "contacts"),
      mbList<{ id?: unknown; title?: unknown }>("/fields", "fields"),
    ]);
    const field = fields.find((f) => String(f.title ?? "").trim().toLowerCase() === "instagram");
    const values = field
      ? await mbList<{ contact?: unknown; field?: unknown; value?: unknown }>("/fieldValues", "fieldValues")
      : [];
    const rows = buildRequests({
      sources: mapped.data,
      contactTags,
      contactLists,
      contacts,
      instagram: values.filter((v) => String(v.field) === String(field?.id)),
    });
    for (let i = 0; i < rows.length; i += 300) {
      const { data, error } = await db.rpc("hq_leads_import", {
        _rows: rows.slice(i, i + 300),
      });
      if (error) throw new Error("De leads konden niet worden bewaard.");
      const part = data as { leads: number; requests: number };
      result = {
        leads: result.leads + part.leads,
        requests: result.requests + part.requests,
      };
    }
  }
  const state = await db
    .from("hq_mb_state")
    .update({ synced_at: now })
    .eq("singleton", true);
  if (state.error) throw new Error("De status kon niet worden bewaard.");
  return { ...result, sources: sources.length, mapped: mapped.data?.length ?? 0 };
}
