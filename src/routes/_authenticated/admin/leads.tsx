import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Check, FileText, Plus } from "lucide-react";
import {
  applyHQDownloadSuggestions,
  deleteHQDownload,
  getHQLeadSettings,
  listHQLeads,
  saveHQDownload,
  setHQSourceDownload,
  syncHQMailBlue,
} from "@/lib/hq-leads.functions";
import {
  downloadSchema,
  instagramProfile,
  lastContact,
  lastRequest,
  leadGroups,
  leadStatuses,
  leadViewLabels,
  leadViews,
  NO_DOWNLOAD,
  warmths,
} from "@/lib/hq-leads";
import { formatDate, hqHead, hqLink } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import {
  buttonClass,
  Field,
  HQSelect,
  inputClass,
  Message,
} from "@/components/hq/Controls";
import { LeadForm } from "@/components/hq/Leads";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

const tabs = ["leads", "overzicht", "koppeling"] as const;
type Tab = (typeof tabs)[number];
const tabLabels: Record<Tab, string> = {
  leads: "Leadlijst",
  overzicht: "Per download",
  koppeling: "Downloads en koppeling",
};
const keys = ["tab", "q", "status", "warmte", "download", "opvolgen", "weergave"] as const;
type Search = Partial<Record<(typeof keys)[number], string>>;
const ALL_STATUS = "Alle fases";
const ALL_WARMTH = "Alle statussen";
const ALL_DOWNLOADS = "Alle downloads";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function read(search: Search) {
  return {
    q: (search.q ?? "").slice(0, 120),
    status: leadStatuses.find((s) => s === search.status),
    warmth: warmths.find((w) => w === search.warmte),
    download: search.download && uuid.test(search.download) ? search.download : undefined,
    due: search.opvolgen === "ja",
  };
}
type Filters = ReturnType<typeof read>;
const leads = (f: Filters) =>
  queryOptions({
    queryKey: ["hq", "leads", f.q, f.status ?? "", f.warmth ?? "", f.download ?? "", f.due],
    queryFn: () =>
      listHQLeads({
        data: {
          q: f.q,
          due: f.due,
          ...(f.status ? { status: f.status } : {}),
          ...(f.warmth ? { warmth: f.warmth } : {}),
          ...(f.download ? { download: f.download } : {}),
        },
      }),
    retry: false,
  });
const settings = () =>
  queryOptions({
    queryKey: ["hq", "lead-settings"],
    queryFn: () => getHQLeadSettings(),
    retry: false,
  });
const moment = (value: string) =>
  new Intl.DateTimeFormat("nl-NL", {
    timeZone: "Europe/Amsterdam",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

export const Route = createFileRoute("/_authenticated/admin/leads")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const out: Search = {};
    for (const key of keys) {
      const value = s[key];
      if (typeof value === "string" && value) out[key] = value;
    }
    return out;
  },
  loaderDeps: ({ search }) => read(search),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(leads(deps)),
  head: () => hqHead("Leads"),
  component: Leads,
  errorComponent: () => (
    <p role="alert">
      Leads laden lukt niet. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});
