import { z } from "zod";
import { dutchDate, isDate } from "./hq";
import { quarterRange } from "./hq-extras";

// Browser-safe rules for Projecten and the Jaaroverzicht.
export const projectCategories = ["Lancering", "Actie", "Klus"] as const;
export const projectStatuses = ["Nog niet gestart", "Bezig", "Klaar"] as const;
const optionalDate = z
  .string()
  .refine((v) => v === "" || isDate(v), "Gebruik een geldige datum")
  .transform((v) => v || null)
  .nullable();
export const projectSchema = z.object({
  title: z.string().trim().min(1, "Vul een titel in.").max(120, "De titel is maximaal 120 tekens."),
  category: z.enum(projectCategories),
  status: z.enum(projectStatuses),
  description: z.string().trim().max(300, "De omschrijving is maximaal 300 tekens.").default(""),
  key_date: optionalDate.default(null),
});
export const stepSchema = z.object({
  project_id: z.string().uuid(),
  title: z.string().trim().min(1, "Vul een stap in.").max(160, "De stap is maximaal 160 tekens."),
  due_date: optionalDate.default(null),
});
export const yearDateSchema = z.object({
  day: z.string().refine(isDate, "Kies een datum."),
  title: z.string().trim().min(1, "Vul een titel in.").max(120, "De titel is maximaal 120 tekens."),
});
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const PHOTO_MAX = 5 * 1024 * 1024;
/** A photo lives in the folder of its own project, so one project cannot point at another's file. */
export const photoPathOk = (projectId: string, path: string) =>
  new RegExp(`^${projectId}/[0-9a-f-]{36}\\.(jpg|png|webp)$`).test(path);

export type Step = { id: string; title: string; position: number; done: boolean; due_date: string | null };
/** "x van y stappen", the share for the bar and the first step still open. */
export function projectProgress(steps: Step[]) {
  const sorted = [...steps].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
  const done = sorted.filter((s) => s.done).length;
  return {
    done,
    total: sorted.length,
    share: sorted.length ? Math.round((done / sorted.length) * 100) : 0,
    next: sorted.find((s) => !s.done) ?? null,
  };
}
/** The task that mirrors a dated step carries the project name, cut to the task limit. */
export const stepTaskTitle = (project: string, step: string) =>
  `${project}: ${step}`.slice(0, 200);

export type YearInput = {
  year: number;
  today: string;
  purchases: { offer: string; start_date: string | null; end_date: string | null; hq_clients: { name: string; status: string } }[];
  orders: { status: string; paid_at: string | null; amount_incl: number }[];
  subscriptions: { amount_incl: number; upcoming: string[] }[];
  projects: { id: string; title: string; category: string; key_date: string | null }[];
  dates: { id: string; day: string; title: string }[];
};
const round2 = (value: number) => Math.round(value * 100) / 100;
/** Twelve month cards: trajects that start and end, income, launches and key dates. */
export function yearCards(input: YearInput) {
  const cards = Array.from({ length: 12 }, (_, i) => ({
    month: `${input.year}-${String(i + 1).padStart(2, "0")}`,
    starts: [] as string[],
    ends: [] as string[],
    received: 0,
    expected: 0,
    launches: [] as { id: string; day: string; title: string; category: string }[],
    dates: [] as { id: string | null; day: string; title: string }[],
  }));
  const card = (day: string | null) =>
    day && day.startsWith(`${input.year}-`) ? cards[Number(day.slice(5, 7)) - 1] : undefined;
  for (const p of input.purchases) {
    if (p.offer === "Losse 1:1 call" || p.hq_clients.status === "Gearchiveerd") continue;
    card(p.start_date)?.starts.push(`${p.hq_clients.name} · ${p.offer}`);
    card(p.end_date)?.ends.push(`${p.hq_clients.name} · ${p.offer}`);
  }
  for (const o of input.orders) {
    if (o.status !== "Betaald" || !o.paid_at) continue;
    const c = card(dutchDate(new Date(o.paid_at)));
    if (c) c.received = round2(c.received + o.amount_incl);
  }
  for (const s of input.subscriptions)
    for (const day of s.upcoming) {
      if (day < input.today) continue;
      const c = card(day);
      if (c) c.expected = round2(c.expected + s.amount_incl);
    }
  for (const p of input.projects)
    if (p.key_date)
      card(p.key_date)?.launches.push({ id: p.id, day: p.key_date, title: p.title, category: p.category });
  for (const d of input.dates) card(d.day)?.dates.push(d);
  // The VAT return of each quarter is due in this year when its deadline falls in it.
  for (const quarter of [`${input.year - 1}-Q4`, `${input.year}-Q1`, `${input.year}-Q2`, `${input.year}-Q3`]) {
    const range = quarterRange(quarter);
    card(range.deadline)?.dates.push({
      id: null,
      day: range.deadline,
      title: `Btw-aangifte ${range.label.toLowerCase()}`,
    });
  }
  for (const c of cards) {
    c.launches.sort((a, b) => a.day.localeCompare(b.day));
    c.dates.sort((a, b) => a.day.localeCompare(b.day));
  }
  return cards;
}
