import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getHQSummary, getHQToday } from "@/lib/hq.functions";
import { addDays, mondayOf, formatDate, formatDay, formatTime, hqHead, homeAttention, homeTasks, activeClientCount } from "@/lib/hq";
import { getHQFinance } from "@/lib/hq-finance.functions";
import { euro } from "@/lib/hq-finance";
import { getHQActivity } from "@/lib/hq-activity.functions";
import { homeNews } from "@/lib/hq-activity";
import { ArrowUpRight, CalendarDays, Users, Wallet } from "lucide-react";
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
const financeQuery = () =>
  queryOptions({
    queryKey: ["hq", "finance"],
    queryFn: () => getHQFinance(),
    retry: false,
  });
const activityQuery = () =>
  queryOptions({ queryKey: ["hq", "activity"], queryFn: () => getHQActivity(), retry: false });
export const Route = createFileRoute("/_authenticated/admin/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(summary()),
      context.queryClient.ensureQueryData(todayQuery()),
      context.queryClient.ensureQueryData(financeQuery()),
      context.queryClient.ensureQueryData(activityQuery()),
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
  const { data: finance } = useSuspenseQuery(financeQuery());
  const { data: activity } = useSuspenseQuery(activityQuery());
  const news = homeNews(activity, day.today);
  const visibleTasks = homeTasks(day.tasks);
  const visibleAttention = homeAttention(day.attention);
  const week = mondayOf(day.today);
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="hq-label mb-2">{formatDay(day.today)}</p>
          <h1 className="font-serif text-4xl sm:text-5xl mb-3 leading-tight">
            Goed dat je er bent, <span className="italic">Danique</span>
          </h1>
          <p className="text-sm text-muted-foreground">Een rustig overzicht van je dag en je praktijk.</p>
        </div>
        <AddTask defaults={{ planned_date: day.today }} />
      </header>
      <section aria-labelledby="planning-heading" className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CalendarDays size={20} className="text-primary-deep" aria-hidden />
            <h2 id="planning-heading" className="font-serif text-2xl">Planning</h2>
          </div>
          <Link to="/admin/weekplanning" className="flex items-center gap-1 text-xs underline underline-offset-4">Bekijk je week <ArrowUpRight size={14} aria-hidden /></Link>
        </div>
        <ol aria-label="Deze week" className="grid grid-cols-7 gap-1.5 sm:gap-3">
          {Array.from({ length: 7 }, (_, i) => {
            const date = addDays(week, i);
            const current = date === day.today;
            return (
              <li key={date} className={`rounded-lg border py-3 text-center sm:py-4 ${current ? "border-primary bg-background" : "border-transparent bg-background/60"}`}>
                <time dateTime={date} aria-current={current ? "date" : undefined}>
                  <span className="block text-xs text-muted-foreground">{new Intl.DateTimeFormat("nl-NL", { weekday: "short", timeZone: "UTC" }).format(new Date(date))}</span>
                  <span className="mt-1 block font-serif text-xl sm:text-2xl">{Number(date.slice(8))}</span>
                </time>
                <span aria-hidden className={`mx-auto mt-2 block h-1 w-1 rounded-full ${current ? "bg-primary" : "bg-transparent"}`} />
              </li>
            );
          })}
        </ol>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        <section aria-labelledby="revenue-heading" className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="revenue-heading" className="hq-label">Omzet deze maand</h2>
            <Wallet size={19} className="text-primary-deep" aria-hidden />
          </div>
          <p className="mt-5 font-serif text-4xl">{euro(finance.totals.received_excl)}</p>
          <p className="mt-2 text-xs text-muted-foreground">Ontvangen via Plug&Pay · exclusief btw</p>
          <Link to="/admin/financien" className="mt-5 inline-flex items-center gap-1 text-xs underline underline-offset-4">Bekijk financiën <ArrowUpRight size={14} aria-hidden /></Link>
        </section>
        <section aria-labelledby="active-heading" className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="active-heading" className="hq-label">Aantal actieve klanten</h2>
            <Users size={19} className="text-olive" aria-hidden />
          </div>
          <p className="mt-5 font-serif text-4xl">{activeClientCount(data)}</p>
          <p className="mt-2 text-xs text-muted-foreground">Nieuwe en actieve klanten samen</p>
          <Link to="/admin/klanten" className="mt-5 inline-flex items-center gap-1 text-xs underline underline-offset-4">Bekijk actieve klanten <ArrowUpRight size={14} aria-hidden /></Link>
        </section>
      </div>
      <QuickAdd today={day.today} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section className="min-w-0 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-serif text-2xl">Taken</h2>
          <Link to="/admin/taken" className="text-xs underline underline-offset-4">Bekijk alle taken</Link>
        </div>
        <p className="hq-label mb-3">Vandaag en nog open</p>
        <TaskList
          tasks={visibleTasks}
          today={day.today}
          empty="Geen taken voor vandaag."
        />
        {day.tasks.length > visibleTasks.length && (
          <Link to="/admin/taken" className="mt-4 flex items-center justify-between gap-2 rounded-md border border-border px-4 py-3 text-sm">
            Meer taken bekijken <ArrowUpRight size={16} aria-hidden />
          </Link>
        )}
      </section>
      <section aria-labelledby="new-heading" className="min-w-0 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="new-heading" className="font-serif text-2xl">Nieuw</h2>
          <Link to="/admin/klanten" className="text-xs underline underline-offset-4">Bekijk alles</Link>
        </div>
        <p className="hq-label mb-3">Aanvragen en aankopen, laatste 30 dagen</p>
        {news.length ? (
          <ul className="divide-y divide-border">
            {news.map((n) => (
              <li key={n.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="hq-label">{n.kind}</p>
                  {n.client_id || n.lead_id ? (
                    <Link to={n.client_id ? `/admin/klanten/${n.client_id}` : `/admin/leads/${n.lead_id}`} className="underline underline-offset-4 break-words">{n.name}</Link>
                  ) : (
                    <span className="break-words">{n.name}</span>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground break-words">{n.title}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{formatDate(n.date)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">Nog niets nieuws.</p>
        )}
      </section>
      </div>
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
      <section className="rounded-md border border-border bg-card p-5">
        <h2 className="font-serif text-2xl mb-3">Prio</h2>
        {day.attention.length ? (
          <>
          <ul className="divide-y divide-border">
            {visibleAttention.map((a) => (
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
          {day.attention.length > visibleAttention.length && (
            <p className="mt-3 text-xs text-muted-foreground">
              Nog {day.attention.length - visibleAttention.length} andere prio-punten.
            </p>
          )}
          </>
        ) : (
          <p className="text-sm">Geen prio op dit moment.</p>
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
