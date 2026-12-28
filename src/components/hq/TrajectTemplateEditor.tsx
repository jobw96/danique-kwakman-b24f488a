import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowUp } from "lucide-react";
import {
  deleteHQTrajectTemplateStep,
  listHQTrajectTemplate,
  moveHQTrajectTemplateStep,
  saveHQTrajectTemplateStep,
} from "@/lib/hq-traject.functions";
import {
  NO_ESTIMATE,
  ONGOING,
  stepAnchorLabels,
  stepAnchors,
  stepKinds,
  stepPhases,
  stepsByPhase,
  templateStepSchema,
  trajectNames,
  trajectOffers,
  type TrajectOffer,
  whenLabel,
} from "@/lib/hq-traject";
import { estimates } from "@/lib/hq";
import { buttonClass, Field, HQSelect, inputClass, Message } from "./Controls";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

type Step = Awaited<ReturnType<typeof listHQTrajectTemplate>>[number];

function StepForm({ step, offer, onDone }: { step?: Step; offer: TrajectOffer; onDone: () => void }) {
  const [values, setValues] = useState({
    title: step?.title ?? "",
    phase: step?.phase ?? "Tijdens het traject",
    kind: step?.kind ?? "Ik",
    estimate: step?.estimate ?? NO_ESTIMATE,
    anchor: step?.anchor ?? "Geen",
    offset_days: step?.offset_days ?? 0,
    optional: step?.optional ?? false,
  });
  const [error, setError] = useState("");
  const cache = useQueryClient();
  const done = async () => {
    await cache.invalidateQueries({ queryKey: ["hq", "traject-template"] });
    onDone();
  };
  const save = useMutation({
    mutationFn: useServerFn(saveHQTrajectTemplateStep),
    onSuccess: done,
    onError: (e) => setError(e.message),
  });
  const remove = useMutation({
    mutationFn: useServerFn(deleteHQTrajectTemplateStep),
    onSuccess: done,
    onError: (e) => setError(e.message),
  });
  const busy = save.isPending || remove.isPending;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = templateStepSchema.safeParse({
          ...values,
          offer,
          estimate: values.estimate === NO_ESTIMATE ? null : values.estimate,
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de velden");
          return;
        }
        setError("");
        save.mutate({ data: { ...(step ? { id: step.id } : {}), step: parsed.data } });
      }}
    >
      <Field label="Stap">
        <input
          className={inputClass}
          value={values.title}
          maxLength={160}
          required
          onChange={(e) => setValues({ ...values, title: e.target.value })}
        />
      </Field>
      <div className="grid sm:grid-cols-2 gap-4">
        <HQSelect label="Fase" value={values.phase} options={stepPhases} onChange={(phase) => setValues({ ...values, phase })} />
        <HQSelect label="Type" value={values.kind} options={stepKinds} onChange={(kind) => setValues({ ...values, kind })} />
        <HQSelect
          label="Geschatte tijd"
          value={values.estimate}
          options={[NO_ESTIMATE, ...estimates]}
          onChange={(estimate) => setValues({ ...values, estimate })}
        />
        <HQSelect
          label="Wanneer"
          value={values.anchor}
          options={stepAnchors}
          labels={stepAnchorLabels}
          onChange={(anchor) => setValues({ ...values, anchor })}
        />
      </div>
      {values.anchor !== "Geen" && (
        <Field label="Dagen ervoor (−) of erna (+)">
          <input
            type="number"
            min={-365}
            max={365}
            required
            className={inputClass}
            value={values.offset_days}
            onChange={(e) => setValues({ ...values, offset_days: Number(e.target.value) })}
          />
        </Field>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={values.optional}
          onChange={(e) => setValues({ ...values, optional: e.target.checked })}
        />
        Optioneel, alleen afvinken als het van toepassing is
      </label>
      {error && <Message>{error}</Message>}
      <div className="flex flex-wrap gap-3 justify-between">
        <button className={buttonClass} disabled={busy}>
          {save.isPending ? "Opslaan…" : "Stap opslaan"}
        </button>
        {step && (
          <button
            type="button"
            className="text-sm underline"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`“${step.title}” verwijderen uit de checklist?`)) remove.mutate({ data: { id: step.id } });
            }}
          >
            Stap verwijderen
          </button>
        )}
      </div>
    </form>
  );
}

