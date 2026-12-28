import { createServerFn } from "@tanstack/react-start";
import { requireHQ, readAll } from "./hq-access";
import { distinctPersonActivity, linkPersonActivity, orderActivityKind, type PersonActivity } from "./hq-activity";

export const getHQActivity = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const [clients, leads, requests, orders] = await Promise.all([
      readAll<{ id: string; name: string; email: string | null }>((from, to) => db.from("hq_clients").select("id,name,email").order("id").range(from, to), "Klanten konden niet worden geladen.", 6000),
      readAll<{ id: string; name: string; email: string | null; client_id: string | null; bought: string[]; last_bought: string | null }>((from, to) => db.from("hq_leads").select("id,name,email,client_id,bought,last_bought").order("id").range(from, to), "Aanvragen konden niet worden geladen.", 6000),
      readAll<{ id: string; lead_id: string; requested_at: string | null; hq_downloads: { name: string } }>((from, to) => db.from("hq_lead_downloads").select("id,lead_id,requested_at,hq_downloads!inner(name)").order("id").range(from, to), "Aanvragen konden niet worden geladen.", 20000),
      readAll<{ order_id: number; name: string; email: string; client_id: string | null; title: string; paid_at: string | null; ordered_at: string; amount_incl: number }>((from, to) => db.from("hq_pp_orders").select("order_id,name,email,client_id,title,paid_at,ordered_at,amount_incl").eq("mode", "live").eq("status", "Betaald").order("order_id").range(from, to), "Aankopen konden niet worden geladen.", 20000),
    ]);
    const people = new Map(leads.map((lead) => [lead.id, lead]));
    const rows: PersonActivity[] = requests.flatMap((request) => {
      const lead = people.get(request.lead_id);
      return lead ? [{ id: `request-${request.id}`, name: lead.name, email: lead.email, client_id: lead.client_id, lead_id: lead.id, title: request.hq_downloads.name, date: request.requested_at, kind: "Aanvraag" as const, source: "MailBlue / import" as const }] : [];
    });
    rows.push(...orders.map((order): PersonActivity => ({ id: `order-${order.order_id}`, name: order.name, email: order.email, client_id: order.client_id, lead_id: null, title: order.title, date: order.paid_at ?? order.ordered_at, kind: orderActivityKind(order.amount_incl), source: "Plug&Pay" })));
    rows.push(...leads.flatMap((lead) => lead.bought.map((title, i) => ({ id: `import-${lead.id}-${i}`, name: lead.name, email: lead.email, client_id: lead.client_id, lead_id: lead.id, title, date: lead.last_bought, kind: "Aankoop" as const, source: "Import" as const }))));
    return linkPersonActivity(distinctPersonActivity(rows), clients);
  });