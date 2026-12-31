import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireHQ, readAll } from "./hq-access";
import {
  clientSchema,
  purchaseSchema,
  importRowSchema,
  offers,
  statuses,
  clientViewStatuses,
  taskSchema,
  taskMoveSchema,
  taskStatuses,
  checklistItemSchema,
  isDate,
  dutchToday,
  addDays,
  mondayOf,
  nextWeekStart,
  previousWeekStart,
  amsterdamStart,
  attentionItems,
  type HQTask,
  type HQPurchaseRow,
  type Attention,
} from "./hq";
import { needsFollowUp } from "./hq-leads";
import { linkWarning } from "./hq-instagram";
import { extraAttention } from "./hq-signals.server";

const taskColumns =
  "id,title,client_id,purchase_id,planned_date,deadline,estimate,status,marker,optional,from_checklist,completed_at,hq_clients(name)";
const purchaseColumns =
  "id,client_id,offer,start_date,end_date,next_appointment,payment_status,completed_sessions,total_sessions,hq_clients!inner(name,status)";
const day = z.string().refine(isDate);

export const getHQSummary = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const results = await Promise.all(
      statuses.map((status) =>
        context.supabase
          .from("hq_clients")
          .select("id", { count: "exact", head: true })
          .eq("status", status),
      ),
    );
    if (results.some((r) => r.error))
      throw new Error("Het overzicht kon niet worden geladen.");
    return statuses.map((status, i) => ({
      status,
      count: results[i]?.count ?? 0,
    }));
  });
export const listHQClients = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({
      q: z.string().max(120).default(""),
      status: z.enum([...statuses, "Actieve klanten", "Alle klanten"]).optional(),
      offer: z.enum(offers).optional(),
      page: z.number().int().min(1).max(100000).default(1),
    }),
  )
  .handler(async ({ context, data }) => {
    const columns = data.offer
      ? "id,name,email,phone,status,created_at,hq_purchases!inner(id,offer)"
      : "id,name,email,phone,status,created_at,hq_purchases(id,offer)";
    let query = context.supabase
      .from("hq_clients")
      .select(columns, { count: "exact" })
      .order("name")
      .order("id");
    const selectedStatuses = clientViewStatuses(data.status ?? "Alle klanten");
    if (selectedStatuses.length) query = query.in("status", selectedStatuses);
    if (data.offer) query = query.eq("hq_purchases.offer", data.offer);
    if (data.q.trim())
      query = query.ilike("name", `%${data.q.replace(/[%_\\]/g, "")}%`);
    // Fill the requested page even when the Data API caps a response below 25 rows.
    const clients: {
      id: string;
      name: string;
      email: string;
      phone: string;
      status: string;
      created_at: string;
      hq_purchases: { id: string; offer: string }[];
    }[] = [];
    let count = 0;
    while (clients.length < 25) {
      const response = await query.range(
        (data.page - 1) * 25 + clients.length,
        data.page * 25 - 1,
      );
      if (response.error)
        throw new Error("De klanten konden niet worden geladen.");
      const rows = response.data as unknown as typeof clients;
      count = response.count ?? 0;
      clients.push(...rows);
      if (!rows.length || (data.page - 1) * 25 + clients.length >= count) break;
    }
    return { clients, count };
  });