export function TrajectTemplateEditor() {
  const load = useServerFn(listHQTrajectTemplate);
  const { data, isPending, isError } = useQuery({
    queryKey: ["hq", "traject-template"],
    queryFn: () => load(),
    retry: false,
  });
  const cache = useQueryClient();
  const [open, setOpen] = useState<{ step?: Step } | null>(null);
  const [error, setError] = useState("");
  const runMove = useServerFn(moveHQTrajectTemplateStep);
  const move = useMutation({
    mutationFn: (v: { id: string; direction: "up" | "down" }) => runMove({ data: v }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["hq", "traject-template"] }),
    onError: (e) => setError(e.message),
  });
  const [offer, setOffer] = useState<TrajectOffer>("Hormoontraject");
  const all = (data ?? []).filter((s) => s.offer === offer);
  const order = all.map((s) => s.id);
  let number = 0;
  return (
    <section className="rounded-md border border-border bg-card p-6" data-testid="traject-template">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <h2 className="font-serif text-2xl">Checklists per traject</h2>
        <button className="text-sm underline" onClick={() => setOpen({})}>
          Stap toevoegen
        </button>
      </div>
      <p className="text-sm mb-5">
        De checklist wordt aangemaakt zodra een klant instapt in dat traject, één keer per traject. Wijzigingen
        gelden voor nieuwe checklists; bestaande checklists blijven zoals ze zijn.
      </p>
      <nav aria-label="Traject van de checklist" className="flex flex-wrap gap-2 mb-5">
        {trajectOffers.map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={o === offer}
            className={`rounded-md border px-3 py-2 text-sm ${o === offer ? "border-primary" : "border-border"}`}
            onClick={() => setOffer(o)}
          >
            {trajectNames[o]}
          </button>
        ))}
      </nav>
      {isPending && <p className="text-sm">Laden…</p>}
      {isError && <Message>De checklist kon niet worden geladen.</Message>}
      {error && <Message>{error}</Message>}
      {stepsByPhase(all).map((group) => (
        <div key={group.phase} className="mb-6">
          <p className="hq-label mb-2">{group.phase}</p>
          <ol className="divide-y divide-border">
            {group.steps.map((s) => {
              number += 1;
              const index = order.indexOf(s.id);
              return (
                <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="break-words">
                      {number}. {s.title}
                    </p>
                    <p className="text-xs mt-0.5">
                      {[s.kind, s.estimate, whenLabel(s.anchor, s.offset_days), s.optional && "optioneel"].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex items-start gap-1">
                    <button
                      className="rounded-md border border-border p-1.5 disabled:opacity-40"
                      aria-label={`${s.title} omhoog`}
                      disabled={move.isPending || index <= 0}
                      onClick={() => move.mutate({ id: s.id, direction: "up" })}
                    >
                      <ArrowUp size={14} aria-hidden />
                    </button>
                    <button
                      className="rounded-md border border-border p-1.5 disabled:opacity-40"
                      aria-label={`${s.title} omlaag`}
                      disabled={move.isPending || index === order.length - 1}
                      onClick={() => move.mutate({ id: s.id, direction: "down" })}
                    >
                      <ArrowDown size={14} aria-hidden />
                    </button>
                    <button
                      className="text-sm underline px-2 py-1"
                      aria-label={`${s.title} bewerken`}
                      onClick={() => setOpen({ step: s })}
                    >
                      Bewerk
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">{ONGOING}</p>
      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent className="hq max-h-[90dvh] overflow-y-auto shadow-none">
          <DialogTitle className="font-serif text-2xl">{open?.step ? "Stap bewerken" : "Stap toevoegen"}</DialogTitle>
          <DialogDescription>Alleen zakelijke stappen. Gezondheidsgegevens blijven in MijnDiAd.</DialogDescription>
          {open && <StepForm {...(open.step ? { step: open.step } : {})} offer={offer} onDone={() => setOpen(null)} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}
