import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  clientSchema,
  purchaseSchema,
  importRowSchema,
  offers,
  statuses,
} from "./hq";

const requireHQ = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ context, next }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { data, error } = await context.supabase.rpc("hq_has_access");
    if (error || !data)
      throw new Error(
        "Geen toegang tot Danique HQ. Controleer je account en tweestapsverificatie.",
      );
    return next();
  });
export const getHQSummary = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const results = await Promise.all(
      statuses.map((status) =>
        context.supabase
          .from("hq_clients")
          .select("id", { count: "exact", head: true })
          .eq("status", status),
      ),
    );
    if (results.some((r) => r.error))
      throw new Error("Het overzicht kon niet worden geladen.");
    return statuses.map((status, i) => ({
      status,
      count: results[i]?.count ?? 0,
    }));
  });
export const listHQClients = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({
      q: z.string().max(120).default(""),
      status: z.enum(statuses).optional(),
      offer: z.enum(offers).optional(),
      page: z.number().int().min(1).max(100000).default(1),
    }),
  )
  .handler(async ({ context, data }) => {
    const columns = data.offer
      ? "id,name,email,phone,status,created_at,hq_purchases!inner(id,offer)"
      : "id,name,email,phone,status,created_at,hq_purchases(id,offer)";
    let query = context.supabase
      .from("hq_clients")
      .select(columns, { count: "exact" })
      .order("name")
      .order("id");
    if (data.status) query = query.eq("status", data.status);
    if (data.offer) query = query.eq("hq_purchases.offer", data.offer);
    if (data.q.trim())
      query = query.ilike("name", `%${data.q.replace(/[%_\\]/g, "")}%`);
    // Fill the requested page even when the Data API caps a response below 25 rows.
    const clients: {
      id: string;
      name: string;
      email: string;
      phone: string;
      status: string;
      created_at: string;
      hq_purchases: { id: string; offer: string }[];
    }[] = [];
    let count = 0;
    while (clients.length < 25) {
      const response = await query.range(
        (data.page - 1) * 25 + clients.length,
        data.page * 25 - 1,
      );
      if (response.error)
        throw new Error("De klanten konden niet worden geladen.");
      const rows = response.data as unknown as typeof clients;
      count = response.count ?? 0;
      clients.push(...rows);
      if (!rows.length || (data.page - 1) * 25 + clients.length >= count) break;
    }
    return { clients, count };
  });
export const getHQClient = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ context, data }) => {
    if (!z.string().uuid().safeParse(data.id).success) return null;
    const [client, purchases, history] = await Promise.all([
      context.supabase
        .from("hq_clients")
        .select("*")
        .eq("id", data.id)
        .maybeSingle(),
      context.supabase
        .from("hq_purchases")
        .select("*")
        .eq("client_id", data.id)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(100),
      context.supabase
        .from("hq_history")
        .select("id,action,created_at")
        .eq("client_id", data.id)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(50),
    ]);
    if (client.error || purchases.error || history.error)
      throw new Error("De klantkaart kon niet worden geladen.");
    let purchaseBatch = purchases.data ?? [];
    while (purchaseBatch.length && (purchases.data?.length ?? 0) < 100) {
      const next = await context.supabase
        .from("hq_purchases")
        .select("*")
        .eq("client_id", data.id)
        .order("created_at", { ascending: false })
        .order("id")
        .range(purchases.data?.length ?? 0, 99);
      if (next.error)
        throw new Error("De aankopen konden niet worden geladen.");
      purchaseBatch = next.data ?? [];
      purchases.data?.push(...purchaseBatch);
    }
    let historyBatch = history.data ?? [];
    while (historyBatch.length && (history.data?.length ?? 0) < 50) {
      const next = await context.supabase
        .from("hq_history")
        .select("id,action,created_at")
        .eq("client_id", data.id)
        .order("created_at", { ascending: false })
        .order("id")
        .range(history.data?.length ?? 0, 49);
      if (next.error) throw new Error("De historie kon niet worden geladen.");
      historyBatch = next.data ?? [];
      history.data?.push(...historyBatch);
    }
    return client.data
      ? {
          client: client.data,
          purchases: purchases.data ?? [],
          history: history.data ?? [],
        }
      : null;
  });
export const saveHQClient = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({ id: z.string().uuid().optional(), client: clientSchema }),
  )
  .handler(async ({ context, data }) => {
    const query = data.id
      ? context.supabase
          .from("hq_clients")
          .update(data.client)
          .eq("id", data.id)
      : context.supabase.from("hq_clients").insert(data.client);
    const { data: row, error } = await query.select("id").single();
    if (error)
      throw new Error(
        error.code === "23505"
          ? "Er bestaat al een klant met dit e-mailadres."
          : "De klant kon niet worden opgeslagen.",
      );
    return row;
  });
export const saveHQPurchase = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({ id: z.string().uuid().optional(), purchase: purchaseSchema }),
  )
  .handler(async ({ context, data }) => {
    const query = data.id
      ? context.supabase
          .from("hq_purchases")
          .update(data.purchase)
          .eq("id", data.id)
          .eq("client_id", data.purchase.client_id)
      : context.supabase.from("hq_purchases").insert(data.purchase);
    const { data: row, error } = await query.select("id").single();
    if (error)
      throw new Error(
        "De aankoop kon niet worden opgeslagen. Controleer de datums en afspraken.",
      );
    return row;
  });
export const importHQClients = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(z.object({ rows: z.array(importRowSchema).min(1).max(200) }))
  .handler(async ({ context, data }) => {
    const result = await context.supabase.rpc("hq_import_clients", {
      rows: data.rows,
    });
    if (result.error)
      throw new Error(
        "De import is niet opgeslagen. Controleer alle rijen en probeer opnieuw.",
      );
    return result.data as { clients: number; purchases: number };
  });