export const getHQClient = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ context, data }) => {
    if (!z.string().uuid().safeParse(data.id).success) return null;
    const [client, purchases, history] = await Promise.all([
      context.supabase
        .from("hq_clients")
        .select("*")
        .eq("id", data.id)
        .maybeSingle(),
      context.supabase
        .from("hq_purchases")
        .select("*")
        .eq("client_id", data.id)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(100),
      context.supabase
        .from("hq_history")
        .select("id,action,created_at")
        .eq("client_id", data.id)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(50),
    ]);
    if (client.error || purchases.error || history.error)
      throw new Error("De klantkaart kon niet worden geladen.");
    let purchaseBatch = purchases.data ?? [];
    while (purchaseBatch.length && (purchases.data?.length ?? 0) < 100) {
      const next = await context.supabase
        .from("hq_purchases")
        .select("*")
        .eq("client_id", data.id)
        .order("created_at", { ascending: false })
        .order("id")
        .range(purchases.data?.length ?? 0, 99);
      if (next.error)
        throw new Error("De aankopen konden niet worden geladen.");
      purchaseBatch = next.data ?? [];
      purchases.data?.push(...purchaseBatch);
    }
    let historyBatch = history.data ?? [];
    while (historyBatch.length && (history.data?.length ?? 0) < 50) {
      const next = await context.supabase
        .from("hq_history")
        .select("id,action,created_at")
        .eq("client_id", data.id)
        .order("created_at", { ascending: false })
        .order("id")
        .range(history.data?.length ?? 0, 49);
      if (next.error) throw new Error("De historie kon niet worden geladen.");
      historyBatch = next.data ?? [];
      history.data?.push(...historyBatch);
    }
    if (!client.data) return null;
    const tasks = await readAll<HQTask>(
      (from, to) =>
        context.supabase
          .from("hq_tasks")
          .select(taskColumns)
          .eq("client_id", data.id)
          .order("planned_date")
          .order("id")
          .range(from, to),
      "De taken konden niet worden geladen.",
      500,
    );
    return {
      client: client.data,
      purchases: purchases.data ?? [],
      history: history.data ?? [],
      tasks,
    };
  });
export const saveHQClient = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({ id: z.string().uuid().optional(), client: clientSchema }),
  )
  .handler(async ({ context, data }) => {
    const query = data.id
      ? context.supabase
          .from("hq_clients")
          .update(data.client)
          .eq("id", data.id)
      : context.supabase.from("hq_clients").insert(data.client);
    const { data: row, error } = await query.select("id").single();
    if (error)
      throw new Error(
        error.code === "23505"
          ? "Er bestaat al een klant met dit e-mailadres."
          : "De klant kon niet worden opgeslagen.",
      );
    return row;
  });
export const saveHQPurchase = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({ id: z.string().uuid().optional(), purchase: purchaseSchema }),
  )
  .handler(async ({ context, data }) => {
    const query = data.id
      ? context.supabase
          .from("hq_purchases")
          .update(data.purchase)
          .eq("id", data.id)
          .eq("client_id", data.purchase.client_id)
      : context.supabase.from("hq_purchases").insert(data.purchase);
    const { data: row, error } = await query.select("id").single();
    if (error)
      throw new Error(
        "De aankoop kon niet worden opgeslagen. Controleer de datums en afspraken.",
      );
    // A new purchase starts with its checklist; the purchase stays saved if that fails.
    let checklist: number | null = 0;
    if (!data.id) {
      const created = await context.supabase.rpc("hq_create_checklist", {
        _purchase: row.id,
      });
      checklist = created.error ? null : created.data;
    }
    // Follow-up tasks after the checklist, so the two never double up.
    await context.supabase.rpc("hq_aftercare_sync");
    return { id: row.id, checklist };
  });
export const importHQClients = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(z.object({ rows: z.array(importRowSchema).min(1).max(200) }))
  .handler(async ({ context, data }) => {
    const result = await context.supabase.rpc("hq_import_clients", {
      rows: data.rows,
    });
    if (result.error)
      throw new Error(
        "De import is niet opgeslagen. Controleer alle rijen en probeer opnieuw.",
      );
    return result.data as { clients: number; purchases: number };
  });

// ---------- Fase 2 ----------
const allPurchases = (supabase: SupabaseClient<Database>) =>
  readAll<HQPurchaseRow>(
    (from, to) =>
      supabase
        .from("hq_purchases")
        .select(purchaseColumns)
        .order("created_at")
        .order("id")
        .range(from, to),
    "De aankopen konden niet worden geladen.",
  );
