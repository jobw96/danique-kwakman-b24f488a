import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireHQ, readAll } from "./hq-access";
import { dutchToday, isDate } from "./hq";
import {
  downloadSchema,
  downloadStats,
  leadContactSchema,
  leadSchema,
  leadStatuses,
  needsFollowUp,
  suggestDownload,
  warmths,
} from "./hq-leads";

const id = z.object({ id: z.string().uuid() });
export type HQLead = {
  id: string;
  name: string;
  email: string | null;
  instagram: string;
  source: string;
  interest: string | null;
  warmth: string;
  status: string;
  follow_up: string | null;
  client_id: string | null;
  last_activity: string;
  created_at: string;
  channel: string | null;
  intro_date: string | null;
  lost_reason: string;
  kind: string | null;
  bought: string[];
  last_bought: string | null;
  hq_lead_downloads: { download_id: string; requested_at: string | null }[];
  hq_lead_contacts: { contact_date: string; channel: string }[];
};
const leadColumns =
  "id,name,email,instagram,source,interest,warmth,status,follow_up,client_id,last_activity,created_at,channel,intro_date,lost_reason,kind,bought,last_bought";

export const listHQLeads = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({
      q: z.string().max(120).default(""),
      status: z.enum(leadStatuses).optional(),
      warmth: z.enum(warmths).optional(),
      download: z.string().uuid().optional(),
      due: z.boolean().default(false),
    }),
  )
  .handler(async ({ context, data }) => {
    const today = dutchToday();
    // Search text goes into a filter expression, so only plain characters stay.
    const q = data.q.replace(/[^\p{L}\p{N}@._\- ]/gu, "").trim();
    const leads = await readAll<HQLead>((from, to) => {
      let query = context.supabase
        .from("hq_leads")
        .select(
          `${leadColumns},hq_lead_downloads${data.download ? "!inner" : ""}(download_id,requested_at),hq_lead_contacts(contact_date,channel)`,
        );
      if (data.download)
        query = query.eq("hq_lead_downloads.download_id", data.download);
      if (data.status ?? (data.due ? "Open" : undefined))
        query = query.eq("status", data.status ?? "Open");
      if (data.warmth) query = query.eq("warmth", data.warmth);
      if (q)
        query = query.or(
          `name.ilike.%${q}%,email.ilike.%${q}%,instagram.ilike.%${q}%`,
        );
      return query
        .order("last_activity", { ascending: false })
        .order("id")
        .range(from, to);
    }, "De leads konden niet worden geladen.", 5000);
    const downloads = await context.supabase
      .from("hq_downloads")
      .select("id,name")
      .order("name")
      .limit(200);
    if (downloads.error) throw new Error("De downloads konden niet worden geladen.");
    const rows = leads
      .map((lead) => ({ ...lead, due: needsFollowUp(lead, today) }))
      .filter((lead) => !data.due || lead.due);
    return { today, leads: rows, downloads: downloads.data ?? [] };
  });

export const getHQLead = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ context, data }) => {
    if (!z.string().uuid().safeParse(data.id).success) return null;
    const [lead, requests, contacts, downloads] = await Promise.all([
      context.supabase
        .from("hq_leads")
        .select(leadColumns)
        .eq("id", data.id)
        .maybeSingle(),
      context.supabase
        .from("hq_lead_downloads")
        .select("id,download_id,requested_at,hq_downloads(name)")
        .eq("lead_id", data.id)
        .order("requested_at", { ascending: false })
        .limit(200),
      context.supabase
        .from("hq_lead_contacts")
        .select("id,contact_date,channel,note")
        .eq("lead_id", data.id)
        .order("contact_date", { ascending: false })
        .order("id")
        .limit(300),
      context.supabase.from("hq_downloads").select("id,name").order("name").limit(200),
    ]);
    if (lead.error || requests.error || contacts.error || downloads.error)
      throw new Error("De lead kon niet worden geladen.");
    if (!lead.data) return null;
    return {
      today: dutchToday(),
      lead: lead.data,
      requests: requests.data ?? [],
      contacts: contacts.data ?? [],
      downloads: downloads.data ?? [],
    };
  });

