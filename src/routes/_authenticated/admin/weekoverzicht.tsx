import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { listHQReviews, saveHQReview } from "@/lib/hq.functions";
import { addDays, formatDate, hqHead, isoWeek } from "@/lib/hq";
import { buttonClass, Message } from "@/components/hq/Controls";
import { euro } from "@/lib/hq-finance";
import { signed } from "@/lib/hq-instagram";

const reviews = () =>
  queryOptions({
    queryKey: ["hq", "reviews"],
    queryFn: () => listHQReviews(),
    retry: false,
  });
const groups: { title: string; rows: [string, string][] }[] = [
  {
    title: "Klanten en leads",
    rows: [
      ["nieuwe_klanten", "Nieuwe klanten deze week"],
      ["nieuwe_leads", "Nieuwe leads deze week"],
      ["leads_open", "Open leads"],
      ["nieuwe_aankopen", "Nieuwe aankopen deze week"],
      ["klanten_nieuw", "Status Nieuw"],
      ["klanten_actief", "Status Actief"],
      ["klanten_nazorg", "Status Nazorg"],
    ],
  },
  {
    title: "Betalingen",
    rows: [
      ["betaling_openstaand", "Openstaand"],
      ["betaling_deels", "Deels betaald"],
      ["betaling_mislukt", "Mislukt"],
      ["ontvangen_incl", "Ontvangen deze week"],
      ["verwacht_incl", "Verwacht volgende week"],
    ],
  },
  {
    title: "Afspraken",
    rows: [
      ["afspraken_gepland", "Gepland in deze week"],
      ["afspraken_gedaan", "Daarvan afgevinkt"],
    ],
  },
  {
    title: "Instagram",
    rows: [
      ["ig_volgers", "Volgers eind van de week"],
      ["ig_groei", "Groei deze week"],
      ["ig_bereik", "Bereik"],
      ["ig_weergaven", "Weergaven"],
    ],
  },
  {
    title: "Taken",
    rows: [
      ["taken_afgerond", "Afgerond deze week"],
      ["taken_open", "Nog open van deze week"],
    ],
  },
];
export const Route = createFileRoute("/_authenticated/admin/weekoverzicht")({
  loader: ({ context }) => context.queryClient.ensureQueryData(reviews()),
  head: () => hqHead("Weekoverzicht"),
  component: Reviews,
  errorComponent: () => (
    <p role="alert">
      Het weekoverzicht kon niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});
function Reviews() {
  const { data } = useSuspenseQuery(reviews());
  const cache = useQueryClient();
  const [message, setMessage] = useState("");
  const run = useServerFn(saveHQReview);
  const save = useMutation({
    mutationFn: () => run(),
    onSuccess: async (result) => {
      setMessage(
        result.created
          ? "Het overzicht van vorige week is bewaard."
          : "Het overzicht van vorige week bestond al.",
      );
      await cache.invalidateQueries({ queryKey: ["hq"] });
    },
    onError: (e) => setMessage(e.message),
  });
  const saved = data.reviews.some((r) => r.week_start === data.previousWeek);
  return (
    <div className="space-y-7">
      <header>
        <p className="hq-label mb-2">Danique HQ</p>
        <h1 className="font-serif text-4xl">Weekoverzicht</h1>
        <p className="mt-3">
          Een bewaarde terugblik per week op je klanten, betalingen, afspraken,
          taken en Instagram.
        </p>
      </header>
      {!saved && (
        <section className="rounded-md border border-border bg-card p-5 space-y-3">
          <p className="text-sm">
            Het overzicht van week {isoWeek(data.previousWeek).week} (
            {formatDate(data.previousWeek)} t/m{" "}
            {formatDate(addDays(data.previousWeek, 6))}) is nog niet bewaard.
          </p>
          <button
            className={buttonClass}
            disabled={save.isPending}
            onClick={() => save.mutate()}
          >
            {save.isPending ? "Bezig…" : "Bewaar overzicht van vorige week"}
          </button>
        </section>
      )}
      {message && <Message>{message}</Message>}
      {!data.reviews.length && (
        <p className="rounded-md border border-border bg-card p-5 text-sm">
          Nog geen bewaarde weekoverzichten.
        </p>
      )}
      {data.reviews.map((r) => (
        <section
          key={r.week_start}
          className="rounded-md border border-border bg-card p-5"
        >
          <h2 className="font-serif text-2xl">
            Week {isoWeek(r.week_start).week} · {formatDate(r.week_start)} t/m{" "}
            {formatDate(addDays(r.week_start, 6))}
          </h2>
          <p className="text-xs mt-1 mb-5">
            Bewaard op {formatDate(r.created_at)} ({r.source.toLowerCase()})
          </p>
          <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-6">
            {groups.map((g) => (
              <div key={g.title}>
                <h3 className="font-serif text-lg mb-2">{g.title}</h3>
                <dl className="text-sm space-y-1.5">
                  {g.rows.map(([key, label]) => (
                    <div key={key} className="flex justify-between gap-3">
                      <dt>{label}</dt>
                      <dd>
                        {key.endsWith("_incl")
                          ? r.summary[key] === undefined
                            ? "–"
                            : euro(Number(r.summary[key]))
                          : key.startsWith("ig_")
                            ? r.summary[key] === undefined || r.summary[key] === null
                              ? "–"
                              : key === "ig_groei"
                                ? signed(Number(r.summary[key]))
                                : Number(r.summary[key]).toLocaleString("nl-NL")
                            : (r.summary[key] ?? 0)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