export const listHQTasks = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(z.object({ from: day.optional(), to: day.optional(), all: z.boolean().optional() }))
  .handler(async ({ context, data }) => {
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    return readAll<HQTask>((from, to) => {
      let query = context.supabase.from("hq_tasks").select(taskColumns);
      query =
        data.from && data.to
          ? query.gte("planned_date", data.from).lte("planned_date", data.to)
          : data.all ? query : query.or(`status.neq.Klaar,completed_at.gte.${since}`);
      return query.order("planned_date").order("id").range(from, to);
    }, "De taken konden niet worden geladen.");
  });
export const listHQClientOptions = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) =>
    readAll<{ id: string; name: string }>(
      (from, to) =>
        context.supabase
          .from("hq_clients")
          .select("id,name")
          .neq("status", "Gearchiveerd")
          .order("name")
          .order("id")
          .range(from, to),
      "De klanten konden niet worden geladen.",
    ),
  );
export const saveHQTask = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({ id: z.string().uuid().optional(), task: taskSchema }),
  )
  .handler(async ({ context, data }) => {
    const query = data.id
      ? context.supabase.from("hq_tasks").update(data.task).eq("id", data.id)
      : context.supabase.from("hq_tasks").insert(data.task);
    const { data: row, error } = await query.select("id").single();
    if (error) throw new Error("De taak kon niet worden opgeslagen.");
    return row;
  });
export const moveHQTask = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(taskMoveSchema)
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase
      .from("hq_tasks")
      .update({ planned_date: data.planned_date })
      .eq("id", data.id)
      .select("id,planned_date")
      .single();
    if (error) throw new Error("De datum kon niet worden aangepast.");
    return row;
  });
export const setHQTaskStatus = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({ id: z.string().uuid(), status: z.enum(taskStatuses) }),
  )
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase
      .from("hq_tasks")
      .update({ status: data.status })
      .eq("id", data.id)
      .select("id")
      .single();
    if (error) throw new Error("De status kon niet worden opgeslagen.");
    return row;
  });
export const deleteHQTask = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_tasks")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error("De taak kon niet worden verwijderd.");
    return { id: data.id };
  });
