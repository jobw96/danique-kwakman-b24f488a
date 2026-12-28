import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import {
  addHQLeadContact,
  addHQLeadDownload,
  saveHQLead,
} from "@/lib/hq-leads.functions";
import {
  channels,
  leadContactSchema,
  leadSchema,
  leadSources,
  leadStatuses,
  NO_INTEREST,
  warmths,
} from "@/lib/hq-leads";
import { offers } from "@/lib/hq";
import { leadChannels } from "@/lib/hq-extras";
import { Field, HQSelect, inputClass, buttonClass, Message } from "./Controls";

export type LeadValues = {
  name: string;
  email: string;
  instagram: string;
  source: string;
  interest: string;
  warmth: string;
  status: string;
  follow_up: string;
  channel: string;
  intro_date: string;
  lost_reason: string;
};
const empty: LeadValues = {
  name: "",
  email: "",
  instagram: "",
  source: "Instagram-DM",
  interest: NO_INTEREST,
  warmth: "Koud",
  status: "Open",
  follow_up: "",
  channel: "Instagram",
  intro_date: "",
  lost_reason: "",
};
export function LeadForm({
  lead,
  initialName,
  onSaved,
}: {
  lead?: LeadValues & { id: string };
  initialName?: string;
  onSaved?: () => void;
}) {
  const [values, setValues] = useState<LeadValues>(
    lead ?? { ...empty, name: initialName ?? "" },
  );
  const [error, setError] = useState("");
  const cache = useQueryClient();
  const navigate = useNavigate();
  const run = useServerFn(saveHQLead);
  const save = useMutation({
    mutationFn: (parsed: ReturnType<typeof leadSchema.parse>) =>
      run({ data: { ...(lead ? { id: lead.id } : {}), lead: parsed } }),
    onSuccess: async (row) => {
      await cache.invalidateQueries({ queryKey: ["hq"] });
      onSaved?.();
      if (!lead) await navigate({ to: "/admin/leads/$id", params: { id: row.id } });
    },
    onError: (e) => setError(e.message),
  });
  const set = (key: keyof LeadValues) => (value: string) =>
    setValues((v) => ({ ...v, [key]: value }));
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = leadSchema.safeParse({
          ...values,
          interest: values.interest === NO_INTEREST ? null : values.interest,
        });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de velden");
          return;
        }
        setError("");
        save.mutate(parsed.data);
      }}
    >
      <Field label="Naam">
        <input
          className={inputClass}
          value={values.name}
          onChange={(e) => set("name")(e.target.value)}
        />
      </Field>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="E-mailadres">
          <input
            type="email"
            className={inputClass}
            value={values.email}
            onChange={(e) => set("email")(e.target.value)}
          />
        </Field>
        <Field label="Instagramnaam">
          <input
            className={inputClass}
            placeholder="zonder @"
            value={values.instagram}
            onChange={(e) => set("instagram")(e.target.value)}
          />
        </Field>
        <HQSelect
          label="Bron"
          value={values.channel}
          onChange={set("channel")}
          options={leadChannels}
        />
        <HQSelect
          label="Binnengekomen via"
          value={values.source}
          onChange={set("source")}
          options={leadSources}
        />
        <HQSelect
          label="Interesse"
          value={values.interest}
          onChange={set("interest")}
          options={[NO_INTEREST, ...offers]}
        />
        <HQSelect
          label="Warmte"
          value={values.warmth}
          onChange={set("warmth")}
          options={warmths}
        />
        <HQSelect
          label="Status"
          value={values.status}
          onChange={set("status")}
          options={leadStatuses}
        />
        <Field label="Opvolgdatum (optioneel)">
          <input
            type="date"
            className={inputClass}
            value={values.follow_up}
            onChange={(e) => set("follow_up")(e.target.value)}
          />
        </Field>
        <Field label="Kennismaking gehad op (optioneel)">
          <input
            type="date"
            className={inputClass}
            value={values.intro_date}
            onChange={(e) => set("intro_date")(e.target.value)}
          />
        </Field>
      </div>
      {values.status === "Afgesloten" && (
        <Field label="Reden van afhaken (optioneel, zakelijk)">
          <input
            className={inputClass}
            maxLength={120}
            placeholder="Bijvoorbeeld: prijs, timing, geen reactie"
            value={values.lost_reason}
            onChange={(e) => set("lost_reason")(e.target.value)}
          />
        </Field>
      )}
      {error && <Message>{error}</Message>}
      <button className={buttonClass} disabled={save.isPending}>
        {save.isPending ? "Bezig…" : "Lead opslaan"}
      </button>
    </form>
  );
}

