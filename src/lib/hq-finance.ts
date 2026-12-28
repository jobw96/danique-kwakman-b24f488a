import { z } from "zod";
import { addMonths, dutchDate, offers } from "./hq";

// ---------- Fase 3: Plug&Pay en financiën ----------
export const NO_OFFER = "Geen klantaankoop";
export const costPeriods = ["Maand", "Jaar"] as const;
export const orderStatuses = [
  "Betaald",
  "Openstaand",
  "Mislukt",
  "Niet afgerond",
  "Gecrediteerd",
] as const;
export type OrderStatus = (typeof orderStatuses)[number];

export const productSchema = z
  .object({
    product_id: z.number().int().positive(),
    offer: z.enum(offers).nullable(),
    terms: z.number().int().min(1, "Vul minimaal 1 termijn in").max(60),
    sessions: z.number().int().min(1, "Vul minimaal 1 afspraak in").max(100),
  })
  .superRefine((p, ctx) => {
    if (p.offer === "Losse 1:1 call" && p.sessions !== 1)
      ctx.addIssue({
        code: "custom",
        message: "Een losse call heeft precies één afspraak",
        path: ["sessions"],
      });
  });
const money = z.number().finite().min(-10_000_000).max(10_000_000);
export const potSchema = z.object({
  name: z.string().trim().min(1, "Vul een naam in").max(60),
  target: money.min(0, "Het doelbedrag kan niet negatief zijn"),
  balance: money,
  monthly: money.min(0, "De storting kan niet negatief zijn").default(0),
});
export const costSchema = z.object({
  name: z.string().trim().min(1, "Vul een naam in").max(80),
  amount: money.min(0, "Het bedrag kan niet negatief zijn"),
  period: z.enum(costPeriods),
});

/** Reads a Dutch or plain amount: "1.234,56", "1234,5" and "1234.56". */
export function parseAmount(text: string): number | null {
  const clean = text.replace(/[€\s]/g, "");
  if (!/^-?\d[\d.,]*$/.test(clean)) return null;
  // "1.000" is a thousand in Dutch notation, "12.5" a decimal.
  const normal =
    clean.includes(",") || /^-?\d{1,3}(\.\d{3})+$/.test(clean)
      ? clean.replace(/\./g, "").replace(",", ".")
      : clean;
  const value = Number(normal);
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
}
export function euro(value: number) {
  return new Intl.NumberFormat("nl-NL", {
    style: "currency",
    currency: "EUR",
  }).format(value);
}
const cents = (value: number) => Math.round(value * 100) / 100;

/** Suggestion only; Danique confirms every product herself. */
export function guessOffer(title: string): (typeof offers)[number] | null {
  const t = title.toLowerCase();
  if (t.includes("add-on") || t.includes("add- on")) return null;
  if (t.includes("mommy")) return "Mommy (to be)";
  if (t.includes("hormoontraject")) return "Hormoontraject";
  if (t.includes("darmtraject")) return "Darmtraject";
  if (t.includes("bloedsuikertraject") || t.includes("bloedsuiker traject"))
    return "Bloedsuikertraject";
  if (t.includes("1:1 call")) return "Losse 1:1 call";
  return null;
}

// ---------- Plug&Pay API v2 → rows ----------
const amount = z
  .union([z.string(), z.number()])
  .nullish()
  .transform((v) => {
    const n = Number(v ?? 0);
    return Number.isFinite(n) ? n : 0;
  });
const contact = z
  .object({
    email: z.string().nullish(),
    firstname: z.string().nullish(),
    lastname: z.string().nullish(),
  })
  .nullish();
const person = (c: z.infer<typeof contact>) => ({
  email: (c?.email ?? "").trim().toLowerCase().slice(0, 254),
  name: [c?.firstname, c?.lastname]
    .map((v) => (v ?? "").trim())
    .filter(Boolean)
    .join(" ")
    .slice(0, 120),
});
const mode = (v: string | null | undefined) =>
  v === "test" ? ("test" as const) : ("live" as const);

export const ppOrderSchema = z.object({
  id: z.number().int(),
  mode: z.string().nullish(),
  deleted_at: z.string().nullish(),
  is_first: z.boolean().nullish(),
  is_cancelled: z.boolean().nullish(),
  amount,
  amount_with_tax: amount,
  created_at: z.string(),
  invoice_number: z.string().nullish(),
  billing: z.object({ contact }).nullish(),
  items: z
    .array(
      z.object({
        label: z.string().nullish(),
        product_id: z.number().nullish(),
        subscription: z.object({ id: z.number().int() }).nullish(),
      }),
    )
    .nullish(),
  payment: z
    .object({
      status: z.string().nullish(),
      transaction_status: z.string().nullish(),
      paid_at: z.string().nullish(),
    })
    .nullish(),
});
/**
 * A first payment the buyer never finished is not a failed payment; a
 * follow-up term that was not collected is.
 */
