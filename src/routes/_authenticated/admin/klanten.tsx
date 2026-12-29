import { offerLabel } from "@/lib/hq-import";
import { createFileRoute, Link as PageLink } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Upload, ArrowUpRight, CalendarRange, LayoutGrid } from "lucide-react";
import { listHQClients, getHQTimeline } from "@/lib/hq.functions";
import { hqHead, offers, statuses, clientViews, collaborationRows, collaborationStatus, compactPeriod, clientListRows, progressForPurchases } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { HQSelect, inputClass, buttonClass } from "@/components/hq/Controls";
import { ClientForm } from "@/components/hq/ClientForm";
import { ImportClients } from "@/components/hq/ImportClients";
import { getHQActivity } from "@/lib/hq-activity.functions";
import { activityOfKind, isNewActivity } from "@/lib/hq-activity";
import { ActivityCards } from "@/components/hq/PersonActivity";
import { getHQTrajectProgress } from "@/lib/hq-traject.functions";
const trajectProgress = () => queryOptions({ queryKey: ["hq", "traject-progress"], queryFn: () => getHQTrajectProgress(), retry: false });
type Progress = Awaited<ReturnType<typeof getHQTrajectProgress>>[number];
function ProgressLine({ progress }: { progress: Progress | undefined }) {
  if (!progress) return null;
  return (
    <p className="mt-1 text-xs" data-testid="traject-progress-line">
      Checklist {progress.done} van {progress.total}
      {progress.next ? ` · Volgende: ${progress.next.title}` : " · afgerond"}
    </p>
  );
}
const statusStyles: Record<string, string> = {
  Nieuw: "bg-sunflower",
  Actief: "bg-primary",
  Nazorg: "bg-olive",
  Gearchiveerd: "bg-secondary",
};
function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-flex rounded-md px-2 py-1 text-xs text-foreground ${statusStyles[status] ?? "bg-secondary"}`}>{status}</span>;
}
function ProgressBar({ progress }: { progress: Progress | undefined }) {
  if (!progress) return <span className="text-sm text-foreground/70">Geen checklist</span>;
  const percentage = progress.total > 0 ? Math.min(100, Math.round((progress.done / progress.total) * 100)) : 0;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <div
        className="h-2 w-20 shrink-0 overflow-hidden rounded-full bg-muted sm:w-24"
        role="progressbar"
        aria-label={`Voortgang: ${progress.done} van ${progress.total}`}
        aria-valuemin={0}
        aria-valuemax={progress.total}
        aria-valuenow={progress.done}
      >
        <div className="h-full bg-primary" style={{ width: `${percentage}%` }} />
      </div>
      <span className="shrink-0 text-sm text-foreground">{progress.done}/{progress.total}</span>
    </div>
  );
}
function nextStep(progress: Progress | undefined) {
  if (!progress) return "Geen checklist";
  return progress.next?.title ?? "Checklist afgerond";
}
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
  ): { q?: string; status?: string; offer?: string; page?: number; collaborationsPage?: number; activityPage?: number; purchasesPage?: number; collaborationStatus?: string } => ({
    ...(typeof s.q === "string" ? { q: s.q } : {}),
    ...(typeof s.status === "string" ? { status: s.status } : {}),
    ...(typeof s.offer === "string" ? { offer: s.offer } : {}),
    ...(Number(s.page) > 0 ? { page: Number(s.page) } : {}),
    ...(Number(s.collaborationsPage) > 0 ? { collaborationsPage: Number(s.collaborationsPage) } : {}),
    ...(typeof s.collaborationStatus === "string" ? { collaborationStatus: s.collaborationStatus } : {}),
    ...(Number(s.purchasesPage) > 0 ? { purchasesPage: Number(s.purchasesPage) } : {}),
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
      context.queryClient.ensureQueryData(trajectProgress()),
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
  const { data: progress } = useSuspenseQuery(trajectProgress());
  const matchingActivity = activityRows.filter((row) => `${row.name} ${row.email ?? ""}`.toLocaleLowerCase("nl").includes(deps.q.trim().toLocaleLowerCase("nl")));
  const requests = activityOfKind(matchingActivity, "Aanvraag");
  const purchases = activityOfKind(matchingActivity, "Aankoop");
  const purchasesPage = Math.min(Math.max(1, Math.floor(search.purchasesPage ?? 1)), Math.max(1, Math.ceil(purchases.length / 12)));
  const activityPage = Math.min(Math.max(1, Math.floor(search.activityPage ?? 1)), Math.max(1, Math.ceil(requests.length / 12)));
  const selectedCollaborationStatus = ["Actief", "Gearchiveerd", "Alle samenwerkingen"].find((value) => value === search.collaborationStatus) ?? "Actief";
  const rows = collaborationRows(timeline.purchases, deps.q, deps.offer).filter((p) => selectedCollaborationStatus === "Alle samenwerkingen" || collaborationStatus(p, timeline.today) === selectedCollaborationStatus);
  const collaborationPage = Math.min(Math.max(1, Math.floor(search.collaborationsPage ?? 1)), Math.max(1, Math.ceil(rows.length / 12)));
  const visibleCollaborations = rows.slice((collaborationPage - 1) * 12, collaborationPage * 12);
  const clientRows = clientListRows(data.clients, timeline.purchases, deps.offer);
  const [query, setQuery] = useState(search.q ?? "");
  const [modal, setModal] = useState<"new" | "import" | null>(null);
  return (
    <div className="space-y-9">
      <header className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <h1 className="font-serif text-4xl">Klanten</h1>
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
              search: { ...search, q: query, page: 1, collaborationsPage: 1, activityPage: 1, purchasesPage: 1 },
            });
          }}
        >
          <label htmlFor="customer-search" className="text-sm text-foreground">
            Zoek klant
          </label>
          <div className="flex gap-2">
            <input
              id="customer-search"
              type="search"
              placeholder="Zoek op naam"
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
      <section aria-labelledby="clients-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="clients-heading" className="font-serif text-2xl">Klanten</h2>
          <p className="text-sm text-muted-foreground">{data.count} klanten gevonden</p>
        </div>
        <nav aria-label="Klantstatus" className="flex flex-wrap gap-2 border-b border-border pb-4">
          {clientViews.map((status) => {
            const active = status === deps.status;
            return (
              <PageLink
                key={status}
                to="/admin/klanten"
                search={{ ...search, status, page: 1 }}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm transition-colors ${active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"}`}
              >
                <LayoutGrid size={14} aria-hidden="true" />
                {status}
              </PageLink>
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
          <div data-testid="client-list">
            <div className="hidden overflow-x-auto rounded-md border border-border bg-card md:block">
              <table className="w-full min-w-[980px] border-collapse text-left text-sm text-foreground" data-testid="client-list-table">
                <thead className="border-b border-border">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Naam</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                    <th scope="col" className="px-4 py-3 font-medium">Traject</th>
                    <th scope="col" className="px-4 py-3 font-medium">Periode</th>
                    <th scope="col" className="px-4 py-3 font-medium">Voortgang</th>
                    <th scope="col" className="px-4 py-3 font-medium">Volgende stap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {clientRows.map((row) => {
                    const purchase = row.purchase;
                    const itemProgress = progressForPurchases(row.purchases, progress);
                    return (
                      <tr key={`${row.client.id}-${purchase?.offer ?? "geen"}`} className="align-middle" data-testid="client-list-row">
                        <td className="px-4 py-4">
                          <Link to={`/admin/klanten/${row.client.id}`} className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-primary">
                            {row.client.name}
                          </Link>
                        </td>
                        <td className="px-4 py-4"><StatusBadge status={row.client.status} /></td>
                        <td className="px-4 py-4">{purchase ? offerLabel(purchase.offer) : "Geen traject"}</td>
                        <td className="px-4 py-4 whitespace-nowrap">{purchase ? compactPeriod(purchase.start_date, purchase.end_date, true) : "—"}</td>
                        <td className="px-4 py-4">{purchase ? <ProgressBar progress={itemProgress} /> : "—"}</td>
                        <td className="max-w-64 px-4 py-4">{purchase ? nextStep(itemProgress) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="space-y-3 md:hidden" data-testid="client-list-cards">
              {clientRows.map((row) => {
                const purchase = row.purchase;
                const itemProgress = progressForPurchases(row.purchases, progress);
                return (
                  <Link
                    key={`${row.client.id}-${purchase?.offer ?? "geen"}`}
                    to={`/admin/klanten/${row.client.id}`}
                    className="block rounded-md border border-border bg-card p-4 text-foreground transition-colors hover:border-primary"
                    data-testid="client-list-row"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="break-words text-base">{row.client.name}</h3>
                        <p className="mt-1 text-sm">{purchase ? offerLabel(purchase.offer) : "Geen traject"}</p>
                      </div>
                      <StatusBadge status={row.client.status} />
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div className="min-w-0">
                        <dt className="text-foreground/70">Periode</dt>
                        <dd className="mt-1">{purchase ? compactPeriod(purchase.start_date, purchase.end_date, true) : "—"}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-foreground/70">Voortgang</dt>
                        <dd className="mt-1">{purchase ? <ProgressBar progress={itemProgress} /> : "—"}</dd>
                      </div>
                      <div className="col-span-2">
                        <dt className="text-foreground/70">Volgende stap</dt>
                        <dd className="mt-1">{purchase ? nextStep(itemProgress) : "—"}</dd>
                      </div>
                    </dl>
                    <div className="mt-4 flex items-center justify-end gap-1 text-sm text-primary-deep">
                      Bekijk klant
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </div>
                  </Link>
                );
              })}
            </div>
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
      <section aria-labelledby="collaborations-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="collaborations-heading" className="font-serif text-2xl">Samenwerkingen</h2>
          <p className="text-sm text-muted-foreground">{rows.length} samenwerkingen gevonden</p>
        </div>
        <nav aria-label="Samenwerkingsstatus" className="flex flex-wrap gap-2 border-b border-border pb-4">
          {["Actief", "Gearchiveerd", "Alle samenwerkingen"].map((status) => <PageLink key={status} to="/admin/klanten" search={{ ...search, collaborationStatus: status, collaborationsPage: 1 }} aria-current={status === selectedCollaborationStatus ? "page" : undefined} className={`rounded-md border bg-card px-3 py-2 text-sm ${status === selectedCollaborationStatus ? "border-secondary text-foreground" : "border-transparent text-muted-foreground"}`}>{status}</PageLink>)}
        </nav>
        {rows.length ? (
          <div data-testid="collaboration-cards" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {visibleCollaborations.map((p) => (
              <Link key={p.id} to={`/admin/klanten/${p.client_id}#samenwerking-${p.id}`} className="group rounded-md border border-border bg-card p-4 transition-colors hover:border-primary">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                  <h3 className="text-base break-words">{p.hq_clients.name}</h3>
                  <ArrowUpRight size={16} className="text-muted-foreground" aria-hidden="true" />
                </div>
                <p className="mt-2 text-sm">{offerLabel(p.offer)}</p>
                <p className="mt-3 text-sm text-muted-foreground" aria-label="Start- en einddatum">{compactPeriod(p.start_date, p.end_date)}</p>
                <p className="mt-2 text-xs text-muted-foreground">{collaborationStatus(p, timeline.today)}</p>
                <ProgressLine progress={progress.find((x) => x.purchase_id === p.id)} />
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
      {([{ title: "Aanvragen", kind: "Aanvraag" as const, rows: requests, page: activityPage, key: "activityPage" as const }, { title: "Aankopen", kind: "Aankoop" as const, rows: purchases, page: purchasesPage, key: "purchasesPage" as const }]).map((group) => (
        <section key={group.key} aria-labelledby={`${group.key}-heading`} className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id={`${group.key}-heading`} className="font-serif text-2xl">{group.title}</h2>
            <p className="text-sm text-muted-foreground">{group.rows.length} totaal · {group.rows.filter((row) => isNewActivity(row.date, timeline.today)).length} nieuw</p>
          </div>
          {group.rows.length ? <ActivityCards rows={group.rows.slice((group.page - 1) * 12, group.page * 12)} today={timeline.today} /> : <p className="rounded-md border border-border bg-card p-5">Nog geen {group.title.toLocaleLowerCase("nl")} beschikbaar.</p>}
          {group.rows.length > 12 && <div className="flex flex-wrap items-center gap-3">
            {group.page > 1 && <PageLink to="/admin/klanten" search={{ ...search, [group.key]: group.page - 1 }} className={buttonClass}>Vorige {group.title.toLocaleLowerCase("nl")}</PageLink>}
            <span className="text-sm">Pagina {group.page} van {Math.ceil(group.rows.length / 12)}</span>
            {group.page * 12 < group.rows.length && <PageLink to="/admin/klanten" search={{ ...search, [group.key]: group.page + 1 }} className={buttonClass}>Volgende {group.title.toLocaleLowerCase("nl")}</PageLink>}
          </div>}
        </section>
      ))}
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
