import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireHQ, readAll } from "./hq-access";
import { dutchToday } from "./hq";
import {
  photoPathOk,
  projectSchema,
  stepSchema,
  stepTaskTitle,
  yearCards,
  yearDateSchema,
  type YearInput,
} from "./hq-projects";

const id = z.object({ id: z.string().uuid() });
const BUCKET = "hq-projects";

export const listHQProjects = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const [projects, steps] = await Promise.all([
      db
        .from("hq_projects")
        .select("id,title,category,status,description,key_date,photo_path,created_at")
        .order("created_at", { ascending: false })
        .order("id")
        .limit(300),
      db
        .from("hq_project_steps")
        .select("id,project_id,title,position,due_date,done")
        .order("position")
        .order("id")
        .limit(3000),
    ]);
    if (projects.error || steps.error)
      throw new Error("De projecten konden niet worden geladen.");
    const paths = (projects.data ?? []).flatMap((p) => (p.photo_path ? [p.photo_path] : []));
    const signed = paths.length
      ? await db.storage.from(BUCKET).createSignedUrls(paths, 3600)
      : { data: [] };
    const urls = new Map((signed.data ?? []).map((s) => [s.path ?? "", s.signedUrl ?? ""]));
    return {
      today: dutchToday(),
      projects: (projects.data ?? []).map((p) => ({
        ...p,
        photo_url: (p.photo_path && urls.get(p.photo_path)) || null,
        steps: (steps.data ?? []).filter((s) => s.project_id === p.id),
      })),
    };
  });

export const saveHQProject = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        isNew: z.boolean(),
        project: projectSchema,
        photo_path: z.string().max(200).nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    if (data.photo_path && !photoPathOk(data.id, data.photo_path))
      throw new Error("Deze foto hoort niet bij dit project.");
    const values = {
      ...data.project,
      ...(data.photo_path !== undefined ? { photo_path: data.photo_path } : {}),
      updated_at: new Date().toISOString(),
    };
    if (data.isNew) {
      const { error } = await db.from("hq_projects").insert({ id: data.id, ...values });
      if (error) throw new Error("Het project kon niet worden opgeslagen.");
      return { ok: true };
    }
    const before = await db.from("hq_projects").select("title,photo_path").eq("id", data.id).maybeSingle();
    if (before.error || !before.data) throw new Error("Het project is niet gevonden.");
    const { error } = await db.from("hq_projects").update(values).eq("id", data.id);
    if (error) throw new Error("Het project kon niet worden opgeslagen.");
    // A replaced photo is removed, and tasks of dated steps follow a new project name.
    if (data.photo_path !== undefined && before.data.photo_path && before.data.photo_path !== data.photo_path)
      await db.storage.from(BUCKET).remove([before.data.photo_path]);
    if (before.data.title !== data.project.title) {
      const steps = await db
        .from("hq_project_steps")
        .select("title,task_id")
        .eq("project_id", data.id)
        .not("task_id", "is", null)
        .limit(500);
      for (const s of steps.data ?? [])
        if (s.task_id)
          await db
            .from("hq_tasks")
            .update({ title: stepTaskTitle(data.project.title, s.title) })
            .eq("id", s.task_id);
    }
    return { ok: true };
  });

export const deleteHQProject = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => id.parse(d))
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const [project, steps] = await Promise.all([
      db.from("hq_projects").select("photo_path").eq("id", data.id).maybeSingle(),
      db.from("hq_project_steps").select("task_id").eq("project_id", data.id).limit(500),
    ]);
    const tasks = (steps.data ?? []).flatMap((s) => (s.task_id ? [s.task_id] : []));
    if (tasks.length) await db.from("hq_tasks").delete().in("id", tasks);
    const { error } = await db.from("hq_projects").delete().eq("id", data.id);
    if (error) throw new Error("Het project kon niet worden verwijderd.");
    if (project.data?.photo_path) await db.storage.from(BUCKET).remove([project.data.photo_path]);
    return { ok: true };
  });