export function orderStatus(
  payment: { status?: string | null; transaction_status?: string | null } | null | undefined,
  isFirst: boolean,
  cancelled = false,
): OrderStatus {
  const status = payment?.status ?? "open";
  const transaction = payment?.transaction_status ?? "";
  if (status === "paid") return "Betaald";
  if (["credited", "credit_invoice", "reversed"].includes(status))
    return "Gecrediteerd";
  if (transaction === "failed") return "Mislukt";
  if (cancelled || ["canceled", "cancelled", "expired"].includes(transaction))
    return isFirst ? "Niet afgerond" : "Mislukt";
  return "Openstaand";
}
export function mapOrder(raw: unknown) {
  const o = ppOrderSchema.parse(raw);
  if (o.deleted_at) return null;
  const items = o.items ?? [];
  const first = o.is_first ?? true;
  return {
    order_id: o.id,
    mode: mode(o.mode),
    ...person(o.billing?.contact),
    title: items
      .map((i) => (i.label ?? "").trim())
      .filter(Boolean)
      .join(", ")
      .slice(0, 300),
    product_ids: items.flatMap((i) => (i.product_id ? [i.product_id] : [])),
    subscription_id: items.find((i) => i.subscription)?.subscription?.id ?? null,
    is_first: first,
    amount_excl: o.amount,
    amount_incl: o.amount_with_tax,
    status: orderStatus(o.payment, first, o.is_cancelled ?? false),
    ordered_at: o.created_at,
    paid_at: o.payment?.paid_at ?? null,
    invoice_number: o.invoice_number ?? null,
    updated_at: new Date().toISOString(),
  };
}
export const ppSubscriptionSchema = z.object({
  id: z.number().int(),
  mode: z.string().nullish(),
  deleted_at: z.string().nullish(),
  label: z.string().nullish(),
  product: z.object({ id: z.number().int() }).nullish(),
  pricing: z.object({ amount, amount_with_tax: amount }).nullish(),
  billing: z
    .object({
      contact,
      schedule: z
        .object({
          dates: z.array(z.string()).nullish(),
          last: z.number().int().nullish(),
          latest: z.number().int().nullish(),
          latest_status: z.string().nullish(),
          next_at: z.string().nullish(),
          termination_at: z.string().nullish(),
        })
        .nullish(),
    })
    .nullish(),
});
export function mapSubscription(raw: unknown) {
  const s = ppSubscriptionSchema.parse(raw);
  if (s.deleted_at) return null;
  const schedule = s.billing?.schedule;
  const stop = schedule?.termination_at?.slice(0, 10);
  const upcoming = (schedule?.dates ?? [])
    .map((d) => d.slice(0, 10))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && (!stop || d <= stop))
    .sort();
  const latest = schedule?.latest ?? 0;
  return {
    subscription_id: s.id,
    mode: mode(s.mode),
    product_id: s.product?.id ?? null,
    ...person(s.billing?.contact),
    label: (s.label ?? "").slice(0, 300),
    amount_excl: s.pricing?.amount ?? 0,
    amount_incl: s.pricing?.amount_with_tax ?? 0,
    terms_total: schedule?.last ?? null,
    terms_paid:
      schedule?.latest_status === "paid" ? latest : Math.max(0, latest - 1),
    next_at: upcoming[0] ?? null,
    upcoming,
    latest_status: schedule?.latest_status ?? null,
    updated_at: new Date().toISOString(),
  };
}

