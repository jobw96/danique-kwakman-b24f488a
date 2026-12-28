import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireHQ } from "./hq-access";
import { dutchToday, isDate } from "./hq";
import { hoursSchema, hourTotals, isMonth, kbSchema, monthWeeks } from "./hq-practice";

export const getHQHours = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(z.object({ month: z.string().optional() }))
  .handler(async ({ context, data }) => {
    const today = dutchToday();
    const month = data.month && isMonth(data.month) ? data.month : today.slice(0, 7);
    const range = monthWeeks(month);
    const { data: rows, error } = await context.supabase
      .from("hq_work_hours")
      .select("day,hours,note")
      .gte("day", range.from)
      .lte("day", range.to)
      .order("day")
      .limit(60);
    if (error) throw new Error("De gewerkte uren konden niet worden geladen.");
    const days = (rows ?? []).map((r) => ({ ...r, hours: Number(r.hours) }));
    return { today, month, days, totals: hourTotals(days, month) };
  });
export const saveHQHours = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => hoursSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_work_hours")
      .upsert({ ...data, updated_at: new Date().toISOString() });
    if (error) throw new Error("De uren konden niet worden opgeslagen.");
    return { ok: true };
  });
export const deleteHQHours = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(z.object({ day: z.string().refine(isDate) }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_work_hours")
      .delete()
      .eq("day", data.day);
    if (error) throw new Error("De uren konden niet worden verwijderd.");
    return { ok: true };
  });

export const listHQKb = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("hq_kb_items")
      .select("id,category,title,body,url,updated_at")
      .order("title")
      .order("id")
      .limit(1000);
    if (error) throw new Error("De kennisbank kon niet worden geladen.");
    return data ?? [];
  });
export const saveHQKb = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid().optional(), item: kbSchema }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const values = {
      category: data.item.category,
      title: data.item.title,
      body: data.item.body,
      url: data.item.url || null,
      updated_at: new Date().toISOString(),
    };
    const { error } = data.id
      ? await context.supabase.from("hq_kb_items").update(values).eq("id", data.id)
      : await context.supabase.from("hq_kb_items").insert(values);
    if (error) throw new Error("Dit kon niet worden opgeslagen.");
    return { ok: true };
  });
export const deleteHQKb = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("hq_kb_items")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error("Dit kon niet worden verwijderd.");
    return { ok: true };
  });
