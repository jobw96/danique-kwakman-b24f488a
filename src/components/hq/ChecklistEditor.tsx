import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  deleteHQChecklistItem,
  listHQChecklist,
  saveHQChecklistItem,
} from "@/lib/hq.functions";
import {
  anchorLabels,
  anchors,
  checklistItemSchema,
  checklistLists,
  markers,
} from "@/lib/hq";
import { Field, HQSelect, inputClass, buttonClass, Message } from "./Controls";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

type Item = Awaited<ReturnType<typeof listHQChecklist>>[number];
type List = (typeof checklistLists)[number];
const NO_MARK = "Niet op de tijdlijn";
const when = (item: Item) => {
  const base = anchorLabels[item.anchor as keyof typeof anchorLabels] ?? item.anchor;
  if (!item.offset_days) return base;
  const amount = Math.abs(item.offset_days);
  return `${amount} ${amount === 1 ? "dag" : "dagen"} ${item.offset_days < 0 ? "voor" : "na"}: ${base.toLowerCase()}`;
};

function ItemForm({
  item,
  list,
  position,
  onDone,
}: {
  item?: Item;
  list: List;
  position: number;
  onDone: () => void;
}) {
  const [values, setValues] = useState({
    title: item?.title ?? "",
    anchor: item?.anchor ?? "Start",
    offset_days: item?.offset_days ?? 0,
    marker: item?.marker ?? NO_MARK,
    optional: item?.optional ?? false,
    active: item?.active ?? true,
    position: item?.position ?? position,
  });
  const [error, setError] = useState("");
  const cache = useQueryClient();
  const done = async () => {
    await cache.invalidateQueries({ queryKey: ["hq", "checklist"] });
    onDone();
  };
  const save = useMutation({
    mutationFn: useServerFn(saveHQChecklistItem),
    onSuccess: done,
    onError: (e) => setError(e.message),
  });
  const remove = useMutation({
    mutationFn: useServerFn(deleteHQChecklistItem),
    onSuccess: done,
    onError: (e) => setError(e.message),
  });
  const busy = save.isPending || remove.isPending;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = checklistItemSchema.safeParse({
          ...values,
          list,
          marker: values.marker === NO_MARK ? null : values.marker,
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de velden");
          return;
        }
        setError("");
        save.mutate({
          data: { ...(item ? { id: item.id } : {}), item: parsed.data },
        });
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
      <HQSelect
        label="Gepland vanaf"
        value={values.anchor}
        options={anchors}
        labels={anchorLabels}
        onChange={(anchor) => setValues({ ...values, anchor })}
      />
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Dagen ervoor (−) of erna (+)">
          <input
            type="number"
            min={-365}
            max={365}
            required
            className={inputClass}
            value={values.offset_days}
            onChange={(e) =>
              setValues({ ...values, offset_days: Number(e.target.value) })
            }
          />
        </Field>
        <Field label="Volgorde in de lijst">
          <input
            type="number"
            min={0}
            max={100000}
            required
            className={inputClass}
            value={values.position}
            onChange={(e) =>
              setValues({ ...values, position: Number(e.target.value) })
            }
          />
        </Field>
      </div>
      <HQSelect
        label="Markering op de tijdlijn"
        value={values.marker}
        options={[NO_MARK, ...markers]}
        onChange={(marker) => setValues({ ...values, marker })}
      />
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={values.optional}
          onChange={(e) => setValues({ ...values, optional: e.target.checked })}
        />
        Optioneel, alleen afvinken als het van toepassing is
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={values.active}
          onChange={(e) => setValues({ ...values, active: e.target.checked })}
        />
        Meenemen in nieuwe checklists
      </label>
      {error && <Message>{error}</Message>}
      <div className="flex flex-wrap gap-3 justify-between">
        <button className={buttonClass} disabled={busy}>
          {save.isPending ? "Opslaan…" : "Stap opslaan"}
        </button>
        {item && (
          <button
            type="button"
            className="text-sm underline"
            disabled={busy}
            onClick={() => remove.mutate({ data: { id: item.id } })}
          >
            Stap verwijderen
          </button>
        )}
      </div>
    </form>
  );
}

export function ChecklistEditor() {
  const load = useServerFn(listHQChecklist);
  const { data, isPending, isError } = useQuery({
    queryKey: ["hq", "checklist"],
    queryFn: () => load(),
    retry: false,
  });
  const [open, setOpen] = useState<{ list: List; item?: Item } | null>(null);
  return (
    <section className="rounded-md border border-border bg-card p-6">
      <h2 className="font-serif text-2xl mb-2">Checklists</h2>
      <p className="text-sm mb-5">
        Deze stappen worden taken zodra je een aankoop toevoegt. Wijzigingen
        gelden voor nieuwe checklists; bestaande taken blijven zoals ze zijn.
      </p>
      {isPending && <p className="text-sm">Laden…</p>}
      {isError && <Message>De checklists konden niet worden geladen.</Message>}
      {data &&
        checklistLists.map((list) => {
          const items = data.filter((i) => i.list === list);
          return (
            <div key={list} className="mb-7 last:mb-0">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                <h3 className="font-serif text-xl">
                  {list === "Traject" ? "Trajecten" : "Losse 1:1 call"}
                </h3>
                <button
                  className="text-sm underline"
                  onClick={() => setOpen({ list })}
                >
                  Stap toevoegen
                </button>
              </div>
              <ol className="divide-y divide-border">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p
                        className={`break-words ${item.active ? "" : "line-through text-muted-foreground"}`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs mt-0.5">
                        {when(item)}
                        {item.optional && " · optioneel"}
                        {item.marker && ` · tijdlijn: ${item.marker.toLowerCase()}`}
                        {!item.active && " · uitgeschakeld"}
                      </p>
                    </div>
                    <button
                      className="text-sm underline"
                      aria-label={`${item.title} bewerken`}
                      onClick={() => setOpen({ list, item })}
                    >
                      Bewerk
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
      <Dialog open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <DialogContent className="hq max-h-[90dvh] overflow-y-auto shadow-none">
          <DialogTitle className="font-serif text-2xl">
            {open?.item ? "Stap bewerken" : "Stap toevoegen"}
          </DialogTitle>
          <DialogDescription>
            Alleen zakelijke stappen. Gezondheidsgegevens blijven in MijnDiAd.
          </DialogDescription>
          {open && (
            <ItemForm
              {...(open.item ? { item: open.item } : {})}
              list={open.list}
              position={
                Math.max(
                  0,
                  ...(data ?? [])
                    .filter((i) => i.list === open.list)
                    .map((i) => i.position),
                ) + 10
              }
              onDone={() => setOpen(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
