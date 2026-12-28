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
  deleteHQYearDate,
  getHQYear,
  saveHQYearDate,
} from "@/lib/hq-projects.functions";
import { yearDateSchema } from "@/lib/hq-projects";
import { euro } from "@/lib/hq-finance";
import { hqHead, hqLink } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { buttonClass, Field, inputClass, Message } from "@/components/hq/Controls";

const yearQuery = (year?: number) =>
  queryOptions({
    queryKey: ["hq", "jaar", year ?? "nu"],
    queryFn: () => getHQYear({ data: year ? { year } : {} }),
    retry: false,
  });
const monthName = (month: string) =>
  new Intl.DateTimeFormat("nl-NL", { timeZone: "UTC", month: "long" }).format(
    new Date(Date.parse(`${month}-01`)),
  );
const dayOf = (day: string) => Number(day.slice(8, 10));

export const Route = createFileRoute("/_authenticated/admin/jaaroverzicht")({
  validateSearch: (s: Record<string, unknown>): { jaar?: number } => {
    const year = Number(s["jaar"]);
    return Number.isInteger(year) && year >= 2020 && year <= 2100 ? { jaar: year } : {};
  },
  loaderDeps: ({ search }) => ({ jaar: search.jaar }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(yearQuery(deps.jaar)),
  head: () => hqHead("Jaaroverzicht"),
  component: Year,
  errorComponent: () => (
    <p role="alert">
      Het jaaroverzicht kon niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});

function Year() {
  const search = Route.useSearch();
  const { data } = useSuspenseQuery(yearQuery(search.jaar));
  const cache = useQueryClient();
  const [form, setForm] = useState({ day: "", title: "" });
  const [message, setMessage] = useState("");
  const refresh = () => cache.invalidateQueries({ queryKey: ["hq", "jaar"] });
  const runSave = useServerFn(saveHQYearDate);
  const runDelete = useServerFn(deleteHQYearDate);
  const save = useMutation({
    mutationFn: (parsed: ReturnType<typeof yearDateSchema.parse>) => runSave({ data: parsed }),
    onSuccess: async () => {
      setForm({ day: "", title: "" });
      setMessage("De datum staat in je jaaroverzicht.");
      await refresh();
    },
    onError: (e) => setMessage(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => runDelete({ data: { id } }),
    onSuccess: refresh,
    onError: (e) => setMessage(e.message),
  });
  const thisMonth = data.today.slice(0, 7);
  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="hq-label mb-2">Danique HQ</p>
          <h1 className="font-serif text-4xl">Jaaroverzicht {data.year}</h1>
          <p className="mt-3">
            Je jaar in twaalf kaarten: trajecten, inkomsten, lanceringen en
            belangrijke data.
          </p>
        </div>
        <nav aria-label="Jaar kiezen" className="flex gap-2 text-sm">
          <Link to={hqLink("/admin/jaaroverzicht", { jaar: String(data.year - 1) })} className={buttonClass}>
            {data.year - 1}
          </Link>
          <Link to={hqLink("/admin/jaaroverzicht", { jaar: String(data.year + 1) })} className={buttonClass}>
            {data.year + 1}
          </Link>
        </nav>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.cards.map((c) => {
          const past = c.month < thisMonth;
          const empty =
            !c.starts.length && !c.ends.length && !c.launches.length && !c.dates.length;
          return (
            <li
              key={c.month}
              className={`min-w-0 rounded-md border bg-card p-5 ${c.month === thisMonth ? "border-primary" : "border-border"}`}
            >
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 className="font-serif text-2xl capitalize">{monthName(c.month)}</h2>
                {c.month === thisMonth && <span className="hq-label">Deze maand</span>}
              </div>
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="hq-label mb-1">
                    {past ? "Ontvangen" : c.month === thisMonth ? "Ontvangen en verwacht" : "Verwachte inkomsten"}
                  </dt>
                  <dd>
                    {past
                      ? euro(c.received)
                      : c.month === thisMonth
                        ? `${euro(c.received)} · nog ${euro(c.expected)}`
                        : euro(c.expected)}
                  </dd>
                </div>
                {(
                  [
                    ["Trajecten starten", c.starts],
                    ["Trajecten eindigen", c.ends],
                  ] as const
                ).map(
                  ([label, list]) =>
                    list.length > 0 && (
                      <div key={label}>
                        <dt className="hq-label mb-1">
                          {label} ({list.length})
                        </dt>
                        <dd>
                          <ul className="space-y-0.5">
                            {list.map((line, i) => (
                              <li key={`${line}-${i}`} className="break-words">
                                {line}
                              </li>
                            ))}
                          </ul>
                        </dd>
                      </div>
                    ),
                )}
                {c.launches.length > 0 && (
                  <div>
                    <dt className="hq-label mb-1">Lanceringen en acties</dt>
                    <dd>
                      <ul className="space-y-0.5">
                        {c.launches.map((l) => (
                          <li key={l.id} className="flex gap-2">
                            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-sunflower" aria-hidden />
                            <Link to="/admin/projecten" className="underline break-words">
                              {dayOf(l.day)} · {l.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                )}
                {c.dates.length > 0 && (
                  <div>
                    <dt className="hq-label mb-1">Belangrijke data</dt>
                    <dd>
                      <ul className="space-y-0.5">
                        {c.dates.map((d) => (
                          <li key={d.id ?? d.title} className="flex justify-between gap-3">
                            <span className="break-words">
                              {dayOf(d.day)} · {d.title}
                            </span>
                            {d.id && (
                              <button
                                className="shrink-0 text-xs underline"
                                disabled={remove.isPending}
                                aria-label={`Verwijder ${d.title}`}
                                onClick={() => d.id && remove.mutate(d.id)}
                              >
                                Weg
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                )}
              </dl>
              {empty && <p className="mt-4 text-xs">Nog niets gepland.</p>}
            </li>
          );
        })}
      </ul>
      <section className="rounded-md border border-border bg-card p-5">
        <h2 className="font-serif text-2xl mb-4">Belangrijke datum toevoegen</h2>
        <form
          className="grid gap-4 sm:grid-cols-[170px_minmax(0,1fr)_auto] items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = yearDateSchema.safeParse(form);
            if (!parsed.success) {
              setMessage(parsed.error.issues[0]?.message ?? "Controleer de velden.");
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
              onChange={(e) => setForm({ ...form, day: e.target.value })}
            />
          </Field>
          <Field label="Wat is er die dag?">
            <input
              className={inputClass}
              maxLength={120}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </Field>
          <button className={buttonClass} disabled={save.isPending}>
            Toevoegen
          </button>
        </form>
        {message && (
          <div className="mt-3">
            <Message>{message}</Message>
          </div>
        )}
        <p className="mt-3 text-xs">
          Lanceringen komen uit Projecten (de datum bij een project).
          Inkomsten komen uit Plug&Pay en de btw-aangiftes staan er vanzelf in.
        </p>
      </section>
    </div>
  );
}
