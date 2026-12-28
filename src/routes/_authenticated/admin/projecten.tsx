import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Plus } from "lucide-react";
import {
  addHQStep,
  deleteHQProject,
  deleteHQStep,
  listHQProjects,
  saveHQProject,
  toggleHQStep,
} from "@/lib/hq-projects.functions";
import {
  PHOTO_MAX,
  PHOTO_TYPES,
  projectCategories,
  projectProgress,
  projectSchema,
  projectStatuses,
  stepSchema,
} from "@/lib/hq-projects";
import { formatDate, hqHead, hqLink } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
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

type Project = Awaited<ReturnType<typeof listHQProjects>>["projects"][number];
const projects = () =>
  queryOptions({
    queryKey: ["hq", "projecten"],
    queryFn: () => listHQProjects(),
    retry: false,
  });
const useRefresh = () => {
  const cache = useQueryClient();
  // Dated steps are tasks too, so every HQ list refreshes.
  return () => cache.invalidateQueries({ queryKey: ["hq"] });
};
const plural: Record<string, string> = {
  Lancering: "Lanceringen",
  Actie: "Acties",
  Klus: "Klussen",
};

export const Route = createFileRoute("/_authenticated/admin/projecten")({
  validateSearch: (s: Record<string, unknown>): { categorie?: string } =>
    typeof s["categorie"] === "string" ? { categorie: s["categorie"] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(projects()),
  head: () => hqHead("Projecten"),
  component: Projects,
  errorComponent: () => (
    <p role="alert">
      De projecten konden niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});

function ProjectForm({ project, onDone }: { project?: Project; onDone: () => void }) {
  const [values, setValues] = useState({
    title: project?.title ?? "",
    category: project?.category ?? "Lancering",
    status: project?.status ?? "Nog niet gestart",
    description: project?.description ?? "",
    key_date: project?.key_date ?? "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const refresh = useRefresh();
  const done = async () => {
    await refresh();
    onDone();
  };
  const runSave = useServerFn(saveHQProject);
  const runDelete = useServerFn(deleteHQProject);
  const save = useMutation({
    mutationFn: async (parsed: ReturnType<typeof projectSchema.parse>) => {
      const id = project?.id ?? crypto.randomUUID();
      let photo_path: string | undefined;
      if (file) {
        const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        photo_path = `${id}/${crypto.randomUUID()}.${ext}`;
        const upload = await supabase.storage
          .from("hq-projects")
          .upload(photo_path, file, { contentType: file.type });
        if (upload.error) throw new Error("De foto kon niet worden opgeslagen.");
      }
      return runSave({
        data: {
          id,
          isNew: !project,
          project: parsed,
          ...(photo_path ? { photo_path } : {}),
        },
      });
    },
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
        const parsed = projectSchema.safeParse(values);
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de velden.");
          return;
        }
        if (file && (!PHOTO_TYPES.includes(file.type) || file.size > PHOTO_MAX)) {
          setError("Kies een foto (JPG, PNG of WebP) van maximaal 5 MB.");
          return;
        }
        save.mutate(parsed.data);
      }}
    >
      <Field label="Titel">
        <input
          className={inputClass}
          maxLength={120}
          value={values.title}
          onChange={(e) => setValues({ ...values, title: e.target.value })}
        />
      </Field>
      <div className="grid sm:grid-cols-2 gap-3">
        <HQSelect
          label="Categorie"
          value={values.category}
          onChange={(category) => setValues({ ...values, category })}
          options={projectCategories}
        />
        <HQSelect
          label="Status"
          value={values.status}
          onChange={(status) => setValues({ ...values, status })}
          options={projectStatuses}
        />
      </div>
      <Field label="Korte omschrijving (optioneel)">
        <textarea
          className={inputClass}
          rows={3}
          maxLength={300}
          value={values.description}
          onChange={(e) => setValues({ ...values, description: e.target.value })}
        />
      </Field>
      <Field label="Datum, bijvoorbeeld de lancering (optioneel)">
        <input
          type="date"
          className={inputClass}
          value={values.key_date}
          onChange={(e) => setValues({ ...values, key_date: e.target.value })}
        />
      </Field>
      <Field label={project?.photo_url ? "Foto vervangen (optioneel)" : "Foto (optioneel)"}>
        <input
          type="file"
          accept={PHOTO_TYPES.join(",")}
          className={inputClass}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </Field>
      <p className="text-xs">
        Gebruik geen foto's of teksten met gezondheidsgegevens van klanten.
      </p>
      {error && <Message>{error}</Message>}
      <div className="flex flex-wrap gap-3">
        <button className={buttonClass} disabled={busy}>
          {save.isPending ? "Bezig…" : "Opslaan"}
        </button>
        {project && (
          <button
            type="button"
            className="text-sm underline"
            disabled={busy}
            onClick={() => remove.mutate(project.id)}
          >
            Project verwijderen
          </button>
        )}
      </div>
    </form>
  );
}

function Steps({ project }: { project: Project }) {
  const [form, setForm] = useState({ title: "", due_date: "" });
  const [error, setError] = useState("");
  const refresh = useRefresh();
  const runAdd = useServerFn(addHQStep);
  const runToggle = useServerFn(toggleHQStep);
  const runDelete = useServerFn(deleteHQStep);
  const add = useMutation({
    mutationFn: (parsed: ReturnType<typeof stepSchema.parse>) => runAdd({ data: parsed }),
    onSuccess: async () => {
      setForm({ title: "", due_date: "" });
      setError("");
      await refresh();
    },
    onError: (e) => setError(e.message),
  });
  const toggle = useMutation({
    mutationFn: (input: { id: string; done: boolean }) => runToggle({ data: input }),
    onSuccess: refresh,
    onError: (e) => setError(e.message),
  });
  const remove = useMutation({
    mutationFn: (id: string) => runDelete({ data: { id } }),
    onSuccess: refresh,
    onError: (e) => setError(e.message),
  });
  return (
    <div className="space-y-4">
      {!project.steps.length && <p className="text-sm">Nog geen stappen.</p>}
      <ul className="divide-y divide-border">
        {project.steps.map((s) => (
          <li key={s.id} className="py-2.5 text-sm grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 items-start">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-primary"
              checked={s.done}
              disabled={toggle.isPending}
              aria-label={s.title}
              onChange={(e) => toggle.mutate({ id: s.id, done: e.target.checked })}
            />
            <span className="break-words">
              {s.title}
              {s.due_date && (
                <span className="block text-xs">{formatDate(s.due_date)} · staat ook bij Taken</span>
              )}
            </span>
            <button
              className="text-xs underline"
              disabled={remove.isPending}
              aria-label={`Verwijder stap ${s.title}`}
              onClick={() => remove.mutate(s.id)}
            >
              Weg
            </button>
          </li>
        ))}
      </ul>
      <form
        className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_160px_auto] items-end"
        onSubmit={(e) => {
          e.preventDefault();
          const parsed = stepSchema.safeParse({ project_id: project.id, ...form });
          if (!parsed.success) {
            setError(parsed.error.issues[0]?.message ?? "Controleer de stap.");
            return;
          }
          add.mutate(parsed.data);
        }}
      >
        <Field label="Nieuwe stap">
          <input
            className={inputClass}
            maxLength={160}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </Field>
        <Field label="Datum (optioneel)">
          <input
            type="date"
            className={inputClass}
            value={form.due_date}
            onChange={(e) => setForm({ ...form, due_date: e.target.value })}
          />
        </Field>
        <button className={buttonClass} disabled={add.isPending}>
          Toevoegen
        </button>
      </form>
      <p className="text-xs">Een stap met een datum komt ook bij Taken te staan.</p>
      {error && <Message>{error}</Message>}
    </div>
  );
}

function Card({
  project,
  onEdit,
  onSteps,
}: {
  project: Project;
  onEdit: () => void;
  onSteps: () => void;
}) {
  const progress = projectProgress(project.steps);
  const refresh = useRefresh();
  const run = useServerFn(toggleHQStep);
  const tick = useMutation({
    mutationFn: (id: string) => run({ data: { id, done: true } }),
    onSuccess: refresh,
  });
  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-card">
      {project.photo_url ? (
        <img
          src={project.photo_url}
          alt={`Foto bij ${project.title}`}
          loading="lazy"
          className="aspect-[16/9] w-full object-cover"
        />
      ) : (
        <div className="hq-canvas flex aspect-[16/9] w-full items-center justify-center border-b border-border bg-background">
          <span className="hq-label">{project.category}</span>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h2 className="font-serif text-xl break-words">{project.title}</h2>
          <p className="mt-2 flex flex-wrap gap-2">
            <span className="hq-label rounded-md border border-border px-2 py-1">
              {project.category}
            </span>
            <span
              className={`hq-label rounded-md border px-2 py-1 ${project.status === "Bezig" ? "border-primary" : project.status === "Klaar" ? "border-olive" : "border-border"}`}
            >
              {project.status}
            </span>
          </p>
        </div>
        {project.description && (
          <p className="text-sm break-words">{project.description}</p>
        )}
        {project.key_date && <p className="text-xs">Datum: {formatDate(project.key_date)}</p>}
        <div className="mt-auto space-y-2">
          <div
            className="h-1.5 overflow-hidden rounded-md border border-border"
            role="progressbar"
            aria-label={`Voortgang van ${project.title}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.share}
          >
            <div className="h-full bg-olive" style={{ width: `${progress.share}%` }} />
          </div>
          <p className="flex justify-between gap-3 text-xs">
            <span>
              {progress.done} van {progress.total} stappen
            </span>
            <span>{progress.share}%</span>
          </p>
        </div>
        <div className="border-t border-border pt-3">
          <p className="hq-label mb-2">Volgende stap</p>
          {progress.next ? (
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-primary"
                checked={false}
                disabled={tick.isPending}
                onChange={() => progress.next && tick.mutate(progress.next.id)}
              />
              <span className="break-words">{progress.next.title}</span>
            </label>
          ) : (
            <p className="text-sm">
              {progress.total ? "Alle stappen zijn afgevinkt." : "Nog geen stappen."}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <button className="underline" onClick={onSteps} aria-label={`Stappen van ${project.title}`}>
            Stappen
          </button>
          <button className="underline" onClick={onEdit} aria-label={`Bewerk ${project.title}`}>
            Bewerken
          </button>
        </div>
      </div>
    </li>
  );
}

function Projects() {
  const search = Route.useSearch();
  const { data } = useSuspenseQuery(projects());
  const category = projectCategories.find((c) => c === search.categorie);
  const [modal, setModal] = useState<{ kind: "new" } | { kind: "edit" | "steps"; id: string } | null>(null);
  const shown = data.projects.filter((p) => !category || p.category === category);
  const current = modal && modal.kind !== "new" ? data.projects.find((p) => p.id === modal.id) : undefined;
  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="hq-label mb-2">Danique HQ</p>
          <h1 className="font-serif text-4xl">Projecten</h1>
          <p className="mt-3">Lanceringen, acties en grotere klussen, stap voor stap.</p>
        </div>
        <button className={buttonClass} onClick={() => setModal({ kind: "new" })}>
          <Plus size={16} />
          Project toevoegen
        </button>
      </header>
      <nav aria-label="Categorie" className="flex flex-wrap gap-2">
        {[undefined, ...projectCategories].map((c) => (
          <Link
            key={c ?? "alles"}
            to={hqLink("/admin/projecten", c ? { categorie: c } : {})}
            aria-current={c === category ? "page" : undefined}
            className={`rounded-md border px-3 py-2 text-sm ${c === category ? "border-primary" : "border-border"}`}
          >
            {c ? plural[c] : "Alles"}
          </Link>
        ))}
      </nav>
      {shown.length ? (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => (
            <Card
              key={p.id}
              project={p}
              onEdit={() => setModal({ kind: "edit", id: p.id })}
              onSteps={() => setModal({ kind: "steps", id: p.id })}
            />
          ))}
        </ul>
      ) : (
        <p className="rounded-md border border-border bg-card p-5 text-sm">
          {category ? "Nog geen projecten in deze categorie." : "Nog geen projecten. Begin met je eerste lancering, actie of klus."}
        </p>
      )}
      <Dialog open={modal !== null} onOpenChange={(o) => !o && setModal(null)}>
        <DialogContent className="hq max-h-[90dvh] overflow-y-auto shadow-none">
          <DialogTitle className="font-serif text-2xl">
            {modal?.kind === "steps"
              ? `Stappen: ${current?.title ?? ""}`
              : modal?.kind === "edit"
                ? "Project bewerken"
                : "Project toevoegen"}
          </DialogTitle>
          <DialogDescription>
            {modal?.kind === "steps"
              ? "Vink af, voeg toe of haal weg."
              : "Titel, categorie, status en eventueel een foto."}
          </DialogDescription>
          {modal?.kind === "steps" && current && <Steps project={current} />}
          {modal?.kind === "edit" && current && (
            <ProjectForm key={current.id} project={current} onDone={() => setModal(null)} />
          )}
          {modal?.kind === "new" && <ProjectForm onDone={() => setModal(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
