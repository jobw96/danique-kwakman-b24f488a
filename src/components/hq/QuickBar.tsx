import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { PenLine } from "lucide-react";
import { saveHQTask } from "@/lib/hq.functions";
import { dutchToday, taskSchema } from "@/lib/hq";
import { LeadForm } from "./Leads";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

/** One line at the top of every page: Enter saves a task for today, or hand the text to a new lead. */
export function QuickBar() {
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [lead, setLead] = useState<string | null>(null);
  const cache = useQueryClient();
  const run = useServerFn(saveHQTask);
  const save = useMutation({
    mutationFn: (task: ReturnType<typeof taskSchema.parse>) => run({ data: { task } }),
    onSuccess: async (_, task) => {
      setNote(`Taak “${task.title}” staat bij vandaag.`);
      setText("");
      await cache.invalidateQueries({ queryKey: ["hq"] });
    },
    onError: (e) => setNote(e.message),
  });
  const addTask = () => {
    const parsed = taskSchema.safeParse({
      title: text,
      client_id: null,
      planned_date: dutchToday(),
      deadline: "",
      estimate: null,
      status: "To do",
    });
    if (!parsed.success) {
      setNote("Typ eerst wat je wilt toevoegen.");
      return;
    }
    save.mutate(parsed.data);
  };
  const button =
    "rounded-md border border-border bg-card px-3 py-2 text-sm disabled:opacity-50";
  return (
    <div className="mb-8">
      <form
        className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card px-3 py-2"
        onSubmit={(e) => {
          e.preventDefault();
          addTask();
        }}
      >
        <PenLine size={16} className="shrink-0" aria-hidden />
        <input
          aria-label="Nieuwe taak of lead"
          placeholder="Nieuwe taak of lead"
          className="min-w-0 flex-1 basis-40 bg-transparent py-1.5 text-sm outline-hidden"
          value={text}
          maxLength={200}
          onChange={(e) => {
            setText(e.target.value);
            setNote("");
          }}
        />
        <button className={button} disabled={save.isPending}>
          Taak
        </button>
        <button
          type="button"
          className={button}
          onClick={() => {
            setNote("");
            setLead(text.trim());
          }}
        >
          Lead
        </button>
      </form>
      {note && (
        <p role="status" className="mt-2 text-xs">
          {note}
        </p>
      )}
      <Dialog open={lead !== null} onOpenChange={(o) => !o && setLead(null)}>
        <DialogContent className="hq max-h-[90dvh] overflow-y-auto shadow-none">
          <DialogTitle className="font-serif text-2xl">Lead toevoegen</DialogTitle>
          <DialogDescription>
            Alleen zakelijke gegevens. Gezondheidsgegevens blijven in MijnDiAd.
          </DialogDescription>
          {lead !== null && (
            <LeadForm
              initialName={lead}
              onSaved={() => {
                setLead(null);
                setText("");
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
