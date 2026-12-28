import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireHQ, readAll } from "./hq-access";
import { dutchToday } from "./hq";
import {
  costSchema,
  costTotals,
  financeClients,
  financeMonths,
  potSchema,
  productSchema,
  type FinanceOrder,
  type FinanceSubscription,
} from "./hq-finance";
import { vatQuarters } from "./hq-extras";

const orderColumns =
  "order_id,email,name,title,status,amount_excl,amount_incl,ordered_at,paid_at,client_id,subscription_id";
const subscriptionColumns =
  "subscription_id,email,name,label,amount_excl,amount_incl,terms_total,terms_paid,upcoming,latest_status,client_id";
const id = z.object({ id: z.string().uuid() });

export const getHQFinance = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const today = dutchToday();
    const [orders, subscriptions, products, pots, costs, state, event, settings, filed] =
      await Promise.all([
        readAll<FinanceOrder>(
          (from, to) =>
            db
              .from("hq_pp_orders")
              .select(orderColumns)
              .eq("mode", "live")
              .order("ordered_at", { ascending: false })
              .order("order_id")
              .range(from, to),
          "De bestellingen konden niet worden geladen.",
          20000,
        ),
        readAll<FinanceSubscription>(
          (from, to) =>
            db
              .from("hq_pp_subscriptions")
              .select(subscriptionColumns)
              .eq("mode", "live")
              .order("subscription_id")
              .range(from, to),
          "De termijnen konden niet worden geladen.",
          5000,
        ),
        db.from("hq_pp_products").select("*").order("title").limit(500),
        db.from("hq_pots").select("*").order("position").order("name").limit(100),
        db.from("hq_fixed_costs").select("*").order("name").limit(300),
        db.from("hq_pp_state").select("*").maybeSingle(),
        db
          .from("hq_pp_events")
          .select("received_at")
          .order("received_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        db.from("hq_settings").select("tax_percent").single(),
        db.from("hq_vat_returns").select("quarter,filed_on").limit(200),
      ]);
    if (
      products.error || pots.error || costs.error || state.error || event.error ||
      settings.error || filed.error
    )
      throw new Error("Financiën kon niet worden geladen.");
    const months = financeMonths(orders, subscriptions, today);
    const clients = financeClients(orders, subscriptions, today);
    const month = months.find((m) => m.month === today.slice(0, 7));
    const sum = (key: "open_incl" | "open_excl") =>
      Math.round(clients.reduce((total, c) => total + c[key], 0) * 100) / 100;
    return {
      today,
      months,
      clients,
      failed: orders.filter((o) => o.status === "Mislukt"),
      unfinished: orders.filter((o) => o.status === "Niet afgerond").slice(0, 20),
      unfinishedCount: orders.filter((o) => o.status === "Niet afgerond").length,
      totals: {
        received_incl: month?.received_incl ?? 0,
        received_excl: month?.received_excl ?? 0,
        expected_incl: month?.expected_incl ?? 0,
        expected_excl: month?.expected_excl ?? 0,
        open_incl: sum("open_incl"),
        open_excl: sum("open_excl"),
      },
      products: products.data ?? [],
      pots: pots.data ?? [],
      costs: costs.data ?? [],
      costTotals: costTotals(costs.data ?? []),
      taxPercent: Number(settings.data.tax_percent),
      vat: vatQuarters(orders, today),
      filed: filed.data ?? [],
      syncedAt: state.data?.synced_at ?? null,
      lastEventAt: event.data?.received_at ?? null,
      webhookReady: Boolean(process.env["PLUGPAY_WEBHOOK_KEY"]),
    };
  });

export const syncHQPlugPay = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const { syncPlugPay } = await import("./plugpay.server");
    const result = await syncPlugPay(context.supabase);
    await context.supabase.rpc("hq_aftercare_sync");
    return result;
  });

export const saveHQProduct = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => productSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_pp_products")
      .update({
        offer: data.offer,
        terms: data.terms,
        sessions: data.sessions,
        confirmed: true,
        updated_at: new Date().toISOString(),
      })
      .eq("product_id", data.product_id);
    if (error) throw new Error("Het product kon niet worden opgeslagen.");
    const linked = await context.supabase.rpc("hq_pp_link");
    if (linked.error)
      throw new Error("Het product is opgeslagen, maar koppelen lukte niet.");
    return linked.data as { clients: number; purchases: number };
  });

export const saveHQPot = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) =>
    potSchema.extend({ id: z.string().uuid().optional() }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const values = {
      name: data.name,
      target: data.target,
      balance: data.balance,
      monthly: data.monthly,
      updated_at: new Date().toISOString(),
    };
    const { error } = data.id
      ? await context.supabase.from("hq_pots").update(values).eq("id", data.id)
      : await context.supabase.from("hq_pots").insert({ ...values, position: 900 });
    if (error)
      throw new Error(
        error.code === "23505"
          ? "Er bestaat al een potje met deze naam."
          : "Het potje kon niet worden opgeslagen.",
      );
    return { ok: true };
  });
export const deleteHQPot = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => id.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_pots")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error("Het potje kon niet worden verwijderd.");
    return { ok: true };
  });

export const saveHQCost = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) =>
    costSchema.extend({ id: z.string().uuid().optional() }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const values = { name: data.name, amount: data.amount, period: data.period };
    const { error } = data.id
      ? await context.supabase
          .from("hq_fixed_costs")
          .update(values)
          .eq("id", data.id)
      : await context.supabase.from("hq_fixed_costs").insert(values);
    if (error) throw new Error("De vaste kosten konden niet worden opgeslagen.");
    return { ok: true };
  });
export const deleteHQCost = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => id.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_fixed_costs")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error("De vaste kosten konden niet worden verwijderd.");
    return { ok: true };
  });

/** Payments of one client, for the client card. */
export const getHQClientFinance = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ context, data }) => {
    if (!z.string().uuid().safeParse(data.id).success) return null;
    const [orders, subscriptions] = await Promise.all([
      readAll<FinanceOrder>(
        (from, to) =>
          context.supabase
            .from("hq_pp_orders")
            .select(orderColumns)
            .eq("mode", "live")
            .eq("client_id", data.id)
            .order("ordered_at", { ascending: false })
            .order("order_id")
            .range(from, to),
        "De betalingen konden niet worden geladen.",
        1000,
      ),
      readAll<FinanceSubscription>(
        (from, to) =>
          context.supabase
            .from("hq_pp_subscriptions")
            .select(subscriptionColumns)
            .eq("mode", "live")
            .eq("client_id", data.id)
            .order("subscription_id")
            .range(from, to),
        "De termijnen konden niet worden geladen.",
        200,
      ),
    ]);
    const today = dutchToday();
    return {
      summary: financeClients(orders, subscriptions, today)[0] ?? null,
      orders: orders.filter((o) => o.status !== "Niet afgerond").slice(0, 30),
    };
  });
