import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { importHQClients } from "@/lib/hq.functions";
import { parseCsv, mapCsvRow, importFields, fieldLabels } from "@/lib/hq";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { buttonClass, Message } from "./Controls";
export function ImportClients({ onSaved }: { onSaved: () => void }) {
  const [csv, setCsv] = useState<ReturnType<typeof parseCsv> | null>(null);
  const [mapping, setMapping] = useState<
    Partial<Record<(typeof importFields)[number], string>>
  >({});
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<ReturnType<typeof mapCsvRow>[] | null>(
    null,
  );
  const [confirmed, setConfirmed] = useState(false);
  const [result, setResult] = useState("");
  const cache = useQueryClient();
  const save = useServerFn(importHQClients);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async (data) => {
      await cache.invalidateQueries({ queryKey: ["hq"] });
      setResult(
        `${data.clients} nieuwe klanten en ${data.purchases} nieuwe aankopen opgeslagen. Bestaande klanten blijven ongewijzigd.`,
      );
      setPreview(null);
      setCsv(null);
      onSaved();
    },
    onError: () =>
      setError(
        "De import is niet opgeslagen. Controleer de gegevens en probeer opnieuw.",
      ),
  });
  async function read(file: File | undefined) {
    if (!file) return;
    setError("");
    setPreview(null);
    setResult("");
    setConfirmed(false);
    try {
      if (file.size > 1_000_000) throw new Error("Het bestand is te groot. Importeer maximaal 200 rijen per keer.");
      const data = parseCsv(await file.text());
      setCsv(data);
      const initial: typeof mapping = {};
      for (const field of importFields) {
        const i = data.headers.findIndex(
          (h) =>
            h.toLowerCase() === fieldLabels[field].toLowerCase() ||
            h.toLowerCase() === field,
        );
        if (i >= 0) initial[field] = String(i);
      }
      setMapping(initial);
    } catch (e) {
      setCsv(null);
      setError(
        e instanceof Error ? e.message : "Het bestand kon niet worden gelezen.",
      );
    }
  }
  function check() {
    if (!csv) return;
    const rows: ReturnType<typeof mapCsvRow>[] = [];
    try {
      csv.rows.forEach((row, i) => {
        try {
          rows.push(mapCsvRow(row, mapping));
        } catch {
          throw new Error(
            `Rij ${i + 2}: controleer naam, e-mail, status, aanbod, datums en afspraken. Datums: JJJJ-MM-DD. Een afspraak gebruikt bijvoorbeeld 2027-01-04T10:00:00+01:00.`,
          );
        }
      });
      setError("");
      setPreview(rows);
    } catch (e) {
      setPreview(null);
      setError(e instanceof Error ? e.message : "Controleer de rijen");
    }
  }
  return (
    <div className="space-y-5">
      <p className="text-sm">
        Selecteer je Notion CSV-export (maximaal 200 rijen). Het bestand wordt
        eerst op je apparaat gelezen. Alleen de hieronder gekoppelde zakelijke
        velden worden opgeslagen.
      </p>
      <label className="block text-sm">
        CSV-bestand
        <input
          type="file"
          accept=".csv,text/csv"
          className="block w-full mt-2 text-sm"
          onChange={(e) => void read(e.target.files?.[0])}
        />
      </label>
      {csv && (
        <>
          <p className="text-sm">
            {csv.rows.length} rijen gevonden. Koppel de kolommen; overige
            kolommen worden genegeerd.
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            {importFields.map((field) => (
              <div key={field}>
                <span className="text-sm">
                  {fieldLabels[field]}
                  {field === "name" || field === "email" ? " *" : ""}
                </span>
                <Select
                  value={mapping[field] ?? "-"}
                  onValueChange={(v) => {
                    setMapping({ ...mapping, [field]: v });
                    setPreview(null);
                    setConfirmed(false);
                  }}
                >
                  <SelectTrigger
                    aria-label={`Kolom voor ${fieldLabels[field]}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="shadow-none">
                    <SelectItem value="-">Niet importeren</SelectItem>
                    {csv.headers.map((h, i) => (
                      <SelectItem key={i} value={String(i)}>
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
          <button onClick={check} className={buttonClass}>
            Controleer import
          </button>
        </>
      )}
      {preview && (
        <>
          <h3 className="font-serif text-xl">
            Voorbeeld van de eerste 5 rijen
          </h3>
          <ul className="text-sm space-y-2">
            {preview.slice(0, 5).map((r, i) => (
              <li key={i} className="border-b border-border pb-2">
                {r.name} · {r.email} · {r.offer ?? "Geen aankoop"} · {r.status}
              </li>
            ))}
          </ul>
          <label className="text-sm flex gap-2 items-start">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            <span>
              Ik heb de velden gecontroleerd. Dit bevat geen klachten,
              uitslagen, diagnoses of intake-inhoud.
            </span>
          </label>
          <p className="text-xs">
            Bestaande e-mailadressen worden gekoppeld, niet overschreven. Een
            identiek aanbod met dezelfde begin- en einddatum wordt niet dubbel
            toegevoegd.
          </p>
          <button
            disabled={!confirmed || mutation.isPending}
            onClick={() => mutation.mutate({ data: { rows: preview } })}
            className={buttonClass}
          >
            {mutation.isPending
              ? "Importeren…"
              : `Importeer ${preview.length} rijen`}
          </button>
        </>
      )}
      {error && <Message>{error}</Message>}
      {result && <p role="status">{result}</p>}
    </div>
  );
}
