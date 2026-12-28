export type PersonActivity = {
  id: string;
  name: string;
  email: string | null;
  client_id: string | null;
  lead_id: string | null;
  title: string;
  date: string | null;
  kind: "Aanvraag" | "Aankoop";
  source: "MailBlue / import" | "Plug&Pay" | "Import";
};
type Client = { id: string; name: string; email: string | null };
export const orderActivityKind = (amount: number): PersonActivity["kind"] => Number(amount) === 0 ? "Aanvraag" : "Aankoop";
const normal = (value: string | null) => (value ?? "").trim().toLocaleLowerCase("nl");
/** Thirty Dutch calendar days including today; unknown and future dates are not new. */
export function isNewActivity(date: string | null, today: string) {
  if (!date) return false;
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(date.length === 10 ? `${date}T12:00:00Z` : date));
  const age = (Date.parse(today) - Date.parse(day)) / 86400000;
  return age >= 0 && age < 30;
}
/** The short "Nieuw" list on the HQ start page: at most five requests or purchases of the last thirty days, newest first. */
export function homeNews(rows: PersonActivity[], today: string) {
  return rows
    .filter((row) => isNewActivity(row.date, today))
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.id.localeCompare(b.id))
    .slice(0, 5);
}
export function activityOfKind(rows: PersonActivity[], kind: PersonActivity["kind"]) {
  return rows.filter((row) => row.kind === kind).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.id.localeCompare(b.id));
}
/** Only unambiguous matches link activity; conflicting emails never fall back to names. */
export function linkPersonActivity(rows: PersonActivity[], clients: Client[]) {
  const emails = new Map<string, Client[]>();
  const names = new Map<string, Client[]>();
  for (const client of clients) {
    const email = normal(client.email);
    const name = normal(client.name);
    if (email) emails.set(email, [...(emails.get(email) ?? []), client]);
    if (name) names.set(name, [...(names.get(name) ?? []), client]);
  }
  return rows.map((row) => {
    if (row.client_id) return row;
    const emailMatches = normal(row.email) ? emails.get(normal(row.email)) : undefined;
    const matches = emailMatches?.length ? emailMatches : names.get(normal(row.name))?.filter((client) => !normal(row.email) || !normal(client.email));
    return { ...row, client_id: matches?.length === 1 ? matches[0]?.id ?? null : null };
  }).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.id.localeCompare(b.id));
}
/** CSV purchase labels are a fallback, not a second copy of a synced purchase. */
export function distinctPersonActivity(rows: PersonActivity[]) {
  const paid = new Set(rows.filter((row) => row.source === "Plug&Pay").map((row) => `${normal(row.email) || normal(row.name)}:${normal(row.title)}`));
  return rows.filter((row) => row.source !== "Import" || !paid.has(`${normal(row.email) || normal(row.name)}:${normal(row.title)}`));
}