export const createHQChecklist = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(z.object({ purchase_id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { data: count, error } = await context.supabase.rpc(
      "hq_create_checklist",
      { _purchase: data.purchase_id },
    );
    if (error) throw new Error("De checklist kon niet worden aangemaakt.");
    return { count };
  });
export const getHQToday = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const today = dutchToday();
    const now = new Date().toISOString();
    const [tasks, overdue, purchases] = await Promise.all([
      readAll<HQTask>(
        (from, to) =>
          context.supabase
            .from("hq_tasks")
            .select(taskColumns)
            .lte("planned_date", today)
            .or(`status.neq.Klaar,planned_date.eq.${today}`)
            .order("planned_date")
            .order("id")
            .range(from, to),
        "De taken konden niet worden geladen.",
      ),
      readAll<HQTask>(
        (from, to) =>
          context.supabase
            .from("hq_tasks")
            .select(taskColumns)
            .lt("deadline", today)
            .neq("status", "Klaar")
            .order("deadline")
            .order("id")
            .range(from, to),
        "De taken konden niet worden geladen.",
      ),
      allPurchases(context.supabase),
    ]);
    // Failed Plug&Pay payments that belong to no purchase in HQ yet.
    const failed = await context.supabase
      .from("hq_pp_orders")
      .select("order_id,name,email,title,client_id")
      .eq("mode", "live")
      .eq("status", "Mislukt")
      .is("purchase_id", null)
      .order("ordered_at", { ascending: false })
      .limit(50);
    if (failed.error) throw new Error("De betalingen konden niet worden geladen.");
    const openLeads = await readAll<{
      id: string;
      name: string;
      warmth: string;
      status: string;
      follow_up: string | null;
      last_activity: string;
    }>(
      (from, to) =>
        context.supabase
          .from("hq_leads")
          .select("id,name,warmth,status,follow_up,last_activity")
          .eq("status", "Open")
          .order("last_activity")
          .order("id")
          .range(from, to),
      "De leads konden niet worden geladen.",
      5000,
    );
    const waiting = openLeads.filter((l) => !l.follow_up && needsFollowUp(l, today));
    const instagram = await context.supabase
      .from("hq_ig_state")
      .select("problem,token_expires_at")
      .maybeSingle();
    if (instagram.error) throw new Error("De Instagram-status kon niet worden geladen.");
    const igWarning = instagram.data ? linkWarning(instagram.data, Date.now()) : null;
    const extras = await extraAttention(context.supabase, today);
    const start = amsterdamStart(today);
    const end = amsterdamStart(addDays(today, 1));
    return {
      today,
      tasks,
      appointments: purchases
        .filter(
          (p) =>
            p.next_appointment &&
            p.next_appointment >= start &&
            p.next_appointment < end,
        )
        .sort((a, b) =>
          (a.next_appointment ?? "").localeCompare(b.next_appointment ?? ""),
        ),
      leads: openLeads
        .filter((l) => l.follow_up && l.follow_up <= today)
        .sort((a, b) => (a.follow_up ?? "").localeCompare(b.follow_up ?? "")),
      attention: <Attention[]>[
        ...(igWarning
          ? [
              {
                key: "instagram-koppeling",
                label: "Instagram-koppeling",
                detail: igWarning,
                client_id: null,
                href: "/admin/instagram",
              },
            ]
          : []),
        ...(waiting.length
          ? [
              {
                key: "leads-wachten",
                label: "Lead niet opgevolgd",
                detail: `${waiting.length} ${waiting.length === 1 ? "lead wacht" : "leads wachten"} langer dan 3 dagen`,
                client_id: null,
                href: "/admin/leads?opvolgen=ja",
              },
            ]
          : []),
        ...(failed.data ?? []).map((o) => ({
          key: `pp-${o.order_id}`,
          label: "Betaling mislukt",
          detail: `${o.name || o.email} · ${o.title || "Plug&Pay"}`,
          client_id: o.client_id,
        })),
        ...attentionItems(purchases, overdue, today, now),
        ...extras,
      ],
    };
  });
export const getHQWeek = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(z.object({ week: day.optional() }))
  .handler(async ({ context, data }) => {
    const today = dutchToday();
    const week = mondayOf(data.week ?? today);
    const [tasks, purchases, plan, weeks] = await Promise.all([
      readAll<HQTask>(
        (from, to) =>
          context.supabase
            .from("hq_tasks")
            .select(taskColumns)
            .gte("planned_date", week)
            .lte("planned_date", addDays(week, 6))
            .order("planned_date")
            .order("id")
            .range(from, to),
        "De taken konden niet worden geladen.",
      ),
      allPurchases(context.supabase),
      context.supabase
        .from("hq_weeks")
        .select("week_start,source,moved_tasks,created_at")
        .eq("week_start", week)
        .maybeSingle(),
      context.supabase
        .from("hq_weeks")
        .select("week_start")
        .order("week_start", { ascending: false })
        .limit(26),
    ]);
    if (plan.error || weeks.error)
      throw new Error("De weekplanning kon niet worden geladen.");
    const leads = await context.supabase
      .from("hq_leads")
      .select("id,name,warmth,follow_up")
      .eq("status", "Open")
      .gte("follow_up", week)
      .lte("follow_up", addDays(week, 6))
      .order("follow_up")
      .order("id")
      .limit(500);
    if (leads.error) throw new Error("De leads konden niet worden geladen.");
    const start = amsterdamStart(week);
    const end = amsterdamStart(addDays(week, 7));
    const now = new Date().toISOString();
    return {
      today,
      week,
      plan: plan.data,
      weeks: (weeks.data ?? []).map((w) => w.week_start),
      canPlan: week === mondayOf(today) || week === nextWeekStart(today),
      tasks,
      leads: leads.data ?? [],
      appointments: purchases
        .filter(
          (p) =>
            p.hq_clients.status !== "Gearchiveerd" &&
            p.next_appointment &&
            p.next_appointment >= start &&
            p.next_appointment < end,
        )
        .sort((a, b) =>
          (a.next_appointment ?? "").localeCompare(b.next_appointment ?? ""),
        ),
      toPlan: purchases.filter(
        (p) =>
          (p.hq_clients.status === "Nieuw" ||
            p.hq_clients.status === "Actief") &&
          p.completed_sessions < p.total_sessions &&
          (!p.next_appointment || p.next_appointment < now),
      ),
    };
  });
