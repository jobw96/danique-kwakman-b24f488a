import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { getHQWeek, planHQWeek } from "@/lib/hq.functions";
import {
  addDays,
  dutchDate,
  dutchToday,
  formatDate,
  formatDay,
  formatTime,
  hqHead,
  hqLink,
  isDate,
  isoWeek,
  mondayOf,
} from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { AddTask, TaskList } from "@/components/hq/Tasks";
import { buttonClass, Message } from "@/components/hq/Controls";

const read = (search: { week?: string }) =>
  mondayOf(search.week && isDate(search.week) ? search.week : dutchToday());
const week = (start: string) =>
  queryOptions({
    queryKey: ["hq", "week", start],
    queryFn: () => getHQWeek({ data: { week: start } }),
    retry: false,
  });
export const Route = createFileRoute("/_authenticated/admin/weekplanning")({
  validateSearch: (s: Record<string, unknown>): { week?: string } =>
    typeof s["week"] === "string" ? { week: s["week"] } : {},
  loaderDeps: ({ search }) => ({ week: read(search) }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(week(deps.week)),
  head: () => hqHead("Weekplanning"),
  component: WeekPlan,
  errorComponent: () => (
    <p role="alert">
      De weekplanning kon niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});
function WeekPlan() {
  const start = read(Route.useSearch());
  const { data } = useSuspenseQuery(week(start));
  const cache = useQueryClient();
  const [message, setMessage] = useState("");
  const run = useServerFn(planHQWeek);
  const plan = useMutation({
    mutationFn: run,
    onSuccess: async (result) => {
      setMessage(
        result.created
          ? `Weekplanning aangemaakt. ${result.moved} taken doorgeschoven naar maandag.`
          : "Deze weekplanning bestond al.",
      );
      await cache.invalidateQueries({ queryKey: ["hq"] });
    },
    onError: (e) => setMessage(e.message),
  });
  const link = (day: string) =>
    hqLink("/admin/weekplanning", day === mondayOf(data.today) ? {} : { week: day });
  return (
    <div className="space-y-7">
      <header>
        <p className="hq-label mb-2">Danique HQ</p>
        <h1 className="font-serif text-4xl">Weekplanning</h1>
        <p className="mt-3">
          Week {isoWeek(start).week} · {formatDay(start)} t/m{" "}
          {formatDay(addDays(start, 6))}
        </p>
      </header>
      <div className="flex flex-wrap gap-3">
        <Link to={link(addDays(start, -7))} className={buttonClass}>
          Vorige week
        </Link>
        <Link to={link(mondayOf(data.today))} className={buttonClass}>
          Deze week
        </Link>
        <Link to={link(addDays(start, 7))} className={buttonClass}>
          Volgende week
        </Link>
      </div>
      <section className="rounded-md border border-border bg-card p-5 space-y-3">
        <h2 className="font-serif text-2xl">Planning van deze week</h2>
        {data.plan ? (
          <p className="text-sm">
            Aangemaakt op {formatDate(data.plan.created_at)} (
            {data.plan.source.toLowerCase()}). {data.plan.moved_tasks} taken
            doorgeschoven naar maandag.
          </p>
        ) : data.canPlan ? (
          <>
            <p className="text-sm">
              Voor deze week is nog geen planning aangemaakt. Taken van de week
              ervoor die nog niet klaar zijn, schuiven door naar maandag. Oudere
              taken blijven staan.
            </p>
            <button
              className={buttonClass}
              disabled={plan.isPending}
              onClick={() => plan.mutate({ data: { week: start } })}
            >
              {plan.isPending ? "Bezig…" : "Maak weekplanning"}
            </button>
          </>
        ) : (
          <p className="text-sm">Voor deze week is geen planning bewaard.</p>
        )}
        {message && <Message>{message}</Message>}
      </section>
      <section className="space-y-4">
        <h2 className="font-serif text-2xl">Taken per dag</h2>
        {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d) => (
          <div key={d} className="rounded-md border border-border bg-card p-5">
            <div className="flex flex-wrap justify-between gap-3 mb-2">
              <h3 className="font-serif text-xl">
                {formatDay(d)}
                {d === data.today && " · vandaag"}
              </h3>
              <AddTask compact defaults={{ planned_date: d }} />
            </div>
            <TaskList
              tasks={data.tasks.filter((t) => t.planned_date === d)}
              today={data.today}
              showDate={false}
              empty="Geen taken."
            />
          </div>
        ))}
      </section>
      <section className="rounded-md border border-border bg-card p-5">
        <h2 className="font-serif text-2xl mb-3">Afspraken</h2>
        {data.appointments.length ? (
          <ul className="divide-y divide-border">
            {data.appointments.map((p) => (
              <li key={p.id} className="py-3 text-sm flex flex-wrap gap-x-4">
                <span>
                  {formatDay(dutchDate(new Date(p.next_appointment ?? "")))} ·{" "}
                  {formatTime(p.next_appointment ?? "")}
                </span>
                <Link to={`/admin/klanten/${p.client_id}`} className="underline">
                  {p.hq_clients.name}
                </Link>
                <span>{p.offer}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">Geen afspraken in deze week.</p>
        )}
      </section>
      <section className="rounded-md border border-border bg-card p-5">
        <h2 className="font-serif text-2xl mb-3">Leads om op te volgen</h2>
        {data.leads.length ? (
          <ul className="divide-y divide-border">
            {data.leads.map((l) => (
              <li key={l.id} className="py-3 text-sm flex flex-wrap gap-x-4">
                <span>{formatDate(l.follow_up)}</span>
                <Link to={`/admin/leads/${l.id}`} className="underline">
                  {l.name}
                </Link>
                <span>{l.warmth}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">Geen leads met een opvolgdatum in deze week.</p>
        )}
      </section>
      <section className="rounded-md border border-border bg-card p-5">
        <h2 className="font-serif text-2xl mb-2">Nog plannen</h2>
        <p className="text-xs mb-3">
          Nieuwe en actieve klanten zonder volgende afspraak.
        </p>
        {data.toPlan.length ? (
          <ul className="divide-y divide-border">
            {data.toPlan.map((p) => (
              <li key={p.id} className="py-3 text-sm flex flex-wrap gap-x-4">
                <Link to={`/admin/klanten/${p.client_id}`} className="underline">
                  {p.hq_clients.name}
                </Link>
                <span>{p.offer}</span>
                <span>
                  Afspraak {p.completed_sessions} van {p.total_sessions}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">Iedereen heeft een volgende afspraak.</p>
        )}
      </section>
      {data.weeks.length > 0 && (
        <section>
          <h2 className="font-serif text-2xl mb-3">Bewaarde weken</h2>
          <ul className="flex flex-wrap gap-2">
            {data.weeks.map((w) => (
              <li key={w}>
                <Link
                  to={link(w)}
                  className={`block rounded-md border px-3 py-2 text-sm ${w === start ? "border-primary" : "border-border"}`}
                >
                  Week {isoWeek(w).week} · {formatDate(w)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
