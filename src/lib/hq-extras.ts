import { z } from "zod";
import { addDays, addMonths, diffDays, dutchDate, isDate } from "./hq";

// Browser-safe rules for the phase 6 extras: no secrets and no network calls.
export const leadChannels = [
  "Website",
  "Instagram",
  "Doorverwijzing",
  "Gratis download",
  "Anders",
] as const;
export const NO_CHANNEL = "Nog onbekend";
const optionalDate = z
  .string()
  .refine((v) => v === "" || isDate(v), "Gebruik een geldige datum")
  .transform((v) => v || null)
  .nullable();
const round2 = (value: number) => Math.round(value * 100) / 100;
export const percent = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 100) : null;

// ---------- 1. Van kennismaking naar klant ----------
export type FunnelLead = {
  created_at: string;
  channel: string | null;
  status: string;
  intro_date: string | null;
  lost_reason: string;
  client_id: string | null;
};
export type FunnelClient = { id: string; created_at: string; channel: string | null };
export type FunnelRow = {
  key: string;
  leads: number;
  intros: number;
  clients: number;
  lostBefore: number;
  lostAfter: number;
  direct: number;
};
const emptyRow = (key: string): FunnelRow => ({
  key,
  leads: 0,
  intros: 0,
  clients: 0,
  lostBefore: 0,
  lostAfter: 0,
  direct: 0,
});
/**
 * Leads are counted in the month they came in. A lead dropped out before or after
 * the intro call depending on whether a call date is filled in. Clients that never
 * were a lead are listed apart, in the month they were added.
 */
export function funnel(leads: FunnelLead[], clients: FunnelClient[], today: string, months = 12) {
  const byMonth = new Map<string, FunnelRow>();
  for (let i = months - 1; i >= 0; i--) {
    const month = addMonths(today, -i).slice(0, 7);
    byMonth.set(month, emptyRow(month));
  }
  const byChannel = new Map<string, FunnelRow>(
    [...leadChannels, NO_CHANNEL].map((c) => [c, emptyRow(c)]),
  );
  const reasons = new Map<string, { reason: string; stage: string; count: number }>();
  const linked = new Set(leads.map((l) => l.client_id).filter(Boolean));
  for (const lead of leads) {
    const month = byMonth.get(dutchDate(new Date(lead.created_at)).slice(0, 7));
    if (!month) continue;
    const channel = byChannel.get(lead.channel ?? NO_CHANNEL) ?? byChannel.get(NO_CHANNEL)!;
    for (const row of [month, channel]) {
      row.leads++;
      if (lead.intro_date) row.intros++;
      if (lead.status === "Klant geworden") row.clients++;
      if (lead.status === "Afgesloten") row[lead.intro_date ? "lostAfter" : "lostBefore"]++;
    }
    if (lead.status === "Afgesloten") {
      const stage = lead.intro_date ? "Na de kennismaking" : "Voor de kennismaking";
      const reason = lead.lost_reason.trim() || "Geen reden ingevuld";
      const key = `${stage}|${reason.toLowerCase()}`;
      const entry = reasons.get(key) ?? { reason, stage, count: 0 };
      entry.count++;
      reasons.set(key, entry);
    }
  }
  for (const client of clients) {
    if (linked.has(client.id)) continue;
    const month = byMonth.get(dutchDate(new Date(client.created_at)).slice(0, 7));
    if (!month) continue;
    month.direct++;
    (byChannel.get(client.channel ?? NO_CHANNEL) ?? byChannel.get(NO_CHANNEL)!).direct++;
  }
  return {
    months: [...byMonth.values()].reverse(),
    channels: [...byChannel.values()].filter(
      (r) => r.key !== NO_CHANNEL || r.leads > 0 || r.direct > 0,
    ),
    reasons: [...reasons.values()].sort((a, b) => b.count - a.count),
  };
}

// ---------- 2. Ruimte voor nieuwe klanten ----------
export const capacitySchema = z.object({
  capacity: z
    .number({ message: "Vul een heel getal in." })
    .int("Vul een heel getal in.")
    .min(0, "Vul 0 of meer in.")
    .max(500, "Dit aantal is te hoog."),
});
export type CapacityPurchase = {
  client_id: string;
  offer: string;
  start_date: string | null;
  end_date: string | null;
  hq_clients: { status: string };
};
/** A client takes a place in every month their traject touches; loose calls take none. */
export function capacityMonths(
  purchases: CapacityPurchase[],
  capacity: number,
  today: string,
  months = 12,
) {
  const trajects = purchases.filter(
    (p) => p.offer !== "Losse 1:1 call" && p.hq_clients.status !== "Gearchiveerd",
  );
  const rows = [];
  for (let i = 0; i < months; i++) {
    const first = addMonths(today, i);
    const last = addDays(addMonths(today, i + 1), -1);
    const active = new Set(
      trajects
        .filter(
          (p) =>
            p.start_date &&
            p.start_date <= last &&
            (p.end_date ? p.end_date >= first : true),
        )
        .map((p) => p.client_id),
    ).size;
    rows.push({ month: first.slice(0, 7), active, free: capacity - active });
  }
  return {
    rows,
    undated: new Set(trajects.filter((p) => !p.start_date).map((p) => p.client_id)).size,
    openEnded: new Set(
      trajects.filter((p) => p.start_date && !p.end_date).map((p) => p.client_id),
    ).size,
  };
}

