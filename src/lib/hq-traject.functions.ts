import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireHQ, readAll } from "./hq-access";
import { stepDate, templateStepSchema, trajectProgress, type TrajectStep } from "./hq-traject";

const id = z.object({ id: z.string().uuid() });
const templateColumns = "id,offer,position,phase,title,kind,estimate,anchor,offset_days,optional";
const stepColumns = "id,purchase_id,position,phase,title,kind,estimate,due_date,done,done_at,optional";

export const listHQTrajectTemplate = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("hq_traject_template")
      .select(templateColumns)
      .order("offer")
      .order("position")
      .order("id")
      .limit(600);
    if (error) throw new Error("De checklist kon niet worden geladen.");
    return data ?? [];
  });

export const saveHQTrajectTemplateStep = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(z.object({ id: z.string().uuid().optional(), step: templateStepSchema }))
  .handler(async ({ context, data }) => {
    if (data.id) {
      const { error } = await context.supabase
        .from("hq_traject_template")
        .update(data.step)
        .eq("id", data.id);
      if (error) throw new Error("De stap kon niet worden opgeslagen.");
      return { id: data.id };
    }
    // A new step goes to the end of its phase, so the phases stay together.
    const all = await context.supabase
      .from("hq_traject_template")
      .select("position,phase")
      .eq("offer", data.step.offer)
      .order("position")
      .limit(200);
    if (all.error) throw new Error("De stap kon niet worden opgeslagen.");
    const rows = all.data ?? [];
    const own = rows.filter((r) => r.phase === data.step.phase);
    const last = own.length
      ? Math.max(...own.map((r) => r.position))
      : Math.max(0, ...rows.map((r) => r.position));
    const { data: row, error } = await context.supabase
      .from("hq_traject_template")
      .insert({ ...data.step, position: last + 1 })
      .select("id")
      .single();
    if (error) throw new Error("De stap kon niet worden opgeslagen.");
    return row;
  });

export const deleteHQTrajectTemplateStep = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(id)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("hq_traject_template").delete().eq("id", data.id);
    if (error) throw new Error("De stap kon niet worden verwijderd.");
    return { id: data.id };
  });

/** Moves a step one place up or down by renumbering the list of its trajectory. */
export const moveHQTrajectTemplateStep = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(z.object({ id: z.string().uuid(), direction: z.enum(["up", "down"]) }))
  .handler(async ({ context, data }) => {
    const own = await context.supabase
      .from("hq_traject_template")
      .select("offer")
      .eq("id", data.id)
      .maybeSingle();
    if (own.error || !own.data) throw new Error("De volgorde kon niet worden aangepast.");
    const all = await context.supabase
      .from("hq_traject_template")
      .select("id,position")
      .eq("offer", own.data.offer)
      .order("position")
      .order("id")
      .limit(200);
    if (all.error) throw new Error("De volgorde kon niet worden aangepast.");
    const ids = (all.data ?? []).map((r) => r.id);
    const from = ids.indexOf(data.id);
    const to = data.direction === "up" ? from - 1 : from + 1;
    const moved = ids[from];
    const other = ids[to];
    if (!moved || !other) return { moved: false };
    ids[from] = other;
    ids[to] = moved;
    const results = await Promise.all(
      ids.map((rowId, index) =>
        context.supabase
          .from("hq_traject_template")
          .update({ position: (index + 1) * 10 })
          .eq("id", rowId),
      ),
    );
    if (results.some((r) => r.error)) throw new Error("De volgorde kon niet worden aangepast.");
    return { moved: true };
  });

export const listHQTrajectSteps = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(z.object({ client_id: z.string() }))
  .handler(async ({ context, data }): Promise<TrajectStep[]> => {
    if (!z.string().uuid().safeParse(data.client_id).success) return [];
    const { data: rows, error } = await context.supabase
      .from("hq_traject_steps")
      .select(`${stepColumns},hq_purchases!inner(client_id)`)
      .eq("hq_purchases.client_id", data.client_id)
      .order("position")
      .limit(1000);
    if (error) throw new Error("De checklist kon niet worden geladen.");
    return (rows ?? []).map(({ hq_purchases: _purchase, ...step }) => step);
  });

