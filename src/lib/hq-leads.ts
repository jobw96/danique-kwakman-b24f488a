import { z } from "zod";
import { diffDays, dutchDate, isDate, offers } from "./hq";
import { leadChannels } from "./hq-extras";

// ---------- Fase 4: MailBlue en leads ----------
export const warmths = ["Koud", "Lauw", "Warm", "Heet"] as const;
export const leadStatuses = ["Open", "Klant geworden", "Afgesloten"] as const;
export const leadSources = [
  "Instagram-DM",
  "Website",
  "MailBlue",
  "Handmatig",
] as const;
export const channels = [
  "Instagram-DM",
  "E-mail",
  "WhatsApp",
  "Telefoon",
  "Kennismaking",
  "Anders",
] as const;
export const NO_INTEREST = "Nog onbekend";
export const NO_DOWNLOAD = "Geen download";
/** A lead waits too long once nothing happened for more than this many days. */
export const FOLLOW_UP_DAYS = 3;

const optionalDate = z
  .string()
  .refine((v) => v === "" || isDate(v), "Gebruik een geldige datum")
  .transform((v) => v || null)
  .nullable();
export const leadSchema = z
  .object({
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
    instagram: z
      .string()
      .trim()
      .transform((v) => v.replace(/^@+/, ""))
      .pipe(z.string().max(60, "De Instagramnaam is te lang")),
    source: z.enum(leadSources),
    interest: z.enum(offers).nullable(),
    warmth: z.enum(warmths),
    status: z.enum(leadStatuses),
    follow_up: optionalDate,
    channel: z.enum(leadChannels).default("Anders"),
    intro_date: optionalDate.default(null),
    lost_reason: z.string().trim().max(120, "Houd de reden korter dan 120 tekens").default(""),
  })
  .superRefine((lead, ctx) => {
    if (!lead.email && !lead.instagram)
      ctx.addIssue({
        code: "custom",
        message: "Vul een e-mailadres of een Instagramnaam in",
        path: ["email"],
      });
  });
export const leadContactSchema = z.object({
  lead_id: z.string().uuid(),
  contact_date: z.string().refine(isDate, "Kies een datum"),
  channel: z.enum(channels),
  note: z.string().trim().max(300, "Houd de notitie korter dan 300 tekens"),
});
export const downloadSchema = z.object({
  name: z.string().trim().min(1, "Vul een naam in").max(80),
});

/** Open leads that are due: their follow-up date came, or nothing happened for over three days. */
export function needsFollowUp(
  lead: { status: string; follow_up: string | null; last_activity: string },
  today: string,
) {
  if (lead.status !== "Open") return false;
  if (lead.follow_up) return lead.follow_up <= today;
  return (
    diffDays(dutchDate(new Date(lead.last_activity)), today) > FOLLOW_UP_DAYS
  );
}

