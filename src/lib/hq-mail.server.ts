import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyOwner } from "@lovable.dev/email-js";
import type { Database } from "@/integrations/supabase/types";
import {
  addDays,
  amsterdamStart,
  attentionItems,
  formatDay,
  formatTime,
  type HQPurchaseRow,
} from "./hq";
import { composeMail, firstName, mailDue } from "./hq-extras";
import { extraAttention } from "./hq-signals.server";
import { readAll } from "./hq-access";

type DB = SupabaseClient<Database>;
/** Full names never leave HQ: every client name in the mail is cut to the first name. */
const short = (text: string, name: string | undefined) =>
  name ? text.replaceAll(name, firstName(name)) : text;

export async function buildMorningMail(db: DB, today: string) {
  const [tasks, overdue, purchases] = await Promise.all([
    readAll<{ title: string; planned_date: string; hq_clients: { name: string } | null }>(
      (from, to) =>
        db
          .from("hq_tasks")
          .select("title,planned_date,hq_clients(name)")
          .lte("planned_date", today)
          .neq("status", "Klaar")
          .order("planned_date")
          .order("id")
          .range(from, to),
      "De taken konden niet worden geladen.",
      300,
    ),
    readAll<{ id: string; title: string; deadline: string | null; client_id: string | null; hq_clients: { name: string } | null }>(
      (from, to) =>
        db
          .from("hq_tasks")
          .select("id,title,deadline,client_id,hq_clients(name)")
          .lt("deadline", today)
          .neq("status", "Klaar")
          .order("deadline")
          .order("id")
          .range(from, to),
      "De taken konden niet worden geladen.",
      300,
    ),
    readAll<HQPurchaseRow>(
      (from, to) =>
        db
          .from("hq_purchases")
          .select(
            "id,client_id,offer,start_date,end_date,next_appointment,payment_status,completed_sessions,total_sessions,hq_clients!inner(name,status)",
          )
          .order("created_at")
          .order("id")
          .range(from, to),
      "De aankopen konden niet worden geladen.",
    ),
  ]);
  const names = new Map(purchases.map((p) => [p.client_id, p.hq_clients.name]));
  const start = amsterdamStart(today);
  const end = amsterdamStart(addDays(today, 1));
  const attention = [
    ...attentionItems(purchases, overdue, today, new Date().toISOString()),
    ...(await extraAttention(db, today)),
  ];
  return composeMail({
    title: formatDay(today),
    tasks: tasks.map((t) => {
      const name = t.hq_clients?.name;
      const line = name ? `${short(t.title, name)} (${firstName(name)})` : t.title;
      return t.planned_date < today ? `${line} · nog open van eerder` : line;
    }),
    appointments: purchases
      .filter((p) => p.next_appointment && p.next_appointment >= start && p.next_appointment < end)
      .sort((a, b) => (a.next_appointment ?? "").localeCompare(b.next_appointment ?? ""))
      .map((p) => `${formatTime(p.next_appointment ?? "")} ${firstName(p.hq_clients.name)} · ${p.offer}`),
    attention: attention.map((a) => {
      const name =
        (a.client_id ? names.get(a.client_id) : undefined) ??
        overdue.find((t) => `deadline-${t.id}` === a.key)?.hq_clients?.name;
      // Without a known client name the detail could hold a full name, so only the label goes out.
      return name || !a.client_id ? `${a.label}: ${short(a.detail, name)}` : a.label;
    }),
  });
}

/** Sends the mail of today to the project's owner. One mail per day, however often this runs. */
export async function sendMorningMail(db: DB, today: string, proof = false) {
  const mail = await buildMorningMail(db, today);
  const result = await notifyOwner(mail, {
    apiKey: process.env["LOVABLE_API_KEY"],
    idempotencyKey: proof ? `ochtendmail-proef-${Date.now()}` : `ochtendmail-${today}`,
  });
  console.log("owner notification", JSON.stringify(result));
  return result.sent;
}

/** The hourly check: follow-up tasks first, then the mail when its day and hour have come. */
export async function runMorning(db: DB) {
  const care = await db.rpc("hq_aftercare_sync");
  if (care.error) throw new Error("De nazorgtaken konden niet worden aangemaakt.");
  const settings = await db
    .from("hq_settings")
    .select("mail_enabled,mail_days,mail_hour,mail_sent_on")
    .single();
  if (settings.error) throw new Error("De instellingen konden niet worden geladen.");
  const { today, due } = mailDue(settings.data, new Date());
  if (!due) return { tasks: care.data ?? 0, mail: "niet aan de beurt" };
  // Claim the day first, so a retry or a second run cannot send a second mail.
  const claimed = await db
    .from("hq_settings")
    .update({ mail_sent_on: today })
    .eq("singleton", true)
    .or(`mail_sent_on.is.null,mail_sent_on.neq.${today}`)
    .select("singleton");
  if (claimed.error) throw new Error("De ochtendmail kon niet worden vastgelegd.");
  if (!claimed.data?.length) return { tasks: care.data ?? 0, mail: "al verstuurd" };
  const sent = await sendMorningMail(db, today);
  return { tasks: care.data ?? 0, mail: sent ? "verstuurd" : "niet verstuurd" };
}
