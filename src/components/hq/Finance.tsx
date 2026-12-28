import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  deleteHQCost,
  deleteHQPot,
  getHQClientFinance,
  getHQFinance,
  saveHQCost,
  saveHQPot,
  saveHQProduct,
} from "@/lib/hq-finance.functions";
import {
  costPeriods,
  costSchema,
  euro,
  NO_OFFER,
  parseAmount,
  potSchema,
  productSchema,
} from "@/lib/hq-finance";
import { formatDate, offers } from "@/lib/hq";
import { Field, HQSelect, inputClass, buttonClass, Message } from "./Controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

type Finance = Awaited<ReturnType<typeof getHQFinance>>;
type Product = Finance["products"][number];
type Pot = Finance["pots"][number];
type Cost = Finance["costs"][number];
const amountText = (value: number) => value.toFixed(2).replace(".", ",");
const useRefresh = () => {
  const cache = useQueryClient();
  return () => cache.invalidateQueries({ queryKey: ["hq"] });
};

export function ProductRow({ product }: { product: Product }) {
  const [values, setValues] = useState({
    offer: product.offer ?? NO_OFFER,
    terms: String(product.terms),
    sessions: String(product.sessions),
  });
  const [message, setMessage] = useState("");
  const refresh = useRefresh();
  const run = useServerFn(saveHQProduct);
  const save = useMutation({
    mutationFn: (data: unknown) => run({ data: productSchema.parse(data) }),
    onSuccess: async (result) => {
      setMessage(
        result.purchases
          ? `Opgeslagen. ${result.purchases} ${result.purchases === 1 ? "aankoop" : "aankopen"} gekoppeld, waarvan ${result.clients} met een nieuwe klant.`
          : "Opgeslagen.",
      );
      await refresh();
    },
    onError: (e) => setMessage(e.message),
  });
  const isPurchase = values.offer !== NO_OFFER;
  return (
    <form
      className="py-5 space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = productSchema.safeParse({
          product_id: product.product_id,
          offer: isPurchase ? values.offer : null,
          terms: Number(values.terms),
          sessions: isPurchase ? Number(values.sessions) : 1,
        });
        if (!parsed.success) {
          setMessage(parsed.error.issues[0]?.message ?? "Controleer de velden.");
          return;
        }
        setMessage("");
        save.mutate(parsed.data);
      }}
    >
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
        <h3 className="font-serif text-lg break-words">{product.title}</h3>
        <span className="text-xs">
          {product.confirmed ? "Ingesteld" : "Nog niet ingesteld"}
        </span>
      </div>
      <div className="grid sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 items-end">
        <HQSelect
          label="Wat is het?"
          value={values.offer}
          onChange={(offer) =>
            setValues((v) => ({
              ...v,
              offer,
              sessions: offer === "Losse 1:1 call" ? "1" : v.sessions,
            }))
          }
          options={[NO_OFFER, ...offers]}
        />
        <Field label="Termijnen">
          <input
            className={inputClass}
            inputMode="numeric"
            value={values.terms}
            onChange={(e) => setValues((v) => ({ ...v, terms: e.target.value }))}
          />
        </Field>
        <Field label="Afspraken">
          <input
            className={inputClass}
            inputMode="numeric"
            disabled={!isPurchase || values.offer === "Losse 1:1 call"}
            value={isPurchase ? values.sessions : ""}
            onChange={(e) =>
              setValues((v) => ({ ...v, sessions: e.target.value }))
            }
          />
        </Field>
        <button className={buttonClass} disabled={save.isPending}>
          {save.isPending ? "Bezig…" : "Opslaan"}
        </button>
      </div>
      {message && <Message>{message}</Message>}
    </form>
  );
}

