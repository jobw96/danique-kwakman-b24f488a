import { z } from "zod";

// Browser-safe rules for the private HQ offer catalog. Public website prices stay separate.
export const offeringSections = [
  "1:1 trajecten",
  "Groepsprogramma",
  "Online verkoop",
  "Gratis weggevers",
] as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Dit veld is maximaal ${max} tekens.`)
    .transform((value) => value || null)
    .nullable()
    .default(null);

export const offeringSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Vul een naam in.")
    .max(160, "De naam is maximaal 160 tekens."),
  section: z.enum(offeringSections),
  kind: z
    .string()
    .trim()
    .min(1, "Vul een type in.")
    .max(80, "Het type is maximaal 80 tekens."),
  price: z
    .string()
    .trim()
    .min(1, "Vul een prijs in.")
    .max(120, "De prijs is maximaal 120 tekens."),
  duration: optionalText(160),
  link: z
    .string()
    .trim()
    .max(500, "De link is maximaal 500 tekens.")
    .refine((value) => {
      if (!value) return true;
      try {
        return new URL(value).protocol === "https:";
      } catch {
        return false;
      }
    }, "Gebruik een volledige https-link.")
    .transform((value) => value || null)
    .nullable()
    .default(null),
});

type OfferingGroupRow = {
  id: string;
  section: string;
  position: number;
  created_at: string;
};

/** Keep the four requested sections in a fixed order and sort each one by its saved position. */
export function groupOfferings<T extends OfferingGroupRow>(rows: T[]) {
  return offeringSections.map((section) => ({
    section,
    items: rows
      .filter((row) => row.section === section)
      .sort(
        (a, b) =>
          a.position - b.position ||
          a.created_at.localeCompare(b.created_at) ||
          a.id.localeCompare(b.id),
      ),
  }));
}
