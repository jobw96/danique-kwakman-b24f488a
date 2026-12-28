import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getHQSummary, getHQToday } from "@/lib/hq.functions";
import { formatDate, formatDay, formatTime, hqHead } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { AddTask, TaskList } from "@/components/hq/Tasks";
import { QuickAdd } from "@/components/hq/Extras";
const summary = () =>
  queryOptions({
    queryKey: ["hq", "summary"],
    queryFn: () => getHQSummary(),
    retry: false,
  });
const todayQuery = () =>
  queryOptions({
    queryKey: ["hq", "today"],
    queryFn: () => getHQToday(),
    retry: false,
  });
export const Route = createFileRoute("/_authenticated/admin/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(summary()),
      context.queryClient.ensureQueryData(todayQuery()),
    ]),
  head: () => hqHead("Vandaag"),
  component: Today,
  errorComponent: () => (
    <p role="alert">
      Je overzicht kon niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Dit overzicht bestaat niet.</p>,
});
function Today() {
  const { data } = useSuspenseQuery(summary());
  const { data: day } = useSuspenseQuery(todayQuery());
  const earlier = day.tasks.filter((t) => t.planned_date < day.today);
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="hq-label mb-2">{formatDay(day.today)}</p>
          <h1 className="font-serif text-4xl mb-3">
            Goed dat je er bent, Danique
          </h1>
          <p>Je taken, afspraken en aandachtspunten van vandaag.</p>
        </div>
        <AddTask defaults={{ planned_date: day.today }} />
      </header>
      <QuickAdd today={day.today} />
      <section className="rounded-md border border-border bg-card p-5">
        <h2 className="font-serif text-2xl mb-2">Taken van vandaag</h2>
        <TaskList
          tasks={day.tasks.filter((t) => t.planned_date === day.today)}
          today={day.today}
          showDate={false}
          empty="Geen taken voor vandaag."
        />
      </section>
      {earlier.length > 0 && (
        <section className="rounded-md border border-border bg-card p-5">
          <h2 className="font-serif text-2xl mb-2">Nog open van eerder</h2>
          <TaskList tasks={earlier} today={day.today} />
        </section>
      )}
      <section className="rounded-md border border-border bg-card p-5">
        <h2 className="font-serif text-2xl mb-3">Afspraken vandaag</h2>
        {day.appointments.length ? (
          <ul className="divide-y divide-border">
            {day.appointments.map((p) => (
              <li key={p.id} className="py-3 text-sm flex flex-wrap gap-x-4">
                <span>{formatTime(p.next_appointment ?? "")}</span>
                <Link to={`/admin/klanten/${p.client_id}`} className="underline">
                  {p.hq_clients.name}
                </Link>
                <span>{p.offer}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">Geen afspraken vandaag.</p>
        )}
      </section>
      {day.leads.length > 0 && (
        <section className="rounded-md border border-border bg-card p-5">
          <h2 className="font-serif text-2xl mb-3">Leads om op te volgen</h2>
          <ul className="divide-y divide-border">
            {day.leads.map((l) => (
              <li key={l.id} className="py-3 text-sm flex flex-wrap gap-x-4">
                <span>{formatDate(l.follow_up)}</span>
                <Link to={`/admin/leads/${l.id}`} className="underline">
                  {l.name}
                </Link>
                <span>{l.warmth}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="rounded-md border border-border bg-card p-5">
        <h2 className="font-serif text-2xl mb-3">Aandacht</h2>
        {day.attention.length ? (
          <ul className="divide-y divide-border">
            {day.attention.map((a) => (
              <li
                key={a.key}
                className="py-3 text-sm grid sm:grid-cols-[220px_minmax(0,1fr)] gap-x-4 gap-y-1"
              >
                <span>{a.label}</span>
                {a.href || a.client_id ? (
                  <Link
                    to={a.href ?? `/admin/klanten/${a.client_id}`}
                    className="underline break-words"
                  >
                    {a.detail}
                  </Link>
                ) : (
                  <span className="break-words">{a.detail}</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">Niets dat nu je aandacht vraagt.</p>
        )}
      </section>
      <section>
        <h2 className="font-serif text-2xl mb-4">Klanten</h2>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {data.map((row) => (
            <Link
              key={row.status}
              to={`/admin/klanten?status=${row.status}`}
              className="rounded-md border border-border bg-card p-5"
            >
              <span className="text-sm">{row.status}</span>
              <span className="block font-serif text-4xl mt-3">
                {row.count}
              </span>
            </Link>
          ))}
        </div>
      </section>
      <p className="text-sm">
        Alleen zakelijke gegevens. Medische gegevens blijven in MijnDiAd.
      </p>
    </div>
  );
}