function PotForm({ pot, onDone }: { pot?: Pot; onDone: () => void }) {
  const [values, setValues] = useState({
    name: pot?.name ?? "",
    target: amountText(pot?.target ?? 0),
    balance: amountText(pot?.balance ?? 0),
    monthly: amountText(pot?.monthly ?? 0),
  });
  const [error, setError] = useState("");
  const refresh = useRefresh();
  const done = async () => {
    await refresh();
    onDone();
  };
  const runSave = useServerFn(saveHQPot);
  const runDelete = useServerFn(deleteHQPot);
  const save = useMutation({
    mutationFn: (data: { name: string; target: number; balance: number; monthly: number }) =>
      runSave({ data: pot ? { ...data, id: pot.id } : data }),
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
        const target = parseAmount(values.target);
        const balance = parseAmount(values.balance);
        const monthly = parseAmount(values.monthly);
        if (target === null || balance === null || monthly === null) {
          setError("Vul bedragen in als 1250 of 1.250,50.");
          return;
        }
        const parsed = potSchema.safeParse({ name: values.name, target, balance, monthly });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de velden.");
          return;
        }
        save.mutate(parsed.data);
      }}
    >
      <Field label="Naam">
        <input
          className={inputClass}
          value={values.name}
          onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
        />
      </Field>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Doelbedrag (€)">
          <input
            className={inputClass}
            inputMode="decimal"
            value={values.target}
            onChange={(e) =>
              setValues((v) => ({ ...v, target: e.target.value }))
            }
          />
        </Field>
        <Field label="Stand nu (€)">
          <input
            className={inputClass}
            inputMode="decimal"
            value={values.balance}
            onChange={(e) =>
              setValues((v) => ({ ...v, balance: e.target.value }))
            }
          />
        </Field>
        <Field label="Storting per maand (€)">
          <input
            className={inputClass}
            inputMode="decimal"
            value={values.monthly}
            onChange={(e) =>
              setValues((v) => ({ ...v, monthly: e.target.value }))
            }
          />
        </Field>
      </div>
      {error && <Message>{error}</Message>}
      <div className="flex flex-wrap gap-3">
        <button className={buttonClass} disabled={busy}>
          {busy ? "Bezig…" : "Opslaan"}
        </button>
        {pot && (
          <button
            type="button"
            className="text-sm underline"
            disabled={busy}
            onClick={() => remove.mutate(pot.id)}
          >
            Potje verwijderen
          </button>
        )}
      </div>
    </form>
  );
}
export function Pots({ pots }: { pots: Pot[] }) {
  const [open, setOpen] = useState<Pot | "new" | null>(null);
  return (
    <section className="rounded-md border border-border bg-card p-5">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <h2 className="font-serif text-2xl">Potjes</h2>
        <button className={buttonClass} onClick={() => setOpen("new")}>
          Potje toevoegen
        </button>
      </div>
      <p className="text-sm mb-4">
        Je vult de stand zelf in; HQ boekt niets af of bij.
      </p>
      <ul className="divide-y divide-border">
        {pots.map((pot) => {
          const share = pot.target > 0 ? Math.min(100, Math.max(0, (pot.balance / pot.target) * 100)) : 0;
          return (
            <li key={pot.id} className="py-4 space-y-2">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm">
                <span className="font-serif text-lg">{pot.name}</span>
                <span>
                  {euro(pot.balance)}
                  {pot.target > 0 ? ` van ${euro(pot.target)}` : " · geen doel"}
                </span>
              </div>
              <div
                className="h-2 rounded-md border border-border overflow-hidden"
                role="progressbar"
                aria-label={`Stand van ${pot.name}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(share)}
              >
                <div className="h-full bg-olive" style={{ width: `${share}%` }} />
              </div>
              <button className="text-sm underline" onClick={() => setOpen(pot)}>
                Bewerken
              </button>
            </li>
          );
        })}
      </ul>
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="hq shadow-none">
          <DialogTitle className="font-serif text-2xl">
            {open === "new" ? "Potje toevoegen" : "Potje bewerken"}
          </DialogTitle>
          <DialogDescription>
            Doelbedrag en huidige stand van dit potje.
          </DialogDescription>
          {open !== null && (
            <PotForm
              key={open === "new" ? "new" : open.id}
              {...(open === "new" ? {} : { pot: open })}
              onDone={() => setOpen(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function CostForm({ cost, onDone }: { cost?: Cost; onDone: () => void }) {
  const [values, setValues] = useState({
    name: cost?.name ?? "",
    amount: cost ? amountText(cost.amount) : "",
    period: cost?.period ?? "Maand",
  });
  const [error, setError] = useState("");
  const refresh = useRefresh();
  const done = async () => {
    await refresh();
    onDone();
  };
  const runSave = useServerFn(saveHQCost);
  const runDelete = useServerFn(deleteHQCost);
  const save = useMutation({
    mutationFn: (data: ReturnType<typeof costSchema.parse>) =>
      runSave({ data: cost ? { ...data, id: cost.id } : data }),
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
        const amount = parseAmount(values.amount);
        if (amount === null) {
          setError("Vul het bedrag in als 25 of 25,50.");
          return;
        }
        const parsed = costSchema.safeParse({ ...values, amount });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de velden.");
          return;
        }
        save.mutate(parsed.data);
      }}
    >
      <Field label="Omschrijving">
        <input
          className={inputClass}
          value={values.name}
          onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
        />
      </Field>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Bedrag (€)">
          <input
            className={inputClass}
            inputMode="decimal"
            value={values.amount}
            onChange={(e) =>
              setValues((v) => ({ ...v, amount: e.target.value }))
            }
          />
        </Field>
        <HQSelect
          label="Per"
          value={values.period}
          onChange={(period) => setValues((v) => ({ ...v, period }))}
          options={costPeriods}
        />
      </div>
      {error && <Message>{error}</Message>}
      <div className="flex flex-wrap gap-3">
        <button className={buttonClass} disabled={busy}>
          {busy ? "Bezig…" : "Opslaan"}
        </button>
        {cost && (
          <button
            type="button"
            className="text-sm underline"
            disabled={busy}
            onClick={() => remove.mutate(cost.id)}
          >
            Verwijderen
          </button>
        )}
      </div>
    </form>
  );
}
export function FixedCosts({
  costs,
  totals,
}: {
  costs: Cost[];
  totals: { month: number; year: number };
}) {
  const [open, setOpen] = useState<Cost | "new" | null>(null);
  return (
    <section className="rounded-md border border-border bg-card p-5">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <h2 className="font-serif text-2xl">Vaste kosten</h2>
        <button className={buttonClass} onClick={() => setOpen("new")}>
          Vaste kosten toevoegen
        </button>
      </div>
      <dl className="grid grid-cols-2 gap-4 text-sm mb-4">
        <div>
          <dt>Per maand</dt>
          <dd className="font-serif text-2xl">{euro(totals.month)}</dd>
        </div>
        <div>
          <dt>Per jaar</dt>
          <dd className="font-serif text-2xl">{euro(totals.year)}</dd>
        </div>
      </dl>
      {costs.length ? (
        <ul className="divide-y divide-border">
          {costs.map((cost) => (
            <li
              key={cost.id}
              className="py-3 text-sm grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 items-center"
            >
              <span className="break-words">{cost.name}</span>
              <span>
                {euro(cost.amount)} per {cost.period.toLowerCase()}
              </span>
              <button
                className="underline justify-self-start"
                onClick={() => setOpen(cost)}
              >
                Bewerken
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm">Nog geen vaste kosten ingevuld.</p>
      )}
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="hq shadow-none">
          <DialogTitle className="font-serif text-2xl">
            {open === "new" ? "Vaste kosten toevoegen" : "Vaste kosten bewerken"}
          </DialogTitle>
          <DialogDescription>
            Een bedrag dat elke maand of elk jaar terugkomt.
          </DialogDescription>
          {open !== null && (
            <CostForm
              key={open === "new" ? "new" : open.id}
              {...(open === "new" ? {} : { cost: open })}
              onDone={() => setOpen(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** Plug&Pay payments on the client card. */
export function ClientPayments({ id }: { id: string }) {
  const { data, isPending, isError } = useQuery({
    queryKey: ["hq", "client-finance", id],
    queryFn: () => getHQClientFinance({ data: { id } }),
    retry: false,
  });
  const summary = data?.summary;
  return (
    <section className="border border-border bg-card rounded-md p-5">
      <h2 className="font-serif text-2xl mb-4">Betalingen via Plug&Pay</h2>
      {isPending && <p className="text-sm">Laden…</p>}
      {isError && (
        <p role="alert" className="text-sm">
          De betalingen konden niet worden geladen.
        </p>
      )}
      {data && !data.orders.length && (
        <p className="text-sm">
          Geen bestellingen in Plug&Pay op dit e-mailadres.
        </p>
      )}
      {summary && (
        <dl className="grid grid-cols-2 lg:grid-cols-5 gap-4 text-sm mb-5">
          <div>
            <dt>Totaal</dt>
            <dd>{euro(summary.paid_incl + summary.open_incl)}</dd>
          </div>
          <div>
            <dt>Betaald</dt>
            <dd>{euro(summary.paid_incl)}</dd>
          </div>
          <div>
            <dt>Openstaand</dt>
            <dd>{euro(summary.open_incl)}</dd>
          </div>
          <div>
            <dt>Termijn</dt>
            <dd>
              {summary.terms_total
                ? `${summary.terms_paid} van ${summary.terms_total}`
                : "In één keer"}
            </dd>
          </div>
          <div>
            <dt>Volgende incasso</dt>
            <dd>{summary.next_at ? formatDate(summary.next_at) : "Geen"}</dd>
          </div>
        </dl>
      )}
      {data && data.orders.length > 0 && (
        <ul className="divide-y divide-border">
          {data.orders.map((o) => (
            <li
              key={o.order_id}
              className="py-3 text-sm grid sm:grid-cols-[110px_minmax(0,1fr)_auto_auto] gap-x-4 gap-y-1"
            >
              <span>{formatDate(o.paid_at ?? o.ordered_at)}</span>
              <span className="break-words">{o.title || "Bestelling"}</span>
              <span>{euro(o.amount_incl)}</span>
              <span>{o.status}</span>
            </li>
          ))}
        </ul>
      )}
      {data && data.orders.length > 0 && (
        <p className="text-xs mt-3">Bedragen zijn inclusief btw.</p>
      )}
    </section>
  );
}