export const saveHQLead = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid().optional(), lead: leadSchema }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const values = { ...data.lead, updated_at: new Date().toISOString() };
    if (data.id) {
      const { error } = await db.from("hq_leads").update(values).eq("id", data.id);
      if (error)
        throw new Error(
          error.code === "23505"
            ? "Er bestaat al een lead met dit e-mailadres."
            : "De lead kon niet worden opgeslagen.",
        );
      return { id: data.id };
    }
    // An existing client with this address means the lead already converted.
    const client = data.lead.email
      ? await db.from("hq_clients").select("id").eq("email", data.lead.email).maybeSingle()
      : null;
    const { data: row, error } = await db
      .from("hq_leads")
      .insert({
        ...values,
        ...(client?.data
          ? { client_id: client.data.id, status: "Klant geworden" }
          : {}),
      })
      .select("id")
      .single();
    if (error)
      throw new Error(
        error.code === "23505"
          ? "Er bestaat al een lead met dit e-mailadres."
          : "De lead kon niet worden opgeslagen.",
      );
    return { id: row.id };
  });
export const deleteHQLead = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => id.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("hq_leads").delete().eq("id", data.id);
    if (error) throw new Error("De lead kon niet worden verwijderd.");
    return { ok: true };
  });

export const addHQLeadContact = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => leadContactSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("hq_lead_contacts").insert(data);
    if (error) throw new Error("Het contactmoment kon niet worden opgeslagen.");
    // Contact counts as activity, so the three-day signal starts again.
    const lead = await context.supabase
      .from("hq_leads")
      .select("last_activity")
      .eq("id", data.lead_id)
      .maybeSingle();
    const moment = new Date(
      Math.min(Date.now(), Date.parse(`${data.contact_date}T12:00:00Z`)),
    ).toISOString();
    if (lead.data && lead.data.last_activity < moment)
      await context.supabase
        .from("hq_leads")
        .update({ last_activity: moment })
        .eq("id", data.lead_id);
    return { ok: true };
  });
export const deleteHQLeadContact = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => id.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_lead_contacts")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error("Het contactmoment kon niet worden verwijderd.");
    return { ok: true };
  });
export const addHQLeadDownload = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({
      lead_id: z.string().uuid(),
      download_id: z.string().uuid(),
      date: z.string().refine(isDate),
    }),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("hq_lead_downloads").upsert(
      {
        lead_id: data.lead_id,
        download_id: data.download_id,
        requested_at: `${data.date}T12:00:00Z`,
      },
      { onConflict: "lead_id,download_id", ignoreDuplicates: true },
    );
    if (error) throw new Error("De download kon niet worden toegevoegd.");
    return { ok: true };
  });

/** Makes the lead a client; the database then marks the lead as converted. */
export const convertHQLead = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => id.parse(d))
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const lead = await db
      .from("hq_leads")
      .select("name,email,client_id")
      .eq("id", data.id)
      .maybeSingle();
    if (lead.error || !lead.data) throw new Error("De lead is niet gevonden.");
    if (lead.data.client_id) return { client_id: lead.data.client_id };
    if (!lead.data.email)
      throw new Error("Vul eerst een e-mailadres in; een klant heeft dat nodig.");
    const existing = await db
      .from("hq_clients")
      .select("id")
      .eq("email", lead.data.email)
      .maybeSingle();
    let client = existing.data?.id;
    if (!client) {
      const created = await db
        .from("hq_clients")
        .insert({ name: lead.data.name, email: lead.data.email })
        .select("id")
        .single();
      if (created.error) throw new Error("De klant kon niet worden aangemaakt.");
      client = created.data.id;
    }
    const { error } = await db
      .from("hq_leads")
      .update({ client_id: client, status: "Klant geworden" })
      .eq("id", data.id);
    if (error) throw new Error("De lead kon niet worden gekoppeld.");
    return { client_id: client };
  });

