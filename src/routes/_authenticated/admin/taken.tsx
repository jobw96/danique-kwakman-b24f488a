import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { listHQTasks } from "@/lib/hq.functions";
import {
  addDays,
  dutchToday,
  formatDay,
  hqHead,
  hqLink,
  isDate,
  isoWeek,
  mondayOf,
  type HQTask,
} from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { AddTask, TaskList } from "@/components/hq/Tasks";
import { buttonClass } from "@/components/hq/Controls";
import { TrajectLists, trajectRunsQuery, trajectTemplateQuery } from "@/components/hq/TrajectLists";

const views = ["alle", "dag", "week", "klant", "traject"] as const;
type View = (typeof views)[number];
const viewLabels: Record<View, string> = {
  alle: "Alle taken",
  dag: "Per dag",
  week: "Per week",
  klant: "Per klant",
  traject: "Traject",
};
function read(search: { weergave?: string; datum?: string }) {
  return {
    view: views.find((v) => v === search.weergave) ?? "dag",
    date: search.datum && isDate(search.datum) ? search.datum : dutchToday(),
  };
}
const tasks = (view: View, date: string) =>
  queryOptions({
    queryKey: ["hq", "tasks", view === "traject" ? "dag" : view, view === "klant" || view === "alle" ? "" : date],
    queryFn: () =>
      listHQTasks({
        data:
          view === "dag" || view === "traject"
            ? { from: date, to: date }
            : view === "week"
              ? { from: mondayOf(date), to: addDays(mondayOf(date), 6) }
              : view === "alle" ? { all: true } : {},
      }),
    retry: false,
  });
export const Route = createFileRoute("/_authenticated/admin/taken")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { weergave?: string; datum?: string } => ({
    ...(typeof s["weergave"] === "string" ? { weergave: s["weergave"] } : {}),
    ...(typeof s["datum"] === "string" ? { datum: s["datum"] } : {}),
  }),
  loaderDeps: ({ search }) => read(search),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(tasks(deps.view, deps.date)),
      ...(deps.view === "traject"
        ? [
            context.queryClient.ensureQueryData(trajectTemplateQuery()),
            context.queryClient.ensureQueryData(trajectRunsQuery()),
          ]
        : []),
    ]);
  },
  head: () => hqHead("Taken"),
  component: Tasks,
  errorComponent: () => (
    <p role="alert">
      Taken laden lukt niet. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});
function Tasks() {
  const { view, date } = read(Route.useSearch());
  const { data } = useSuspenseQuery(tasks(view, date));
  const today = dutchToday();
  const step = view === "week" ? 7 : 1;
  const monday = mondayOf(date);
  const link = (weergave: View, datum: string) =>
    hqLink("/admin/taken", {
      weergave,
      ...(datum === today ? {} : { datum }),
    });
  const groups = new Map<string, { id: string | null; tasks: HQTask[] }>();
  if (view === "klant")
    for (const t of data) {
      const name = t.hq_clients?.name ?? "Zonder klant";
      const group = groups.get(name) ?? { id: t.client_id, tasks: [] };
      group.tasks.push(t);
      groups.set(name, group);
    }
  const names = [...groups.keys()].sort(
    (a, b) =>
      Number(a === "Zonder klant") - Number(b === "Zonder klant") ||
      a.localeCompare(b, "nl"),
  );
  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <h1 className="font-serif text-4xl">Taken</h1>
        </div>
        <AddTask defaults={{ planned_date: view === "alle" ? null : view === "klant" ? today : date }} />
      </header>
      <nav aria-label="Weergave" className="flex flex-wrap gap-2">
        {views.map((v) => (
          <Link
            key={v}
            to={link(v, date)}
            aria-current={v === view ? "page" : undefined}
            className={`rounded-md border px-3 py-2 text-sm ${v === view ? "border-primary" : "border-border"}`}
          >
            {viewLabels[v]}
          </Link>
        ))}
      </nav>
      {view === "traject" && <TrajectLists />}
      {view === "alle" && (
        <section className="rounded-md border border-border bg-card p-5">
          <h2 className="font-serif text-2xl mb-2">Alle taken</h2>
          <TaskList tasks={data} today={today} empty="Nog geen taken. Voeg je eerste taak toe, met of zonder datum." />
        </section>
      )}
      {(view === "dag" || view === "week") && (
        <div className="flex flex-wrap items-center gap-3">
          <Link to={link(view, addDays(date, -step))} className={buttonClass}>
            Vorige
          </Link>
          <Link to={link(view, today)} className={buttonClass}>
            Vandaag
          </Link>
          <Link to={link(view, addDays(date, step))} className={buttonClass}>
            Volgende
          </Link>
          <h2 className="font-serif text-2xl">
            {view === "dag"
              ? formatDay(date)
              : `Week ${isoWeek(date).week} · ${formatDay(monday)} t/m ${formatDay(addDays(monday, 6))}`}
          </h2>
        </div>
      )}
      {view === "dag" && (
        <section className="rounded-md border border-border bg-card p-5">
          <TaskList
            tasks={data}
            today={today}
            showDate={false}
            empty="Geen taken op deze dag."
          />
        </section>
      )}
      {view === "week" &&
        Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => (
          <section
            key={d}
            className="rounded-md border border-border bg-card p-5"
          >
            <div className="flex flex-wrap justify-between gap-3 mb-2">
              <h3 className="font-serif text-xl">
                {formatDay(d)}
                {d === today && " · vandaag"}
              </h3>
              <AddTask compact defaults={{ planned_date: d }} />
            </div>
            <TaskList
              tasks={data.filter((t) => t.planned_date === d)}
              today={today}
              showDate={false}
              empty="Geen taken."
            />
          </section>
        ))}
      {view === "klant" &&
        (names.length ? (
          names.map((name) => {
            const group = groups.get(name);
            if (!group) return null;
            return (
              <section
                key={name}
                className="rounded-md border border-border bg-card p-5"
              >
                <h2 className="font-serif text-xl mb-2">
                  {group.id && name !== "Zonder klant" ? (
                    <Link to={`/admin/klanten/${group.id}`}>{name}</Link>
                  ) : (
                    name
                  )}
                </h2>
                <TaskList
                  tasks={group.tasks}
                  today={today}
                  showClient={false}
                />
              </section>
            );
          })
        ) : (
          <p className="rounded-md border border-border bg-card p-5 text-sm">
            Nog geen open taken.
          </p>
        ))}
    </div>
  );
}
