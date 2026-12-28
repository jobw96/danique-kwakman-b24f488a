import { Link } from "@/lib/router-compat";
import { formatDate } from "@/lib/hq";
import { isNewActivity, type PersonActivity } from "@/lib/hq-activity";

export function ActivityCards({ rows, today }: { rows: PersonActivity[]; today?: string }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="activity-cards">
    {rows.map((row) => <article key={row.id} className="min-w-0 rounded-md border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="hq-label">{row.source}</p>
        {today && isNewActivity(row.date, today) && <span className="rounded-md border border-secondary px-2 py-1 text-xs font-medium">Nieuw</span>}
      </div>
      <h3 className="mt-2 break-words text-base">{row.title}</h3>
      {row.client_id ? <Link to={`/admin/klanten/${row.client_id}`} className="mt-2 block text-sm underline break-words">{row.name}</Link> : row.lead_id ? <Link to={`/admin/leads/${row.lead_id}`} className="mt-2 block text-sm underline break-words">{row.name}</Link> : <p className="mt-2 text-sm break-words">{row.name || row.email}</p>}
      <p className="mt-2 text-xs text-muted-foreground">{row.date ? formatDate(row.date) : "Datum onbekend"}</p>
    </article>)}
  </div>;
}