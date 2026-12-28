import { z } from "zod";
import { estimates, formatDate, isDate, type Attention } from "./hq";

// ---------- Vaste checklist "1:1 hormoontraject" ----------
// Alleen of een stap gedaan is en wanneer; nooit inhoud of gezondheidsgegevens.
export const trajectOffers = ["Hormoontraject", "Mommy (to be)", "Darmtraject"] as const;
export type TrajectOffer = (typeof trajectOffers)[number];
export const trajectNames: Record<TrajectOffer, string> = {
  Hormoontraject: "1:1 hormoontraject",
  "Mommy (to be)": "1:1 Mommy (to be) traject",
  Darmtraject: "1:1 darmtraject",
};
/** Length of each trajectory in months; the database sets the end date from it (hq_traject_months). */
export const trajectMonths: Record<TrajectOffer, number> = {
  Hormoontraject: 3,
  "Mommy (to be)": 5,
  Darmtraject: 6,
};
/** The checklist name of an offer; other offers have no fixed checklist. */
export const trajectName = (offer: string) =>
  trajectNames[offer as TrajectOffer] ?? offer;
export const ONGOING =
  "Doorlopend, niet om af te vinken: wekelijkse reflectie op vrijdag (automatisch) en vragen beantwoorden via WhatsApp.";
export const stepKinds = ["Ik", "Klant", "Afspraak", "Automatisch"] as const;
export const stepPhases = ["Onboarding", "Tijdens het traject", "Afronden en nazorg"] as const;
export const stepAnchors = ["Geen", "Instappen", "Intake", "Start", "Einde"] as const;
export const stepAnchorLabels: Record<(typeof stepAnchors)[number], string> = {
  Geen: "Zelf inplannen",
  Instappen: "Dag van instappen",
  Intake: "Dag van de intake",
  Start: "Startdatum",
  Einde: "Einddatum",
};
export const NO_ESTIMATE = "Geen tijd";

export const templateStepSchema = z.object({
  offer: z.enum(trajectOffers),
  optional: z.boolean(),
  phase: z.enum(stepPhases),
  title: z.string().trim().min(1, "Vul een stap in").max(160),
  kind: z.enum(stepKinds),
  estimate: z.enum(estimates).nullable(),
  anchor: z.enum(stepAnchors),
  offset_days: z.number().int().min(-365).max(365),
});
export const stepDate = z
  .string()
  .refine((v) => v === "" || isDate(v), "Gebruik een geldige datum")
  .transform((v) => v || null)
  .nullable();

export type TrajectStep = {
  id: string;
  purchase_id: string;
  position: number;
  phase: string;
  title: string;
  kind: string;
  estimate: string | null;
  due_date: string | null;
  done: boolean;
  done_at: string | null;
  optional: boolean;
};
type Core = Pick<TrajectStep, "position" | "title" | "kind" | "due_date" | "done" | "optional">;

/** When a template step is planned, in words. */
export function whenLabel(anchor: string, offset: number) {
  const base = stepAnchorLabels[anchor as keyof typeof stepAnchorLabels] ?? anchor;
  if (anchor === "Geen" || !offset) return base;
  const amount = Math.abs(offset);
  return `${amount} ${amount === 1 ? "dag" : "dagen"} ${offset < 0 ? "voor" : "na"}: ${base.toLowerCase()}`;
}

/**
 * Progress such as "7 van 19" and the first step that is not done yet.
 * An optional step never holds things up: it counts only once it is ticked and is never the next step.
 */
export function trajectProgress<T extends Core>(steps: T[]) {
  const sorted = [...steps].sort((a, b) => a.position - b.position);
  return {
    done: sorted.filter((s) => s.done).length,
    total: sorted.filter((s) => s.done || !s.optional).length,
    next: sorted.find((s) => !s.done && !s.optional) ?? null,
  };
}

/** An own step or appointment without a date still has to be planned by Danique. */
export const needsPlanning = (s: Pick<Core, "kind" | "due_date" | "done">) =>
  !s.done && !s.due_date && (s.kind === "Ik" || s.kind === "Afspraak");

/** Only Danique's own steps can be late. */
export const isLate = (s: Pick<Core, "kind" | "due_date" | "done">, today: string) =>
  !s.done && s.kind === "Ik" && !!s.due_date && s.due_date < today;

export function stepsByPhase<T extends { phase: string; position: number }>(steps: T[]) {
  const sorted = [...steps].sort((a, b) => a.position - b.position);
  return stepPhases
    .map((phase) => ({ phase, steps: sorted.filter((s) => s.phase === phase) }))
    .filter((g) => g.steps.length);
}

/** Signals for Aandacht: own steps that are late, and a next step that has no date yet. */
export function trajectAttention(
  rows: (Core & { id: string; purchase_id: string; client_id: string; client: string })[],
  today: string,
): Attention[] {
  const items: Attention[] = [];
  const perPurchase = new Map<string, typeof rows>();
  for (const row of rows)
    perPurchase.set(row.purchase_id, [...(perPurchase.get(row.purchase_id) ?? []), row]);
  for (const steps of perPurchase.values()) {
    for (const s of steps)
      if (isLate(s, today))
        items.push({
          key: `stap-laat-${s.id}`,
          label: "Checkliststap te laat",
          detail: `${s.client} · ${s.title} · gepland op ${formatDate(s.due_date)}`,
          client_id: s.client_id,
        });
    const next = trajectProgress(steps).next;
    if (next && needsPlanning(next))
      items.push({
        key: `stap-plannen-${next.id}`,
        label: "Stap nog inplannen",
        detail: `${next.client} · ${next.title}`,
        client_id: next.client_id,
      });
  }
  return items;
}
