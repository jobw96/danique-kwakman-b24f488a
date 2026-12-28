import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { getHQFinance, syncHQPlugPay } from "@/lib/hq-finance.functions";
import { euro } from "@/lib/hq-finance";
import { formatDate, hqHead, hqLink } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { buttonClass, Message } from "@/components/hq/Controls";
import { FixedCosts, Pots, ProductRow } from "@/components/hq/Finance";
import { Payout, VatQuarters } from "@/components/hq/Extras";

const tabs = ["overzicht", "klanten", "uitbetalen", "btw", "potjes", "producten"] as const;
type Tab = (typeof tabs)[number];
const tabLabels: Record<Tab, string> = {
  overzicht: "Overzicht",
  klanten: "Per klant",
  uitbetalen: "Uitbetalen",
  btw: "Btw per kwartaal",
  potjes: "Potjes en vaste kosten",
  producten: "Producten en koppeling",
};
const WEBHOOK_URL = "https://daniquekwakman.nl/api/public/plugpay";
const triggers = [
  "Bestelling betaald",
  "Betaling/incasso mislukt",
  "Termijnbetaling geactiveerd",
  "Termijnbetaling geëindigd",
  "Factuur aangemaakt",
  "Factuur gecrediteerd",
  "Abonnement geëindigd",
];
const finance = () =>
  queryOptions({
    queryKey: ["hq", "finance"],
    queryFn: () => getHQFinance(),
    retry: false,
  });
const monthName = (month: string) =>
  new Intl.DateTimeFormat("nl-NL", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.parse(`${month}-01`)));
