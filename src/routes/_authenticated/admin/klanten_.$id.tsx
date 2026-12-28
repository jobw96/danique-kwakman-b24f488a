import { offerLabel } from "@/lib/hq-import";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { createHQChecklist, getHQClient } from "@/lib/hq.functions";
import { AddTask, TaskList } from "@/components/hq/Tasks";
import { hqHead, remainingWeeks, dutchToday, formatDate } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { ClientForm } from "@/components/hq/ClientForm";
import { PurchaseForm } from "@/components/hq/PurchaseForm";
import { buttonClass, Message } from "@/components/hq/Controls";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { Database } from "@/integrations/supabase/types";
import { ClientPayments } from "@/components/hq/Finance";
import { ClientReview, ClientTests } from "@/components/hq/Extras";
import { leadChannels, NO_CHANNEL } from "@/lib/hq-extras";
import { getHQActivity } from "@/lib/hq-activity.functions";
import { ActivityCards } from "@/components/hq/PersonActivity";
import { listHQTrajectSteps } from "@/lib/hq-traject.functions";
import { TrajectChecklist } from "@/components/hq/TrajectChecklist";
import { trajectName } from "@/lib/hq-traject";
const trajectSteps = (id: string) =>
  queryOptions({ queryKey: ["hq", "traject-steps", id], queryFn: () => listHQTrajectSteps({ data: { client_id: id } }), retry: false });
const activity = () => queryOptions({ queryKey: ["hq", "activity"], queryFn: () => getHQActivity(), retry: false });
const details = (id: string) =>
  queryOptions({
    queryKey: ["hq", "client", id],
    queryFn: async () => {
      const data = await getHQClient({ data: { id } });
      if (!data) throw notFound();
      return data;
    },
    retry: false,
  });
