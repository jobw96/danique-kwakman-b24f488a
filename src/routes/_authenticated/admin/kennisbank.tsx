import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { deleteHQKb, listHQKb, saveHQKb } from "@/lib/hq-practice.functions";
import { kbCategories, kbSchema, type KbCategory } from "@/lib/hq-practice";
import { hqHead, hqLink } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import {
  formatPriceDeadline,
  formatTrajectPrice,
  trajectPrices,
} from "@/data/traject-prices";
import { buttonClass, Field, inputClass, Message } from "@/components/hq/Controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

type Item = Awaited<ReturnType<typeof listHQKb>>[number];
const kb = () =>
  queryOptions({
    queryKey: ["hq", "kennisbank"],
    queryFn: () => listHQKb(),
    retry: false,
  });
const tabs: { key: string; category: KbCategory; label: string; add: string }[] = [
  { key: "teksten", category: "Standaardtekst", label: "Standaardteksten", add: "Tekst toevoegen" },
  { key: "vragen", category: "Veelgestelde vraag", label: "Veelgestelde vragen", add: "Vraag toevoegen" },
  { key: "aanbod", category: "Aanbod en prijzen", label: "Aanbod en prijzen", add: "Notitie toevoegen" },
  { key: "links", category: "Snelle link", label: "Snelle links", add: "Link toevoegen" },
];
const trajectNames: Record<keyof typeof trajectPrices, string> = {
  bloedsuikertraject: "1:1 Bloedsuikertraject",
  hormoontraject: "1:1 Hormoontraject",
  darmtraject: "1:1 Darmtraject",
  "mommy-to-be": "1:1 Mommy (to be) traject",
};

export const Route = createFileRoute("/_authenticated/admin/kennisbank")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { tab?: string; q?: string } => ({
    ...(typeof s["tab"] === "string" ? { tab: s["tab"] } : {}),
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"].slice(0, 80) } : {}),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(kb()),
  head: () => hqHead("Kennisbank"),
  component: Knowledge,
  errorComponent: () => (
    <p role="alert">
      De kennisbank kon niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});

function ItemForm({
  category,
  item,
  onDone,
}: {
  category: KbCategory;
  item?: Item;
  onDone: () => void;
}) {
  const [values, setValues] = useState({
    title: item?.title ?? "",
    body: item?.body ?? "",
    url: item?.url ?? "",
  });
  const [error, setError] = useState("");
  const cache = useQueryClient();
  const done = async () => {
    await cache.invalidateQueries({ queryKey: ["hq", "kennisbank"] });
    onDone();
  };
  const runSave = useServerFn(saveHQKb);
  const runDelete = useServerFn(deleteHQKb);
  const save = useMutation({
    mutationFn: (parsed: ReturnType<typeof kbSchema.parse>) =>
      runSave({ data: item ? { id: item.id, item: parsed } : { item: parsed } }),
    onSuccess: done,
    onError: (e) => setError(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => runDelete({ data: { id } }),
    onSuccess: done,
    onError: (e) => setError(e.message),
  });
  const busy = save.isPending || remove.isPending;
  const link = category === "Snelle link";
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = kbSchema.safeParse({ category, ...values });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de velden.");
          return;
        }
        save.mutate(parsed.data);
      }}
    >
      <Field label={category === "Veelgestelde vraag" ? "Vraag" : link ? "Naam" : "Titel"}>
        <input
          className={inputClass}
          maxLength={120}
          value={values.title}
          onChange={(e) => setValues({ ...values, title: e.target.value })}
        />
      </Field>
      {link && (
        <Field label="Adres (begint met https://)">
          <input
            className={inputClass}
            inputMode="url"
            value={values.url}
            onChange={(e) => setValues({ ...values, url: e.target.value })}
          />
        </Field>
      )}
      <Field
        label={
          category === "Veelgestelde vraag" ? "Antwoord" : link ? "Toelichting (optioneel)" : "Tekst"
        }
      >
        <textarea
          className={inputClass}
          rows={link ? 2 : 9}
          maxLength={4000}
          value={values.body}
          onChange={(e) => setValues({ ...values, body: e.target.value })}
        />
      </Field>
      <p className="text-xs">
        Alleen algemene, zakelijke teksten. Gezondheidsgegevens van klanten
        horen in MijnDiAd.
      </p>
      {error && <Message>{error}</Message>}
      <div className="flex flex-wrap gap-3">
        <button className={buttonClass} disabled={busy}>
          Opslaan
        </button>
        {item && (
          <button
            type="button"
            className="text-sm underline"
            disabled={busy}
            onClick={() => remove.mutate(item.id)}
          >
            Verwijderen
          </button>
        )}
      </div>
    </form>
  );
}

