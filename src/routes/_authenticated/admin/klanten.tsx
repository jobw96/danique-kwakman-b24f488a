import { offerLabel } from "@/lib/hq-import";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Upload, ArrowUpRight, CalendarRange, FileText, LayoutGrid } from "lucide-react";
import { listHQClients } from "@/lib/hq.functions";
import { hqHead, offers, statuses, clientViews } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { HQSelect, inputClass, buttonClass } from "@/components/hq/Controls";
import { ClientForm } from "@/components/hq/ClientForm";
import { ImportClients } from "@/components/hq/ImportClients";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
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
  ): { q?: string; status?: string; offer?: string; page?: number } => ({
    ...(typeof s.q === "string" ? { q: s.q } : {}),
    ...(typeof s.status === "string" ? { status: s.status } : {}),
    ...(typeof s.offer === "string" ? { offer: s.offer } : {}),
    ...(Number(s.page) > 0 ? { page: Number(s.page) } : {}),
  }),
  loaderDeps: ({ search }) => ({
    q: (search.q ?? "").slice(0, 120),
    status: [...clientViews, ...statuses].find((s) => s === search.status) ?? "Actieve klanten",
    offer: offers.find((o) => o === search.offer),
    page: Math.min(100000, Math.max(1, Math.floor(search.page ?? 1))),
  }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(clients(deps)),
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
  const [query, setQuery] = useState(search.q ?? "");
  const [modal, setModal] = useState<"new" | "import" | null>(null);
  return (
    <div className="space-y-9">
      <header className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="hq-label mb-2">Danique HQ</p>
          <h1 className="font-serif text-4xl">Klanten</h1>
          <p className="mt-3">
            Al je samenwerkingen op één plek. Open een kaart voor de klantgegevens en afspraken.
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
              search: { ...search, q: query, page: 1 },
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
              },
            })
          }
        />
      </div>
      <section aria-labelledby="collaborations-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="collaborations-heading" className="font-serif text-2xl">Samenwerkingen</h2>
          <p className="text-sm text-muted-foreground">{data.count} klanten gevonden</p>
        </div>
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
                  <p className="text-sm text-muted-foreground mt-3">
                    {c.hq_purchases.map((p) => offerLabel(p.offer)).join(" · ") ||
                      "Nog geen aanbod"}
                  </p>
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
            <Link
              to={`/admin/klanten?${new URLSearchParams({ ...search, page: String(deps.page - 1) } as Record<string, string>)}`}
              className={buttonClass}
            >
              Vorige
            </Link>
          )}
          <span className="text-sm">Pagina {deps.page}</span>
          {deps.page * 25 < data.count && (
            <Link
              to={`/admin/klanten?${new URLSearchParams({ ...search, page: String(deps.page + 1) } as Record<string, string>)}`}
              className={buttonClass}
            >
              Volgende
            </Link>
          )}
        </div>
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