// ---------- 3. Onderzoeken volgen ----------
export const testKinds = [
  "Bloedonderzoek",
  "Ontlastingsonderzoek",
  "Glucosesensor",
  "Braverman",
  "Anders",
] as const;
export const testSteps = [
  ["requested_on", "Aangevraagd"],
  ["kit_sent_on", "Kit verstuurd"],
  ["returned_on", "Retour"],
  ["result_in_on", "Uitslag binnen"],
  ["discussed_on", "Besproken"],
] as const;
export const bloodSteps = [
  ["invoice_received_on", "Factuur van Salt ontvangen"],
  ["invoice_paid_on", "Factuur van Salt betaald"],
] as const;
export type TestKey =
  | (typeof testSteps)[number][0]
  | (typeof bloodSteps)[number][0];
export type TestDates = { kind: string } & Record<TestKey, string | null>;
export const stepsFor = (kind: string) =>
  kind === "Bloedonderzoek" ? [...testSteps, ...bloodSteps] : [...testSteps];
export const testSchema = z
  .object({
    client_id: z.string().uuid(),
    kind: z.enum(testKinds),
    requested_on: z.string().refine(isDate, "Vul de datum van aanvragen in."),
    kit_sent_on: optionalDate,
    returned_on: optionalDate,
    result_in_on: optionalDate,
    discussed_on: optionalDate,
    invoice_received_on: optionalDate,
    invoice_paid_on: optionalDate,
  })
  .superRefine((t, ctx) => {
    for (const [key, label] of [...testSteps.slice(1), ...bloodSteps]) {
      const value = t[key];
      if (value && value < t.requested_on)
        ctx.addIssue({
          code: "custom",
          message: `“${label}” kan niet voor de aanvraag liggen.`,
          path: [key],
        });
    }
    if (t.kind !== "Bloedonderzoek" && (t.invoice_received_on || t.invoice_paid_on))
      ctx.addIssue({
        code: "custom",
        message: "Een factuur van Salt hoort alleen bij bloedonderzoek.",
        path: ["invoice_received_on"],
      });
  });
export const STALL_DAYS = 21;
/** The step a test is on, since when, and whether it has stood still for over 3 weeks. */
export function testState(test: TestDates, today: string) {
  let step: string = testSteps[0][1];
  let since = test.requested_on ?? today;
  for (const [key, label] of stepsFor(test.kind)) {
    const value = test[key];
    if (value && value >= since) {
      step = label;
      since = value;
    }
  }
  const done =
    Boolean(test.discussed_on) &&
    (test.kind !== "Bloedonderzoek" || Boolean(test.invoice_paid_on));
  return { step, since, done, stalled: !done && diffDays(since, today) > STALL_DAYS };
}

// ---------- 5. Wat kan ik mezelf uitbetalen ----------
export const taxSchema = z.object({
  tax_percent: z
    .number({ message: "Vul een percentage in." })
    .min(0, "Vul 0 of meer in.")
    .max(100, "Een percentage is maximaal 100."),
});
/** An estimate: received minus VAT, income-tax reserve, fixed costs and pot deposits. */
export function payout(input: {
  received_incl: number;
  received_excl: number;
  tax_percent: number;
  costs_month: number;
  deposits: number;
}) {
  const vat = round2(input.received_incl - input.received_excl);
  const tax = round2((input.received_excl * input.tax_percent) / 100);
  const result = round2(input.received_excl - tax - input.costs_month - input.deposits);
  return {
    vat,
    tax,
    steps: [
      { label: "Ontvangen (incl. btw)", amount: input.received_incl },
      { label: "Af: btw", amount: -vat },
      { label: "Blijft over excl. btw", amount: input.received_excl, subtotal: true },
      { label: `Af: reservering inkomstenbelasting (${input.tax_percent.toLocaleString("nl-NL")}%)`, amount: -tax },
      { label: "Af: vaste kosten per maand", amount: -input.costs_month },
      { label: "Af: stortingen in potjes", amount: -input.deposits },
    ],
    result,
  };
}

