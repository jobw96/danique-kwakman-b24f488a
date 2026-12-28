import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { listHQTrajectRuns, listHQTrajectTemplate } from "@/lib/hq-traject.functions";
import { ONGOING, stepsByPhase, trajectNames, trajectOffers, whenLabel } from "@/lib/hq-traject";
import { formatDate } from "@/lib/hq";
import { Link } from "@/lib/router-compat";

export const trajectTemplateQuery = () =>
  queryOptions({ queryKey: ["hq", "traject-template"], queryFn: () => listHQTrajectTemplate(), retry: false });
export const trajectRunsQuery = () =>
  queryOptions({ queryKey: ["hq", "traject-runs"], queryFn: () => listHQTrajectRuns(), retry: false });

/** Per trajectory: who is in it and the fixed list of what has to happen. */
export function TrajectLists() {
  const { data: template } = useSuspenseQuery(trajectTemplateQuery());
  const { data: runs } = useSuspenseQuery(trajectRunsQuery());
  return (
    <div className="space-y-5">
      {trajectOffers.map((offer, index) => {
        const steps = template.filter((s) => s.offer === offer);
        const clients = runs
          .filter((r) => r.offer === offer)
          .sort((a, b) => a.client.localeCompare(b.client, "nl"));
        return (
          <section key={offer} aria-labelledby={`traject-${index}`} className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id={`traject-${index}`} className="font-serif text-2xl">{trajectNames[offer]}</h2>
              <p className="text-xs text-muted-foreground">{steps.length} stappen · {clients.length} {clients.length === 1 ? "klant" : "klanten"}</p>
            </div>
            <p className="hq-label mt-5 mb-2">Lopende trajecten</p>
            {clients.length ? (
              <ul className="divide-y divide-border">
                {clients.map((c) => (
                  <li key={c.purchase_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 py-2 text-sm">
                    <div className="min-w-0">
                      <Link to={`/admin/klanten/${c.client_id}`} className="underline underline-offset-4">{c.client}</Link>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {c.next
                          ? `Volgende stap: ${c.next.title}${c.next.due_date ? ` · ${formatDate(c.next.due_date)}` : " · nog inplannen"}`
                          : "Alle stappen gedaan"}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs">{c.done} van {c.total}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Nog geen klanten met deze checklist.</p>
            )}
            <details className="mt-5" open>
              <summary className="hq-label cursor-pointer">Wat er moet gebeuren</summary>
              <div className="mt-3 space-y-4">
                {stepsByPhase(steps).map((group) => (
                  <div key={group.phase}>
                    <h3 className="text-sm">{group.phase}</h3>
                    <ol className="mt-1 divide-y divide-border">
                      {group.steps.map((s) => (
                        <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2 text-sm">
                          <span className="min-w-0">
                            {s.title}
                            {s.optional && <span className="ml-2 text-xs text-muted-foreground">Optioneel</span>}
                          </span>
                          <span className="shrink-0 text-right text-xs text-muted-foreground">
                            {s.kind}{s.estimate ? ` · ${s.estimate}` : ""} · {whenLabel(s.anchor, s.offset_days)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">{ONGOING}</p>
              </div>
            </details>
          </section>
        );
      })}
      <p className="text-xs">
        De lijsten pas je aan onder <Link to="/admin/instellingen" className="underline underline-offset-4">Instellingen</Link>.
      </p>
    </div>
  );
}
