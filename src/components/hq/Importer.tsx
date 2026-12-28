import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { confirmHQImport, previewHQImport } from "@/lib/hq-import.functions";
import { parseCsv } from "@/lib/hq";
import {
  autoMapping,
  importColumns,
  mapRows,
  type ImportDoubt,
  type ImportKind,
  type ImportLine,
  type ImportRow,
} from "@/lib/hq-import";
import { buttonClass, HQSelect, Message } from "./Controls";

type Preview = {
  lines: ImportLine[];
  doubts: ImportDoubt[];
  counts: { new: number; updated: number; skipped: number; doubt: number };
};
const actionLabels: Record<ImportLine["action"], string> = {
  new: "Nieuw",
  updated: "Bijgewerkt",
  skipped: "Overgeslagen",
  doubt: "Vraag",
};
const NONE = "Niet importeren";
const CHOOSE = "Maak een keuze";

export function Importer({
  kind,
  step,
  title,
  intro,
}: {
  kind: ImportKind;
  step: number;
  title: string;
  intro: string;
}) {
  const columns = importColumns[kind];
  const [csv, setCsv] = useState<{ headers: string[]; rows: string[][] } | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [decisions, setDecisions] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Preview | null>(null);
  const [message, setMessage] = useState("");
  const [fileKey, setFileKey] = useState(0);
  const cache = useQueryClient();
  const runPreview = useServerFn(previewHQImport);
  const runConfirm = useServerFn(confirmHQImport);
  const preview = useMutation({
    mutationFn: runPreview,
    onSuccess: (data) => setResult(data),
    onError: (e) => {
      setResult(null);
      setMessage(e.message);
    },
  });
  const confirm = useMutation({
    mutationFn: runConfirm,
    onSuccess: async (counts) => {
      await cache.invalidateQueries({ queryKey: ["hq"] });
      setMessage(
        `Geïmporteerd: ${counts.new} nieuw, ${counts.updated} bijgewerkt, ${counts.skipped} overgeslagen. Er is niets verstuurd of doorgezet.`,
      );
      setCsv(null);
      setResult(null);
      setRows([]);
      setDecisions({});
      setFileKey((k) => k + 1);
    },
    onError: (e) => setMessage(e.message),
  });
  async function read(file: File | undefined) {
    setMessage("");
    setResult(null);
    setDecisions({});
    if (!file) return setCsv(null);
    try {
      if (file.size > 1_000_000) throw new Error("Het bestand is te groot. Importeer maximaal 200 rijen per keer.");
      const data = parseCsv(await file.text());
      setCsv(data);
      setMapping(autoMapping(kind, data.headers));
    } catch (e) {
      setCsv(null);
      setMessage(e instanceof Error ? e.message : "Het bestand kon niet worden gelezen.");
    }
  }
  function show(next: Record<string, string>, mapped = rows) {
    setMessage("");
    setDecisions(next);
    preview.mutate({ data: { kind, rows: mapped, decisions: next } });
  }
  function start() {
    if (!csv) return;
    const first = columns[0].key;
    if ((mapping[first] ?? "-") === "-") return setMessage(`Koppel eerst de kolom voor ${columns[0].target}.`);
    const mapped = mapRows(kind, csv.rows, mapping);
    setRows(mapped);
    show({}, mapped);
  }
  const busy = preview.isPending || confirm.isPending;
  const headerOptions = csv ? [NONE, ...csv.headers.map((h, i) => `${i + 1}. ${h}`)] : [NONE];
  return (
    <section className="rounded-md border border-border bg-card p-6 space-y-5">
      <div>
        <p className="hq-label mb-1">Stap {step}</p>
        <h2 className="font-serif text-2xl">{title}</h2>
        <p className="mt-2 text-sm">{intro}</p>
      </div>
      <label className="block text-sm">
        CSV-bestand voor {title.toLowerCase()}
        <input
          key={fileKey}
          type="file"
          accept=".csv,text/csv"
          className="mt-2 block w-full text-sm"
          onChange={(e) => void read(e.target.files?.[0])}
        />
      </label>
      {csv && (
        <div className="space-y-4">
          <div>
            <h3 className="hq-label mb-2">Kolomkoppeling</h3>
            <p className="text-sm">
              {csv.rows.length} regels gevonden. Links staat het veld in HQ, rechts de kolom uit je bestand.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {columns.map((c) => {
              const index = mapping[c.key] ?? "-";
              return (
                <HQSelect
                  key={c.key}
                  label={c.target}
                  value={index === "-" ? NONE : (headerOptions[Number(index) + 1] ?? NONE)}
                  options={headerOptions}
                  onChange={(v) => {
                    const i = headerOptions.indexOf(v);
                    setMapping({ ...mapping, [c.key]: i <= 0 ? "-" : String(i - 1) });
                    setResult(null);
                  }}
                />
              );
            })}
          </div>
          <button className={buttonClass} onClick={start} disabled={busy}>
            {preview.isPending ? "Bezig…" : "Maak voorbeeld"}
          </button>
        </div>
      )}
      {csv && result && (
        <div className="space-y-5 border-t border-border pt-5">
          <h3 className="hq-label">Voorbeeld, er is nog niets opgeslagen</h3>
          <dl className="grid grid-cols-3 gap-3 text-sm">
            {(
              [
                ["Nieuw", result.counts.new],
                ["Bijgewerkt", result.counts.updated],
                ["Overgeslagen", result.counts.skipped],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="rounded-md border border-border p-3">
                <dt className="hq-label">{label}</dt>
                <dd className="font-serif text-2xl">{value}</dd>
              </div>
            ))}
          </dl>
          {result.doubts.length > 0 && (
            <div className="space-y-4">
              <Message>
                Bij {result.doubts.length} {result.doubts.length === 1 ? "regel" : "regels"} twijfel ik. Kies per
                regel wat ik moet doen.
              </Message>
              {result.doubts.map((d) => (
                <HQSelect
                  key={d.key}
                  label={`Regel ${d.line}: ${d.question}`}
                  value={CHOOSE}
                  options={[CHOOSE, ...d.options.map((o) => o.label)]}
                  onChange={(label) => {
                    const option = d.options.find((o) => o.label === label);
                    if (option) show({ ...decisions, [d.key]: option.value });
                  }}
                />
              ))}
            </div>
          )}
          <div className="max-h-96 overflow-y-auto rounded-md border border-border">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="hq-label p-2 font-normal">Regel</th>
                  <th className="hq-label p-2 font-normal">Naam</th>
                  <th className="hq-label p-2 font-normal">Actie</th>
                  <th className="hq-label p-2 font-normal">Toelichting</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.lines.map((l) => (
                  <tr key={l.line}>
                    <td className="p-2 align-top">{l.line}</td>
                    <td className="p-2 align-top break-words">{l.label}</td>
                    <td className="p-2 align-top whitespace-nowrap">{actionLabels[l.action]}</td>
                    <td className="p-2 align-top break-words">{l.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              className={buttonClass}
              disabled={busy || result.doubts.length > 0 || result.counts.new + result.counts.updated === 0}
              onClick={() => confirm.mutate({ data: { kind, rows, decisions } })}
            >
              {confirm.isPending ? "Bezig…" : "Bevestigen"}
            </button>
            {Object.keys(decisions).length > 0 && (
              <button className="text-sm underline" disabled={busy} onClick={() => show({})}>
                Keuzes opnieuw maken
              </button>
            )}
            {result.doubts.length === 0 && result.counts.new + result.counts.updated === 0 && (
              <p className="text-sm">Er valt niets te importeren: alles staat er al.</p>
            )}
          </div>
        </div>
      )}
      {message && <Message>{message}</Message>}
    </section>
  );
}
