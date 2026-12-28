import { offerLabel } from "@/lib/hq-import";
import { createFileRoute, Link as PageLink } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Upload, ArrowUpRight, CalendarRange, FileText, LayoutGrid } from "lucide-react";
import { listHQClients, getHQTimeline } from "@/lib/hq.functions";
import { hqHead, offers, statuses, clientViews, collaborationRows, formatDate } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { HQSelect, inputClass, buttonClass } from "@/components/hq/Controls";
import { ClientForm } from "@/components/hq/ClientForm";
import { ImportClients } from "@/components/hq/ImportClients";
import { getHQActivity } from "@/lib/hq-activity.functions";
import { ActivityCards } from "@/components/hq/PersonActivity";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
const collaborations = () => queryOptions({
  queryKey: ["hq", "timeline"],
  queryFn: () => getHQTimeline(),
  retry: false,
});
const activity = () => queryOptions({ queryKey: ["hq", "activity"], queryFn: () => getHQActivity(), retry: false });
const clients = (data: {
  q: string;
  status?: (typeof statuses)[number] | (typeof clientViews)[number];
  offer?: (typeof offers)[number];
  page: number;
}) =>
  queryOptions({
    queryKey: ["hq", "clients", data],
    queryFn: () => listHQClients({ data }),
    retry: false,
  });
export const Route = createFileRoute("/_authenticated/admin/klanten")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { q?: string; status?: string; offer?: string; page?: number; collaborationsPage?: number; activityPage?: number } => ({
    ...(typeof s.q === "string" ? { q: s.q } : {}),
    ...(typeof s.status === "string" ? { status: s.status } : {}),
    ...(typeof s.offer === "string" ? { offer: s.offer } : {}),
    ...(Number(s.page) > 0 ? { page: Number(s.page) } : {}),
    ...(Number(s.collaborationsPage) > 0 ? { collaborationsPage: Number(s.collaborationsPage) } : {}),
    ...(Number(s.activityPage) > 0 ? { activityPage: Number(s.activityPage) } : {}),
  }),
  loaderDeps: ({ search }) => ({
    q: (search.q ?? "").slice(0, 120),
    status: [...clientViews, ...statuses].find((s) => s === search.status) ?? "Actieve klanten",
    offer: offers.find((o) => o === search.offer),
    page: Math.min(100000, Math.max(1, Math.floor(search.page ?? 1))),
  }),
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(clients(deps)),
      context.queryClient.ensureQueryData(collaborations()),
      context.queryClient.ensureQueryData(activity()),
    ]),
  head: () => hqHead("Klanten"),
  component: Clients,
  errorComponent: () => (
    <p role="alert">
      Klanten laden lukt niet. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});
