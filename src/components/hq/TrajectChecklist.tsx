import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { completeHQTrajectUpTo, setHQTrajectStep } from "@/lib/hq-traject.functions";
import {
  isLate,
  needsPlanning,
  ONGOING,
  stepsByPhase,
  trajectProgress,
  type TrajectStep,
} from "@/lib/hq-traject";
import { formatDate } from "@/lib/hq";
import { Message } from "./Controls";

const chip = "rounded-md border border-border px-2 py-0.5 text-xs whitespace-nowrap";

/** The fixed checklist of one trajectory: steps per phase, progress and the next step. */
export function TrajectChecklist({ steps, today, name }: { steps: TrajectStep[]; today: string; name: string }) {
  const cache = useQueryClient();
  const [error, setError] = useState("");
  const refresh = () => cache.invalidateQueries({ queryKey: ["hq"] });
  const runSet = useServerFn(setHQTrajectStep);
  const runUpTo = useServerFn(completeHQTrajectUpTo);
  const options = {
    onSuccess: async () => {
      setError("");
      await refresh();
    },
    onError: (e: Error) => setError(e.message),
  };
  const set = useMutation({
    mutationFn: (data: { id: string; done?: boolean; due_date?: string }) => runSet({ data }),
    ...options,
  });
  const upTo = useMutation({ mutationFn: (id: string) => runUpTo({ data: { id } }), ...options });
  const busy = set.isPending || upTo.isPending;
  const progress = trajectProgress(steps);
  const next = progress.next;
  return (
    <section
      aria-label={`Checklist ${name}`}
      data-testid="traject-checklist"
      className="mt-6 border-t border-border pt-5 space-y-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h4 className="font-serif text-lg">Checklist {name}</h4>
        <p className="text-sm" data-testid="traject-progress">
          {progress.done} van {progress.total} stappen
        </p>
      </div>
      <progress
        aria-label={`Voortgang checklist ${name}`}
        value={progress.done}
        max={Math.max(1, progress.total)}
        className="w-full h-2 accent-primary"
      />
      <div className="rounded-md border border-primary p-4" data-testid="traject-next">
        <p className="hq-label mb-1">Volgende stap</p>
        {next ? (
          <p className="text-sm">
            {next.title}
            <span className="text-muted-foreground">
              {" · "}
              {next.kind}
              {" · "}
              {next.due_date
                ? formatDate(next.due_date)
                : needsPlanning(next)
                  ? "nog inplannen"
                  : "geen datum"}
            </span>
          </p>
        ) : (
          <p className="text-sm">Alle stappen zijn afgerond.</p>
        )}
      </div>
      {error && <Message>{error}</Message>}
      {stepsByPhase(steps).map((group) => (
        <div key={group.phase}>
          <p className="hq-label mb-2">{group.phase}</p>
          <ol className="divide-y divide-border">
            {group.steps.map((s) => {
              const late = isLate(s, today);
              const earlierOpen = !s.done && !!next && next.position < s.position;
              return (
                <li key={s.id} className="py-3 grid gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto] text-sm">
                  <label className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      className="mt-1 size-4 shrink-0 accent-primary"
                      checked={s.done}
                      disabled={busy}
                      onChange={(e) => set.mutate({ id: s.id, done: e.target.checked })}
                    />
                    <span className="min-w-0">
                      <span className={`break-words ${s.done ? "line-through text-muted-foreground" : ""}`}>
                        {s.position}. {s.title}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className={chip}>{s.kind}</span>
                        {s.estimate && <span className={chip}>{s.estimate}</span>}
                        {s.optional && <span className={chip}>Optioneel</span>}
                        {s.id === next?.id && <span className={`${chip} border-primary`}>Volgende stap</span>}
                        {late && <span className={`${chip} border-primary`}>Te laat</span>}
                        {needsPlanning(s) && !s.optional && <span className="text-xs">Nog inplannen</span>}
                        {s.done && s.done_at && (
                          <span className="text-xs text-muted-foreground">Gedaan op {formatDate(s.done_at)}</span>
                        )}
                      </span>
                    </span>
                  </label>
                  <div className="flex flex-wrap items-center gap-3 pl-7 sm:pl-0 sm:justify-end">
                    {!s.done && (
                      <input
                        type="date"
                        aria-label={`Datum voor ${s.title}`}
                        className="w-40 max-w-full rounded-md border border-border bg-card px-3 py-1.5 text-sm focus:outline-2 focus:outline-primary"
                        value={s.due_date ?? ""}
                        disabled={busy}
                        onChange={(e) => set.mutate({ id: s.id, due_date: e.target.value })}
                      />
                    )}
                    {earlierOpen && (
                      <button
                        type="button"
                        className="text-xs underline"
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm(`Stap 1 tot en met ${s.position} in één keer afvinken?`)) upTo.mutate(s.id);
                        }}
                      >
                        Alles t/m hier afvinken
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">{ONGOING}</p>
      <p className="text-xs text-muted-foreground">
        Alleen of een stap gedaan is. HQ verstuurt zelf geen mails; die lopen via MailBlue. Behandelplannen en
        gezondheidsgegevens blijven in MijnDiAd.
      </p>
    </section>
  );
}
