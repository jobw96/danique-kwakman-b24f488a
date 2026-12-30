import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Archive, ArchiveRestore, ExternalLink, Plus } from "lucide-react";
import {
  listHQOfferings,
  saveHQOffering,
  setHQOfferingArchived,
} from "@/lib/hq-offerings.functions";
import { groupOfferings, offeringSchema, offeringSections } from "@/lib/hq-offerings";
import { hqHead, hqLink } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import {
  buttonClass,
  Field,
  HQSelect,
  inputClass,
  Message,
} from "@/components/hq/Controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

type Offering = Awaited<ReturnType<typeof listHQOfferings>>["offerings"][number];
const offerings = () =>
  queryOptions({
    queryKey: ["hq", "aanbod"],
    queryFn: () => listHQOfferings(),
    retry: false,
  });
const useRefresh = () => {
  const cache = useQueryClient();
  return () => cache.invalidateQueries({ queryKey: ["hq"] });
};

export const Route = createFileRoute("/_authenticated/admin/aanbod")({
  validateSearch: (search: Record<string, unknown>): { weergave?: string } =>
    typeof search["weergave"] === "string" ? { weergave: search["weergave"] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(offerings()),
  head: () => hqHead("Aanbod"),
  component: Offerings,
  errorComponent: () => (
    <p role="alert">Het aanbod kon niet laden. Vernieuw de pagina of log opnieuw in.</p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});

function OfferingForm({ offering, onDone }: { offering?: Offering; onDone: () => void }) {
  const [values, setValues] = useState({
    name: offering?.name ?? "",
    section: offering?.section ?? "1:1 trajecten",
    kind: offering?.kind ?? "1:1 traject",
    price: offering?.price ?? "",
    duration: offering?.duration ?? "",
    link: offering?.link ?? "",
  });
  const [error, setError] = useState("");
  const refresh = useRefresh();
  const runSave = useServerFn(saveHQOffering);
  const save = useMutation({
    mutationFn: (parsed: ReturnType<typeof offeringSchema.parse>) =>
      runSave({
        data: {
          id: offering?.id ?? crypto.randomUUID(),
          isNew: !offering,
          offering: parsed,
        },
      }),
    onSuccess: async () => {
      await refresh();
      onDone();
    },
    onError: (e) => setError(e.message),
  });
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const parsed = offeringSchema.safeParse(values);
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de velden.");
          return;
        }
        setError("");
        save.mutate(parsed.data);
      }}
    >
      <Field label="Naam">
        <input
          className={inputClass}
          maxLength={160}
          value={values.name}
          onChange={(event) => setValues({ ...values, name: event.target.value })}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <HQSelect
          label="Sectie"
          value={values.section}
          onChange={(section) => setValues({ ...values, section })}
          options={offeringSections}
        />
        <Field label="Type">
          <input
            className={inputClass}
            maxLength={80}
            value={values.kind}
            onChange={(event) => setValues({ ...values, kind: event.target.value })}
          />
        </Field>
      </div>
      <Field label="Prijs">
        <input
          className={inputClass}
          maxLength={120}
          placeholder="Bijv. € 249 p/m"
          value={values.price}
          onChange={(event) => setValues({ ...values, price: event.target.value })}
        />
      </Field>
      <Field label="Duur (optioneel)">
        <input
          className={inputClass}
          maxLength={160}
          placeholder="Bijv. 5 maanden"
          value={values.duration}
          onChange={(event) => setValues({ ...values, duration: event.target.value })}
        />
      </Field>
      <Field label="Link (optioneel)">
        <input
          type="url"
          className={inputClass}
          maxLength={500}
          placeholder="https://…"
          value={values.link}
          onChange={(event) => setValues({ ...values, link: event.target.value })}
        />
      </Field>
      {error && <Message>{error}</Message>}
      <button className={buttonClass} disabled={save.isPending}>
        {save.isPending ? "Bezig…" : "Opslaan"}
      </button>
    </form>
  );
}

