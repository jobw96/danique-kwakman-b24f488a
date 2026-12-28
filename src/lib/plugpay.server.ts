import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { guessOffer, mapOrder, mapSubscription } from "./hq-finance";

// Plug&Pay API v2. Read-only on purpose: HQ never changes anything in Plug&Pay
// and never contacts a customer, so this file only ever sends GET requests.
type DB = SupabaseClient<Database>;
const BASE = "https://api.plugandpay.com/v2";
const ORDER_INCLUDE = "items,payment,billing,subscriptions";
const SUBSCRIPTION_INCLUDE = "billing,pricing,product";
type Page = { data?: unknown; meta?: { last_page?: number } | null };

async function ppGet(path: string): Promise<Page | null> {
  const token = process.env["PLUGPAY_API_TOKEN"];
  if (!token) throw new Error("De Plug&Pay-sleutel ontbreekt.");
  const response = await fetch(`${BASE}${path}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (response.status === 404) return null;
  if (response.status === 401 || response.status === 403)
    throw new Error("Plug&Pay weigert de sleutel. Controleer je API-token.");
  if (!response.ok)
    throw new Error(`Plug&Pay is nu niet bereikbaar (${response.status}).`);
  return (await response.json()) as Page;
}
async function ppList(path: string): Promise<unknown[]> {
  const rows: unknown[] = [];
  for (let page = 1; page <= 60; page++) {
    const result = await ppGet(
      `${path}${path.includes("?") ? "&" : "?"}limit=100&page=${page}`,
    );
    const batch = Array.isArray(result?.data) ? result.data : [];
    rows.push(...batch);
    if (!batch.length || page >= (result?.meta?.last_page ?? 1)) break;
  }
  return rows;
}
function chunks<T>(rows: T[], size = 200) {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}
const present = <T>(v: T | null): v is T => v !== null;

async function saveOrders(db: DB, raw: unknown[]) {
  const rows = raw.map(mapOrder).filter(present);
  // client_id and purchase_id are left out, so an earlier link survives.
  for (const part of chunks(rows)) {
    const { error } = await db
      .from("hq_pp_orders")
      .upsert(part, { onConflict: "order_id" });
    if (error) throw new Error("De bestellingen konden niet worden bewaard.");
  }
  return rows;
}
async function saveSubscriptions(db: DB, raw: unknown[]) {
  const rows = raw.map(mapSubscription).filter(present);
  for (const part of chunks(rows)) {
    const { error } = await db
      .from("hq_pp_subscriptions")
      .upsert(part, { onConflict: "subscription_id" });
    if (error) throw new Error("De termijnen konden niet worden bewaard.");
  }
  return rows;
}
async function saveProducts(db: DB) {
  const raw = (await ppList("/products")) as {
    id?: unknown;
    title?: unknown;
    type?: unknown;
  }[];
  const rows = raw.flatMap((p) =>
    typeof p.id === "number"
      ? [
          {
            product_id: p.id,
            title: String(p.title ?? "").trim().slice(0, 200),
            pp_type: String(p.type ?? ""),
          },
        ]
      : [],
  );
  const known = await db.from("hq_pp_products").select("product_id");
  if (known.error) throw new Error("De producten konden niet worden geladen.");
  const seen = new Set((known.data ?? []).map((p) => p.product_id));
  // Title and type follow Plug&Pay; what Danique set per product is never overwritten.
  for (const part of chunks(rows)) {
    const { error } = await db
      .from("hq_pp_products")
      .upsert(part, { onConflict: "product_id" });
    if (error) throw new Error("De producten konden niet worden bewaard.");
  }
  const fresh = rows.filter((p) => !seen.has(p.product_id));
  if (fresh.length) {
    const terms = await db
      .from("hq_pp_subscriptions")
      .select("product_id,terms_total")
      .in(
        "product_id",
        fresh.map((p) => p.product_id),
      );
    for (const p of fresh) {
      const offer = guessOffer(p.title);
      const most = Math.max(
        1,
        ...(terms.data ?? [])
          .filter((t) => t.product_id === p.product_id)
          .map((t) => t.terms_total ?? 1),
      );
      if (!offer && most === 1) continue;
      const { error } = await db
        .from("hq_pp_products")
        .update({ offer, terms: Math.min(most, 60) })
        .eq("product_id", p.product_id)
        .eq("confirmed", false);
      if (error) throw new Error("De producten konden niet worden bewaard.");
    }
  }
  return rows.length;
}
async function link(db: DB) {
  const { data, error } = await db.rpc("hq_pp_link");
  if (error) throw new Error("De aankopen konden niet worden gekoppeld.");
  return data as { clients: number; purchases: number };
}

/** Fetches every order, running term and product, then links paid purchases. */
export async function syncPlugPay(db: DB) {
  const subscriptions = await saveSubscriptions(
    db,
    await ppList(`/subscriptions?include=${SUBSCRIPTION_INCLUDE}`),
  );
  const products = await saveProducts(db);
  const orders = await saveOrders(
    db,
    await ppList(`/orders?include=${ORDER_INCLUDE}`),
  );
  const linked = await link(db);
  const { error } = await db
    .from("hq_pp_state")
    .update({
      synced_at: new Date().toISOString(),
      orders: orders.length,
      subscriptions: subscriptions.length,
      products,
    })
    .eq("singleton", true);
  if (error) throw new Error("De status kon niet worden bewaard.");
  return {
    orders: orders.length,
    subscriptions: subscriptions.length,
    products,
    ...linked,
  };
}
async function syncSubscription(db: DB, id: number) {
  const result = await ppGet(
    `/subscriptions/${id}?include=${SUBSCRIPTION_INCLUDE}`,
  );
  if (result?.data) await saveSubscriptions(db, [result.data]);
}
/** One webhook event: fetch the current details, save them and link. */
export async function syncPlugPayEvent(db: DB, type: string, id: number) {
  const kind = type.toLowerCase();
  if (kind.startsWith("order")) {
    const result = await ppGet(`/orders/${id}?include=${ORDER_INCLUDE}`);
    if (result?.data) {
      const [order] = await saveOrders(db, [result.data]);
      if (order?.subscription_id)
        await syncSubscription(db, order.subscription_id);
      if (order) {
        const known = await db
          .from("hq_pp_products")
          .select("product_id")
          .in("product_id", order.product_ids);
        if ((known.data?.length ?? 0) < new Set(order.product_ids).size)
          await saveProducts(db);
      }
    }
    await link(db);
    return;
  }
  if (/subscription|installment|contract/.test(kind)) {
    await syncSubscription(db, id);
    // A started or ended term also changes its orders.
    const orders = await ppList(
      `/orders?contract_id=${id}&include=${ORDER_INCLUDE}`,
    );
    await saveOrders(db, orders);
    await link(db);
    return;
  }
  await syncPlugPay(db);
}
