import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Check, Plus } from "lucide-react";
import {
  deleteHQTask,
  listHQClientOptions,
  moveHQTask,
  saveHQTask,
  setHQTaskStatus,
} from "@/lib/hq.functions";
import {
  dutchToday,
  estimates,
  formatDate,
  isDate,
  sortTasks,
  taskSchema,
  taskStatuses,
  type HQTask,
} from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { Field, HQSelect, inputClass, buttonClass, bigButtonClass, Message } from "./Controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Defaults = { client_id?: string | null; planned_date?: string | null };
const NONE = "Geen klant";
const NO_ESTIMATE = "Geen schatting";

function TaskForm({
  task,
  defaults,
  lockClient,
  onDone,
}: {
  task?: HQTask;
  defaults?: Defaults;
  lockClient?: boolean;
  onDone: () => void;
}) {
  const [values, setValues] = useState({
    title: task?.title ?? "",
    client_id: task?.client_id ?? defaults?.client_id ?? NONE,
    planned_date: task ? task.planned_date ?? "" : defaults?.planned_date === null ? "" : defaults?.planned_date ?? dutchToday(),
    deadline: task?.deadline ?? "",
    estimate: task?.estimate ?? NO_ESTIMATE,
    status: task?.status ?? "To do",
  });
  const [error, setError] = useState("");
  const cache = useQueryClient();
  const loadClients = useServerFn(listHQClientOptions);
  const clients = useQuery({
    queryKey: ["hq", "client-options"],
    queryFn: () => loadClients(),
    staleTime: 60000,
    enabled: !lockClient,
  });
  const done = async () => {
    await cache.invalidateQueries({ queryKey: ["hq"] });
    onDone();
  };
  const save = useMutation({
    mutationFn: useServerFn(saveHQTask),
    onSuccess: done,
    onError: (e) => setError(e.message),
  });
  const remove = useMutation({
    mutationFn: useServerFn(deleteHQTask),
    onSuccess: done,
    onError: (e) => setError(e.message),
  });
  const names: Record<string, string> = { [NONE]: NONE };
  for (const c of clients.data ?? []) names[c.id] = c.name;
  if (task?.client_id && task.hq_clients)
    names[task.client_id] = task.hq_clients.name;
  const busy = save.isPending || remove.isPending;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = taskSchema.safeParse({
          ...values,
          client_id: values.client_id === NONE ? null : values.client_id,
          estimate: values.estimate === NO_ESTIMATE ? null : values.estimate,
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de velden");
          return;
        }
        setError("");
        save.mutate({
          data: { ...(task ? { id: task.id } : {}), task: parsed.data },
        });
      }}
    >
      <Field label="Taak">
        <input
          className={inputClass}
          value={values.title}
          maxLength={200}
          required
          onChange={(e) => setValues({ ...values, title: e.target.value })}
        />
      </Field>
      {!lockClient && (
        <HQSelect
          label="Klant (optioneel)"
          value={values.client_id}
          options={Object.keys(names)}
          labels={names}
          onChange={(client_id) => setValues({ ...values, client_id })}
        />
      )}
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label={task?.from_checklist ? "Geplande datum" : "Geplande datum (optioneel)"}>
          <input
            type="date"
            required={task?.from_checklist ?? false}
            className={inputClass}
            value={values.planned_date}
            onChange={(e) =>
              setValues({ ...values, planned_date: e.target.value })
            }
          />
        </Field>
        <Field label="Deadline (optioneel)">
          <input
            type="date"
            className={inputClass}
            value={values.deadline}
            onChange={(e) => setValues({ ...values, deadline: e.target.value })}
          />
        </Field>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <HQSelect
          label="Geschatte tijd"
          value={values.estimate}
          options={[NO_ESTIMATE, ...estimates]}
          onChange={(estimate) => setValues({ ...values, estimate })}
        />
        <HQSelect
          label="Status"
          value={values.status}
          options={taskStatuses}
          onChange={(status) => setValues({ ...values, status })}
        />
      </div>
      <p className="text-xs">
        Alleen zakelijke taken. Gezondheidsgegevens blijven in MijnDiAd.
      </p>
      {error && <Message>{error}</Message>}
      <div className="flex flex-wrap gap-3 justify-between">
        <button className={buttonClass} disabled={busy}>
          {save.isPending ? "Opslaan…" : "Taak opslaan"}
        </button>
        {task && (
          <button
            type="button"
            className="text-sm underline"
            disabled={busy}
            onClick={() => remove.mutate({ data: { id: task.id } })}
          >
            Taak verwijderen
          </button>
        )}
      </div>
    </form>
  );
}