const moment = (value: string) =>
  new Intl.DateTimeFormat("nl-NL", {
    timeZone: "Europe/Amsterdam",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

export const Route = createFileRoute("/_authenticated/admin/financien")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { tab?: string; btw?: string } => ({
    ...(typeof s["tab"] === "string" ? { tab: s["tab"] } : {}),
    ...(typeof s["btw"] === "string" ? { btw: s["btw"] } : {}),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(finance()),
  head: () => hqHead("Financiën"),
  component: Finance,
  errorComponent: () => (
    <p role="alert">
      Financiën kon niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});
function Finance() {
  const search = Route.useSearch();
  const tab = tabs.find((t) => t === search.tab) ?? "overzicht";
  const excl = search.btw === "excl";
  const { data } = useSuspenseQuery(finance());
  const cache = useQueryClient();
  const [message, setMessage] = useState("");
  const run = useServerFn(syncHQPlugPay);
  const sync = useMutation({
    mutationFn: () => run(),
    onSuccess: async (r) => {
      setMessage(
        `Bijgewerkt: ${r.orders} bestellingen en ${r.subscriptions} termijnbetalingen opgehaald. ${r.purchases} ${r.purchases === 1 ? "aankoop" : "aankopen"} gekoppeld.`,
      );
      await cache.invalidateQueries({ queryKey: ["hq"] });
    },
    onError: (e) => setMessage(e.message),
  });
  const link = (next: Tab, nextExcl: boolean) =>
    hqLink("/admin/financien", {
      ...(next === "overzicht" ? {} : { tab: next }),
      ...(nextExcl ? { btw: "excl" } : {}),
    });
  const pick = <T extends Record<string, unknown>>(row: T, key: string) =>
    Number(row[`${key}_${excl ? "excl" : "incl"}`] ?? 0);
  const unset = data.products.filter((p) => !p.confirmed).length;
  return (
    <div className="space-y-7">
      <header className="flex flex-wrap justify-between gap-4 items-end">
        <div>
          <p className="hq-label mb-2">Danique HQ</p>
          <h1 className="font-serif text-4xl">Financiën</h1>
          <p className="mt-3">
            Wat er binnenkomt, wat je nog verwacht en wat je opzij zet.
          </p>
          <p className="mt-2 text-xs">
            {data.syncedAt
              ? `Laatst opgehaald uit Plug&Pay: ${moment(data.syncedAt)}`
              : "Nog niets opgehaald uit Plug&Pay."}
          </p>
        </div>
        <button
          className={buttonClass}
          disabled={sync.isPending}
          onClick={() => sync.mutate()}
        >
          {sync.isPending ? "Bezig met ophalen…" : "Haal bestellingen op"}
        </button>
      </header>
      {message && <Message>{message}</Message>}
      {unset > 0 && tab !== "producten" && data.syncedAt && (
        <p className="rounded-md border border-border bg-card p-4 text-sm">
          {unset} {unset === 1 ? "product is" : "producten zijn"} nog niet
          ingesteld.{" "}
          <Link to={link("producten", excl)} className="underline">
            Stel in wat elk product is
          </Link>
          , dan worden trajecten en losse calls aan klanten gekoppeld.
        </p>
      )}
      <div className="flex flex-wrap justify-between gap-3">
        <nav aria-label="Onderdelen van Financiën" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <Link
              key={t}
              to={link(t, excl)}
              aria-current={t === tab ? "page" : undefined}
              className={`rounded-md border px-3 py-2 text-sm ${t === tab ? "border-primary" : "border-border"}`}
            >
              {tabLabels[t]}
            </Link>
          ))}
        </nav>
        {(tab === "overzicht" || tab === "klanten") && (
          <nav aria-label="Btw" className="flex gap-2">
            {[false, true].map((value) => (
              <Link
                key={String(value)}
                to={link(tab, value)}
                aria-current={value === excl ? "page" : undefined}
                className={`rounded-md border px-3 py-2 text-sm ${value === excl ? "border-primary" : "border-border"}`}
              >
                {value ? "Excl. btw" : "Incl. btw"}
              </Link>
            ))}
          </nav>
        )}
      </div>

      {tab === "overzicht" && (
        <>
          {data.failed.length > 0 && (
            <section className="rounded-md border border-primary bg-card p-5">
              <h2 className="font-serif text-2xl mb-3">Mislukte betalingen</h2>
              <ul className="divide-y divide-border">
                {data.failed.map((o) => (
                  <li
                    key={o.order_id}
                    className="py-3 text-sm grid sm:grid-cols-[110px_minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-4 gap-y-1"
                  >
                    <span>{formatDate(o.ordered_at)}</span>
                    {o.client_id ? (
                      <Link
                        to={`/admin/klanten/${o.client_id}`}
                        className="underline break-words"
                      >
                        {o.name || o.email}
                      </Link>
                    ) : (
                      <span className="break-words">{o.name || o.email}</span>
                    )}
                    <span className="break-words">{o.title}</span>
                    <span>{euro(pick(o, "amount"))}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="grid sm:grid-cols-3 gap-4">
            {(
              [
                ["Ontvangen deze maand", "received"],
                ["Nog verwacht deze maand", "expected"],
                ["Totaal openstaand", "open"],
              ] as const
            ).map(([label, key]) => (
              <div
                key={key}
                className="rounded-md border border-border bg-card p-5"
              >
                <p className="text-sm">{label}</p>
                <p className="font-serif text-3xl mt-2">
                  {euro(pick(data.totals, key))}
                </p>
              </div>
            ))}
          </section>
          <section className="rounded-md border border-border bg-card p-5">
            <h2 className="font-serif text-2xl mb-1">Per maand</h2>
            <p className="text-sm mb-4">
              Ontvangen is wat in die maand is betaald. Verwacht zijn de
              termijnen die nog geïncasseerd worden, 12 maanden vooruit.
              Bedragen {excl ? "exclusief" : "inclusief"} btw.
            </p>
            <div
              className="overflow-x-auto"
              role="region"
              aria-label="Ontvangen en verwacht per maand"
              tabIndex={0}
            >
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="text-left border-b border-border">
                    <th className="py-2 pr-4 font-normal">Maand</th>
                    <th className="py-2 pr-4 font-normal text-right">Ontvangen</th>
                    <th className="py-2 font-normal text-right">Verwacht</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.months.map((m) => {
                    const month = data.today.slice(0, 7);
                    return (
                      <tr
                        key={m.month}
                        {...(m.month === month ? { "aria-current": "date" as const } : {})}
                      >
                        <td className="py-2 pr-4">
                          {monthName(m.month)}
                          {m.month === month ? " · nu" : ""}
                        </td>
                        <td className="py-2 pr-4 text-right">
                          {m.month > month ? "–" : euro(pick(m, "received"))}
                        </td>
                        <td className="py-2 text-right">
                          {m.month < month ? "–" : euro(pick(m, "expected"))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          {data.unfinishedCount > 0 && (
            <section className="rounded-md border border-border bg-card p-5">
              <h2 className="font-serif text-2xl mb-1">
                Niet afgeronde bestellingen
              </h2>
              <p className="text-sm mb-3">
                {data.unfinishedCount}{" "}
                {data.unfinishedCount === 1 ? "bestelling is" : "bestellingen zijn"}{" "}
                gestart maar niet betaald. Ze tellen nergens mee.
              </p>
              <ul className="divide-y divide-border">
                {data.unfinished.map((o) => (
                  <li
                    key={o.order_id}
                    className="py-3 text-sm grid sm:grid-cols-[110px_minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-4 gap-y-1"
                  >
                    <span>{formatDate(o.ordered_at)}</span>
                    <span className="break-words">{o.name || o.email}</span>
                    <span className="break-words">{o.title}</span>
                    <span>{euro(pick(o, "amount"))}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {tab === "klanten" && (
        <section className="rounded-md border border-border bg-card p-5">
          <h2 className="font-serif text-2xl mb-1">Per klant</h2>
          <p className="text-sm mb-4">
            Iedereen met een betaalde of openstaande bestelling in Plug&Pay.
            Bedragen {excl ? "exclusief" : "inclusief"} btw.
          </p>
          {data.clients.length ? (
            <ul className="divide-y divide-border">
              {data.clients.map((c) => (
                <li key={c.email} className="py-4 text-sm space-y-2">
                  <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                    {c.client_id ? (
                      <Link
                        to={`/admin/klanten/${c.client_id}`}
                        className="underline break-words"
                      >
                        {c.name || c.email}
                      </Link>
                    ) : (
                      <span className="break-words">{c.name || c.email}</span>
                    )}
                    {c.failed && <span>Betaling mislukt</span>}
                  </div>
                  <dl className="grid grid-cols-2 lg:grid-cols-5 gap-x-4 gap-y-2">
                    <div>
                      <dt className="hq-label">Totaal</dt>
                      <dd>{euro(pick(c, "paid") + pick(c, "open"))}</dd>
                    </div>
                    <div>
                      <dt className="hq-label">Betaald</dt>
                      <dd>{euro(pick(c, "paid"))}</dd>
                    </div>
                    <div>
                      <dt className="hq-label">Openstaand</dt>
                      <dd>{euro(pick(c, "open"))}</dd>
                    </div>
                    <div>
                      <dt className="hq-label">Termijn</dt>
                      <dd>
                        {c.terms_total
                          ? `${c.terms_paid} van ${c.terms_total}`
                          : "In één keer"}
                      </dd>
                    </div>
                    <div>
                      <dt className="hq-label">Volgende incasso</dt>
                      <dd>{c.next_at ? formatDate(c.next_at) : "Geen"}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">
              Nog geen betalingen. Klik op “Haal bestellingen op”.
            </p>
          )}
        </section>
      )}

      {tab === "potjes" && (
        <>
          <Pots pots={data.pots} />
          <FixedCosts costs={data.costs} totals={data.costTotals} />
        </>
      )}

      {tab === "producten" && (
        <>
          <section className="rounded-md border border-border bg-card p-5">
            <h2 className="font-serif text-2xl mb-1">Producten</h2>
            <p className="text-sm">
              Kies per product wat het is en hoeveel termijnen en afspraken
              erbij horen. Na opslaan worden betaalde bestellingen van dat
              product aan een klant gekoppeld. Bestellingen van de laatste 14
              dagen krijgen meteen de checklist; bij oudere doe je dat zelf op
              de klantkaart.
            </p>
            {data.products.length ? (
              <div className="divide-y divide-border">
                {data.products.map((p) => (
                  <ProductRow key={p.product_id} product={p} />
                ))}
              </div>
            ) : (
              <p className="text-sm mt-4">
                Nog geen producten. Klik op “Haal bestellingen op”.
              </p>
            )}
          </section>
          <section className="rounded-md border border-border bg-card p-5 text-sm space-y-3">
            <h2 className="font-serif text-2xl">Koppeling met Plug&Pay</h2>
            <p>
              HQ leest alleen uit Plug&Pay. Er verandert daar niets en er gaat
              niets naar klanten.
            </p>
            <p>
              Elke ochtend rond 05:00 worden alle bestellingen opgehaald, zodra
              de site is gepubliceerd. Met de knop bovenaan kan het altijd
              direct.
            </p>
            <h3 className="font-serif text-lg pt-2">Direct bijwerken bij een betaling</h3>
            <p>
              {data.webhookReady
                ? data.lastEventAt
                  ? `De webhooksleutel is ingevuld. Laatste melding van Plug&Pay: ${moment(data.lastEventAt)}.`
                  : "De webhooksleutel is ingevuld. Er is nog geen melding van Plug&Pay binnengekomen."
                : "De webhooksleutel is nog niet ingevuld, dus meldingen worden nog geweigerd."}
            </p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>
                Ga in Plug&Pay naar Instellingen → Koppelingen → Koppeling
                toevoegen.
              </li>
              <li>Kies als actie “Webhook V2” en vul dit adres in:</li>
            </ol>
            <p className="rounded-md border border-border p-3 break-all select-all">
              {WEBHOOK_URL}
            </p>
            <ol start={3} className="list-decimal pl-5 space-y-1.5">
              <li>
                Vul bij de koppeling je webhooksleutel in (Instellingen →
                Ontwikkelaars).
              </li>
              <li>Maak zo één koppeling per moment:</li>
            </ol>
            <ul className="list-disc pl-10 space-y-1">
              {triggers.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>
        </>
      )}
      {tab === "uitbetalen" && <Payout data={data} />}
      {tab === "btw" && <VatQuarters data={data} />}
    </div>
  );
}