// ---------- Leadbord: de weergaven van de oude leadlijst ----------
export const leadViews = ["tabel", "status", "hormonen", "darmen", "bloedsuiker"] as const;
export type LeadView = (typeof leadViews)[number];
export const leadViewLabels: Record<LeadView, string> = {
  tabel: "Tabel",
  status: "Lead per status",
  hormonen: "Lead 1:1 hormonen",
  darmen: "Lead 1:1 darmen",
  bloedsuiker: "Lead 1:1 bloedsuiker",
};
const viewInterest: Partial<Record<LeadView, string>> = {
  hormonen: "Hormoontraject",
  darmen: "Darmtraject",
  bloedsuiker: "Bloedsuikertraject",
};
/** Groups of leads for one view: per warmth for "status", per offer for the 1:1 views. */
export function leadGroups<T extends { warmth: string; interest: string | null }>(
  leads: T[],
  view: LeadView,
): { title: string | null; leads: T[] }[] {
  if (view === "status")
    return warmths
      .map((w) => ({ title: w as string | null, leads: leads.filter((l) => l.warmth === w) }))
      .filter((g) => g.leads.length);
  const interest = viewInterest[view];
  return [
    { title: null, leads: interest ? leads.filter((l) => l.interest === interest) : leads },
  ];
}
/** Instagram as a handle and a profile link, whether a name or a full profile address was saved. */
export function instagramProfile(value: string): { handle: string; href: string } | null {
  const raw = value.trim();
  if (!raw) return null;
  const match = /^https?:\/\/(?:www\.)?instagram\.com\/([^/?#]+)/i.exec(raw);
  const handle = (match?.[1] ?? raw).replace(/^@+/, "");
  if (!handle || /^https?:/i.test(handle)) return null;
  return { handle, href: `https://www.instagram.com/${encodeURIComponent(handle)}/` };
}
/** The most recent contact moment of a lead, or null when there is none. */
export function lastContact<T extends { contact_date: string }>(contacts: T[]): T | null {
  return contacts.reduce<T | null>(
    (best, c) => (!best || c.contact_date > best.contact_date ? c : best),
    null,
  );
}
/** The most recent known request date of a lead, or null. */
export function lastRequest(requests: { requested_at: string | null }[]): string | null {
  return requests.reduce<string | null>(
    (best, r) => (r.requested_at && (!best || r.requested_at > best) ? r.requested_at : best),
    null,
  );
}

/** Requests per download and how many of those leads became a client. */
export function downloadStats(
  downloads: { id: string; name: string }[],
  requests: { download_id: string; status: string }[],
) {
  return downloads.map((d) => {
    const own = requests.filter((r) => r.download_id === d.id);
    const converted = own.filter((r) => r.status === "Klant geworden").length;
    return {
      id: d.id,
      name: d.name,
      requests: own.length,
      converted,
      rate: own.length ? Math.round((converted / own.length) * 100) : 0,
    };
  });
}

/** "Gratis: Weekmenu" suggests the download "Weekmenu"; Danique decides. */
export function suggestDownload(kind: string, name: string): string | null {
  if (kind !== "Tag") return null;
  const match = /^gratis:\s*(.+)$/i.exec(name.trim());
  const rest = match?.[1]?.trim();
  if (!rest || /kennismaking/i.test(rest)) return null;
  return (rest.charAt(0).toUpperCase() + rest.slice(1)).slice(0, 80);
}

// ---------- MailBlue (ActiveCampaign API v3) → aanvragen ----------
export type MailBlueData = {
  sources: { kind: string; mb_id: number; download_id: string | null }[];
  contactTags: { contact?: unknown; tag?: unknown; cdate?: unknown }[];
  contactLists: { contact?: unknown; list?: unknown; sdate?: unknown }[];
  contacts: {
    id?: unknown;
    email?: unknown;
    firstName?: unknown;
    lastName?: unknown;
    deleted?: unknown;
  }[];
  instagram: { contact?: unknown; value?: unknown }[];
};
export type LeadRequest = {
  contact_id: number;
  email: string;
  name: string;
  instagram: string;
  download_id: string;
  requested_at: string;
};
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const when = (v: unknown) => {
  const time = Date.parse(text(v));
  return Number.isNaN(time) ? null : new Date(time).toISOString();
};
/** One request per contact and download, at the earliest date it was asked for. */
export function buildRequests(data: MailBlueData): LeadRequest[] {
  const byKey = new Map<string, string>();
  for (const s of data.sources)
    if (s.download_id) byKey.set(`${s.kind}-${s.mb_id}`, s.download_id);
  const people = new Map<number, { email: string; name: string }>();
  for (const c of data.contacts) {
    const email = text(c.email).toLowerCase();
    if (!email || text(c.deleted) === "1") continue;
    people.set(Number(c.id), {
      email,
      name: [text(c.firstName), text(c.lastName)].filter(Boolean).join(" "),
    });
  }
  const insta = new Map<number, string>();
  for (const f of data.instagram) {
    const value = text(f.value).replace(/^@+/, "").slice(0, 60);
    if (value) insta.set(Number(f.contact), value);
  }
  const found = new Map<string, LeadRequest>();
  const add = (kind: string, id: unknown, contact: unknown, date: unknown) => {
    const download = byKey.get(`${kind}-${Number(id)}`);
    const person = people.get(Number(contact));
    const requested = when(date);
    if (!download || !person || !requested) return;
    const key = `${Number(contact)}-${download}`;
    const earlier = found.get(key);
    if (earlier && earlier.requested_at <= requested) return;
    found.set(key, {
      contact_id: Number(contact),
      ...person,
      instagram: insta.get(Number(contact)) ?? "",
      download_id: download,
      requested_at: requested,
    });
  };
  for (const t of data.contactTags) add("Tag", t.tag, t.contact, t.cdate);
  for (const l of data.contactLists) add("Lijst", l.list, l.contact, l.sdate);
  return [...found.values()].sort((a, b) =>
    a.requested_at.localeCompare(b.requested_at),
  );
}
