import { z } from "zod";
import { addDays, amsterdamStart } from "./hq";

// Browser-safe Instagram math: no secrets and no network calls in this file.
export const goalSchema = z.object({
  goal: z
    .number({ message: "Vul een heel getal in." })
    .int("Vul een heel getal in.")
    .min(1, "Het doel is minimaal 1 volger.")
    .max(10000000, "Dit doel is te hoog."),
});
export type TokenKind = "Instagram" | "Meta";
/** Tokens from Instagram Login start with IG; Meta business tokens do not. */
export function tokenKind(token: string): TokenKind {
  return token.startsWith("IG") ? "Instagram" : "Meta";
}
/** Unix seconds from the Dutch Monday 00:00 up to the end of that week, or now. */
export function weekRange(weekStart: string, now: number) {
  const since = Math.floor(Date.parse(amsterdamStart(weekStart)) / 1000);
  const end = Math.floor(Date.parse(amsterdamStart(addDays(weekStart, 7))) / 1000) - 1;
  return { since, until: Math.max(since, Math.min(end, Math.floor(now / 1000))) };
}
/** Reads `{ data: [{ name, total_value: { value } }] }` or the older `values` shape. */
export function insightTotals(json: unknown): Record<string, number> {
  const rows = (json as { data?: unknown } | null)?.data;
  const totals: Record<string, number> = {};
  if (!Array.isArray(rows)) return totals;
  for (const row of rows as Record<string, unknown>[]) {
    const name = typeof row["name"] === "string" ? row["name"] : "";
    const total = (row["total_value"] as { value?: unknown } | undefined)?.value;
    const first = (row["values"] as { value?: unknown }[] | undefined)?.[0]?.value;
    const value = Number(total ?? first);
    if (name && Number.isFinite(value)) totals[name] = value;
  }
  return totals;
}
/** Followers at the end of a week and the change since the last count before it. */
export function weekGrowth(
  days: { day: string; followers: number }[],
  weekStart: string,
) {
  const sorted = [...days].sort((a, b) => a.day.localeCompare(b.day));
  const end = addDays(weekStart, 7);
  const inWeek = sorted.filter((d) => d.day >= weekStart && d.day < end);
  const last = inWeek.at(-1);
  if (!last) return { followers: null, growth: null };
  const before = sorted.filter((d) => d.day < weekStart).at(-1) ?? inWeek[0];
  return {
    followers: last.followers,
    growth: before ? last.followers - before.followers : null,
  };
}
export function goalProgress(followers: number | null, goal: number) {
  const now = followers ?? 0;
  return {
    share: goal > 0 ? Math.min(100, Math.max(0, Math.round((now / goal) * 100))) : 0,
    left: Math.max(0, goal - now),
  };
}
const DAY = 86400000;
/** An Instagram Login token is renewed weekly, and never within 24 hours of the last time. */
export function shouldRefresh(
  kind: TokenKind,
  refreshedAt: string,
  expiresAt: string | null,
  now: number,
) {
  if (kind !== "Instagram") return false;
  const age = now - Date.parse(refreshedAt);
  if (age < DAY) return false;
  return !expiresAt || age >= 7 * DAY || Date.parse(expiresAt) - now < 30 * DAY;
}
/** What Danique must know about the link, or null when all is well. */
export function linkWarning(
  state: { problem: string; token_expires_at: string | null },
  now: number,
) {
  if (state.problem === "Koppeling")
    return "De Instagram-koppeling werkt niet meer. Maak bij Meta een nieuwe toegangscode aan en vervang hem.";
  if (state.token_expires_at) {
    const days = Math.ceil((Date.parse(state.token_expires_at) - now) / DAY);
    if (days <= 0)
      return "De Instagram-koppeling is verlopen. Maak bij Meta een nieuwe toegangscode aan en vervang hem.";
    if (days <= 14)
      return `De Instagram-koppeling verloopt over ${days} ${days === 1 ? "dag" : "dagen"} en kon niet automatisch worden vernieuwd.`;
  }
  if (state.problem === "Anders")
    return "Instagram kon de laatste keer niet worden opgehaald. Probeer het later opnieuw.";
  return null;
}
export function shortCaption(text: unknown) {
  const line = String(text ?? "").split("\n")[0]?.trim() ?? "";
  return line.length > 140 ? `${line.slice(0, 139)}…` : line;
}
export const signed = (value: number) => (value > 0 ? `+${value}` : String(value));
