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
export const clientViews = ["Actieve klanten", "Nazorg", "Gearchiveerd", "Alle klanten"] as const;
export function clientViewStatuses(view: string): (typeof statuses)[number][] {
  if (view === "Actieve klanten") return ["Nieuw", "Actief"];
  if (view === "Alle klanten") return [];
  return statuses.filter((status) => status === view);
}
/** New clients count as active: one number for everyone in the group Actieve klanten. */
export const activeClientCount = (rows: { status: string; count: number }[]) =>
  rows
    .filter((row) => clientViewStatuses("Actieve klanten").some((status) => status === row.status))
    .reduce((sum, row) => sum + row.count, 0);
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
    .max(254)
    .refine(
      (v) => v === "" || z.string().email().safeParse(v).success,
      "Vul een geldig e-mailadres in",
    )
    .transform((v) => v || null)
    .nullable(),
  phone: z.string().trim().max(40).default(""),
  status: z.enum(statuses).default("Nieuw"),
  channel: z
    .enum(["Website", "Instagram", "Doorverwijzing", "Gratis download", "Anders"])
    .nullable()
    .default(null),
});
export const isDate = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
const date = z
  .string()
  .refine((v) => v === "" || isDate(v), "Gebruik een geldige datum")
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
    throw new Error("Het CSV-bestand bevat geen regels.");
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
  .omit({ channel: true })
  .extend({
    email: z.string().trim().toLowerCase().email("Vul een geldig e-mailadres in").max(254),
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

// ---------- Fase 2: taken, checklists, weken en tijdlijn ----------
export const taskStatuses = ["To do", "Mee bezig", "Wachten", "Klaar"] as const;
export const estimates = [
  "5 minuten",
  "10 minuten",
  "15 minuten",
  "30 minuten",
  "45 minuten",
  "1 uur",
  "1,5 uur",
  "2+ uur",
] as const;
export const markers = ["Intake", "Afspraak", "Evaluatie"] as const;
export const anchors = [
  "Aanmaak",
  "Start",
  "Halverwege",
  "Einde",
  "Afspraken",
] as const;
export const anchorLabels: Record<(typeof anchors)[number], string> = {
  Aanmaak: "Dag van aanmaken",
  Start: "Startdatum",
  Halverwege: "Halverwege het traject",
  Einde: "Einddatum",
  Afspraken: "Verdeeld over het traject, per afspraak",
};
export const checklistLists = ["Traject", "Losse call"] as const;
export const taskSchema = z.object({
  title: z.string().trim().min(1, "Vul een taak in").max(200),
  client_id: z.string().uuid().nullable(),
  planned_date: date,
  deadline: date,
  estimate: z.enum(estimates).nullable(),
  status: z.enum(taskStatuses),
});
export const taskMoveSchema = z.object({
  id: z.string().uuid(),
  planned_date: z.string().refine(isDate, "Kies een geplande datum"),
});
export const checklistItemSchema = z.object({
  list: z.enum(checklistLists),
  title: z.string().trim().min(1, "Vul een stap in").max(160),
  anchor: z.enum(anchors),
  offset_days: z.number().int().min(-365).max(365),
  marker: z.enum(markers).nullable(),
  optional: z.boolean(),
  active: z.boolean(),
  position: z.number().int().min(0).max(100000),
});
export type HQTask = {
  id: string;
  title: string;
  client_id: string | null;
  purchase_id: string | null;
  planned_date: string | null;
  deadline: string | null;
  estimate: string | null;
  status: string;
  marker: string | null;
  optional: boolean;
  from_checklist: boolean;
  completed_at: string | null;
  hq_clients: { name: string } | null;
};
export function addDays(day: string, amount: number) {
  return new Date(Date.parse(day) + amount * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function diffDays(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
}
export function dutchDate(value: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);
}
/** Monday of the ISO week that holds this day. */
export function mondayOf(day: string) {
  const weekday = new Date(Date.parse(day)).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}
export function isoWeek(day: string) {
  const thursday = addDays(mondayOf(day), 3);
  const year = Number(thursday.slice(0, 4));
  return {
    year,
    week: Math.floor(diffDays(`${year}-01-01`, thursday) / 7) + 1,
  };
}
/** The week a Sunday-evening planning prepares: the Monday after today. */
export function nextWeekStart(today: string) {
  return addDays(mondayOf(today), 7);
}
/** The week a Monday-morning overview closes: the week before today's. */
export function previousWeekStart(today: string) {
  return addDays(mondayOf(today), -7);
}
/** First moment of a Dutch calendar day, as a UTC timestamp. */
export function amsterdamStart(day: string) {
  const utc = Date.parse(`${day}T00:00:00Z`);
  for (const hours of [1, 2]) {
    const candidate = new Date(utc - hours * 3600000);
    const local = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Amsterdam",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(candidate);
    if (local.startsWith(day) && local.endsWith("00"))
      return candidate.toISOString();
  }
  return new Date(utc - 3600000).toISOString();
}
export function formatDay(day: string) {
  return new Intl.DateTimeFormat("nl-NL", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(new Date(Date.parse(day)));
}
export function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("nl-NL", {
    timeZone: "Europe/Amsterdam",
    hour: "2-digit",
    minute: "2-digit",
  });
}
/** Open tasks first by planned date; finished tasks at the bottom. */
export function sortTasks<
  T extends { status: string; planned_date: string | null; title: string },
>(tasks: T[]) {
  return [...tasks].sort(
    (a, b) =>
      Number(a.status === "Klaar") - Number(b.status === "Klaar") ||
      (a.planned_date ?? "9999-12-31").localeCompare(b.planned_date ?? "9999-12-31") ||
      a.title.localeCompare(b.title, "nl"),
  );
}
/** Keep the home overview compact, including tasks left open from earlier days. */
export function homeTasks<T extends { status: string; planned_date: string | null; title: string }>(tasks: T[]) {
  return sortTasks(tasks).slice(0, 3);
}
/** Keep the home attention list short; the rest stays visible in its own pages. */
export function homeAttention<T>(items: T[]) {
  return items.slice(0, 3);
}
export type HQPurchaseRow = {
  id: string;
  client_id: string;
  offer: string;
  start_date: string | null;
  end_date: string | null;
  next_appointment: string | null;
  payment_status: string;
  completed_sessions: number;
  total_sessions: number;
  hq_clients: { name: string; status: string };
};
export function collaborationStatus(p: HQPurchaseRow, today: string): "Actief" | "Gearchiveerd" {
  return p.hq_clients.status === "Gearchiveerd" || (p.end_date !== null && p.end_date < today) ? "Gearchiveerd" : "Actief";
}
export function compactPeriod(start: string | null, end: string | null, withYear = false) {
  const months = ["jan", "feb", "maart", "april", "mei", "juni", "juli", "aug", "sep", "okt", "nov", "dec"];
  const short = (value: string) => {
    const [year, month, day] = value.slice(0, 10).split("-");
    return `${Number(day)} ${months[Number(month) - 1]}${(withYear || (start && end && start.slice(0, 4) !== end.slice(0, 4))) ? ` ${year}` : ""}`;
  };
  if (start && end) return `${short(start)} - ${short(end)}`;
  if (start) return `Vanaf ${short(start)}`;
  if (end) return `Tot ${short(end)}`;
  return "Datums nog niet ingesteld";
}
/** Each purchase remains a separate collaboration, even for the same client. */
export function collaborationRows(purchases: HQPurchaseRow[], q: string, offer?: string) {
  const name = q.trim().toLocaleLowerCase("nl");
  return purchases
    .filter((p) => p.hq_clients.name.toLocaleLowerCase("nl").includes(name))
    .filter((p) => !offer || p.offer === offer)
  .sort((a, b) => (b.start_date ?? "").localeCompare(a.start_date ?? "") ||
    a.hq_clients.name.localeCompare(b.hq_clients.name, "nl") || a.id.localeCompare(b.id));
}
export type HQClientListRow = {
  client: { id: string; name: string; status: string };
  purchase: HQPurchaseRow | null;
  /** All same-offer purchases stay available for progress and the detail page. */
  purchases: HQPurchaseRow[];
};
const compareClientPurchases = (a: HQPurchaseRow, b: HQPurchaseRow) =>
  (b.start_date ?? "").localeCompare(a.start_date ?? "") ||
  a.hq_clients.name.localeCompare(b.hq_clients.name, "nl") ||
  a.id.localeCompare(b.id);
/** One visible row per client and offer; duplicate purchase records are not changed. */
export function clientListRows(
  clients: { id: string; name: string; status: string }[],
  purchases: HQPurchaseRow[],
  offer?: string,
): HQClientListRow[] {
  const rows: HQClientListRow[] = [];
  for (const client of clients) {
    const grouped = new Map<string, HQPurchaseRow[]>();
    for (const purchase of purchases) {
      if (purchase.client_id !== client.id || (offer && purchase.offer !== offer)) continue;
      grouped.set(purchase.offer, [...(grouped.get(purchase.offer) ?? []), purchase]);
    }
    if (!grouped.size) {
      rows.push({ client, purchase: null, purchases: [] });
      continue;
    }
    for (const group of grouped.values()) {
      const ordered = [...group].sort(compareClientPurchases);
      rows.push({ client, purchase: ordered[0] ?? null, purchases: ordered });
    }
  }
  return rows.sort((a, b) =>
    (b.purchase?.start_date ?? "").localeCompare(a.purchase?.start_date ?? "") ||
    a.client.name.localeCompare(b.client.name, "nl") ||
    (a.purchase?.offer ?? "").localeCompare(b.purchase?.offer ?? "", "nl") ||
    a.client.id.localeCompare(b.client.id),
  );
}
/** Prefer the dated row's checklist, falling back to another same-offer checklist. */
export function progressForPurchases<T extends { purchase_id: string }>(
  purchases: HQPurchaseRow[],
  progress: T[],
): T | undefined {
  const byPurchase = new Map<string, T>();
  for (const item of progress) byPurchase.set(item.purchase_id, item);
  for (const purchase of purchases) {
    const match = byPurchase.get(purchase.id);
    if (match) return match;
  }
  return undefined;
}
export type Attention = {
  key: string;
  label: string;
  detail: string;
  client_id: string | null;
  href?: string;
};
/** Business signals for Vandaag. Archived clients never raise a signal. */
export function attentionItems(
  purchases: HQPurchaseRow[],
  overdueTasks: Pick<HQTask, "id" | "title" | "deadline" | "client_id" | "hq_clients">[],
  today: string,
  now: string,
): Attention[] {
  const failed: Attention[] = [];
  const rest: Attention[] = [];
  for (const p of purchases) {
    const status = p.hq_clients.status;
    if (status === "Gearchiveerd") continue;
    const detail = `${p.hq_clients.name} · ${p.offer}`;
    const add = (list: Attention[], kind: string, label: string) =>
      list.push({ key: `${kind}-${p.id}`, label, detail, client_id: p.client_id });
    const open = p.completed_sessions < p.total_sessions;
    if (p.payment_status === "Mislukt") add(failed, "mislukt", "Betaling mislukt");
    if (p.payment_status === "Openstaand")
      add(rest, "open", "Betaling openstaand");
    if (!p.start_date) add(rest, "start", "Aankoop zonder startdatum");
    if (status === "Nieuw" && open && !p.next_appointment)
      add(rest, "afspraak", "Aankoop zonder afspraak");
    if (
      status === "Actief" &&
      open &&
      (!p.next_appointment || p.next_appointment < now)
    )
      add(rest, "actief", "Actief zonder volgende afspraak");
    if (
      (status === "Nieuw" || status === "Actief") &&
      p.end_date &&
      p.end_date >= today &&
      p.end_date <= addDays(today, 28)
    )
      add(rest, "einde", "Einde binnen 4 weken: nazorg of verlenging bespreken");
  }
  for (const t of overdueTasks)
    if (t.deadline && t.deadline < today)
      rest.push({
        key: `deadline-${t.id}`,
        label: "Taak over deadline",
        detail: t.hq_clients ? `${t.title} · ${t.hq_clients.name}` : t.title,
        client_id: t.client_id,
      });
  return [...failed, ...rest];
}
/** Internal HQ link with only the filled-in search values. */
export function hqLink(path: string, params: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value) query.set(key, value);
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}
/** First day of the month `amount` months after the month of `day`. */
export function addMonths(day: string, amount: number) {
  const date = new Date(Date.parse(`${day.slice(0, 7)}-01`));
  date.setUTCMonth(date.getUTCMonth() + amount);
  return date.toISOString().slice(0, 10);
}
