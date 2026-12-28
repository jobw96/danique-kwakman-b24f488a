import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  convertHQLead,
  deleteHQLead,
  deleteHQLeadContact,
  getHQLead,
} from "@/lib/hq-leads.functions";
import { instagramProfile, NO_INTEREST, needsFollowUp } from "@/lib/hq-leads";
import { formatDate, hqHead } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { buttonClass, Message } from "@/components/hq/Controls";
import {
  LeadContactForm,
  LeadDownloadForm,
  LeadForm,
} from "@/components/hq/Leads";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

const details = (id: string) =>
  queryOptions({
    queryKey: ["hq", "lead", id],
    queryFn: async () => {
      const data = await getHQLead({ data: { id } });
      if (!data) throw notFound();
      return data;
    },
    retry: false,
  });
export const Route = createFileRoute("/_authenticated/admin/leads_/$id")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(details(params.id)),
  head: () => hqHead("Lead"),
  component: Detail,
  errorComponent: () => (
    <p role="alert">
      De lead kon niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => (
    <div>
      <h1 className="font-serif text-3xl mb-4">Lead niet gevonden</h1>
      <Link to="/admin/leads">Terug naar leads</Link>
    </div>
  ),
});
const titles = {
  lead: ["Lead bewerken", "Pas de gegevens van deze lead aan."],
  contact: ["Contactmoment toevoegen", "Leg vast wanneer en hoe je contact had."],
  download: ["Download toevoegen", "Voor een aanvraag die niet via MailBlue kwam."],
} as const;
function Detail() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(details(id));
  const { lead } = data;
  const [modal, setModal] = useState<keyof typeof titles | null>(null);
  const [message, setMessage] = useState("");
  const cache = useQueryClient();
  const navigate = useNavigate();
  const refresh = () => cache.invalidateQueries({ queryKey: ["hq"] });
  const runConvert = useServerFn(convertHQLead);
  const runDelete = useServerFn(deleteHQLead);
  const runDeleteContact = useServerFn(deleteHQLeadContact);
  const convert = useMutation({
    mutationFn: () => runConvert({ data: { id } }),
    onSuccess: async (r) => {
      await refresh();
      await navigate({ to: "/admin/klanten/$id", params: { id: r.client_id } });
    },
    onError: (e) => setMessage(e.message),
  });
  const remove = useMutation({
    mutationFn: () => runDelete({ data: { id } }),
    onSuccess: async () => {
      await navigate({ to: "/admin/leads" });
      await refresh();
    },
    onError: (e) => setMessage(e.message),
  });
  const removeContact = useMutation({
    mutationFn: (contact: string) => runDeleteContact({ data: { id: contact } }),
    onSuccess: refresh,
    onError: (e) => setMessage(e.message),
  });
  const due = needsFollowUp(lead, data.today);
  return (
    <div className="space-y-7">
      <Link to="/admin/leads" className="text-sm underline">
        Terug naar leads
      </Link>
      <header className="flex flex-wrap justify-between gap-4 items-start">
        <div>
          <p className="text-sm mb-2">
            Lead · {lead.status}
            {due ? " · opvolgen" : ""}
          </p>
          <h1 className="font-serif text-4xl break-words">{lead.name}</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className={buttonClass} onClick={() => setModal("lead")}>
            Bewerken
          </button>
          {lead.client_id ? (
            <Link to={`/admin/klanten/${lead.client_id}`} className={buttonClass}>
              Naar klantkaart
            </Link>
          ) : (
            <button
              className={buttonClass}
              disabled={convert.isPending}
              onClick={() => convert.mutate()}
            >
              {convert.isPending ? "Bezig…" : "Maak klant"}
            </button>
          )}
        </div>
      </header>
      {message && <Message>{message}</Message>}
      <section className="border border-border bg-card rounded-md p-5">
        <h2 className="font-serif text-2xl mb-4">Gegevens</h2>
        <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          {(
            [
              ["E-mail", lead.email ?? "Niet ingevuld"],
              ["Instagram", `@${instagramProfile(lead.instagram)?.handle ?? ""}`.replace(/^@$/, "Niet ingevuld")],
              ["Bron", lead.channel ?? "Anders"],
              ["Binnengekomen via", lead.source],
              ["Kennismaking", lead.intro_date ? formatDate(lead.intro_date) : "Nog niet"],
              ...(lead.status === "Afgesloten"
                ? ([["Reden van afhaken", lead.lost_reason || "Niet ingevuld"]] as const)
                : []),
              ["Interesse", lead.interest ?? NO_INTEREST],
              ["Warmte", lead.warmth],
              ["Status", lead.status],
              ["Opvolgdatum", lead.follow_up ? formatDate(lead.follow_up) : "Geen"],
              ["Lead sinds", formatDate(lead.created_at)],
              ...(lead.kind ? ([["Type", lead.kind]] as const) : []),
              ...(lead.bought.length ? ([["Aankopen", lead.bought.join(", ")]] as const) : []),
              ...(lead.last_bought
                ? ([["Laatste aankoop", formatDate(lead.last_bought)]] as const)
                : []),
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="hq-label">{label}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="border border-border bg-card rounded-md p-5">
        <div className="flex flex-wrap justify-between gap-3 items-center mb-3">
          <h2 className="font-serif text-2xl">Downloads</h2>
          <button className={buttonClass} onClick={() => setModal("download")}>
            Download toevoegen
          </button>
        </div>
        {data.requests.length ? (
          <ul className="divide-y divide-border">
            {data.requests.map((r) => (
              <li key={r.id} className="py-3 text-sm flex flex-wrap gap-x-4">
                <span>{r.requested_at ? formatDate(r.requested_at) : "Datum onbekend"}</span>
                <span>{r.hq_downloads?.name ?? "Download"}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">Nog geen downloads aangevraagd.</p>
        )}
      </section>
      <section className="border border-border bg-card rounded-md p-5">
        <div className="flex flex-wrap justify-between gap-3 items-center mb-3">
          <h2 className="font-serif text-2xl">Contactmomenten</h2>
          <button className={buttonClass} onClick={() => setModal("contact")}>
            Contactmoment toevoegen
          </button>
        </div>
        {data.contacts.length ? (
          <ul className="divide-y divide-border">
            {data.contacts.map((c) => (
              <li
                key={c.id}
                className="py-3 text-sm grid sm:grid-cols-[110px_130px_minmax(0,1fr)_auto] gap-x-4 gap-y-1"
              >
                <span>{formatDate(c.contact_date)}</span>
                <span>{c.channel}</span>
                <span className="break-words">{c.note}</span>
                <button
                  className="underline justify-self-start"
                  disabled={removeContact.isPending}
                  onClick={() => removeContact.mutate(c.id)}
                >
                  Verwijderen
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">Nog geen contactmomenten vastgelegd.</p>
        )}
      </section>
      <button
        className="text-sm underline"
        disabled={remove.isPending}
        onClick={() => {
          if (window.confirm("Deze lead met downloads en contactmomenten verwijderen?"))
            remove.mutate();
        }}
      >
        Lead verwijderen
      </button>
      <Dialog open={modal !== null} onOpenChange={(o) => !o && setModal(null)}>
        <DialogContent className="hq shadow-none max-h-[90vh] overflow-y-auto">
          <DialogTitle className="font-serif text-2xl">
            {modal ? titles[modal][0] : ""}
          </DialogTitle>
          <DialogDescription>{modal ? titles[modal][1] : ""}</DialogDescription>
          {modal === "lead" && (
            <LeadForm
              lead={{
                id,
                name: lead.name,
                email: lead.email ?? "",
                instagram: lead.instagram,
                source: lead.source,
                interest: lead.interest ?? NO_INTEREST,
                warmth: lead.warmth,
                status: lead.status,
                follow_up: lead.follow_up ?? "",
                channel: lead.channel ?? "Anders",
                intro_date: lead.intro_date ?? "",
                lost_reason: lead.lost_reason,
              }}
              onSaved={() => setModal(null)}
            />
          )}
          {modal === "contact" && (
            <LeadContactForm
              leadId={id}
              today={data.today}
              onSaved={() => setModal(null)}
            />
          )}
          {modal === "download" && (
            <LeadDownloadForm
              leadId={id}
              today={data.today}
              downloads={data.downloads}
              onSaved={() => setModal(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