function Knowledge() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(kb());
  const tab = tabs.find((t) => t.key === search.tab) ?? tabs[0]!;
  const [open, setOpen] = useState<Item | "new" | null>(null);
  const [copied, setCopied] = useState("");
  const q = (search.q ?? "").trim().toLowerCase();
  const items = data.filter(
    (i) =>
      (q ? true : i.category === tab.category) &&
      (!q || `${i.title} ${i.body}`.toLowerCase().includes(q)),
  );
  const editing = open !== null && open !== "new" ? open : undefined;
  const copy = async (item: Item) => {
    try {
      await navigator.clipboard.writeText(item.body);
      setCopied(item.id);
    } catch {
      setCopied("");
    }
  };
  return (
    <div className="space-y-7">
      <header className="flex flex-wrap justify-between gap-4 items-end">
        <div>
          <p className="hq-label mb-2">Danique HQ</p>
          <h1 className="font-serif text-4xl">Kennisbank</h1>
          <p className="mt-3">
            Je standaardteksten, veelgestelde vragen, aanbod en snelle links
            op één plek.
          </p>
        </div>
        <button className={buttonClass} onClick={() => setOpen("new")}>
          {tab.add}
        </button>
      </header>
      <div className="flex flex-wrap justify-between gap-3 items-end">
        <nav aria-label="Onderdelen van de kennisbank" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <Link
              key={t.key}
              to={hqLink("/admin/kennisbank", t === tabs[0] ? {} : { tab: t.key })}
              className={`rounded-md border px-3 py-2 text-sm ${t === tab && !q ? "border-primary" : "border-border"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <label className="block space-y-1.5 text-sm w-full sm:w-64">
          <span>Zoeken in alles</span>
          <input
            className={inputClass}
            type="search"
            value={search.q ?? ""}
            onChange={(e) =>
              navigate({
                to: ".",
                search: (prev) => {
                  const { q: _old, ...rest } = prev;
                  return e.target.value ? { ...rest, q: e.target.value } : rest;
                },
                replace: true,
              })
            }
          />
        </label>
      </div>
      {tab.category === "Aanbod en prijzen" && !q && (
        <section className="rounded-md border border-border bg-card p-5">
          <h2 className="font-serif text-2xl mb-1">Prijzen op je website</h2>
          <p className="text-sm mb-4">
            Deze lijst volgt vanzelf de prijzen die nu op je website staan.
          </p>
          <ul className="divide-y divide-border text-sm">
            {(Object.keys(trajectPrices) as (keyof typeof trajectPrices)[]).map((key) => {
              const price = trajectPrices[key];
              return (
                <li key={key} className="py-3 flex flex-wrap justify-between gap-x-4 gap-y-1">
                  <span>{trajectNames[key]}</span>
                  <span>
                    {formatTrajectPrice(price.price)}
                    {price.originalPrice
                      ? ` (normaal ${formatTrajectPrice(price.originalPrice)})`
                      : ""}
                    {"validThrough" in price
                      ? ` · actie t/m ${formatPriceDeadline(price.validThrough)}`
                      : ""}
                    {"introductory" in price ? " · pilotprijs" : ""}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {items.length ? (
        <ul className="grid gap-4 lg:grid-cols-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="rounded-md border border-border bg-card p-5 space-y-3 min-w-0"
            >
              {q && <p className="text-xs">{item.category}</p>}
              <h2 className="font-serif text-xl break-words">{item.title}</h2>
              {item.body && (
                <p className="text-sm whitespace-pre-wrap break-words">{item.body}</p>
              )}
              <div className="flex flex-wrap gap-4 text-sm items-center">
                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClass}
                  >
                    Open {item.title}
                  </a>
                )}
                {!item.url && item.body && (
                  <button className={buttonClass} onClick={() => copy(item)}>
                    {copied === item.id ? "Gekopieerd" : "Kopieer tekst"}
                  </button>
                )}
                <button className="underline" onClick={() => setOpen(item)}>
                  Bewerken
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-md border border-border bg-card p-5 text-sm">
          {q ? "Niets gevonden voor deze zoekopdracht." : "Hier staat nog niets."}
        </p>
      )}
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="hq shadow-none">
          <DialogTitle className="font-serif text-2xl">
            {editing ? "Bewerken" : tab.add}
          </DialogTitle>
          <DialogDescription>
            {editing ? editing.category : tab.label}
          </DialogDescription>
          {open !== null && (
            <ItemForm
              key={editing?.id ?? "new"}
              category={(editing?.category as KbCategory | undefined) ?? tab.category}
              {...(editing ? { item: editing } : {})}
              onDone={() => setOpen(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