export function LeadContactForm({
  leadId,
  today,
  onSaved,
}: {
  leadId: string;
  today: string;
  onSaved: () => void;
}) {
  const [values, setValues] = useState({
    contact_date: today,
    channel: "Instagram-DM",
    note: "",
  });
  const [error, setError] = useState("");
  const cache = useQueryClient();
  const run = useServerFn(addHQLeadContact);
  const save = useMutation({
    mutationFn: (parsed: ReturnType<typeof leadContactSchema.parse>) =>
      run({ data: parsed }),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["hq"] });
      onSaved();
    },
    onError: (e) => setError(e.message),
  });
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const parsed = leadContactSchema.safeParse({ ...values, lead_id: leadId });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "Controleer de velden");
          return;
        }
        setError("");
        save.mutate(parsed.data);
      }}
    >
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Datum">
          <input
            type="date"
            className={inputClass}
            value={values.contact_date}
            onChange={(e) =>
              setValues((v) => ({ ...v, contact_date: e.target.value }))
            }
          />
        </Field>
        <HQSelect
          label="Kanaal"
          value={values.channel}
          onChange={(channel) => setValues((v) => ({ ...v, channel }))}
          options={channels}
        />
      </div>
      <Field label="Korte notitie (optioneel)">
        <textarea
          className={inputClass}
          rows={3}
          maxLength={300}
          value={values.note}
          onChange={(e) => setValues((v) => ({ ...v, note: e.target.value }))}
        />
      </Field>
      <p className="text-xs">
        Alleen zakelijk, zoals “weekmenu gestuurd” of “belt volgende week”.
        Geen klachten of andere gezondheidsgegevens; die horen in MijnDiAd.
      </p>
      {error && <Message>{error}</Message>}
      <button className={buttonClass} disabled={save.isPending}>
        {save.isPending ? "Bezig…" : "Contactmoment opslaan"}
      </button>
    </form>
  );
}

export function LeadDownloadForm({
  leadId,
  today,
  downloads,
  onSaved,
}: {
  leadId: string;
  today: string;
  downloads: { id: string; name: string }[];
  onSaved: () => void;
}) {
  const [name, setName] = useState(downloads[0]?.name ?? "");
  const [date, setDate] = useState(today);
  const [error, setError] = useState("");
  const cache = useQueryClient();
  const run = useServerFn(addHQLeadDownload);
  const save = useMutation({
    mutationFn: (download_id: string) =>
      run({ data: { lead_id: leadId, download_id, date } }),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["hq"] });
      onSaved();
    },
    onError: (e) => setError(e.message),
  });
  if (!downloads.length)
    return (
      <p className="text-sm">
        Maak eerst een download aan bij Leads → Downloads en koppeling.
      </p>
    );
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const download = downloads.find((d) => d.name === name);
        if (!download || !date) {
          setError("Kies een download en een datum.");
          return;
        }
        setError("");
        save.mutate(download.id);
      }}
    >
      <HQSelect
        label="Download"
        value={name}
        onChange={setName}
        options={downloads.map((d) => d.name)}
      />
      <Field label="Aangevraagd op">
        <input
          type="date"
          className={inputClass}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </Field>
      {error && <Message>{error}</Message>}
      <button className={buttonClass} disabled={save.isPending}>
        {save.isPending ? "Bezig…" : "Download toevoegen"}
      </button>
    </form>
  );
}