// ---------- 6. Btw per kwartaal ----------
export function quarterOf(day: string) {
  return `${day.slice(0, 4)}-Q${Math.ceil(Number(day.slice(5, 7)) / 3)}`;
}
export function quarterRange(quarter: string) {
  const year = Number(quarter.slice(0, 4));
  const q = Number(quarter.slice(6));
  const from = `${year}-${String(q * 3 - 2).padStart(2, "0")}-01`;
  const next = addMonths(from, 3);
  return {
    from,
    to: addDays(next, -1),
    /** The return is due on the last day of the month after the quarter. */
    deadline: addDays(addMonths(next, 1), -1),
    label: `Kwartaal ${q} ${year}`,
  };
}
export type VatOrder = {
  status: string;
  paid_at: string | null;
  amount_incl: number;
  amount_excl: number;
};
export function vatQuarters(orders: VatOrder[], today: string, count = 8) {
  const rows = new Map<string, { quarter: string; excl: number; vat: number; incl: number; orders: number }>();
  let quarter = quarterOf(today);
  for (let i = 0; i < count; i++) {
    rows.set(quarter, { quarter, excl: 0, vat: 0, incl: 0, orders: 0 });
    quarter = quarterOf(addDays(quarterRange(quarter).from, -1));
  }
  for (const o of orders) {
    if (o.status !== "Betaald" || !o.paid_at) continue;
    const row = rows.get(quarterOf(dutchDate(new Date(o.paid_at))));
    if (!row) continue;
    row.excl = round2(row.excl + o.amount_excl);
    row.incl = round2(row.incl + o.amount_incl);
    row.vat = round2(row.incl - row.excl);
    row.orders++;
  }
  return [...rows.values()].map((r) => ({ ...r, ...quarterRange(r.quarter) }));
}
/** The quarter that just ended needs a return until it is marked as filed. */
export function vatReminder(filed: string[], today: string) {
  const quarter = quarterOf(addDays(quarterRange(quarterOf(today)).from, -1));
  if (filed.includes(quarter)) return null;
  const range = quarterRange(quarter);
  return { quarter, ...range, late: today > range.deadline };
}
const csvCell = (value: string) =>
  /[";\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
const csvAmount = (value: number) => value.toFixed(2).replace(".", ",");
/** Semicolons and decimal commas, so Dutch Excel opens the file as columns. */
export function vatCsv(
  rows: {
    paid_at: string;
    invoice_number: string | null;
    name: string;
    title: string;
    amount_excl: number;
    amount_incl: number;
  }[],
) {
  const lines = [
    ["Betaald op", "Factuurnummer", "Klant", "Product", "Excl. btw", "Btw", "Incl. btw"].join(";"),
    ...rows.map((r) =>
      [
        dutchDate(new Date(r.paid_at)),
        csvCell(r.invoice_number ?? ""),
        csvCell(r.name),
        csvCell(r.title),
        csvAmount(r.amount_excl),
        csvAmount(round2(r.amount_incl - r.amount_excl)),
        csvAmount(r.amount_incl),
      ].join(";"),
    ),
  ];
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

// ---------- 7. Ochtendmail ----------
export const weekdayNames = ["ma", "di", "wo", "do", "vr", "za", "zo"] as const;
export const mailSchema = z.object({
  mail_enabled: z.boolean(),
  mail_days: z.array(z.number().int().min(1).max(7)).max(7),
  mail_hour: z.number().int().min(0).max(23),
});
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";
/** Due once a day: on a chosen weekday, from the chosen hour on, Dutch time. */
export function mailDue(
  settings: { mail_enabled: boolean; mail_days: number[]; mail_hour: number; mail_sent_on: string | null },
  now: Date,
) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Amsterdam",
    weekday: "short",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(
    parts.find((p) => p.type === "weekday")?.value ?? "",
  ) + 1;
  const hour = Number(parts.find((p) => p.type === "hour")?.value);
  const today = dutchDate(now);
  return {
    today,
    due:
      settings.mail_enabled &&
      settings.mail_days.includes(weekday) &&
      hour === settings.mail_hour &&
      settings.mail_sent_on !== today,
  };
}
export function composeMail(day: {
  title: string;
  tasks: string[];
  appointments: string[];
  attention: string[];
}) {
  const block = (heading: string, lines: string[], none: string) =>
    `${heading}\n${lines.length ? lines.map((l) => `- ${l}`).join("\n") : none}`;
  return {
    subject: `Je dag in Danique HQ: ${day.title}`,
    text: [
      `Goedemorgen Danique, dit staat er vandaag (${day.title}) voor je klaar.`,
      block("Taken", day.tasks, "Geen taken voor vandaag."),
      block("Afspraken", day.appointments, "Geen afspraken vandaag."),
      block("Aandacht", day.attention, "Niets dat nu je aandacht vraagt."),
      "Open Danique HQ: https://daniquekwakman.nl/admin",
    ].join("\n\n"),
  };
}

// ---------- 8. Reviews ----------
export const reviewSchema = z.object({
  client_id: z.string().uuid(),
  review_asked_on: optionalDate,
  review_received: z.boolean(),
});