function Clients() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const deps = {
    q: (search.q ?? "").slice(0, 120),
    status: [...clientViews, ...statuses].find((s) => s === search.status) ?? "Actieve klanten",
    offer: offers.find((o) => o === search.offer),
    page: Math.min(100000, Math.max(1, Math.floor(search.page ?? 1))),
  };
  const { data } = useSuspenseQuery(clients(deps));
  const { data: timeline } = useSuspenseQuery(collaborations());
  const { data: activityRows } = useSuspenseQuery(activity());
  const matchingActivity = activityRows.filter((row) => `${row.name} ${row.email ?? ""}`.toLocaleLowerCase("nl").includes(deps.q.trim().toLocaleLowerCase("nl")));
  const activityPage = Math.min(Math.max(1, Math.floor(search.activityPage ?? 1)), Math.max(1, Math.ceil(matchingActivity.length / 12)));
  const rows = collaborationRows(timeline.purchases, deps.q, deps.offer);
  const collaborationPage = Math.min(Math.max(1, Math.floor(search.collaborationsPage ?? 1)), Math.max(1, Math.ceil(rows.length / 12)));
  const visibleCollaborations = rows.slice((collaborationPage - 1) * 12, collaborationPage * 12);
  const [query, setQuery] = useState(search.q ?? "");
  const [modal, setModal] = useState<"new" | "import" | null>(null);
  return (
    <div className="space-y-9">
      <header className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="hq-label mb-2">Danique HQ</p>
          <h1 className="font-serif text-4xl">Klanten</h1>
          <p className="mt-3">
            Je samenwerkingen en klanten apart in beeld. Eén klant kan meerdere trajecten volgen.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/admin/klanten/tijdlijn" className={buttonClass}>
            <CalendarRange size={16} />
            Tijdlijn
          </Link>
          <button className={buttonClass} onClick={() => setModal("import")}>
            <Upload size={16} />
            Importeer CSV
          </button>
          <button className={buttonClass} onClick={() => setModal("new")}>
            <Plus size={16} />
            Klant toevoegen
          </button>
        </div>
      </header>
      <div className="grid sm:grid-cols-2 gap-4 rounded-md border border-border bg-card p-4">
        <form
          className="space-y-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            void navigate({
              to: ".",
              search: { ...search, q: query, page: 1, collaborationsPage: 1, activityPage: 1 },
            });
          }}
        >
          <label htmlFor="customer-search" className="text-sm">
            Zoek op naam
          </label>
          <div className="flex gap-2">
            <input
              id="customer-search"
              className={inputClass}
              value={query}
              maxLength={120}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className={buttonClass}>Zoek</button>
          </div>
        </form>
        <HQSelect
          label="Aanbod"
          value={deps.offer ?? "Alle aanbod"}
          options={["Alle aanbod", ...offers]}
          onChange={(v) =>
            void navigate({
              to: ".",
              search: {
                ...search,
                offer: v === "Alle aanbod" ? undefined : v,
                page: 1,
                collaborationsPage: 1,
              },
            })
          }
        />
      </div>
      <section aria-labelledby="collaborations-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="collaborations-heading" className="font-serif text-2xl">Samenwerkingen</h2>
          <p className="text-sm text-muted-foreground">{rows.length} samenwerkingen gevonden</p>
        </div>
        <p className="text-sm text-muted-foreground">Elke kaart is één traject. Eerdere en nieuwe trajecten van dezelfde klant blijven apart staan.</p>
        {rows.length ? (
          <div data-testid="collaboration-cards" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {visibleCollaborations.map((p) => (
              <Link key={p.id} to={`/admin/klanten/${p.client_id}#samenwerking-${p.id}`} className="group rounded-md border border-border bg-card p-4 transition-colors hover:border-primary">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                  <h3 className="text-base break-words">{p.hq_clients.name}</h3>
                  <ArrowUpRight size={16} className="text-muted-foreground" aria-hidden="true" />
                </div>
                <p className="mt-2 text-sm">{offerLabel(p.offer)}</p>
                <dl className="mt-3 space-y-1 text-xs text-muted-foreground">
                  <div className="flex gap-2"><dt>Start</dt><dd>{formatDate(p.start_date)}</dd></div>
                  <div className="flex gap-2"><dt>Einde</dt><dd>{formatDate(p.end_date)}</dd></div>
                </dl>
              </Link>
            ))}
          </div>
        ) : <p className="rounded-md border border-border bg-card p-5">Geen samenwerkingen gevonden. Voeg een traject toe op de klantkaart.</p>}
        {rows.length > 12 && (
          <div className="flex flex-wrap items-center gap-3">
            {collaborationPage > 1 && <PageLink to="/admin/klanten" search={{ ...search, collaborationsPage: collaborationPage - 1 }} className={buttonClass}>Vorige samenwerkingen</PageLink>}
            <span className="text-sm">Pagina {collaborationPage} van {Math.ceil(rows.length / 12)}</span>
            {collaborationPage * 12 < rows.length && <PageLink to="/admin/klanten" search={{ ...search, collaborationsPage: collaborationPage + 1 }} className={buttonClass}>Volgende samenwerkingen</PageLink>}
          </div>
        )}
      </section>
      <section aria-labelledby="clients-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="clients-heading" className="font-serif text-2xl">Klanten</h2>
          <p className="text-sm text-muted-foreground">{data.count} klanten gevonden</p>
        </div>
        <p className="text-sm text-muted-foreground">Eén kaart per persoon, met alle samenwerkingen bij elkaar op de klantkaart.</p>
        <nav aria-label="Klantstatus" className="flex flex-wrap gap-2 border-b border-border pb-4">
          {clientViews.map((status) => {
            const active = status === deps.status;
            const params = new URLSearchParams();
            if (deps.q) params.set("q", deps.q);
            if (deps.offer) params.set("offer", deps.offer);
            params.set("status", status);
            return (
              <Link
                key={status}
                to={`/admin/klanten?${params}`}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm transition-colors ${active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"}`}
              >
                <LayoutGrid size={14} aria-hidden="true" />
                {status}
              </Link>
            );
          })}
        </nav>
        {data.clients.length === 0 ? (
          <div className="bg-card border border-border rounded-md p-8">
            <h2 className="font-serif text-2xl mb-3">
              Nog geen klanten in dit overzicht
            </h2>
            <p>Voeg je eerste klant toe of pas je filters aan.</p>
          </div>
        ) : (
          <div data-testid="client-cards" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {data.clients.map((c) => (
              <Link
                key={c.id}
                to={`/admin/klanten/${c.id}`}
                className="group bg-card border border-border rounded-md p-4 grid grid-cols-[minmax(0,1fr)_auto] gap-3 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
              >
                <div className="min-w-0">
                  <div className="flex items-start gap-2">
                    <FileText size={16} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <h3 className="text-base break-words">{c.name}</h3>
                  </div>
                  {c.email && <p className="text-xs text-muted-foreground break-all mt-2">{c.email}</p>}
                </div>
                <div className="flex flex-col items-end justify-between gap-4">
                  <span className="text-xs text-muted-foreground">
                    {c.status}
                  </span>
                  <ArrowUpRight size={16} className="text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        )}
        <div className="flex gap-3 items-center mt-5">
          {deps.page > 1 && (
            <PageLink
              to="/admin/klanten" search={{ ...search, page: deps.page - 1 }}
              className={buttonClass}
            >
              Vorige
            </PageLink>
          )}
          <span className="text-sm">Pagina {deps.page}</span>
          {deps.page * 25 < data.count && (
            <PageLink
              to="/admin/klanten" search={{ ...search, page: deps.page + 1 }}
              className={buttonClass}
            >
              Volgende
            </PageLink>
          )}
        </div>
      </section>
      <section aria-labelledby="activity-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="activity-heading" className="font-serif text-2xl">Aanvragen en aankopen</h2>
          <p className="text-sm text-muted-foreground">{matchingActivity.length} aanvragen en aankopen</p>
        </div>
        <p className="text-sm text-muted-foreground">Weggeveraanvragen en betaalde bestellingen, ook zonder traject. Beschikbare gegevens komen automatisch uit MailBlue en Plug&amp;Pay na het ophalen.</p>
        <p className="text-sm text-muted-foreground">Koppel weggevers bij <Link to="/admin/leads" className="underline">Leads → Downloads en koppeling</Link>. Kleine aankopen maken geen nieuwe samenwerking aan.</p>
        {matchingActivity.length ? <ActivityCards rows={matchingActivity.slice((activityPage - 1) * 12, activityPage * 12)} /> : <p className="rounded-md border border-border bg-card p-5">Nog geen aanvragen of betaalde aankopen beschikbaar.</p>}
        {matchingActivity.length > 12 && <div className="flex flex-wrap items-center gap-3">
          {activityPage > 1 && <PageLink to="/admin/klanten" search={{ ...search, activityPage: activityPage - 1 }} className={buttonClass}>Vorige aanvragen en aankopen</PageLink>}
          <span className="text-sm">Pagina {activityPage} van {Math.ceil(matchingActivity.length / 12)}</span>
          {activityPage * 12 < matchingActivity.length && <PageLink to="/admin/klanten" search={{ ...search, activityPage: activityPage + 1 }} className={buttonClass}>Volgende aanvragen en aankopen</PageLink>}
        </div>}
      </section>
      <Dialog
        open={modal !== null}
        onOpenChange={(open) => {
          if (!open) setModal(null);
        }}
      >
        <DialogContent className="hq max-h-[90dvh] overflow-y-auto max-w-2xl shadow-none">
          <DialogTitle className="font-serif text-2xl">
            {modal === "new"
              ? "Klant toevoegen"
              : "Importeer klanten uit Notion"}
          </DialogTitle>
          <DialogDescription>
            Alleen zakelijke gegevens. Gezondheidsgegevens blijven in MijnDiAd.
          </DialogDescription>
          {modal === "new" ? (
            <ClientForm onSaved={() => setModal(null)} />
          ) : (
            <ImportClients onSaved={() => {}} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
