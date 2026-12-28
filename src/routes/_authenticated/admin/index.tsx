import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getHQSummary } from "@/lib/hq.functions";
import { hqHead } from "@/lib/hq";
import { Link } from "@/lib/router-compat";
import { buttonClass } from "@/components/hq/Controls";
const summary = () =>
  queryOptions({
    queryKey: ["hq", "summary"],
    queryFn: () => getHQSummary(),
    retry: false,
  });
export const Route = createFileRoute("/_authenticated/admin/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(summary()),
  head: () => hqHead("Vandaag"),
  component: Today,
  errorComponent: () => (
    <p role="alert">
      Je overzicht kon niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Dit overzicht bestaat niet.</p>,
});
function Today() {
  const { data } = useSuspenseQuery(summary());
  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm mb-2">Jouw privéwerkplek · fase 1</p>
        <h1 className="font-serif text-4xl mb-3">
          Goed dat je er bent, Danique
        </h1>
        <p>Een rustig overzicht van je klanten en hun begeleiding.</p>
      </header>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {data.map((row) => (
          <Link
            key={row.status}
            to={`/admin/klanten?status=${row.status}`}
            className="rounded-md border border-border bg-card p-5"
          >
            <span className="text-sm">{row.status}</span>
            <span className="block font-serif text-4xl mt-3">{row.count}</span>
          </Link>
        ))}
      </div>
      <section className="border border-border rounded-md bg-card p-6">
        <h2 className="font-serif text-2xl mb-3">Begin bij je klanten</h2>
        <p className="mb-5">
          Voeg klanten handmatig toe of importeer je Notion-export. Aankopen,
          afspraken en betaalstatus bewaar je op de klantkaart.
        </p>
        <Link to="/admin/klanten" className={buttonClass}>
          Open klantenbeheer
        </Link>
      </section>
      <p className="text-sm">
        Taken, planning en aandachtspunten volgen in fase 2, na jouw akkoord.
        Medische gegevens blijven in MijnDiAd.
      </p>
    </div>
  );
}
