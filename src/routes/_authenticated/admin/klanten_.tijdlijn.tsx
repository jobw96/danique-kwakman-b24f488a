import { offerLabel } from "@/lib/hq-import";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getHQTimeline } from "@/lib/hq.functions";
import {
  addDays,
  addMonths,
  diffDays,
  dutchDate,
  formatDate,
  hqHead,
  hqLink,
  mondayOf,
  offers,
  statuses,
  type HQPurchaseRow,
} from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { HQSelect, buttonClass } from "@/components/hq/Controls";

const scales = {
  maand: { label: "Maand", months: 1, px: 30 },
  kwartaal: { label: "Kwartaal", months: 3, px: 10 },
  jaar: { label: "Jaar", months: 12, px: 3 },
} as const;
type Scale = keyof typeof scales;
const sorts = { naam: "Naam", start: "Startdatum", einde: "Einddatum" } as const;
type Sort = keyof typeof sorts;
type Search = {
  schaal?: string;
  van?: string;
  status?: string;
  aanbod?: string;
  sorteer?: string;
};
const timeline = () =>
  queryOptions({
    queryKey: ["hq", "timeline"],
    queryFn: () => getHQTimeline(),
    retry: false,
  });
export const Route = createFileRoute("/_authenticated/admin/klanten_/tijdlijn")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const out: Search = {};
    for (const key of ["schaal", "van", "status", "aanbod", "sorteer"] as const) {
      const value = s[key];
      if (typeof value === "string") out[key] = value;
    }
    return out;
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(timeline()),
  head: () => hqHead("Klantentijdlijn"),
  component: Timeline,
  errorComponent: () => (
    <p role="alert">
      De tijdlijn kon niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});
const isCall = (p: HQPurchaseRow) => p.offer === "Losse 1:1 call";
const callDay = (p: HQPurchaseRow) =>
  p.next_appointment ? dutchDate(new Date(p.next_appointment)) : p.start_date;
const firstDay = (p: HQPurchaseRow) => (isCall(p) ? callDay(p) : p.start_date);
const ALL_STATUS = "Alle behalve archief";
const longDate = (day: string) =>
  new Intl.DateTimeFormat("nl-NL", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.parse(day)));
const shortDay = (day: string, withMonth: boolean) =>
  new Intl.DateTimeFormat("nl-NL", {
    timeZone: "UTC",
    day: "numeric",
    ...(withMonth ? { month: "short" } : {}),
  }).format(new Date(Date.parse(day)));
