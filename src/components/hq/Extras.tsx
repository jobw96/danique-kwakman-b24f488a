import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { UserPlus } from "lucide-react";
import {
  deleteHQTest,
  getHQSettings,
  getHQVatRows,
  listHQTests,
  saveHQMailSettings,
  saveHQReviewState,
  saveHQTaxPercent,
  saveHQTest,
  sendHQTestMail,
  setHQVatFiled,
} from "@/lib/hq-extras.functions";
import {
  mailSchema,
  payout,
  reviewSchema,
  stepsFor,
  taxSchema,
  testKinds,
  testSchema,
  vatCsv,
  weekdayNames,
  type TestKey,
} from "@/lib/hq-extras";
import { euro, parseAmount } from "@/lib/hq-finance";
import type { getHQFinance } from "@/lib/hq-finance.functions";
import { formatDate } from "@/lib/hq";
import {
  bigButtonClass,
  buttonClass,
  Field,
  HQSelect,
  inputClass,
  Message,
} from "./Controls";
import { LeadForm } from "./Leads";
import { AddTask } from "./Tasks";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

const useRefresh = () => {
  const cache = useQueryClient();
  return () => cache.invalidateQueries({ queryKey: ["hq"] });
};

// ---------- Onderzoeken op de klantkaart ----------
type Test = Awaited<ReturnType<typeof listHQTests>>[number];
function TestForm({
  clientId,
  today,
  test,
  onDone,
}: {
  clientId: string;
  today: string;
  test?: Test;
  onDone: () => void;
}) {
  const [kind, setKind] = useState<string>(test?.kind ?? "Bloedonderzoek");
  const [dates, setDates] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      stepsFor("Bloedonderzoek").map(([key]) => [
        key,
        test?.[key as TestKey] ?? (key === "requested_on" ? today : ""),
      ]),
    ),
  );
  const [error, setError] = useState("");
  const refresh = useRefresh();
  const done = async () => {
    await refresh();
    onDone();
  };
  const runSave = useServerFn(saveHQTest);
  const runDelete = useServerFn(deleteHQTest);
  const save = useMutation({
    mutationFn: (parsed: ReturnType<typeof testSchema.parse>) =>
      runSave({ data: test ? { id: test.id, test: parsed } : { test: parsed } }),
    onSuccess: done,
    onError: (e) => setError(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => runDelete({ data: { id } }),
    onSuccess: done,
    onError: (e) => setError(e.message),
  });
  const busy = save.isPending || remove.isPending;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const blood = kind === "Bloedonderzoek";
        const parsed = testSchema.safeParse({
          client_id: clientId,
          kind,
          ...dates,
          ...(blood ? {} : { invoice_received_on: "", invoice_paid_on: "" }),
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de datums.");
          return;
        }
        save.mutate(parsed.data);
      }}
    >
      <HQSelect label="Onderzoek" value={kind} onChange={setKind} options={testKinds} />
      <div className="grid sm:grid-cols-2 gap-3">
        {stepsFor(kind).map(([key, label]) => (
          <Field key={key} label={label}>
            <input
              type="date"
              className={inputClass}
              max={today}
              value={dates[key] ?? ""}
              onChange={(e) => setDates({ ...dates, [key]: e.target.value })}
            />
          </Field>
        ))}
      </div>
      <p className="text-xs">
        Alleen de stap en de datum. Uitslagen en andere gezondheidsgegevens
        horen in MijnDiAd.
      </p>
      {error && <Message>{error}</Message>}
      <div className="flex flex-wrap gap-3">
        <button className={buttonClass} disabled={busy}>
          Opslaan
        </button>
        {test && (
          <button
            type="button"
            className="text-sm underline"
            disabled={busy}
            onClick={() => remove.mutate(test.id)}
          >
            Verwijderen
          </button>
        )}
      </div>
    </form>
  );
}
export function ClientTests({ id, today }: { id: string; today: string }) {
  const [open, setOpen] = useState<Test | "new" | null>(null);
  const { data, isError } = useQuery({
    queryKey: ["hq", "tests", id],
    queryFn: () => listHQTests({ data: { client_id: id } }),
    retry: false,
  });
  const editing = open !== null && open !== "new" ? open : undefined;
  return (
    <section className="border border-border bg-card rounded-md p-5">
      <div className="flex flex-wrap justify-between gap-3 items-center mb-3">
        <h2 className="font-serif text-2xl">Onderzoeken</h2>
        <button className={buttonClass} onClick={() => setOpen("new")}>
          Onderzoek toevoegen
        </button>
      </div>
      <p className="text-xs mb-3">
        Alleen status en datum, nooit uitslagen.
      </p>
      {isError && <Message>De onderzoeken konden niet worden geladen.</Message>}
      {data && !data.length && <p className="text-sm">Nog geen onderzoeken.</p>}
      <ul className="divide-y divide-border">
        {(data ?? []).map((t) => (
          <li
            key={t.id}
            className="py-3 text-sm grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1"
          >
            <span>
              <span className="font-serif text-lg block">{t.kind}</span>
              {t.done ? "Afgerond" : t.step} · sinds {formatDate(t.since)}
              {t.stalled && " · staat langer dan 3 weken stil"}
            </span>
            <button className="underline self-start" onClick={() => setOpen(t)}>
              Bijwerken
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="hq max-h-[90dvh] overflow-y-auto shadow-none">
          <DialogTitle className="font-serif text-2xl">
            {editing ? "Onderzoek bijwerken" : "Onderzoek toevoegen"}
          </DialogTitle>
          <DialogDescription>Vul per stap de datum in.</DialogDescription>
          {open !== null && (
            <TestForm
              key={editing?.id ?? "new"}
              clientId={id}
              today={today}
              {...(editing ? { test: editing } : {})}
              onDone={() => setOpen(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

// ---------- Review op de klantkaart ----------
export function ClientReview({
  id,
  today,
  askedOn,
  received,
}: {
  id: string;
  today: string;
  askedOn: string | null;
  received: boolean;
}) {
  const [asked, setAsked] = useState(askedOn ?? "");
  const [got, setGot] = useState(received);
  const [message, setMessage] = useState("");
  const refresh = useRefresh();
  const run = useServerFn(saveHQReviewState);
  const save = useMutation({
    mutationFn: (parsed: ReturnType<typeof reviewSchema.parse>) => run({ data: parsed }),
    onSuccess: async () => {
      setMessage("De review is opgeslagen.");
      await refresh();
    },
    onError: (e) => setMessage(e.message),
  });
  return (
    <section className="border border-border bg-card rounded-md p-5">
      <h2 className="font-serif text-2xl mb-4">Review</h2>
      <form
        className="flex flex-wrap items-end gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = reviewSchema.safeParse({
            client_id: id,
            review_asked_on: asked,
            review_received: got,
          });
          if (!parsed.success) {
            setMessage(parsed.error.issues[0]?.message ?? "Controleer de datum.");
            return;
          }
          save.mutate(parsed.data);
        }}
      >
        <Field label="Review gevraagd op">
          <input
            type="date"
            className={inputClass}
            max={today}
            value={asked}
            onChange={(e) => setAsked(e.target.value)}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm py-2.5">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={got}
            onChange={(e) => setGot(e.target.checked)}
          />
          Review ontvangen
        </label>
        <button className={buttonClass} disabled={save.isPending}>
          Opslaan
        </button>
      </form>
      {message && (
        <div className="mt-3">
          <Message>{message}</Message>
        </div>
      )}
    </section>
  );
}

// ---------- Grote knoppen op Vandaag ----------
export function QuickAdd({ today }: { today: string }) {
  const [lead, setLead] = useState(false);
  return (
    <section aria-label="Snel toevoegen" className="grid grid-cols-2 gap-3 lg:hidden">
      <AddTask big label="Nieuwe taak" defaults={{ planned_date: today }} />
      <button type="button" className={bigButtonClass} onClick={() => setLead(true)}>
        <UserPlus size={22} />
        Nieuwe lead
      </button>
      <Dialog open={lead} onOpenChange={setLead}>
        <DialogContent className="hq max-h-[90dvh] overflow-y-auto shadow-none">
          <DialogTitle className="font-serif text-2xl">Lead toevoegen</DialogTitle>
          <DialogDescription>
            Alleen zakelijke gegevens. Gezondheidsgegevens blijven in MijnDiAd.
          </DialogDescription>
          <LeadForm onSaved={() => setLead(false)} />
        </DialogContent>
      </Dialog>
    </section>
  );
}

// ---------- Ochtendmail bij Instellingen ----------
export function MailSettings() {
  const { data } = useQuery({
    queryKey: ["hq", "settings"],
    queryFn: () => getHQSettings(),
    retry: false,
  });
  return (
    <section className="rounded-md border border-border bg-card p-5">
      <h2 className="font-serif text-2xl mb-2">Ochtendmail</h2>
      <p className="text-sm mb-4">
        Een mail met je taken, afspraken en aandachtspunten van die dag, met
        alleen voornamen. Hij gaat naar het adres waarmee je bij Lovable
        inlogt.
      </p>
      {data ? <MailForm settings={data} /> : <p className="text-sm">Laden…</p>}
    </section>
  );
}
function MailForm({ settings }: { settings: Awaited<ReturnType<typeof getHQSettings>> }) {
  const [enabled, setEnabled] = useState(settings.mail_enabled);
  const [days, setDays] = useState<number[]>(settings.mail_days);
  const [hour, setHour] = useState(String(settings.mail_hour));
  const [message, setMessage] = useState("");
  const refresh = useRefresh();
  const runSave = useServerFn(saveHQMailSettings);
  const runTest = useServerFn(sendHQTestMail);
  const save = useMutation({
    mutationFn: (parsed: ReturnType<typeof mailSchema.parse>) => runSave({ data: parsed }),
    onSuccess: async (_, parsed) => {
      setMessage(
        parsed.mail_enabled
          ? `Opgeslagen. De mail komt tussen ${String(parsed.mail_hour).padStart(2, "0")}:00 en ${String(parsed.mail_hour).padStart(2, "0")}:59.`
          : "Opgeslagen. De ochtendmail staat uit.",
      );
      await refresh();
    },
    onError: (e) => setMessage(e.message),
  });
  const test = useMutation({
    mutationFn: () => runTest(),
    onSuccess: (r) =>
      setMessage(
        r.sent
          ? "De proefmail is verstuurd. Kijk in je inbox."
          : "De proefmail kon niet worden verstuurd.",
      ),
    onError: (e) => setMessage(e.message),
  });
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = mailSchema.safeParse({
          mail_enabled: enabled,
          mail_days: days,
          mail_hour: Number(hour),
        });
        if (!parsed.success) {
          setMessage("Controleer de dagen en het uur.");
          return;
        }
        save.mutate(parsed.data);
      }}
    >
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        Ochtendmail aan
      </label>
      <fieldset className="text-sm">
        <legend className="mb-2">Dagen</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {weekdayNames.map((name, i) => (
            <label key={name} className="flex items-center gap-1.5">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={days.includes(i + 1)}
                onChange={(e) =>
                  setDays(
                    e.target.checked
                      ? [...days, i + 1]
                      : days.filter((d) => d !== i + 1),
                  )
                }
              />
              {name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="w-40">
        <HQSelect
          label="Vanaf welk uur"
          value={hour}
          onChange={setHour}
          options={Array.from({ length: 24 }, (_, h) => String(h))}
          labels={Object.fromEntries(
            Array.from({ length: 24 }, (_, h) => [String(h), `${String(h).padStart(2, "0")}:00`]),
          )}
        />
      </div>
      <p className="text-xs">
        De mail wordt binnen het gekozen uur verstuurd, op de gepubliceerde
        site. Een taak waarin je zelf een achternaam hebt getypt, komt zo in
        de mail te staan.
      </p>
      {message && <Message>{message}</Message>}
      <div className="flex flex-wrap gap-3">
        <button className={buttonClass} disabled={save.isPending}>
          Opslaan
        </button>
        <button
          type="button"
          className="text-sm underline"
          disabled={test.isPending}
          onClick={() => test.mutate()}
        >
          {test.isPending ? "Bezig…" : "Stuur nu een proefmail"}
        </button>
      </div>
    </form>
  );
}

// ---------- Financiën: uitbetalen en btw ----------
type Finance = Awaited<ReturnType<typeof getHQFinance>>;
const monthName = (month: string) =>
  new Intl.DateTimeFormat("nl-NL", { timeZone: "UTC", month: "long", year: "numeric" }).format(
    new Date(Date.parse(`${month}-01`)),
  );
export function Payout({ data }: { data: Finance }) {
  const past = data.months.filter((m) => m.month <= data.today.slice(0, 7)).reverse();
  const [month, setMonth] = useState(past[0]?.month ?? "");
  const [percent, setPercent] = useState(String(data.taxPercent).replace(".", ","));
  const [message, setMessage] = useState("");
  const refresh = useRefresh();
  const run = useServerFn(saveHQTaxPercent);
  const save = useMutation({
    mutationFn: (value: number) => run({ data: { tax_percent: value } }),
    onSuccess: async () => {
      setMessage("Het percentage is opgeslagen.");
      await refresh();
    },
    onError: (e) => setMessage(e.message),
  });
  const row = past.find((m) => m.month === month);
  const deposits = data.pots.reduce((sum, p) => sum + Number(p.monthly), 0);
  const result = payout({
    received_incl: row?.received_incl ?? 0,
    received_excl: row?.received_excl ?? 0,
    tax_percent: data.taxPercent,
    costs_month: data.costTotals.month,
    deposits,
  });
  return (
    <>
      <section className="rounded-md border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap justify-between gap-4 items-end">
          <h2 className="font-serif text-2xl">Wat kan ik mezelf uitbetalen</h2>
          <div className="w-52">
            <HQSelect
              label="Maand"
              value={month}
              onChange={setMonth}
              options={past.map((m) => m.month)}
              labels={Object.fromEntries(past.map((m) => [m.month, monthName(m.month)]))}
            />
          </div>
        </div>
        <dl className="text-sm divide-y divide-border">
          {result.steps.map((s) => (
            <div key={s.label} className="flex justify-between gap-4 py-2.5">
              <dt>{s.label}</dt>
              <dd>{euro(s.amount)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 py-3">
            <dt className="font-serif text-lg">Schatting: uit te betalen</dt>
            <dd className="font-serif text-2xl">{euro(result.result)}</dd>
          </div>
        </dl>
        <p className="text-xs">
          Dit is een schatting op basis van wat via Plug&Pay is ontvangen, niet
          je belastingaangifte. De reservering voor inkomstenbelasting is je
          eigen percentage over het bedrag zonder btw. Vul bij de potjes Btw,
          Inkomstenbelasting en Kosten geen storting per maand in: die gaan
          er hierboven al af.
        </p>
      </section>
      <section className="rounded-md border border-border bg-card p-5">
        <h2 className="font-serif text-2xl mb-4">Reservering inkomstenbelasting</h2>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const value = parseAmount(percent);
            const parsed = taxSchema.safeParse({ tax_percent: value ?? Number.NaN });
            if (!parsed.success) {
              setMessage(parsed.error.issues[0]?.message ?? "Vul een percentage in.");
              return;
            }
            save.mutate(parsed.data.tax_percent);
          }}
        >
          <label className="block space-y-1.5 text-sm">
            <span>Percentage (%)</span>
            <input
              className={`${inputClass} w-28`}
              inputMode="decimal"
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
            />
          </label>
          <button className={buttonClass} disabled={save.isPending}>
            Opslaan
          </button>
        </form>
        {message && (
          <div className="mt-3">
            <Message>{message}</Message>
          </div>
        )}
        <p className="text-xs mt-3">
          Stortingen in potjes stel je in bij Potjes en vaste kosten, per
          potje.
        </p>
      </section>
    </>
  );
}
export function VatQuarters({ data }: { data: Finance }) {
  const [message, setMessage] = useState("");
  const refresh = useRefresh();
  const runFiled = useServerFn(setHQVatFiled);
  const runRows = useServerFn(getHQVatRows);
  const filed = useMutation({
    mutationFn: (input: { quarter: string; filed_on: string | null }) =>
      runFiled({ data: input }),
    onSuccess: async () => {
      setMessage("Opgeslagen.");
      await refresh();
    },
    onError: (e) => setMessage(e.message),
  });
  const exportCsv = useMutation({
    mutationFn: (quarter: string) => runRows({ data: { quarter } }),
    onSuccess: (rows, quarter) => {
      const url = URL.createObjectURL(
        new Blob([vatCsv(rows)], { type: "text/csv;charset=utf-8" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `btw-${quarter}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setMessage(`CSV van ${quarter} gedownload met ${rows.length} ${rows.length === 1 ? "betaling" : "betalingen"}.`);
    },
    onError: (e) => setMessage(e.message),
  });
  return (
    <section className="rounded-md border border-border bg-card p-5">
      <h2 className="font-serif text-2xl mb-2">Btw per kwartaal</h2>
      <p className="text-sm mb-4">
        Omzet en btw van wat via Plug&Pay is betaald. De aangifte moet
        uiterlijk op de laatste dag van de maand na het kwartaal binnen zijn.
      </p>
      {message && (
        <div className="mb-4">
          <Message>{message}</Message>
        </div>
      )}
      <ul className="divide-y divide-border">
        {data.vat.map((q) => {
          const done = data.filed.find((f) => f.quarter === q.quarter);
          const ended = q.to < data.today;
          return (
            <li key={q.quarter} className="py-4 space-y-2 text-sm">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                <h3 className="font-serif text-lg">{q.label}</h3>
                <span>
                  {done
                    ? `Aangifte gedaan op ${formatDate(done.filed_on)}`
                    : ended
                      ? `Aangifte uiterlijk ${formatDate(q.deadline)}${data.today > q.deadline ? " · te laat" : ""}`
                      : `Loopt nog · aangifte uiterlijk ${formatDate(q.deadline)}`}
                </span>
              </div>
              <dl className="grid grid-cols-3 gap-3">
                <div>
                  <dt className="hq-label">Omzet excl. btw</dt>
                  <dd className="mt-1">{euro(q.excl)}</dd>
                </div>
                <div>
                  <dt className="hq-label">Btw</dt>
                  <dd className="mt-1">{euro(q.vat)}</dd>
                </div>
                <div>
                  <dt className="hq-label">Incl. btw</dt>
                  <dd className="mt-1">{euro(q.incl)}</dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-4">
                <button
                  className="underline"
                  disabled={exportCsv.isPending}
                  aria-label={`CSV-export ${q.label}`}
                  onClick={() => exportCsv.mutate(q.quarter)}
                >
                  CSV-export ({q.orders})
                </button>
                {ended && (
                  <button
                    className="underline"
                    disabled={filed.isPending}
                    aria-label={`${done ? "Aangifte terugzetten" : "Aangifte gedaan"} ${q.label}`}
                    onClick={() =>
                      filed.mutate({
                        quarter: q.quarter,
                        filed_on: done ? null : data.today,
                      })
                    }
                  >
                    {done ? "Aangifte terugzetten" : "Aangifte gedaan"}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
