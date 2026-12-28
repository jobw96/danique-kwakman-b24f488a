import { z } from "zod";
import { addDays, addMonths, isDate, isoWeek, mondayOf } from "./hq";

// Browser-safe rules for Werkdagen (worked hours) and the Kennisbank.
export const hoursSchema = z.object({
  day: z.string().refine(isDate, "Kies een datum."),
  hours: z
    .number()
    .gt(0, "Vul meer dan 0 uur in.")
    .max(24, "Een dag heeft maximaal 24 uur.")
    .refine((h) => Number.isInteger(h * 4), "Vul de uren in per kwartier, zoals 7,25 of 7:15."),
  note: z.string().trim().max(120, "De notitie is maximaal 120 tekens.").default(""),
});
/** Reads 7, 7,5, 7.25 or 7:30 as hours; null when it is not a time. */
export function parseHours(text: string): number | null {
  const value = text.trim().toLowerCase().replace(/\s*(uur|u)$/, "");
  const clock = /^(\d{1,2}):([0-5]\d)$/.exec(value);
  if (clock) return Number(clock[1]) + Number(clock[2]) / 60;
  if (!/^\d{1,2}([.,]\d{1,2})?$/.test(value)) return null;
  return Number(value.replace(",", "."));
}
export const hoursText = (hours: number) =>
  `${hours.toLocaleString("nl-NL", { maximumFractionDigits: 2 })} uur`;
export const isMonth = (value: string) =>
  /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
/** The Monday-to-Sunday weeks that touch a month, with the days to load. */
export function monthWeeks(month: string) {
  const first = `${month}-01`;
  const last = addDays(addMonths(first, 1), -1);
  const weeks: string[] = [];
  for (let week = mondayOf(first); week <= last; week = addDays(week, 7)) weeks.push(week);
  return { first, last, from: mondayOf(first), to: addDays(mondayOf(last), 6), weeks };
}
/** Week totals count the whole week; the month total only days inside the month. */
export function hourTotals(rows: { day: string; hours: number }[], month: string) {
  const { first, last, weeks } = monthWeeks(month);
  const sum = (list: { hours: number }[]) => list.reduce((t, r) => t + r.hours, 0);
  return {
    month: sum(rows.filter((r) => r.day >= first && r.day <= last)),
    days: rows.filter((r) => r.day >= first && r.day <= last).length,
    weeks: weeks.map((start) => ({
      start,
      week: isoWeek(start).week,
      total: sum(rows.filter((r) => r.day >= start && r.day <= addDays(start, 6))),
    })),
  };
}

export const kbCategories = [
  "Standaardtekst",
  "Veelgestelde vraag",
  "Aanbod en prijzen",
  "Snelle link",
] as const;
export type KbCategory = (typeof kbCategories)[number];
export const kbSchema = z
  .object({
    category: z.enum(kbCategories),
    title: z.string().trim().min(1, "Vul een titel in.").max(120, "De titel is maximaal 120 tekens."),
    body: z.string().trim().max(4000, "De tekst is maximaal 4000 tekens.").default(""),
    url: z
      .string()
      .trim()
      .max(500, "De link is te lang.")
      .refine((u) => u === "" || /^https:\/\/[^\s]+\.[^\s]+$/.test(u), "Een link begint met https://")
      .default(""),
  })
  .refine((v) => v.category !== "Snelle link" || v.url !== "", {
    message: "Vul bij een snelle link het adres in.",
  })
  .refine((v) => v.category === "Snelle link" || v.body !== "", {
    message: "Vul de tekst in.",
  });