export const Route = createFileRoute("/_authenticated/admin/klanten_/$id")({
  loader: ({ context, params }) =>
    Promise.all([context.queryClient.ensureQueryData(details(params.id)), context.queryClient.ensureQueryData(activity()), context.queryClient.ensureQueryData(trajectSteps(params.id))]),
  head: () => hqHead("Klantkaart"),
  component: Detail,
  errorComponent: () => (
    <p role="alert">
      De klantkaart kon niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => (
    <div>
      <h1 className="font-serif text-3xl mb-4">Klant niet gevonden</h1>
      <Link to="/admin/klanten">Terug naar klanten</Link>
    </div>
  ),
});
function Detail() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(details(id));
  const { data: allActivity } = useSuspenseQuery(activity());
  const { data: steps } = useSuspenseQuery(trajectSteps(id));
  const personActivity = allActivity.filter((row) => row.client_id === id);
  const [modal, setModal] = useState<"client" | "purchase" | null>(null);
  const [purchase, setPurchase] = useState<
    Database["public"]["Tables"]["hq_purchases"]["Row"] | undefined
  >();
  const today = dutchToday();
  const cache = useQueryClient();
  const [notice, setNotice] = useState("");
  const run = useServerFn(createHQChecklist);
  const checklist = useMutation({
    mutationFn: run,
    onSuccess: async (result) => {
      setNotice(`Checklist aangemaakt met ${result.count} stappen.`);
      await cache.invalidateQueries({ queryKey: ["hq"] });
    },
    onError: (e) => setNotice(e.message),
  });
  return (
    <div className="space-y-7">
      <Link to="/admin/klanten" className="text-sm">
        ← Alle klanten
      </Link>
      <header className="flex flex-wrap justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl break-words">
            {data.client.name}
          </h1>
          <p className="text-sm mt-3">{data.client.status}</p>
        </div>
        <button className={buttonClass} onClick={() => setModal("client")}>
          Klant bewerken
        </button>
      </header>
      <section className="border border-border bg-card rounded-md p-5">
        <h2 className="font-serif text-2xl mb-4">Contactgegevens</h2>
        <dl className="grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt>E-mailadres</dt>
            <dd className="mt-1 break-all">{data.client.email}</dd>
          </div>
          <div>
            <dt>Telefoon</dt>
            <dd className="mt-1">{data.client.phone || "Niet ingevuld"}</dd>
          </div>
          <div>
            <dt>Bron</dt>
            <dd className="mt-1">{data.client.channel ?? NO_CHANNEL}</dd>
          </div>
        </dl>
      </section>
      <section>
        <div className="flex flex-wrap justify-between gap-3 items-center mb-4">
          <h2 className="font-serif text-2xl">Samenwerkingen</h2>
          <button
            className={buttonClass}
            onClick={() => {
              setPurchase(undefined);
              setModal("purchase");
            }}
          >
            Aankoop toevoegen
          </button>
        </div>
        {!data.purchases.length && (
          <p className="text-sm p-5 border border-border rounded-md bg-card">
            Nog geen aankopen. Je kunt meerdere aankopen aan deze klant
            koppelen.
          </p>
        )}
        <div className="space-y-4">
          {data.purchases.map((p) => (
            <article
              key={p.id}
              id={`samenwerking-${p.id}`}
              className="scroll-mt-6 border border-border bg-card rounded-md p-5"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <h3 className="font-serif text-xl">{offerLabel(p.offer)}</h3>
                <button
                  className="text-sm underline"
                  onClick={() => {
                    setPurchase(p);
                    setModal("purchase");
                  }}
                >
                  Aankoop bewerken
                </button>
              </div>
              <dl className="grid sm:grid-cols-2 xl:grid-cols-3 text-sm gap-5 mt-5">
                <div>
                  <dt>Periode</dt>
                  <dd className="mt-1">
                    {formatDate(p.start_date)} – {formatDate(p.end_date)}
                  </dd>
                </div>
                <div>
                  <dt>Volgende afspraak</dt>
                  <dd className="mt-1">
                    {formatDate(p.next_appointment)}
                    {p.next_appointment &&
                      ` · ${new Date(p.next_appointment).toLocaleTimeString("nl-NL", { timeZone: "Europe/Amsterdam", hour: "2-digit", minute: "2-digit" })}`}
                  </dd>
                </div>
                <div>
                  <dt>Betaalstatus</dt>
                  <dd className="mt-1">{p.payment_status}</dd>
                </div>
              </dl>
              <div className="mt-5">
                <p className="text-sm mb-2">
                  Afspraak {p.completed_sessions} van {p.total_sessions}{" "}
                  afgerond
                  {p.offer === "Losse 1:1 call"
                    ? " · één gesprek van 1 uur"
                    : p.end_date
                      ? ` · ${remainingWeeks(p.end_date, today)} weken resterend`
                      : " · einddatum nog niet ingesteld"}
                </p>
                <progress
                  aria-label={`Voortgang ${p.offer}`}
                  value={p.completed_sessions}
                  max={p.total_sessions}
                  className="w-full h-2 accent-primary"
                />
              </div>
              {steps.some((s) => s.purchase_id === p.id) && (
                <TrajectChecklist steps={steps.filter((s) => s.purchase_id === p.id)} today={today} name={trajectName(p.offer)} />
              )}
              {!steps.some((s) => s.purchase_id === p.id) &&
                !data.tasks.some(
                (t) => t.purchase_id === p.id && t.from_checklist,
              ) && (
                <button
                  className="text-sm underline mt-4"
                  disabled={checklist.isPending}
                  onClick={() =>
                    checklist.mutate({ data: { purchase_id: p.id } })
                  }
                >
                  Checklist aanmaken
                </button>
              )}
            </article>
          ))}
        </div>
        {data.purchases.length === 100 && (
          <p className="text-sm mt-3">
            De 100 nieuwste aankopen worden getoond.
          </p>
        )}
      </section>
      {(["Aanvraag", "Aankoop"] as const).map((kind) => {
        const rows = personActivity.filter((row) => row.kind === kind);
        const title = kind === "Aanvraag" ? "Aanvragen" : "Aankopen";
        return <section key={kind} className="space-y-4">
          <h2 className="font-serif text-2xl">{title}</h2>
          <p className="text-sm text-muted-foreground">{kind === "Aanvraag" ? "Gratis weggevers van deze klant." : "Betaalde producten van deze klant, los van de trajecten."} Nieuw geldt voor de laatste 30 dagen.</p>
          {rows.length ? <ActivityCards rows={rows} today={today} /> : <p className="text-sm">Nog geen {title.toLocaleLowerCase("nl")} gevonden voor deze klant.</p>}
        </section>;
      })}
      <ClientPayments id={id} />
      <ClientTests id={id} today={today} />
      <ClientReview
        key={`${data.client.review_asked_on}-${data.client.review_received}`}
        id={id}
        today={today}
        askedOn={data.client.review_asked_on}
        received={data.client.review_received}
      />
      <section className="border border-border bg-card rounded-md p-5">
        <div className="flex flex-wrap justify-between gap-3 items-center mb-3">
          <h2 className="font-serif text-2xl">Taken</h2>
          <AddTask lockClient defaults={{ client_id: id }} />
        </div>
        {notice && (
          <div className="mb-3">
            <Message>{notice}</Message>
          </div>
        )}
        <TaskList
          tasks={data.tasks}
          today={today}
          showClient={false}
          empty="Nog geen taken voor deze klant."
        />
      </section>
      <section className="border border-border bg-card rounded-md p-5">
        <h2 className="font-serif text-2xl mb-4">Historie</h2>
        <p className="text-xs mb-4">
          De 50 nieuwste zakelijke wijzigingen, zonder medische inhoud.
        </p>
        <ul className="space-y-3">
          {data.history.map((h) => (
            <li
              key={h.id}
              className="text-sm flex flex-wrap justify-between gap-2 border-b border-border pb-3"
            >
              <span>{h.action}</span>
              <span>{formatDate(h.created_at)}</span>
            </li>
          ))}
        </ul>
      </section>
      <Dialog
        open={modal !== null}
        onOpenChange={(open) => {
          if (!open) setModal(null);
        }}
      >
        <DialogContent className="hq max-h-[90dvh] overflow-y-auto shadow-none">
          <DialogTitle className="font-serif text-2xl">
            {modal === "client"
              ? "Klant bewerken"
              : purchase
                ? "Aankoop bewerken"
                : "Aankoop toevoegen"}
          </DialogTitle>
          <DialogDescription>
            Alleen zakelijke gegevens. Gezondheidsgegevens blijven in MijnDiAd.
          </DialogDescription>
          {modal === "client" ? (
            <ClientForm
              client={{
                ...data.client,
                status: data.client.status as
                  "Nieuw" | "Actief" | "Nazorg" | "Gearchiveerd",
                channel:
                  leadChannels.find((c) => c === data.client.channel) ?? null,
              }}
              onSaved={() => setModal(null)}
            />
          ) : (
            <PurchaseForm
              clientId={id}
              purchase={purchase}
              onSaved={() => setModal(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
