import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  deleteHQHours,
  getHQHours,
  saveHQHours,
} from "@/lib/hq-practice.functions";
import { hoursSchema, hoursText, isMonth, parseHours } from "@/lib/hq-practice";
import { addDays, addMonths, formatDay, hqHead, hqLink } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { buttonClass, Field, inputClass, Message } from "@/components/hq/Controls";

const hours = (month?: string) =>
  queryOptions({
    queryKey: ["hq", "hours", month ?? "nu"],
    queryFn: () => getHQHours({ data: month ? { month } : {} }),
    retry: false,
  });
const monthName = (month: string) =>
  new Intl.DateTimeFormat("nl-NL", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.parse(`${month}-01`)));

export const Route = createFileRoute("/_authenticated/admin/werkdagen")({
  validateSearch: (s: Record<string, unknown>): { maand?: string } =>
    typeof s["maand"] === "string" && isMonth(s["maand"])
      ? { maand: s["maand"] }
      : {},
  loaderDeps: ({ search }) => ({ maand: search.maand }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(hours(deps.maand)),
  head: () => hqHead("Werkdagen"),
  component: Workdays,
  errorComponent: () => (
    <p role="alert">
      Werkdagen kon niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});
function Workdays() {
  const search = Route.useSearch();
  const { data } = useSuspenseQuery(hours(search.maand));
  const cache = useQueryClient();
  const [form, setForm] = useState({ day: data.today, hours: "", note: "" });
  const [message, setMessage] = useState("");
  const refresh = () => cache.invalidateQueries({ queryKey: ["hq", "hours"] });
  const runSave = useServerFn(saveHQHours);
  const runDelete = useServerFn(deleteHQHours);
  const save = useMutation({
    mutationFn: (values: ReturnType<typeof hoursSchema.parse>) =>
      runSave({ data: values }),
    onSuccess: async (_, values) => {
      setMessage(`${hoursText(values.hours)} opgeslagen voor ${formatDay(values.day)}.`);
      setForm({ day: values.day, hours: "", note: "" });
      await refresh();
    },
    onError: (e) => setMessage(e.message),
  });
  const remove = useMutation({
    mutationFn: (day: string) => runDelete({ data: { day } }),
    onSuccess: async () => {
      setMessage("De uren zijn verwijderd.");
      await refresh();
    },
    onError: (e) => setMessage(e.message),
  });
  const monthLink = (amount: number) =>
    hqLink("/admin/werkdagen", {
      maand: addMonths(`${data.month}-01`, amount).slice(0, 7),
    });
  const current = data.totals.weeks.find(
    (w) => data.today >= w.start && data.today <= addDays(w.start, 6),
  );
  return (
    <div className="space-y-7">
      <header>
        <p className="hq-label mb-2">Danique HQ</p>
        <h1 className="font-serif text-4xl">Werkdagen</h1>
        <p className="mt-3">
          Vul per dag in hoeveel uur je hebt gewerkt. HQ telt ze op per week en
          per maand.
        </p>
      </header>
      <section className="rounded-md border border-border bg-card p-5">
        <h2 className="font-serif text-2xl mb-4">Uren invullen</h2>
        <form
          className="grid sm:grid-cols-[170px_130px_minmax(0,1fr)_auto] gap-4 items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = hoursSchema.safeParse({
              day: form.day,
              hours: parseHours(form.hours) ?? Number.NaN,
              note: form.note,
            });
            if (!parsed.success) {
              setMessage(
                parseHours(form.hours) === null
                  ? "Vul de uren in als 7, 7,5 of 7:30."
                  : (parsed.error.issues[0]?.message ?? "Controleer de velden."),
              );
              return;
            }
            save.mutate(parsed.data);
          }}
        >
          <Field label="Datum">
            <input
              type="date"
              className={inputClass}
              value={form.day}
              max={data.today}
              onChange={(e) => setForm({ ...form, day: e.target.value })}
            />
          </Field>
          <Field label="Gewerkte uren">
            <input
              className={inputClass}
              inputMode="decimal"
              placeholder="7,5"
              value={form.hours}
              onChange={(e) => setForm({ ...form, hours: e.target.value })}
            />
          </Field>
          <Field label="Notitie (optioneel)">
            <input
              className={inputClass}
              maxLength={120}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </Field>
          <button className={buttonClass} disabled={save.isPending}>
            {save.isPending ? "Bezig…" : "Opslaan"}
          </button>
        </form>
        <p className="text-xs mt-3">
          Een dag die al is ingevuld wordt overschreven. Houd de notitie
          zakelijk; gezondheidsgegevens horen in MijnDiAd.
        </p>
      </section>
      {message && <Message>{message}</Message>}
      <div className="grid sm:grid-cols-2 gap-4">
        <section className="rounded-md border border-border bg-card p-5">
          <h2 className="hq-label">
            {current ? `Deze week (week ${current.week})` : "Deze week"}
          </h2>
          <p className="font-serif text-4xl mt-3">
            {current ? hoursText(current.total) : "–"}
          </p>
        </section>
        <section className="rounded-md border border-border bg-card p-5">
          <h2 className="hq-label">Totaal {monthName(data.month)}</h2>
          <p className="font-serif text-4xl mt-3">{hoursText(data.totals.month)}</p>
          <p className="text-sm mt-2">
            {data.totals.days} {data.totals.days === 1 ? "werkdag" : "werkdagen"}
          </p>
        </section>
      </div>
      <section className="rounded-md border border-border bg-card p-5">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <h2 className="font-serif text-2xl capitalize">{monthName(data.month)}</h2>
          <nav aria-label="Maand kiezen" className="flex gap-2 text-sm">
            <Link to={monthLink(-1)} className={buttonClass}>
              Vorige maand
            </Link>
            <Link to={monthLink(1)} className={buttonClass}>
              Volgende maand
            </Link>
          </nav>
        </div>
        <div className="space-y-6">
          {data.totals.weeks.map((week) => {
            const days = data.days.filter(
              (d) => d.day >= week.start && d.day <= addDays(week.start, 6),
            );
            return (
              <div key={week.start}>
                <h3 className="flex flex-wrap justify-between gap-3 border-b border-border pb-2 text-sm">
                  <span className="font-serif text-lg">
                    Week {week.week} · {formatDay(week.start)} t/m{" "}
                    {formatDay(addDays(week.start, 6))}
                  </span>
                  <span>{hoursText(week.total)}</span>
                </h3>
                {days.length ? (
                  <ul className="divide-y divide-border">
                    {days.map((d) => (
                      <li
                        key={d.day}
                        className="py-3 text-sm grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[200px_90px_minmax(0,1fr)_auto] gap-x-4 gap-y-1 items-center"
                      >
                        <span>{formatDay(d.day)}</span>
                        <span>{hoursText(d.hours)}</span>
                        <span className="min-w-0 break-words">{d.note}</span>
                        <span className="flex gap-3">
                          <button
                            className="underline"
                            onClick={() =>
                              setForm({
                                day: d.day,
                                hours: String(d.hours).replace(".", ","),
                                note: d.note,
                              })
                            }
                          >
                            Bewerken
                          </button>
                          <button
                            className="underline"
                            disabled={remove.isPending}
                            aria-label={`Verwijder uren van ${formatDay(d.day)}`}
                            onClick={() => remove.mutate(d.day)}
                          >
                            Verwijderen
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-3 text-sm">Geen uren ingevuld.</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
