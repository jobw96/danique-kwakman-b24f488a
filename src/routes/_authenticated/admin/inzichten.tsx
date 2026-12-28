import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { getHQInsights, saveHQCapacity } from "@/lib/hq-extras.functions";
import { capacitySchema, percent, type FunnelRow } from "@/lib/hq-extras";
import { formatDate, hqHead, hqLink } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { buttonClass, inputClass, Message } from "@/components/hq/Controls";

const tabs = [
  ["kennismaking", "Van kennismaking naar klant"],
  ["ruimte", "Ruimte voor nieuwe klanten"],
  ["onderzoeken", "Onderzoeken"],
] as const;
const insights = () =>
  queryOptions({
    queryKey: ["hq", "inzichten"],
    queryFn: () => getHQInsights(),
    retry: false,
  });
const monthName = (month: string) =>
  new Intl.DateTimeFormat("nl-NL", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.parse(`${month}-01`)));
const share = (part: number, whole: number) => {
  const value = percent(part, whole);
  return value === null ? "–" : `${value}%`;
};

export const Route = createFileRoute("/_authenticated/admin/inzichten")({
  validateSearch: (s: Record<string, unknown>): { tab?: string } =>
    typeof s["tab"] === "string" ? { tab: s["tab"] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(insights()),
  head: () => hqHead("Inzichten"),
  component: Insights,
  errorComponent: () => (
    <p role="alert">
      De inzichten konden niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});

function FunnelTable({
  caption,
  first,
  rows,
  name,
}: {
  caption: string;
  first: string;
  rows: FunnelRow[];
  name: (key: string) => string;
}) {
  return (
    <section className="rounded-md border border-border bg-card p-5">
      <h2 className="font-serif text-2xl mb-3">{caption}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[820px]">
          <thead>
            <tr className="text-left border-b border-border align-bottom">
              <th className="py-2 pr-4 font-normal">{first}</th>
              {[
                "Leads",
                "Kennismakingen",
                "Klanten",
                "Lead → kennismaking",
                "Kennismaking → klant",
                "Afgehaakt voor kennismaking",
                "Afgehaakt na kennismaking",
                "Klanten zonder lead",
              ].map((h) => (
                <th key={h} className="py-2 pr-4 font-normal text-right">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.key}>
                <td className="py-2.5 pr-4 capitalize">{name(r.key)}</td>
                <td className="py-2.5 pr-4 text-right">{r.leads}</td>
                <td className="py-2.5 pr-4 text-right">{r.intros}</td>
                <td className="py-2.5 pr-4 text-right">{r.clients}</td>
                <td className="py-2.5 pr-4 text-right">{share(r.intros, r.leads)}</td>
                <td className="py-2.5 pr-4 text-right">{share(r.clients, r.intros)}</td>
                <td className="py-2.5 pr-4 text-right">{r.lostBefore}</td>
                <td className="py-2.5 pr-4 text-right">{r.lostAfter}</td>
                <td className="py-2.5 pr-4 text-right">{r.direct}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Insights() {
  const search = Route.useSearch();
  const tab = tabs.find(([key]) => key === search.tab)?.[0] ?? "kennismaking";
  const { data } = useSuspenseQuery(insights());
  const cache = useQueryClient();
  const [capacity, setCapacity] = useState(String(data.capacity));
  const [message, setMessage] = useState("");
  const run = useServerFn(saveHQCapacity);
  const save = useMutation({
    mutationFn: (value: number) => run({ data: { capacity: value } }),
    onSuccess: async () => {
      setMessage("Opgeslagen.");
      await cache.invalidateQueries({ queryKey: ["hq", "inzichten"] });
    },
    onError: (e) => setMessage(e.message),
  });
  const stalled = data.tests.filter((t) => t.stalled).length;
  return (
    <div className="space-y-7">
      <header>
        <p className="hq-label mb-2">Danique HQ</p>
        <h1 className="font-serif text-4xl">Inzichten</h1>
        <p className="mt-3">
          Hoe leads klant worden, hoeveel plek je hebt en welke onderzoeken
          lopen.
        </p>
      </header>
      <nav aria-label="Onderdelen van Inzichten" className="flex flex-wrap gap-2">
        {tabs.map(([key, label]) => (
          <Link
            key={key}
            to={hqLink("/admin/inzichten", key === "kennismaking" ? {} : { tab: key })}
            aria-current={key === tab ? "page" : undefined}
            className={`rounded-md border px-3 py-2 text-sm ${key === tab ? "border-primary" : "border-border"}`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tab === "kennismaking" && (
        <>
          <p className="text-sm">
            Laatste 12 maanden. Een lead telt in de maand waarin die
            binnenkwam. Een kennismaking telt zodra je bij de lead de datum
            “Kennismaking gehad op” invult; afhaken is de status Afgesloten.
          </p>
          <FunnelTable
            caption="Per bron"
            first="Bron"
            rows={data.funnel.channels}
            name={(key) => key}
          />
          <FunnelTable
            caption="Per maand"
            first="Maand"
            rows={data.funnel.months}
            name={monthName}
          />
          <section className="rounded-md border border-border bg-card p-5">
            <h2 className="font-serif text-2xl mb-3">Waar en waarom mensen afhaken</h2>
            {data.funnel.reasons.length ? (
              <ul className="divide-y divide-border text-sm">
                {data.funnel.reasons.map((r) => (
                  <li
                    key={`${r.stage}-${r.reason}`}
                    className="py-2.5 grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[200px_minmax(0,1fr)_auto] gap-x-4 gap-y-1"
                  >
                    <span>{r.stage}</span>
                    <span className="break-words">{r.reason}</span>
                    <span>{r.count}×</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm">Nog geen afgesloten leads in deze periode.</p>
            )}
          </section>
        </>
      )}

      {tab === "ruimte" && (
        <>
          <section className="rounded-md border border-border bg-card p-5">
            <h2 className="font-serif text-2xl mb-4">Hoeveel actieve klanten kan je aan?</h2>
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = capacitySchema.safeParse({ capacity: Number(capacity) });
                if (!parsed.success || capacity.trim() === "") {
                  setMessage("Vul een heel getal in.");
                  return;
                }
                save.mutate(parsed.data.capacity);
              }}
            >
              <label className="block space-y-1.5 text-sm">
                <span>Aantal actieve klanten</span>
                <input
                  className={`${inputClass} w-28`}
                  inputMode="numeric"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                />
              </label>
              <button className={buttonClass} disabled={save.isPending}>
                Opslaan
              </button>
            </form>
            {message && (
              <div className="mt-3">
                <Message>{message}</Message>
              </div>
            )}
          </section>
          <section className="rounded-md border border-border bg-card p-5">
            <h2 className="font-serif text-2xl mb-3">Komende 12 maanden</h2>
            {data.capacity === 0 && (
              <p className="text-sm mb-3">
                Vul hierboven in hoeveel klanten je aankunt; dan zie je per
                maand hoeveel plek er is.
              </p>
            )}
            <ul className="divide-y divide-border text-sm">
              {data.room.rows.map((r) => (
                <li
                  key={r.month}
                  className="py-2.5 grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-6"
                >
                  <span className="capitalize">{monthName(r.month)}</span>
                  <span>
                    {r.active} {r.active === 1 ? "klant" : "klanten"} actief
                  </span>
                  <span className="w-28 text-right">
                    {data.capacity === 0
                      ? "–"
                      : r.free > 0
                        ? `${r.free} ${r.free === 1 ? "plek" : "plekken"} vrij`
                        : r.free === 0
                          ? "Vol"
                          : `${-r.free} te veel`}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-xs mt-4">
              Een klant telt mee in elke maand tussen de start- en einddatum
              van een traject. Losse calls en gearchiveerde klanten tellen niet
              mee.
              {data.room.openEnded > 0 &&
                ` ${data.room.openEnded} ${data.room.openEnded === 1 ? "klant heeft" : "klanten hebben"} nog geen einddatum en ${data.room.openEnded === 1 ? "telt" : "tellen"} daarom elke maand mee.`}
              {data.room.undated > 0 &&
                ` ${data.room.undated} ${data.room.undated === 1 ? "klant heeft" : "klanten hebben"} nog geen startdatum en ${data.room.undated === 1 ? "telt" : "tellen"} niet mee.`}
            </p>
          </section>
        </>
      )}

      {tab === "onderzoeken" && (
        <section className="rounded-md border border-border bg-card p-5">
          <h2 className="font-serif text-2xl mb-2">Lopende onderzoeken</h2>
          <p className="text-sm mb-3">
            {data.tests.length
              ? `${data.tests.length} lopend, waarvan ${stalled} langer dan 3 weken op dezelfde stap.`
              : "Er lopen nu geen onderzoeken."}{" "}
            Een onderzoek voeg je toe op de klantkaart. Alleen status en datum,
            nooit uitslagen.
          </p>
          <ul className="divide-y divide-border text-sm">
            {data.tests.map((t) => (
              <li
                key={t.id}
                className="py-3 grid sm:grid-cols-[minmax(0,1fr)_170px_minmax(0,1fr)] gap-x-4 gap-y-1"
              >
                <Link to={`/admin/klanten/${t.client_id}`} className="underline break-words">
                  {t.client}
                </Link>
                <span>{t.kind}</span>
                <span>
                  {t.step} · sinds {formatDate(t.since)}
                  {t.stalled && " · staat stil"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