export const planHQWeek = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(z.object({ week: day }))
  .handler(async ({ context, data }) => {
    const today = dutchToday();
    if (data.week !== mondayOf(today) && data.week !== nextWeekStart(today))
      throw new Error(
        "Je kunt alleen deze week of volgende week een planning aanmaken.",
      );
    const { data: result, error } = await context.supabase.rpc("hq_plan_week", {
      _week_start: data.week,
      _source: "Handmatig",
    });
    if (error) throw new Error("De weekplanning kon niet worden aangemaakt.");
    return result as { created: boolean; moved: number };
  });
export const listHQReviews = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("hq_week_reviews")
      .select("week_start,source,summary,created_at")
      .order("week_start", { ascending: false })
      .limit(52);
    if (error)
      throw new Error("De weekoverzichten konden niet worden geladen.");
    return {
      previousWeek: previousWeekStart(dutchToday()),
      reviews: (data ?? []).map((r) => ({
        week_start: r.week_start,
        source: r.source,
        created_at: r.created_at,
        summary: r.summary as Record<string, number>,
      })),
    };
  });
export const saveHQReview = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("hq_save_week_review", {
      _week_start: previousWeekStart(dutchToday()),
      _source: "Handmatig",
    });
    if (error) throw new Error("Het weekoverzicht kon niet worden opgeslagen.");
    return data as { created: boolean };
  });
export type HQMark = {
  id: string;
  purchase_id: string;
  planned_date: string;
  status: string;
  marker: string;
  title: string;
};
export const getHQTimeline = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const [purchases, marks] = await Promise.all([
      allPurchases(context.supabase),
      readAll<HQMark>(
        (from, to) =>
          context.supabase
            .from("hq_tasks")
            .select("id,purchase_id,planned_date,status,marker,title")
            .not("marker", "is", null)
            .not("purchase_id", "is", null)
            .not("planned_date", "is", null)
            .order("planned_date")
            .order("id")
            .range(from, to),
        "De tijdlijn kon niet worden geladen.",
        6000,
      ),
    ]);
    return {
      today: dutchToday(),
      now: new Date().toISOString(),
      purchases,
      marks,
    };
  });
export const listHQChecklist = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("hq_checklist_items")
      .select("id,list,position,title,anchor,offset_days,marker,optional,active")
      .order("list")
      .order("position")
      .order("id")
      .limit(400);
    if (error) throw new Error("De checklist kon niet worden geladen.");
    return data ?? [];
  });
export const saveHQChecklistItem = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({ id: z.string().uuid().optional(), item: checklistItemSchema }),
  )
  .handler(async ({ context, data }) => {
    const query = data.id
      ? context.supabase
          .from("hq_checklist_items")
          .update(data.item)
          .eq("id", data.id)
      : context.supabase.from("hq_checklist_items").insert(data.item);
    const { data: row, error } = await query.select("id").single();
    if (error) throw new Error("De stap kon niet worden opgeslagen.");
    return row;
  });
export const deleteHQChecklistItem = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_checklist_items")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error("De stap kon niet worden verwijderd.");
    return { id: data.id };
  });