function Timeline() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(timeline());
  const scale: Scale =
    search.schaal && search.schaal in scales ? (search.schaal as Scale) : "kwartaal";
  const sort: Sort =
    search.sorteer && search.sorteer in sorts ? (search.sorteer as Sort) : "naam";
  const status = statuses.find((s) => s === search.status);
  const offer = offers.find((o) => o === search.aanbod);
  const { months, px } = scales[scale];
  const from =
    search.van && /^\d{4}-\d{2}$/.test(search.van) && !Number.isNaN(Date.parse(`${search.van}-01`))
      ? `${search.van}-01`
      : `${data.today.slice(0, 7)}-01`;
  const until = addMonths(from, months);
  const days = diffDays(from, until);
  const width = days * px;
  const x = (day: string) => diffDays(from, day) * px;
  const inside = (day: string) => day >= from && day < until;
  const link = (change: Search) =>
    hqLink("/admin/klanten/tijdlijn", { ...search, ...change });
  const rows = data.purchases
    .filter((p) =>
      status
        ? p.hq_clients.status === status
        : p.hq_clients.status !== "Gearchiveerd",
    )
    .filter((p) => !offer || p.offer === offer)
    .sort((a, b) => {
      const name = a.hq_clients.name.localeCompare(b.hq_clients.name, "nl");
      if (sort === "start")
        return (firstDay(a) ?? "9").localeCompare(firstDay(b) ?? "9") || name;
      if (sort === "einde")
        return (a.end_date ?? "9").localeCompare(b.end_date ?? "9") || name;
      return name || (firstDay(a) ?? "9").localeCompare(firstDay(b) ?? "9");
    });
  const dated = rows.filter((p) => {
    const start = firstDay(p);
    if (!start) return false;
    const end = isCall(p) ? start : (p.end_date ?? start);
    return end >= from && start < until;
  });
  const undated = rows.filter((p) => !firstDay(p));
  const monthList = Array.from({ length: months }, (_, i) => {
    const start = addMonths(from, i);
    const end = addMonths(from, i + 1);
    return {
      start,
      end,
      label: new Intl.DateTimeFormat("nl-NL", {
        timeZone: "UTC",
        month: scale === "jaar" ? "short" : "long",
        year: scale === "jaar" ? "2-digit" : "numeric",
      }).format(new Date(Date.parse(start))),
    };
  });
  const weekTicks: string[] = [];
  if (scale !== "jaar") {
    const firstMonday = mondayOf(from) < from ? addDays(mondayOf(from), 7) : mondayOf(from);
    for (let d = firstMonday; d < until; d = addDays(d, 7)) weekTicks.push(d);
  }
  const signals = (p: HQPurchaseRow) => {
    const out: string[] = [];
    const live = p.hq_clients.status === "Nieuw" || p.hq_clients.status === "Actief";
    if (live && p.end_date && p.end_date >= data.today && p.end_date <= addDays(data.today, 28))
      out.push("Eindigt binnen 4 weken");
    if (
      p.hq_clients.status === "Actief" &&
      p.completed_sessions < p.total_sessions &&
      (!p.next_appointment || p.next_appointment < data.now)
    )
      out.push("Geen volgende afspraak");
    return out;
  };
  const lines = (
    <>
      {monthList.slice(1).map((m) => (
        <span
          key={m.start}
          aria-hidden
          className="absolute inset-y-0 w-px bg-border"
          style={{ left: x(m.start) }}
        />
      ))}
      {weekTicks.map((d) => (
        <span
          key={d}
          aria-hidden
          className="absolute inset-y-0 w-px bg-border/50"
          style={{ left: x(d) }}
        />
      ))}
      {inside(data.today) && (
        <span
          aria-hidden
          className="absolute inset-y-0 w-0.5 bg-destructive"
          style={{ left: x(data.today) + px / 2 }}
        />
      )}
    </>
  );
  return (
    <div className="space-y-7">
      <Link to="/admin/klanten" className="text-sm">
        ← Alle klanten
      </Link>
      <header>
        <h1 className="font-serif text-4xl">Klantentijdlijn</h1>
      </header>
      <div className="grid sm:grid-cols-3 gap-4 rounded-md border border-border bg-card p-5">
        <HQSelect
          label="Status"
          value={status ?? ALL_STATUS}
          options={[ALL_STATUS, ...statuses]}
          onChange={(v) =>
            void navigate({
              to: ".",
              search: { ...search, status: v === ALL_STATUS ? undefined : v },
            })
          }
        />
        <HQSelect
          label="Aanbod"
          value={offer ?? "Alle aanbod"}
          options={["Alle aanbod", ...offers]}
          onChange={(v) =>
            void navigate({
              to: ".",
              search: { ...search, aanbod: v === "Alle aanbod" ? undefined : v },
            })
          }
        />
        <HQSelect
          label="Sorteer op"
          value={sort}
          options={Object.keys(sorts)}
          labels={sorts}
          onChange={(v) =>
            void navigate({ to: ".", search: { ...search, sorteer: v } })
          }
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Schaal" className="flex gap-2">
          {(Object.keys(scales) as Scale[]).map((key) => (
            <Link
              key={key}
              to={link({ schaal: key })}
              aria-current={key === scale ? "page" : undefined}
              className={`rounded-md border px-3 py-2 text-sm ${key === scale ? "border-primary" : "border-border"}`}
            >
              {scales[key].label}
            </Link>
          ))}
        </nav>
        <Link
          to={link({ van: addMonths(from, -months).slice(0, 7) })}
          className={buttonClass}
        >
          Eerder
        </Link>
        <Link to={link({ van: undefined })} className={buttonClass}>
          Nu
        </Link>
        <Link
          to={link({ van: addMonths(from, months).slice(0, 7) })}
          className={buttonClass}
        >
          Later
        </Link>
      </div>
      {dated.length ? (
        <div
          className="overflow-x-auto rounded-md border border-border bg-card"
          role="region"
          aria-label="Tijdlijn"
          tabIndex={0}
        >
          <div className="w-max min-w-full">
            <div className="relative h-16 border-b border-border" style={{ width }}>
              {monthList.map((m) => (
                <div
                  key={m.start}
                  className="absolute inset-y-0 overflow-hidden border-l border-border px-3 py-2 first:border-l-0"
                  style={{ left: x(m.start), width: x(m.end) - x(m.start) }}
                >
                  <span className="block truncate text-sm text-foreground">{m.label}</span>
                </div>
              ))}
              {weekTicks.map((d, index) => (
                <span
                  key={d}
                  className="absolute top-8 h-8 border-l border-border/50 px-2 pt-1 text-xs text-muted-foreground"
                  style={{ left: x(d) }}
                >
                  {shortDay(d, index === 0 || d.endsWith("-01"))}
                </span>
              ))}
              {inside(data.today) && (
                <span
                  aria-hidden
                  className="absolute inset-y-0 w-0.5 bg-destructive"
                  style={{ left: x(data.today) + px / 2 }}
                >
                  <span className="absolute -left-1 top-0 size-2 rounded-full bg-destructive" />
                </span>
              )}
            </div>
            {dated.map((p) => {
              const start = firstDay(p) ?? from;
              const end = isCall(p) ? start : (p.end_date ?? start);
              const left = Math.max(0, x(start));
              const right = p.end_date && !isCall(p)
                ? Math.min(width, x(end) + px)
                : Math.min(width, left + px);
              const available = Math.max(0, width - left);
              const barWidth = Math.min(available, Math.max(right - left, 280));
              const showDates = barWidth >= 320;
              const showSignal = barWidth >= 560;
              const showOffer = barWidth >= 560;
              const clientStatus = p.hq_clients.status;
              const live = clientStatus === "Nieuw" || clientStatus === "Actief";
              const signal = signals(p).join(" · ");
              const next = p.next_appointment
                ? dutchDate(new Date(p.next_appointment))
                : null;
              return (
                <div key={p.id} className="relative h-20 border-b border-border last:border-b-0" style={{ width }}>
                  {lines}
                  {right > left && (
                    <Link
                      to={`/admin/klanten/${p.client_id}`}
                      title={`${p.hq_clients.name} · ${offerLabel(p.offer)} · ${longDate(start)}${p.end_date && !isCall(p) ? ` → ${longDate(end)}` : ""}${signal ? ` · ${signal}` : ""}`}
                      className={`absolute top-2 flex h-12 min-w-0 items-center gap-2 overflow-hidden rounded-md border bg-card px-3 text-xs transition-colors hover:border-primary ${live ? "border-primary" : "border-border"}`}
                      style={{ left, width: barWidth }}
                    >
                      <span className="max-w-56 shrink-0 truncate text-sm text-foreground">{p.hq_clients.name}</span>
                      <span className={`shrink-0 rounded-sm border px-1.5 py-0.5 text-[10px] ${live ? "border-primary" : "border-border"}`}>
                        {clientStatus}
                      </span>
                      {showDates && (
                        <span className="shrink-0 text-muted-foreground">
                          {longDate(start)}{p.end_date && !isCall(p) ? ` → ${longDate(end)}` : ""}
                        </span>
                      )}
                      {showSignal && signal && (
                        <span className="max-w-48 shrink-0 truncate text-[10px] text-destructive">{signal}</span>
                      )}
                      {showOffer && (
                        <span className="ml-auto shrink-0 rounded-sm border border-border bg-background px-2 py-0.5 text-[10px] text-muted-foreground">
                          {offerLabel(p.offer)}
                        </span>
                      )}
                    </Link>
                  )}
                  {data.marks
                    .filter((m) => m.purchase_id === p.id && inside(m.planned_date))
                    .map((m) => (
                      <span
                        key={m.id}
                        title={`${m.title} · ${formatDate(m.planned_date)} · ${m.status === "Klaar" ? "gedaan" : "gepland"}`}
                        className={`absolute top-14 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full border border-foreground text-[9px] leading-none ${m.status === "Klaar" ? "bg-foreground text-background" : "bg-card"}`}
                        style={{ left: x(m.planned_date) + px / 2 }}
                      >
                        {m.marker.slice(0, 1)}
                      </span>
                    ))}
                  {!isCall(p) && next && inside(next) && (
                    <span
                      title={`Volgende afspraak · ${formatDate(next)}`}
                      className="absolute top-14 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border border-foreground bg-card"
                      style={{ left: x(next) + px / 2 }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="rounded-md border border-border bg-card p-5 text-sm">
          Geen trajecten met datums in dit overzicht.
        </p>
      )}
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
        <li>Balk: looptijd van het traject</li>
        <li>I intake · A afspraak · E evaluatie</li>
        <li>Donker rondje: gedaan · licht rondje: gepland</li>
        <li>Open ruitje: volgende afspraak</li>
        <li>Rode lijn: vandaag</li>
      </ul>
      {undated.length > 0 && (
        <section className="rounded-md border border-border bg-card p-5">
          <h2 className="font-serif text-2xl mb-2">Nog zonder datum</h2>
          <p className="text-xs mb-3">
            Deze aankopen hebben nog geen startdatum en staan daarom niet op de
            tijdlijn.
          </p>
          <ul className="divide-y divide-border">
            {undated.map((p) => (
              <li key={p.id} className="py-3 text-sm flex flex-wrap gap-x-4">
                <Link to={`/admin/klanten/${p.client_id}`} className="underline">
                  {p.hq_clients.name}
                </Link>
                <span>{offerLabel(p.offer)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
