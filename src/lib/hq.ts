import { z } from "zod";

export const offers = [
  "Hormoontraject",
  "Mommy (to be)",
  "Darmtraject",
  "Bloedsuikertraject",
  "Maandbegeleiding",
  "Groep",
  "Losse 1:1 call",
] as const;
export const statuses = ["Nieuw", "Actief", "Nazorg", "Gearchiveerd"] as const;
export const payments = [
  "Openstaand",
  "Deels betaald",
  "Betaald",
  "Mislukt",
] as const;
export const clientSchema = z.object({
  name: z.string().trim().min(1, "Vul een naam in").max(120),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Vul een geldig e-mailadres in")
    .max(254),
  phone: z.string().trim().max(40).default(""),
  status: z.enum(statuses).default("Nieuw"),
});
const date = z
  .string()
  .refine(
    (v) =>
      v === "" ||
      (/^\d{4}-\d{2}-\d{2}$/.test(v) &&
        !Number.isNaN(Date.parse(v)) &&
        new Date(v).toISOString().slice(0, 10) === v),
    "Gebruik een geldige datum",
  )
  .transform((v) => v || null)
  .nullable();
export const purchaseSchema = z
  .object({
    client_id: z.string().uuid(),
    offer: z.enum(offers),
    start_date: date,
    end_date: date,
    next_appointment: z.string().datetime({ offset: true }).nullable(),
    payment_status: z.enum(payments),
    completed_sessions: z.number().int().min(0),
    total_sessions: z.number().int().min(1).max(100),
  })
  .superRefine((p, ctx) => {
    if (p.completed_sessions > p.total_sessions)
      ctx.addIssue({
        code: "custom",
        message: "De voortgang kan niet hoger zijn dan het aantal afspraken",
        path: ["completed_sessions"],
      });
    if (p.offer === "Losse 1:1 call" && p.total_sessions !== 1)
      ctx.addIssue({
        code: "custom",
        message: "Een losse call heeft precies één afspraak",
        path: ["total_sessions"],
      });
    if (p.start_date && p.end_date && p.end_date < p.start_date)
      ctx.addIssue({
        code: "custom",
        message: "De einddatum mag niet voor de startdatum liggen",
        path: ["end_date"],
      });
  });
export function remainingWeeks(
  end: string | null,
  today: string,
): number | null {
  if (!end) return null;
  return Math.max(
    0,
    Math.ceil((Date.parse(end) - Date.parse(today)) / 604800000),
  );
}
export function dutchToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function formatDate(value: string | null) {
  return value
    ? new Intl.DateTimeFormat("nl-NL", {
        timeZone: "Europe/Amsterdam",
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(value))
    : "Nog niet ingesteld";
}

// Read CSV locally; unknown Notion columns never enter import payloads.
export function parseCsv(text: string): {
  headers: string[];
  rows: string[][];
} {
  if (text.length > 1_000_000)
    throw new Error(
      "Het bestand is te groot. Importeer maximaal 200 rijen per keer.",
    );
  const clean = text.replace(/^\uFEFF/, "");
  const line = clean.split(/\r?\n/)[0] ?? "";
  const separator = line.split(";").length > line.split(",").length ? ";" : ",";
  const result: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (c === '"') {
      if (quoted && clean[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === separator && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && clean[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((v) => v.trim())) result.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (quoted)
    throw new Error(
      "Het CSV-bestand heeft een niet-afgesloten aanhalingsteken.",
    );
  row.push(cell);
  if (row.some((v) => v.trim())) result.push(row);
  const headers = result.shift()?.map((v) => v.trim()) ?? [];
  if (!headers.length || !result.length)
    throw new Error("Het CSV-bestand bevat geen klanten.");
  if (result.length > 200)
    throw new Error("Importeer maximaal 200 rijen per keer.");
  if (result.some((r) => r.length !== headers.length))
    throw new Error("Niet iedere rij heeft hetzelfde aantal kolommen.");
  return { headers, rows: result };
}
export const importFields = [
  "name",
  "email",
  "phone",
  "status",
  "offer",
  "start_date",
  "end_date",
  "next_appointment",
  "payment_status",
  "completed_sessions",
  "total_sessions",
] as const;
export const fieldLabels: Record<(typeof importFields)[number], string> = {
  name: "Naam",
  email: "E-mail",
  phone: "Telefoon",
  status: "Status",
  offer: "Aanbod",
  start_date: "Startdatum",
  end_date: "Einddatum",
  next_appointment: "Volgende afspraak",
  payment_status: "Betaalstatus",
  completed_sessions: "Afgeronde afspraken",
  total_sessions: "Totaal afspraken",
};
export const importRowSchema = clientSchema
  .extend({
    offer: z.enum(offers).optional(),
    start_date: date.optional(),
    end_date: date.optional(),
    next_appointment: z.string().datetime({ offset: true }).nullable().optional(),
    payment_status: z.enum(payments).optional(),
    completed_sessions: z.number().int().min(0).optional(),
    total_sessions: z.number().int().min(1).max(100).optional(),
  })
  .superRefine((r, ctx) => {
    if (r.offer) {
      const parsed = purchaseSchema.safeParse({
        ...r,
        client_id: "00000000-0000-4000-8000-000000000000",
        start_date: r.start_date ?? null,
        end_date: r.end_date ?? null,
        next_appointment: r.next_appointment ?? null,
        payment_status: r.payment_status ?? "Openstaand",
        completed_sessions: r.completed_sessions ?? 0,
        total_sessions: r.total_sessions ?? 1,
      });
      if (!parsed.success)
        for (const issue of parsed.error.issues)
          ctx.addIssue({
            code: "custom",
            message: issue.message,
            path: issue.path,
          });
    }
  });
export function mapCsvRow(
  row: string[],
  mapping: Partial<Record<(typeof importFields)[number], string>>,
) {
  const value: Record<string, unknown> = {};
  for (const key of importFields) {
    const index = mapping[key];
    if (index === undefined || index === "-") continue;
    const v = row[Number(index)]?.trim() ?? "";
    if (v)
      value[key] =
        key === "completed_sessions" || key === "total_sessions"
          ? Number(v)
          : v;
  }
  return importRowSchema.parse(value);
}
export const hqHead = (title: string) => ({
  meta: [
    { title: `${title} | Danique HQ` },
    { name: "robots", content: "noindex, nofollow, noarchive" },
    {
      name: "description",
      content: "Afgeschermd bedrijfsdashboard van Danique Kwakman.",
    },
    { property: "og:title", content: `${title} | Danique HQ` },
    { property: "og:description", content: "Privébedrijfsdashboard" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
