import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { formatDate, type Attention } from "./hq";
import { testState, vatReminder, type TestDates } from "./hq-extras";
import { trajectAttention } from "./hq-traject";

type DB = SupabaseClient<Database>;

/** Phase 6 signals for Vandaag and the morning mail. Archived clients raise none. */
export async function extraAttention(db: DB, today: string): Promise<Attention[]> {
  const [tests, finished, filed, steps] = await Promise.all([
    db
      .from("hq_tests")
      .select(
        "id,client_id,kind,requested_on,kit_sent_on,returned_on,result_in_on,discussed_on,invoice_received_on,invoice_paid_on,hq_clients!inner(name,status)",
      )
      .or("discussed_on.is.null,and(kind.eq.Bloedonderzoek,invoice_paid_on.is.null)")
      .neq("hq_clients.status", "Gearchiveerd")
      .order("requested_on")
      .limit(500),
    db
      .from("hq_purchases")
      .select("client_id,offer,end_date,hq_clients!inner(name,status,review_asked_on)")
      .neq("offer", "Losse 1:1 call")
      .lt("end_date", today)
      .is("hq_clients.review_asked_on", null)
      .neq("hq_clients.status", "Gearchiveerd")
      .order("end_date", { ascending: false })
      .limit(500),
    db.from("hq_vat_returns").select("quarter").limit(200),
    db
      .from("hq_traject_steps")
      .select(
        "id,purchase_id,position,title,kind,due_date,done,optional,hq_purchases!inner(client_id,hq_clients!inner(name,status))",
      )
      .eq("done", false)
      .order("purchase_id")
      .order("position")
      .limit(2000),
  ]);
  if (tests.error || finished.error || filed.error || steps.error)
    throw new Error("De signalen konden niet worden geladen.");
  const items: Attention[] = [];
  const vat = vatReminder((filed.data ?? []).map((f) => f.quarter), today);
  if (vat)
    items.push({
      key: `btw-${vat.quarter}`,
      label: vat.late ? "Btw-aangifte te laat" : "Btw-aangifte doen",
      detail: `${vat.label} · uiterlijk ${formatDate(vat.deadline)}`,
      client_id: null,
      href: "/admin/financien?tab=btw",
    });
  for (const t of tests.data ?? []) {
    const state = testState(t as unknown as TestDates, today);
    if (state.stalled)
      items.push({
        key: `onderzoek-${t.id}`,
        label: "Onderzoek staat stil",
        detail: `${t.hq_clients.name} · ${t.kind} · ${state.step} sinds ${formatDate(state.since)}`,
        client_id: t.client_id,
      });
  }
  const seen = new Set<string>();
  for (const p of finished.data ?? []) {
    if (seen.has(p.client_id)) continue;
    seen.add(p.client_id);
    items.push({
      key: `review-${p.client_id}`,
      label: "Review nog niet gevraagd",
      detail: `${p.hq_clients.name} · ${p.offer} afgerond op ${formatDate(p.end_date)}`,
      client_id: p.client_id,
    });
  }
  items.push(
    ...trajectAttention(
      (steps.data ?? [])
        .filter((s) => s.hq_purchases.hq_clients.status !== "Gearchiveerd")
        .map(({ hq_purchases, ...s }) => ({
          ...s,
          client_id: hq_purchases.client_id,
          client: hq_purchases.hq_clients.name,
        })),
      today,
    ),
  );
  return items;
}