// ---------- Overzichten ----------
export type FinanceOrder = {
  order_id: number;
  email: string;
  name: string;
  title: string;
  status: string;
  amount_excl: number;
  amount_incl: number;
  ordered_at: string;
  paid_at: string | null;
  client_id: string | null;
  subscription_id: number | null;
};
export type FinanceSubscription = {
  subscription_id: number;
  email: string;
  name: string;
  label: string;
  amount_excl: number;
  amount_incl: number;
  terms_total: number | null;
  terms_paid: number;
  upcoming: string[];
  latest_status: string | null;
  client_id: string | null;
};
export type MonthRow = {
  month: string;
  received_incl: number;
  received_excl: number;
  expected_incl: number;
  expected_excl: number;
};
/** Received per Dutch calendar month, and what the running terms still bring in. */
export function financeMonths(
  orders: FinanceOrder[],
  subscriptions: FinanceSubscription[],
  today: string,
  back = 5,
  ahead = 12,
): MonthRow[] {
  const rows = new Map<string, MonthRow>();
  for (let i = -back; i <= ahead; i++) {
    const month = addMonths(today, i).slice(0, 7);
    rows.set(month, {
      month,
      received_incl: 0,
      received_excl: 0,
      expected_incl: 0,
      expected_excl: 0,
    });
  }
  for (const o of orders) {
    if (o.status !== "Betaald" || !o.paid_at) continue;
    const row = rows.get(dutchDate(new Date(o.paid_at)).slice(0, 7));
    if (!row) continue;
    row.received_incl = cents(row.received_incl + o.amount_incl);
    row.received_excl = cents(row.received_excl + o.amount_excl);
  }
  for (const s of subscriptions)
    for (const date of s.upcoming) {
      if (date < today) continue;
      const row = rows.get(date.slice(0, 7));
      if (!row) continue;
      row.expected_incl = cents(row.expected_incl + s.amount_incl);
      row.expected_excl = cents(row.expected_excl + s.amount_excl);
    }
  return [...rows.values()];
}
export type ClientFinance = {
  email: string;
  name: string;
  client_id: string | null;
  paid_incl: number;
  paid_excl: number;
  open_incl: number;
  open_excl: number;
  terms_paid: number | null;
  terms_total: number | null;
  next_at: string | null;
  failed: boolean;
};
/** Per buyer: paid, still open, term x of y and the next collection. */
export function financeClients(
  orders: FinanceOrder[],
  subscriptions: FinanceSubscription[],
  today: string,
): ClientFinance[] {
  const rows = new Map<string, ClientFinance>();
  const row = (email: string, name: string, client: string | null) => {
    const found = rows.get(email);
    if (found) {
      if (!found.name && name) found.name = name;
      if (!found.client_id && client) found.client_id = client;
      return found;
    }
    const fresh: ClientFinance = {
      email,
      name,
      client_id: client,
      paid_incl: 0,
      paid_excl: 0,
      open_incl: 0,
      open_excl: 0,
      terms_paid: null,
      terms_total: null,
      next_at: null,
      failed: false,
    };
    rows.set(email, fresh);
    return fresh;
  };
  for (const o of orders) {
    if (!o.email) continue;
    if (o.status === "Betaald") {
      const r = row(o.email, o.name, o.client_id);
      r.paid_incl = cents(r.paid_incl + o.amount_incl);
      r.paid_excl = cents(r.paid_excl + o.amount_excl);
    } else if (o.status === "Mislukt" || o.status === "Openstaand") {
      const r = row(o.email, o.name, o.client_id);
      r.open_incl = cents(r.open_incl + o.amount_incl);
      r.open_excl = cents(r.open_excl + o.amount_excl);
      if (o.status === "Mislukt") r.failed = true;
    }
  }
  for (const s of subscriptions) {
    if (!s.email) continue;
    const r = row(s.email, s.name, s.client_id);
    const left = s.upcoming.filter((d) => d >= today);
    r.open_incl = cents(r.open_incl + left.length * s.amount_incl);
    r.open_excl = cents(r.open_excl + left.length * s.amount_excl);
    if (s.terms_total !== null) {
      r.terms_paid = (r.terms_paid ?? 0) + s.terms_paid;
      r.terms_total = (r.terms_total ?? 0) + s.terms_total;
    }
    const next = left[0];
    if (next && (!r.next_at || next < r.next_at)) r.next_at = next;
  }
  return [...rows.values()]
    .filter((r) => r.paid_incl + r.open_incl > 0)
    .sort(
      (a, b) =>
        Number(b.failed) - Number(a.failed) ||
        (a.next_at ?? "9999").localeCompare(b.next_at ?? "9999") ||
        (a.name || a.email).localeCompare(b.name || b.email, "nl"),
    );
}
/** Fixed costs as one amount per month and per year. */
export function costTotals(costs: { amount: number; period: string }[]) {
  const year = costs.reduce(
    (sum, c) => sum + (c.period === "Maand" ? c.amount * 12 : c.amount),
    0,
  );
  return { month: cents(year / 12), year: cents(year) };
}