function OfferingCard({ offering, onEdit }: { offering: Offering; onEdit: () => void }) {
  const [error, setError] = useState("");
  const refresh = useRefresh();
  const runArchive = useServerFn(setHQOfferingArchived);
  const archive = useMutation({
    mutationFn: (archived: boolean) => runArchive({ data: { id: offering.id, archived } }),
    onSuccess: refresh,
    onError: (e) => setError(e.message),
  });
  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-card">
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h3 className="font-serif text-xl break-words">{offering.name}</h3>
          <p className="mt-2 flex flex-wrap gap-2">
            <span className="hq-label rounded-md border border-border px-2 py-1">
              {offering.kind}
            </span>
          </p>
        </div>
        <dl className="space-y-3">
          <div>
            <dt className="hq-label">Prijs</dt>
            <dd className="mt-1 text-sm break-words">{offering.price}</dd>
          </div>
          {offering.duration && (
            <div>
              <dt className="hq-label">Duur</dt>
              <dd className="mt-1 text-sm break-words">{offering.duration}</dd>
            </div>
          )}
        </dl>
        {offering.link && (
          <a
            href={offering.link}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex w-fit items-center gap-2 text-sm underline break-all"
          >
            Open link
            <ExternalLink size={14} className="shrink-0" />
          </a>
        )}
        <div className="mt-auto flex flex-wrap gap-4 border-t border-border pt-3 text-sm">
          <button className="underline" onClick={onEdit} aria-label={`Bewerk ${offering.name}`}>
            Bewerken
          </button>
          <button
            className="inline-flex items-center gap-2 underline"
            disabled={archive.isPending}
            onClick={() => archive.mutate(!offering.archived)}
          >
            {offering.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
            {offering.archived ? "Terugzetten" : "Archiveren"}
          </button>
        </div>
        {error && <Message>{error}</Message>}
      </div>
    </li>
  );
}

function Offerings() {
  const search = Route.useSearch();
  const { data } = useSuspenseQuery(offerings());
  const [modal, setModal] = useState<{ kind: "new" } | { kind: "edit"; id: string } | null>(null);
  const archived = search.weergave === "Gearchiveerd";
  const groups = groupOfferings(data.offerings.filter((offering) => offering.archived === archived));
  const current = modal?.kind === "edit" ? data.offerings.find((offering) => offering.id === modal.id) : undefined;
  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">Aanbod</h1>
        </div>
        <button className={buttonClass} onClick={() => setModal({ kind: "new" })}>
          <Plus size={16} />
          Aanbieding toevoegen
        </button>
      </header>
      <nav aria-label="Weergave" className="flex flex-wrap gap-2">
        {["Actief", "Gearchiveerd"].map((view) => (
          <Link
            key={view}
            to={hqLink("/admin/aanbod", { weergave: view === "Actief" ? undefined : view })}
            aria-current={view === (archived ? "Gearchiveerd" : "Actief") ? "page" : undefined}
            className={`rounded-md border px-3 py-2 text-sm ${view === (archived ? "Gearchiveerd" : "Actief") ? "border-primary" : "border-border"}`}
          >
            {view}
          </Link>
        ))}
      </nav>
      <div className="space-y-8">
        {groups.map((group, index) => (
          <section key={group.section} className="space-y-4" aria-labelledby={`aanbod-sectie-${index}`}>
            <h2 id={`aanbod-sectie-${index}`} className="font-serif text-2xl">
              {group.section}
            </h2>
            {group.items.length ? (
              <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {group.items.map((offering) => (
                  <OfferingCard
                    key={offering.id}
                    offering={offering}
                    onEdit={() => setModal({ kind: "edit", id: offering.id })}
                  />
                ))}
              </ul>
            ) : (
              <p className="rounded-md border border-border bg-card p-5 text-sm">
                {archived
                  ? "Nog geen gearchiveerde aanbiedingen in deze sectie."
                  : "Nog geen aanbiedingen in deze sectie."}
              </p>
            )}
          </section>
        ))}
      </div>
      <Dialog open={modal !== null} onOpenChange={(open) => !open && setModal(null)}>
        <DialogContent className="hq max-h-[90dvh] overflow-y-auto shadow-none">
          <DialogTitle className="font-serif text-2xl">
            {modal?.kind === "edit" ? "Aanbieding bewerken" : "Aanbieding toevoegen"}
          </DialogTitle>
          <DialogDescription>Naam, type, prijs en eventueel duur en link.</DialogDescription>
          {modal?.kind === "edit" && current && (
            <OfferingForm key={current.id} offering={current} onDone={() => setModal(null)} />
          )}
          {modal?.kind === "new" && <OfferingForm onDone={() => setModal(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