function TaskDialog({
  open,
  task,
  defaults,
  lockClient,
  onClose,
}: {
  open: boolean;
  task?: HQTask;
  defaults?: Defaults;
  lockClient?: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="hq max-h-[90dvh] overflow-y-auto shadow-none">
        <DialogTitle className="font-serif text-2xl">
          {task ? "Taak bewerken" : "Taak toevoegen"}
        </DialogTitle>
        <DialogDescription>
          Je kunt de taak zonder datum bewaren en later inplannen. De deadline en de geschatte tijd zijn optioneel.
        </DialogDescription>
        {open && (
          <TaskForm
            {...(task ? { task } : {})}
            {...(defaults ? { defaults } : {})}
            {...(lockClient ? { lockClient } : {})}
            onDone={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export function AddTask({
  defaults,
  lockClient,
  label = "Taak toevoegen",
  compact,
  big,
}: {
  defaults?: Defaults;
  lockClient?: boolean;
  label?: string;
  compact?: boolean;
  big?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={
          big
            ? bigButtonClass
            : compact
              ? "inline-flex items-center gap-1 text-sm underline"
              : buttonClass
        }
        onClick={() => setOpen(true)}
      >
        <Plus size={big ? 22 : compact ? 14 : 16} />
        {label}
      </button>
      <TaskDialog
        open={open}
        {...(defaults ? { defaults } : {})}
        {...(lockClient ? { lockClient } : {})}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

export function TaskList({
  tasks,
  today,
  empty = "Geen taken.",
  showDate = true,
  showClient = true,
}: {
  tasks: HQTask[];
  today: string;
  empty?: string;
  showDate?: boolean;
  showClient?: boolean;
}) {
  const [editing, setEditing] = useState<HQTask | undefined>();
  const [error, setError] = useState("");
  const cache = useQueryClient();
  const status = useMutation({
    mutationFn: useServerFn(setHQTaskStatus),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["hq"] }),
    onError: (e) => setError(e.message),
  });
  const move = useMutation({
    mutationFn: useServerFn(moveHQTask),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["hq"] }),
    onError: (e) => setError(e.message),
  });
  if (!tasks.length) return <p className="text-sm">{empty}</p>;
  return (
    <>
      <ul className="divide-y divide-border">
        {sortTasks(tasks).map((t) => {
          const done = t.status === "Klaar";
          const late = !done && !!t.deadline && t.deadline < today;
          return (
            <li
              key={t.id}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] sm:grid-cols-[auto_minmax(0,1fr)_140px_128px] gap-x-3 gap-y-2 py-3 items-start"
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={done}
                aria-label={`${t.title} afvinken`}
                disabled={status.isPending}
                className="mt-0.5 h-5 w-5 shrink-0 rounded-md border border-foreground flex items-center justify-center"
                onClick={() =>
                  status.mutate({
                    data: { id: t.id, status: done ? "To do" : "Klaar" },
                  })
                }
              >
                {done && <Check size={14} />}
              </button>
              <div className="col-start-2 row-start-1 min-w-0">
                <button
                  type="button"
                  className={`text-left text-sm break-words ${done ? "line-through text-muted-foreground" : ""}`}
                  onClick={() => setEditing(t)}
                >
                  {t.title}
                </button>
                <p className="text-xs mt-1 flex flex-wrap gap-x-3 gap-y-1">
                  {showClient && t.client_id && t.hq_clients && (
                    <Link
                      to={`/admin/klanten/${t.client_id}`}
                      className="underline"
                    >
                      {t.hq_clients.name}
                    </Link>
                  )}
                  {t.deadline && (
                    <span>
                      Deadline {formatDate(t.deadline)}
                      {late && " · over deadline"}
                    </span>
                  )}
                  {t.estimate && <span>{t.estimate}</span>}
                  {t.optional && <span>Optioneel</span>}
                </p>
              </div>
              <label className="col-start-2 row-start-2 col-span-2 flex flex-col items-start gap-1 sm:col-start-3 sm:row-start-1 sm:col-span-1">
                <span
                  className={
                    showDate
                      ? "inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
                      : "sr-only"
                  }
                >
                  <CalendarDays size={12} aria-hidden className="shrink-0" />
                  Gepland
                </span>
                <input
                  type="date"
                  aria-label={`Geplande datum van ${t.title}`}
                  title="Verplaats naar een andere dag"
                  className="h-8 w-[140px] rounded-md border border-border bg-card px-2 text-xs focus:outline-2 focus:outline-primary disabled:opacity-50"
                  value={t.planned_date ?? ""}
                  disabled={move.isPending}
                  onChange={(e) => {
                    const planned_date = e.target.value;
                    if (!isDate(planned_date) || planned_date === t.planned_date)
                      return;
                    setError("");
                    move.mutate({ data: { id: t.id, planned_date } });
                  }}
                />
                {!t.planned_date && <span className="text-xs text-muted-foreground">Nog inplannen</span>}
              </label>
              <div className="col-start-3 row-start-1 sm:col-start-4">
                <Select
                  value={t.status}
                  onValueChange={(next) =>
                    status.mutate({
                      data: {
                        id: t.id,
                        status: next as (typeof taskStatuses)[number],
                      },
                    })
                  }
                >
                  <SelectTrigger
                    aria-label={`Status van ${t.title}`}
                    className="h-8 w-[128px] bg-card text-xs"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="shadow-none">
                    {taskStatuses.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </li>
          );
        })}
      </ul>
      {error && <Message>{error}</Message>}
      <TaskDialog
        open={!!editing}
        {...(editing ? { task: editing } : {})}
        onClose={() => setEditing(undefined)}
      />
    </>
  );
}