export const setHQTrajectStep = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(
    z.object({ id: z.string().uuid(), done: z.boolean().optional(), due_date: stepDate.optional() }),
  )
  .handler(async ({ context, data }) => {
    const patch = {
      ...(data.done === undefined ? {} : { done: data.done }),
      ...(data.due_date === undefined ? {} : { due_date: data.due_date }),
    };
    const { error } = await context.supabase.from("hq_traject_steps").update(patch).eq("id", data.id);
    if (error) throw new Error("De stap kon niet worden opgeslagen.");
    return { id: data.id };
  });

/** Ticks this step and every earlier open step of the same checklist in one go. */
export const completeHQTrajectUpTo = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator(id)
  .handler(async ({ context, data }) => {
    const step = await context.supabase
      .from("hq_traject_steps")
      .select("purchase_id,position")
      .eq("id", data.id)
      .maybeSingle();
    if (step.error || !step.data) throw new Error("De stap is niet gevonden.");
    const { data: rows, error } = await context.supabase
      .from("hq_traject_steps")
      .update({ done: true })
      .eq("purchase_id", step.data.purchase_id)
      .lte("position", step.data.position)
      .eq("done", false)
      .select("id");
    if (error) throw new Error("De stappen konden niet worden afgevinkt.");
    return { count: rows?.length ?? 0 };
  });

/** Progress and next step per checklist, for the client overview. */
export const getHQTrajectProgress = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    type Row = {
      id: string;
      purchase_id: string;
      position: number;
      title: string;
      kind: string;
      due_date: string | null;
      done: boolean;
      optional: boolean;
      hq_purchases: { client_id: string };
    };
    const rows = await readAll<Row>(
      (from, to) =>
        context.supabase
          .from("hq_traject_steps")
          .select("id,purchase_id,position,title,kind,due_date,done,optional,hq_purchases!inner(client_id)")
          .order("purchase_id")
          .order("position")
          .range(from, to),
      "De voortgang kon niet worden geladen.",
      20000,
    );
    const groups = new Map<string, Row[]>();
    for (const row of rows) groups.set(row.purchase_id, [...(groups.get(row.purchase_id) ?? []), row]);
    return [...groups.entries()].map(([purchase_id, steps]) => {
      const progress = trajectProgress(steps);
      return {
        purchase_id,
        client_id: steps[0]?.hq_purchases.client_id ?? "",
        done: progress.done,
        total: progress.total,
        next: progress.next
          ? { title: progress.next.title, kind: progress.next.kind, due_date: progress.next.due_date }
          : null,
      };
    });
  });

/** Every running checklist with its client, grouped per trajectory on the Taken page. */
export const listHQTrajectRuns = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    type Row = {
      id: string;
      purchase_id: string;
      position: number;
      title: string;
      kind: string;
      due_date: string | null;
      done: boolean;
      optional: boolean;
      hq_purchases: { client_id: string; offer: string; hq_clients: { name: string } };
    };
    const rows = await readAll<Row>(
      (from, to) =>
        context.supabase
          .from("hq_traject_steps")
          .select(
            "id,purchase_id,position,title,kind,due_date,done,optional,hq_purchases!inner(client_id,offer,hq_clients!inner(name))",
          )
          .order("purchase_id")
          .order("position")
          .range(from, to),
      "De trajecten konden niet worden geladen.",
      20000,
    );
    const groups = new Map<string, Row[]>();
    for (const row of rows) groups.set(row.purchase_id, [...(groups.get(row.purchase_id) ?? []), row]);
    return [...groups.entries()].map(([purchase_id, steps]) => {
      const progress = trajectProgress(steps);
      const purchase = steps[0]?.hq_purchases;
      return {
        purchase_id,
        client_id: purchase?.client_id ?? "",
        client: purchase?.hq_clients.name ?? "",
        offer: purchase?.offer ?? "",
        done: progress.done,
        total: progress.total,
        next: progress.next ? { title: progress.next.title, due_date: progress.next.due_date } : null,
      };
    });
  });