export const addHQStep = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => stepSchema.parse(d))
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const [project, last] = await Promise.all([
      db.from("hq_projects").select("title").eq("id", data.project_id).maybeSingle(),
      db
        .from("hq_project_steps")
        .select("position")
        .eq("project_id", data.project_id)
        .order("position", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    if (project.error || !project.data) throw new Error("Het project is niet gevonden.");
    let task_id: string | null = null;
    // A step with a date also shows up in Taken, as one task.
    if (data.due_date) {
      const task = await db
        .from("hq_tasks")
        .insert({ title: stepTaskTitle(project.data.title, data.title), planned_date: data.due_date })
        .select("id")
        .single();
      if (task.error) throw new Error("De taak bij deze stap kon niet worden aangemaakt.");
      task_id = task.data.id;
    }
    const { error } = await db.from("hq_project_steps").insert({
      project_id: data.project_id,
      title: data.title,
      due_date: data.due_date,
      position: (last.data?.position ?? 0) + 10,
      task_id,
    });
    if (error) {
      if (task_id) await db.from("hq_tasks").delete().eq("id", task_id);
      throw new Error("De stap kon niet worden opgeslagen.");
    }
    return { ok: true };
  });

export const toggleHQStep = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => z.object({ id: z.string().uuid(), done: z.boolean() }).parse(d))
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const { data: step, error } = await db
      .from("hq_project_steps")
      .update({ done: data.done })
      .eq("id", data.id)
      .select("task_id")
      .single();
    if (error) throw new Error("De stap kon niet worden bijgewerkt.");
    if (step.task_id) {
      const task = await db
        .from("hq_tasks")
        .update({ status: data.done ? "Klaar" : "To do" })
        .eq("id", step.task_id);
      if (task.error) throw new Error("De taak bij deze stap kon niet worden bijgewerkt.");
    }
    return { ok: true };
  });

export const deleteHQStep = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => id.parse(d))
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const step = await db.from("hq_project_steps").select("task_id").eq("id", data.id).maybeSingle();
    const { error } = await db.from("hq_project_steps").delete().eq("id", data.id);
    if (error) throw new Error("De stap kon niet worden verwijderd.");
    if (step.data?.task_id) await db.from("hq_tasks").delete().eq("id", step.data.task_id);
    return { ok: true };
  });

export const getHQYear = createServerFn({ method: "GET" })
  .middleware([requireHQ])
  .inputValidator(z.object({ year: z.number().int().min(2020).max(2100).optional() }))
  .handler(async ({ context, data }) => {
    const db = context.supabase;
    const today = dutchToday();
    const year = data.year ?? Number(today.slice(0, 4));
    const [purchases, orders, subscriptions, projects, dates] = await Promise.all([
      readAll<YearInput["purchases"][number]>(
        (from, to) =>
          db
            .from("hq_purchases")
            .select("offer,start_date,end_date,hq_clients!inner(name,status)")
            .or(
              `and(start_date.gte.${year}-01-01,start_date.lte.${year}-12-31),and(end_date.gte.${year}-01-01,end_date.lte.${year}-12-31)`,
            )
            .order("created_at")
            .order("id")
            .range(from, to),
        "De aankopen konden niet worden geladen.",
        5000,
      ),
      readAll<YearInput["orders"][number]>(
        (from, to) =>
          db
            .from("hq_pp_orders")
            .select("status,paid_at,amount_incl")
            .eq("mode", "live")
            .eq("status", "Betaald")
            .gte("paid_at", `${year - 1}-12-31T00:00:00Z`)
            .lte("paid_at", `${year + 1}-01-01T23:59:59Z`)
            .order("paid_at")
            .order("order_id")
            .range(from, to),
        "De bestellingen konden niet worden geladen.",
        20000,
      ),
      readAll<YearInput["subscriptions"][number]>(
        (from, to) =>
          db
            .from("hq_pp_subscriptions")
            .select("amount_incl,upcoming")
            .eq("mode", "live")
            .order("subscription_id")
            .range(from, to),
        "De termijnen konden niet worden geladen.",
        5000,
      ),
      db
        .from("hq_projects")
        .select("id,title,category,key_date")
        .gte("key_date", `${year}-01-01`)
        .lte("key_date", `${year}-12-31`)
        .limit(300),
      db
        .from("hq_year_dates")
        .select("id,day,title")
        .gte("day", `${year}-01-01`)
        .lte("day", `${year}-12-31`)
        .order("day")
        .limit(500),
    ]);
    if (projects.error || dates.error)
      throw new Error("Het jaaroverzicht kon niet worden geladen.");
    return {
      today,
      year,
      cards: yearCards({
        year,
        today,
        purchases,
        orders: orders.map((o) => ({ ...o, amount_incl: Number(o.amount_incl) })),
        subscriptions: subscriptions.map((s) => ({ ...s, amount_incl: Number(s.amount_incl) })),
        projects: projects.data ?? [],
        dates: dates.data ?? [],
      }),
    };
  });
export const saveHQYearDate = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => yearDateSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("hq_year_dates").insert(data);
    if (error) throw new Error("De datum kon niet worden opgeslagen.");
    return { ok: true };
  });
export const deleteHQYearDate = createServerFn({ method: "POST" })
  .middleware([requireHQ])
  .inputValidator((d) => id.parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("hq_year_dates").delete().eq("id", data.id);
    if (error) throw new Error("De datum kon niet worden verwijderd.");
    return { ok: true };
  });