function Leads() {
  const search = Route.useSearch();
  const tab = tabs.find((t) => t === search.tab) ?? "leads";
  const [modal, setModal] = useState(false);
  const [message, setMessage] = useState("");
  const cache = useQueryClient();
  const run = useServerFn(syncHQMailBlue);
  const sync = useMutation({
    mutationFn: () => run(),
    onSuccess: async (r) => {
      setMessage(
        r.mapped
          ? `Bijgewerkt: ${r.leads} nieuwe ${r.leads === 1 ? "lead" : "leads"} en ${r.requests} nieuwe ${r.requests === 1 ? "aanvraag" : "aanvragen"}.`
          : `${r.sources} tags en lijsten opgehaald. Koppel ze bij “Downloads en koppeling” aan een download; daarna komen de leads binnen.`,
      );
      await cache.invalidateQueries({ queryKey: ["hq"] });
    },
    onError: (e) => setMessage(e.message),
  });
  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="hq-label mb-2">Danique HQ</p>
          <h1 className="font-serif text-4xl">Leads</h1>
          <p className="mt-3">
            Aanvragen van je gratis downloads en leads uit Instagram.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            className={buttonClass}
            disabled={sync.isPending}
            onClick={() => sync.mutate()}
          >
            {sync.isPending ? "Bezig met ophalen…" : "Haal MailBlue op"}
          </button>
          <button className={buttonClass} onClick={() => setModal(true)}>
            <Plus size={16} />
            Lead toevoegen
          </button>
        </div>
      </header>
      {message && <Message>{message}</Message>}
      <nav aria-label="Onderdelen van Leads" className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link
            key={t}
            to={hqLink("/admin/leads", t === "leads" ? {} : { tab: t })}
            aria-current={t === tab ? "page" : undefined}
            className={`rounded-md border px-3 py-2 text-sm ${t === tab ? "border-primary" : "border-border"}`}
          >
            {tabLabels[t]}
          </Link>
        ))}
      </nav>
      {tab === "leads" && <LeadList />}
      {tab === "overzicht" && <Overview />}
      {tab === "koppeling" && <Mapping />}
      <Dialog open={modal} onOpenChange={setModal}>
        <DialogContent className="hq shadow-none max-h-[90vh] overflow-y-auto">
          <DialogTitle className="font-serif text-2xl">Lead toevoegen</DialogTitle>
          <DialogDescription>
            Voor een aanvraag via Instagram-DM of een ander kanaal.
          </DialogDescription>
          <LeadForm onSaved={() => setModal(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}

const warmthDot: Record<string, string> = {
  Koud: "bg-primary",
  Lauw: "bg-secondary",
  Warm: "bg-sunflower",
  Heet: "bg-olive",
};
const chip =
  "inline-block max-w-[220px] truncate rounded-md border border-border px-2 py-0.5 text-xs";
const cell = "px-3 py-3 align-top";

function LeadList() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const filters = read(search);
  const { data } = useSuspenseQuery(leads(filters));
  const [query, setQuery] = useState(search.q ?? "");
  const go = (patch: Search) => {
    const next: Search = {};
    for (const key of keys) {
      const value = key in patch ? patch[key] : search[key];
      if (value) next[key] = value;
    }
    void navigate({ to: ".", search: next });
  };
  const names = new Map(data.downloads.map((d) => [d.id, d.name]));
  const downloadName = filters.download ? names.get(filters.download) : undefined;
  const view = leadViews.find((v) => v === search.weergave) ?? "tabel";
  const groups = leadGroups(data.leads, view);
  const shown = groups.reduce((n, g) => n + g.leads.length, 0);
  const viewClass = (active: boolean) =>
    `rounded-md border px-3 py-2 text-sm ${active ? "border-primary" : "border-border"}`;
  return (
    <>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 rounded-md border border-border bg-card p-5">
        <form
          className="space-y-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: query.trim() });
          }}
        >
          <label htmlFor="lead-search" className="text-sm">
            Zoek op naam, e-mail of Instagram
          </label>
          <div className="flex gap-2">
            <input
              id="lead-search"
              className={inputClass}
              value={query}
              maxLength={120}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className={buttonClass}>Zoek</button>
          </div>
        </form>
        <HQSelect
          label="Status"
          value={filters.warmth ?? ALL_WARMTH}
          options={[ALL_WARMTH, ...warmths]}
          onChange={(v) => go({ warmte: v === ALL_WARMTH ? "" : v })}
        />
        <HQSelect
          label="Fase"
          value={filters.status ?? ALL_STATUS}
          options={[ALL_STATUS, ...leadStatuses]}
          onChange={(v) => go({ status: v === ALL_STATUS ? "" : v })}
        />
        <HQSelect
          label="Aanvraag"
          value={downloadName ?? ALL_DOWNLOADS}
          options={[ALL_DOWNLOADS, ...data.downloads.map((d) => d.name)]}
          onChange={(v) =>
            go({ download: data.downloads.find((d) => d.name === v)?.id ?? "" })
          }
        />
      </div>
      <nav aria-label="Weergaven van de leadlijst" className="flex flex-wrap gap-2 items-center">
        {leadViews.map((v) => (
          <Link
            key={v}
            to={hqLink("/admin/leads", {
              ...search,
              weergave: v === "tabel" ? undefined : v,
              opvolgen: undefined,
            })}
            aria-current={v === view && !filters.due ? "page" : undefined}
            className={viewClass(v === view && !filters.due)}
          >
            {leadViewLabels[v]}
          </Link>
        ))}
        <Link
          to={hqLink("/admin/leads", { ...search, weergave: undefined, opvolgen: "ja" })}
          aria-current={filters.due ? "page" : undefined}
          className={viewClass(filters.due)}
        >
          Nu contact nodig
        </Link>
        <span className="text-sm">
          {shown} {shown === 1 ? "lead" : "leads"}
        </span>
      </nav>
      {shown ? (
        groups.map((group) => (
          <section key={group.title ?? "alle"} className="space-y-2">
            {group.title && (
              <h2 className="font-serif text-xl flex items-center gap-2">
                <span
                  aria-hidden
                  className={`size-2.5 rounded-full ${warmthDot[group.title] ?? "bg-border"}`}
                />
                {group.title} ({group.leads.length})
              </h2>
            )}
            <div
              className="overflow-x-auto rounded-md border border-border bg-card"
              role="region"
              aria-label={group.title ? `Leads met status ${group.title}` : "Leadlijst"}
              tabIndex={0}
            >
              <table data-testid="lead-table" className="w-full min-w-[1500px] text-sm">
                <thead>
                  <tr className="text-left border-b border-border hq-label">
                    <th className={`${cell} font-normal`}>Type</th>
                    <th className={`${cell} font-normal sticky left-0 bg-card`}>Naam</th>
                    <th className={`${cell} font-normal`}>E-mail</th>
                    <th className={`${cell} font-normal`}>Instagram</th>
                    <th className={`${cell} font-normal`}>Aanvragen</th>
                    <th className={`${cell} font-normal`}>Aankopen</th>
                    <th className={`${cell} font-normal`}>Laatste contactmoment</th>
                    <th className={`${cell} font-normal`}>Laatste aankoop</th>
                    <th className={`${cell} font-normal`}>Laatste aanvraag</th>
                    <th className={`${cell} font-normal`}>Status</th>
                    <th className={`${cell} font-normal`}>Lead voor aanbod</th>
                    <th className={`${cell} font-normal`}>Contactmomenten</th>
                    <th className={`${cell} font-normal`}>Gearchiveerd</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {group.leads.map((lead) => {
                    const contact = lastContact(lead.hq_lead_contacts);
                    const request = lastRequest(lead.hq_lead_downloads);
                    const count = lead.hq_lead_contacts.length;
                    const insta = instagramProfile(lead.instagram);
                    return (
                      <tr key={lead.id}>
                        <td className={cell}>
                          <span className={chip}>{lead.kind ?? "Lead"}</span>
                        </td>
                        <td className={`${cell} sticky left-0 bg-card max-w-[200px]`}>
                          <Link
                            to={`/admin/leads/${lead.id}`}
                            className="inline-flex items-start gap-1.5 underline break-words"
                          >
                            <FileText size={15} className="mt-0.5 shrink-0" aria-hidden />
                            {lead.name}
                          </Link>
                        </td>
                        <td className={`${cell} max-w-[220px] break-words`}>{lead.email}</td>
                        <td className={`${cell} max-w-[180px] break-words`}>
                          {insta && (
                            <a href={insta.href} target="_blank" rel="noreferrer" className="underline">
                              @{insta.handle}
                            </a>
                          )}
                        </td>
                        <td className={cell}>
                          <div className="flex flex-col items-start gap-1">
                            {lead.hq_lead_downloads.map((d) => (
                              <span key={d.download_id} className={chip}>
                                {names.get(d.download_id) ?? "Download"}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className={cell}>
                          <div className="flex flex-col items-start gap-1">
                            {lead.bought.map((b) => (
                              <span key={b} className={chip}>
                                {b}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className={`${cell} whitespace-nowrap`}>
                          {contact && formatDate(contact.contact_date)}
                        </td>
                        <td className={`${cell} whitespace-nowrap`}>
                          {lead.last_bought && formatDate(lead.last_bought)}
                        </td>
                        <td className={`${cell} whitespace-nowrap`}>
                          {request && formatDate(request)}
                        </td>
                        <td className={cell}>
                          <span className={`${chip} inline-flex items-center gap-1.5`}>
                            <span
                              aria-hidden
                              className={`size-2 rounded-full ${warmthDot[lead.warmth] ?? "bg-border"}`}
                            />
                            {lead.warmth}
                          </span>
                          {lead.due && <p className="mt-1 text-xs">Nu contact nodig</p>}
                        </td>
                        <td className={cell}>{lead.interest}</td>
                        <td className={cell}>
                          {contact && (
                            <Link to={`/admin/leads/${lead.id}`} className="underline">
                              Contact via {contact.channel}
                              {count > 1 ? ` (+${count - 1})` : ""}
                            </Link>
                          )}
                        </td>
                        <td className={cell}>
                          {lead.status === "Afgesloten" ? (
                            <span className="inline-flex items-center gap-1">
                              <Check size={15} aria-hidden />
                              Ja
                            </span>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ))
      ) : (
        <p className="rounded-md border border-border bg-card p-5 text-sm">
          {view === "hormonen" || view === "darmen" || view === "bloedsuiker"
            ? "Nog geen leads voor dit aanbod. Open een lead en kies daar voor welk aanbod die interesse heeft."
            : "Geen leads gevonden. Voeg er een toe, of koppel je MailBlue-tags bij “Downloads en koppeling”."}
        </p>
      )}
    </>
  );
}

function Overview() {
  const { data, isPending, isError } = useQuery(settings());
  if (isPending) return <p className="text-sm">Laden…</p>;
  if (isError)
    return <p role="alert">Het overzicht kon niet worden geladen.</p>;
  return (
    <section className="rounded-md border border-border bg-card p-5">
      <h2 className="font-serif text-2xl mb-1">Aanvragen per download</h2>
      <p className="text-sm mb-4">
        Hoeveel mensen een download aanvroegen en hoeveel van hen klant werden.
      </p>
      {data.stats.length ? (
        <div
          className="overflow-x-auto"
          role="region"
          aria-label="Aanvragen per download"
          tabIndex={0}
        >
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="text-left border-b border-border">
                <th className="py-2 pr-4 font-normal">Download</th>
                <th className="py-2 pr-4 font-normal text-right">Aanvragen</th>
                <th className="py-2 pr-4 font-normal text-right">Klant geworden</th>
                <th className="py-2 font-normal text-right">Conversie</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.stats.map((d) => (
                <tr key={d.id}>
                  <td className="py-2 pr-4">
                    <Link
                      to={hqLink("/admin/leads", { download: d.id })}
                      className="underline"
                    >
                      {d.name}
                    </Link>
                  </td>
                  <td className="py-2 pr-4 text-right">{d.requests}</td>
                  <td className="py-2 pr-4 text-right">{d.converted}</td>
                  <td className="py-2 text-right">{d.rate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm">
          Nog geen downloads. Maak ze aan bij “Downloads en koppeling”.
        </p>
      )}
    </section>
  );
}

function Mapping() {
  const { data, isPending, isError } = useQuery(settings());
  const cache = useQueryClient();
  const refresh = () => cache.invalidateQueries({ queryKey: ["hq"] });
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const fail = (e: Error) => setMessage(e.message);
  const runSave = useServerFn(saveHQDownload);
  const runDelete = useServerFn(deleteHQDownload);
  const runSet = useServerFn(setHQSourceDownload);
  const runSuggest = useServerFn(applyHQDownloadSuggestions);
  const add = useMutation({
    mutationFn: (value: string) => runSave({ data: { name: value } }),
    onSuccess: async () => {
      setName("");
      setMessage("");
      await refresh();
    },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: (id: string) => runDelete({ data: { id } }),
    onSuccess: refresh,
    onError: fail,
  });
  const link = useMutation({
    mutationFn: (v: { kind: "Tag" | "Lijst"; mb_id: number; download_id: string | null }) =>
      runSet({ data: v }),
    onSuccess: async () => {
      setMessage("Opgeslagen. Klik op “Haal MailBlue op” om de leads binnen te halen.");
      await refresh();
    },
    onError: fail,
  });
  const suggest = useMutation({
    mutationFn: () => runSuggest(),
    onSuccess: async (r) => {
      setMessage(
        `${r.linked} ${r.linked === 1 ? "tag" : "tags"} gekoppeld. Loop ze na en klik daarna op “Haal MailBlue op”.`,
      );
      await refresh();
    },
    onError: fail,
  });
  if (isPending) return <p className="text-sm">Laden…</p>;
  if (isError)
    return <p role="alert">De koppeling kon niet worden geladen.</p>;
  const names = new Map(data.downloads.map((d) => [d.id, d.name]));
  const open = data.sources.filter((s) => !s.download_id && s.suggestion);
  const groups = [
    ["Tags", data.sources.filter((s) => s.kind === "Tag")],
    [
      "Lijsten",
      data.sources.filter((s) => s.kind === "Lijst" && !/archived/i.test(s.name)),
    ],
    [
      "Gearchiveerde lijsten",
      data.sources.filter((s) => s.kind === "Lijst" && /archived/i.test(s.name)),
    ],
  ] as const;
  return (
    <>
      {message && <Message>{message}</Message>}
      <section className="rounded-md border border-border bg-card p-5 space-y-4">
        <h2 className="font-serif text-2xl">Gratis downloads</h2>
        {data.downloads.length ? (
          <ul className="divide-y divide-border">
            {data.downloads.map((d) => (
              <li
                key={d.id}
                className="py-3 text-sm grid grid-cols-[minmax(0,1fr)_auto] gap-4"
              >
                <span className="break-words">{d.name}</span>
                <button
                  className="underline"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (
                      window.confirm(
                        `“${d.name}” verwijderen? De aanvragen van deze download verdwijnen uit de leadlijst.`,
                      )
                    )
                      remove.mutate(d.id);
                  }}
                >
                  Verwijderen
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm">Nog geen downloads.</p>
        )}
        <form
          className="grid sm:grid-cols-[minmax(0,1fr)_auto] gap-3 items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = downloadSchema.safeParse({ name });
            if (!parsed.success) {
              setMessage(parsed.error.issues[0]?.message ?? "Vul een naam in");
              return;
            }
            add.mutate(parsed.data.name);
          }}
        >
          <Field label="Nieuwe download">
            <input
              className={inputClass}
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <button className={buttonClass} disabled={add.isPending}>
            Download toevoegen
          </button>
        </form>
      </section>
      <section className="rounded-md border border-border bg-card p-5 space-y-4">
        <h2 className="font-serif text-2xl">Tags en lijsten uit MailBlue</h2>
        <p className="text-sm">
          Kies per tag of lijst bij welke gratis download die hoort. Iedereen
          met zo’n tag of op zo’n lijst komt als lead in je leadlijst, één keer
          per e-mailadres. HQ leest alleen: in MailBlue en je automatiseringen
          verandert niets.
        </p>
        <p className="text-sm">
          {data.syncedAt
            ? `Laatst opgehaald: ${moment(data.syncedAt)}.`
            : "Nog niets opgehaald. Klik bovenaan op “Haal MailBlue op”."}
        </p>
        {open.length > 0 && (
          <div className="rounded-md border border-border p-4 space-y-3 text-sm">
            <p>
              {open.length} {open.length === 1 ? "tag begint" : "tags beginnen"} met
              “Gratis:” en {open.length === 1 ? "is" : "zijn"} nog niet gekoppeld:{" "}
              {open.map((s) => s.suggestion).join(", ")}.
            </p>
            <button
              className={buttonClass}
              disabled={suggest.isPending}
              onClick={() => suggest.mutate()}
            >
              {suggest.isPending ? "Bezig…" : "Neem dit voorstel over"}
            </button>
          </div>
        )}
        {groups.map(([title, rows]) =>
          rows.length ? (
            <details key={title} open={title !== "Gearchiveerde lijsten"}>
              <summary className="font-serif text-lg cursor-pointer py-2">
                {title} ({rows.length})
              </summary>
              <ul className="divide-y divide-border">
                {rows.map((s) => (
                  <li
                    key={`${s.kind}-${s.mb_id}`}
                    className="py-3 grid sm:grid-cols-[minmax(0,1fr)_240px] gap-x-4 gap-y-2 items-center text-sm"
                  >
                    <span className="break-words">{s.name}</span>
                    <HQSelect
                      label={`Download bij ${s.name}`}
                      hideLabel
                      value={
                        (s.download_id && names.get(s.download_id)) || NO_DOWNLOAD
                      }
                      options={[NO_DOWNLOAD, ...data.downloads.map((d) => d.name)]}
                      onChange={(v) =>
                        link.mutate({
                          kind: s.kind === "Tag" ? "Tag" : "Lijst",
                          mb_id: s.mb_id,
                          download_id:
                            data.downloads.find((d) => d.name === v)?.id ?? null,
                        })
                      }
                    />
                  </li>
                ))}
              </ul>
            </details>
          ) : null,
        )}
        {!data.sources.length && (
          <p className="text-sm">Nog geen tags of lijsten opgehaald.</p>
        )}
      </section>
    </>
  );
}
