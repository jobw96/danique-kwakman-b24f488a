import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { useState } from "react";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getHQLastImport, undoHQImport } from "@/lib/hq-import.functions";
import { hqHead } from "@/lib/hq";
import { Importer } from "@/components/hq/Importer";
import { buttonClass, Message } from "@/components/hq/Controls";

const lastImport = queryOptions({
  queryKey: ["hq", "import", "last"],
  queryFn: () => getHQLastImport(),
});
export const Route = createFileRoute("/_authenticated/admin/importeren")({
  head: () => hqHead("Importeren"),
  loader: ({ context }) => context.queryClient.ensureQueryData(lastImport),
  errorComponent: ({ error }: ErrorComponentProps) => <Message>{error instanceof Error ? error.message : "De pagina kon niet worden geladen."}</Message>,
  notFoundComponent: () => <Message>Deze pagina bestaat niet.</Message>,
  component: ImportPage,
});
function ImportPage() {
  const { data: last } = useSuspenseQuery(lastImport);
  const [sure, setSure] = useState(false);
  const [message, setMessage] = useState("");
  const cache = useQueryClient();
  const run = useServerFn(undoHQImport);
  const undo = useMutation({
    mutationFn: run,
    onSuccess: async (data) => {
      await cache.invalidateQueries({ queryKey: ["hq"] });
      setSure(false);
      setMessage(data.kind ? `De laatste import (${data.kind}) is ongedaan gemaakt.` : "Er is geen import om ongedaan te maken.");
    },
    onError: (e) => setMessage(e.message),
  });
  return (
    <div className="space-y-7">
      <header>
        <p className="hq-label mb-2">Instellingen</p>
        <h1 className="font-serif text-4xl">Importeren</h1>
        <p className="mt-3">
          Zet je klanten, leads en taken in HQ, in deze volgorde. Je ziet eerst een voorbeeld en er wordt niets
          verstuurd.
        </p>
      </header>
      <Importer
        kind="klanten"
        step={1}
        title="Klanten"
        intro="Kolommen: naam, e-mail, status, aanbod, startdatum, einddatum. Aanbod en datums komen als aankoop in de klanttijdlijn. Lege velden blijven leeg."
      />
      <Importer
        kind="leads"
        step={2}
        title="Leads"
        intro="Kolommen: naam, e-mail, instagram, type, warmte, downloads, laatste aanvraag, aankopen, laatste aankoop, gearchiveerd. Een lead die ook klant is, wordt aan die klant gekoppeld."
      />
      <Importer
        kind="taken"
        step={3}
        title="Taken"
        intro="Kolommen: naam, klant, geplande datum, deadline, geschatte tijd, status. Niet-afgeronde taken met een datum in het verleden schuiven door naar vandaag."
      />
      <section className="rounded-md border border-border bg-card p-6 space-y-4">
        <h2 className="font-serif text-2xl">Laatste import ongedaan maken</h2>
        {last ? (
          <>
            <p className="text-sm">
              Laatste import: {last.kind}, {new Date(last.created_at).toLocaleString("nl-NL", {
                timeZone: "Europe/Amsterdam",
                dateStyle: "long",
                timeStyle: "short",
              })}
              . {last.new} nieuw en {last.updated} bijgewerkt.
            </p>
            {sure ? (
              <div className="space-y-3">
                <p className="text-sm">
                  Wat deze import heeft toegevoegd wordt verwijderd, ook als je er daarna iets aan hebt toegevoegd.
                  Velden die de import heeft gewijzigd krijgen hun oude waarde terug.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button className={buttonClass} disabled={undo.isPending} onClick={() => undo.mutate({})}>
                    {undo.isPending ? "Bezig…" : "Ja, maak ongedaan"}
                  </button>
                  <button className={buttonClass} disabled={undo.isPending} onClick={() => setSure(false)}>
                    Annuleren
                  </button>
                </div>
              </div>
            ) : (
              <button className={buttonClass} onClick={() => setSure(true)}>
                Maak laatste import ongedaan
              </button>
            )}
          </>
        ) : (
          <p className="text-sm">Er is nog geen import om ongedaan te maken.</p>
        )}
        {message && <Message>{message}</Message>}
      </section>
    </div>
  );
}