export const getHQLeadSettings = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const [downloads, sources, state, requests, open] = await Promise.all([
      db.from("hq_downloads").select("id,name").order("name").limit(200),
      db
        .from("hq_mb_sources")
        .select("kind,mb_id,name,download_id")
        .order("kind", { ascending: false })
        .order("name")
        .limit(1000),
      db.from("hq_mb_state").select("synced_at").maybeSingle(),
      readAll<{ download_id: string; hq_leads: { status: string } }>(
        (from, to) =>
          db
            .from("hq_lead_downloads")
            .select("download_id,hq_leads!inner(status)")
            .order("id")
            .range(from, to),
        "De aanvragen konden niet worden geladen.",
        20000,
      ),
      db.from("hq_leads").select("id", { count: "exact", head: true }),
    ]);
    if (downloads.error || sources.error || state.error || open.error)
      throw new Error("De leadinstellingen konden niet worden geladen.");
    return {
      downloads: downloads.data ?? [],
      sources: (sources.data ?? []).map((s) => ({
        ...s,
        suggestion: suggestDownload(s.kind, s.name),
      })),
      syncedAt: state.data?.synced_at ?? null,
      leadCount: open.count ?? 0,
      stats: downloadStats(
        downloads.data ?? [],
        requests.map((r) => ({
          download_id: r.download_id,
          status: r.hq_leads.status,
        })),
      ),
    };
  });

export const syncHQMailBlue = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const { syncMailBlue } = await import("./mailblue.server");
    return await syncMailBlue(context.supabase);
  });

export const saveHQDownload = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) =>
    downloadSchema.extend({ id: z.string().uuid().optional() }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { error } = data.id
      ? await context.supabase
          .from("hq_downloads")
          .update({ name: data.name })
          .eq("id", data.id)
      : await context.supabase.from("hq_downloads").insert({ name: data.name });
    if (error)
      throw new Error(
        error.code === "23505"
          ? "Er bestaat al een download met deze naam."
          : "De download kon niet worden opgeslagen.",
      );
    return { ok: true };
  });
export const deleteHQDownload = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => id.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_downloads")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error("De download kon niet worden verwijderd.");
    return { ok: true };
  });
export const setHQSourceDownload = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({
      kind: z.enum(["Tag", "Lijst"]),
      mb_id: z.number().int().positive(),
      download_id: z.string().uuid().nullable(),
    }),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_mb_sources")
      .update({ download_id: data.download_id })
      .eq("kind", data.kind)
      .eq("mb_id", data.mb_id);
    if (error) throw new Error("De koppeling kon niet worden opgeslagen.");
    return { ok: true };
  });
/** Takes over the "Gratis: …" tag names as downloads, only where nothing is chosen yet. */
export const applyHQDownloadSuggestions = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const sources = await db
      .from("hq_mb_sources")
      .select("kind,mb_id,name,download_id")
      .is("download_id", null)
      .limit(1000);
    if (sources.error) throw new Error("De tags konden niet worden geladen.");
    let linked = 0;
    for (const s of sources.data ?? []) {
      const name = suggestDownload(s.kind, s.name);
      if (!name) continue;
      const saved = await db
        .from("hq_downloads")
        .upsert({ name }, { onConflict: "name" })
        .select("id")
        .single();
      if (saved.error) throw new Error("De download kon niet worden opgeslagen.");
      const { error } = await db
        .from("hq_mb_sources")
        .update({ download_id: saved.data.id })
        .eq("kind", s.kind)
        .eq("mb_id", s.mb_id);
      if (error) throw new Error("De koppeling kon niet worden opgeslagen.");
      linked++;
    }
    return { linked };
  });
