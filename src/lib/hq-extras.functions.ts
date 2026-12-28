import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireHQ, readAll } from "./hq-access";
import { addDays, dutchDate, dutchToday, isDate } from "./hq";
import {
  capacityMonths,
  capacitySchema,
  funnel,
  mailSchema,
  quarterRange,
  reviewSchema,
  taxSchema,
  testSchema,
  testState,
  type CapacityPurchase,
  type FunnelClient,
  type FunnelLead,
  type TestDates,
} from "./hq-extras";

const testColumns =
  "id,client_id,kind,requested_on,kit_sent_on,returned_on,result_in_on,discussed_on,invoice_received_on,invoice_paid_on";
const settingsColumns = "capacity,tax_percent,mail_enabled,mail_days,mail_hour,mail_sent_on";

export const getHQInsights = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const today = dutchToday();
    const [leads, clients, purchases, settings, tests] = await Promise.all([
      readAll<FunnelLead>(
        (from, to) =>
          db
            .from("hq_leads")
            .select("created_at,channel,status,intro_date,lost_reason,client_id")
            .order("created_at")
            .order("id")
            .range(from, to),
        "De leads konden niet worden geladen.",
        20000,
      ),
      readAll<FunnelClient>(
        (from, to) =>
          db
            .from("hq_clients")
            .select("id,created_at,channel")
            .order("created_at")
            .order("id")
            .range(from, to),
        "De klanten konden niet worden geladen.",
        20000,
      ),
      readAll<CapacityPurchase>(
        (from, to) =>
          db
            .from("hq_purchases")
            .select("client_id,offer,start_date,end_date,hq_clients!inner(status)")
            .order("created_at")
            .order("id")
            .range(from, to),
        "De aankopen konden niet worden geladen.",
        20000,
      ),
      db.from("hq_settings").select(settingsColumns).single(),
      db
        .from("hq_tests")
        .select(`${testColumns},hq_clients!inner(name,status)`)
        .or("discussed_on.is.null,and(kind.eq.Bloedonderzoek,invoice_paid_on.is.null)")
        .order("requested_on")
        .limit(500),
    ]);
    if (settings.error || tests.error)
      throw new Error("De inzichten konden niet worden geladen.");
    return {
      today,
      capacity: settings.data.capacity,
      funnel: funnel(leads, clients, today),
      room: capacityMonths(purchases, settings.data.capacity, today),
      tests: (tests.data ?? []).map((t) => ({
        id: t.id,
        client_id: t.client_id,
        client: t.hq_clients.name,
        kind: t.kind,
        ...testState(t as unknown as TestDates, today),
      })),
    };
  });

export const getHQSettings = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("hq_settings")
      .select(settingsColumns)
      .single();
    if (error) throw new Error("De instellingen konden niet worden geladen.");
    return { ...data, tax_percent: Number(data.tax_percent) };
  });
export const saveHQCapacity = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => capacitySchema.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_settings")
      .update({ capacity: data.capacity })
      .eq("singleton", true);
    if (error) throw new Error("Het aantal kon niet worden opgeslagen.");
    return { ok: true };
  });
export const saveHQTaxPercent = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => taxSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_settings")
      .update({ tax_percent: data.tax_percent })
      .eq("singleton", true);
    if (error) throw new Error("Het percentage kon niet worden opgeslagen.");
    return { ok: true };
  });
export const saveHQMailSettings = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => mailSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_settings")
      .update({
        mail_enabled: data.mail_enabled,
        mail_days: [...new Set(data.mail_days)].sort(),
        mail_hour: data.mail_hour,
      })
      .eq("singleton", true);
    if (error) throw new Error("De ochtendmail kon niet worden opgeslagen.");
    return { ok: true };
  });
export const sendHQTestMail = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const { sendMorningMail } = await import("./hq-mail.server");
    return { sent: await sendMorningMail(context.supabase, dutchToday(), true) };
  });

export const listHQTests = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(z.object({ client_id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { data: rows, error } = await context.supabase
      .from("hq_tests")
      .select(testColumns)
      .eq("client_id", data.client_id)
      .order("requested_on", { ascending: false })
      .order("id")
      .limit(100);
    if (error) throw new Error("De onderzoeken konden niet worden geladen.");
    const today = dutchToday();
    return (rows ?? []).map((t) => ({ ...t, ...testState(t as unknown as TestDates, today) }));
  });
export const saveHQTest = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid().optional(), test: testSchema }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const values = { ...data.test, updated_at: new Date().toISOString() };
    const { error } = data.id
      ? await context.supabase
          .from("hq_tests")
          .update(values)
          .eq("id", data.id)
          .eq("client_id", data.test.client_id)
      : await context.supabase.from("hq_tests").insert(values);
    if (error) throw new Error("Het onderzoek kon niet worden opgeslagen.");
    return { ok: true };
  });
export const deleteHQTest = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("hq_tests").delete().eq("id", data.id);
    if (error) throw new Error("Het onderzoek kon niet worden verwijderd.");
    return { ok: true };
  });

export const saveHQReviewState = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => reviewSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_clients")
      .update({
        review_asked_on: data.review_asked_on,
        review_received: data.review_received,
      })
      .eq("id", data.client_id);
    if (error) throw new Error("De review kon niet worden opgeslagen.");
    return { ok: true };
  });

const quarter = z.string().regex(/^\d{4}-Q[1-4]$/);
export const setHQVatFiled = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({ quarter, filed_on: z.string().refine(isDate).nullable() }),
  )
  .handler(async ({ context, data }) => {
    const { error } = data.filed_on
      ? await context.supabase
          .from("hq_vat_returns")
          .upsert({ quarter: data.quarter, filed_on: data.filed_on })
      : await context.supabase.from("hq_vat_returns").delete().eq("quarter", data.quarter);
    if (error) throw new Error("De aangifte kon niet worden opgeslagen.");
    return { ok: true };
  });
export const getHQVatRows = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(z.object({ quarter }))
  .handler(async ({ context, data }) => {
    const range = quarterRange(data.quarter);
    // A day of slack on both sides; the Dutch calendar day decides below.
    const rows = await readAll<{
      paid_at: string;
      invoice_number: string | null;
      name: string;
      title: string;
      amount_excl: number;
      amount_incl: number;
    }>(
      (from, to) =>
        context.supabase
          .from("hq_pp_orders")
          .select("paid_at,invoice_number,name,title,amount_excl,amount_incl")
          .eq("mode", "live")
          .eq("status", "Betaald")
          .gte("paid_at", `${addDays(range.from, -1)}T00:00:00Z`)
          .lte("paid_at", `${addDays(range.to, 1)}T23:59:59Z`)
          .order("paid_at")
          .order("order_id")
          .range(from, to),
      "De bestellingen konden niet worden geladen.",
      20000,
    );
    return rows
      .map((r) => ({ ...r, amount_excl: Number(r.amount_excl), amount_incl: Number(r.amount_incl) }))
      .filter((r) => {
        const day = dutchDate(new Date(r.paid_at));
        return day >= range.from && day <= range.to;
      });
  });
