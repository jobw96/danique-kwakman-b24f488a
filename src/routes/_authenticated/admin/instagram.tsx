import { createFileRoute } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  getHQInstagram,
  saveHQInstagramGoal,
  syncHQInstagram,
} from "@/lib/hq-instagram.functions";
import { goalProgress, goalSchema, signed } from "@/lib/hq-instagram";
import { addDays, formatDate, hqHead, isoWeek } from "@/lib/hq";
import { buttonClass, inputClass, Message } from "@/components/hq/Controls";

const instagram = () =>
  queryOptions({
    queryKey: ["hq", "instagram"],
    queryFn: () => getHQInstagram(),
    retry: false,
  });
const moment = (value: string) =>
  new Intl.DateTimeFormat("nl-NL", {
    timeZone: "Europe/Amsterdam",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
const count = (value: number | null) =>
  value === null ? "–" : value.toLocaleString("nl-NL");
const steps = [
  "Zet je Instagram-account op een professioneel account (Bedrijf of Creator), als dat nog niet zo is.",
  "Ga naar developers.facebook.com, log in en maak een app aan met het doel “Manage messaging & content on Instagram”. Koppel de app aan je bedrijfsportfolio.",
  "Open in de app: Use cases → Manage messaging & content on Instagram → Customize → API setup with Unified login.",
  "Kies bij “Configure your app” voor Create new configuration. Open Edit permissions en zet instagram_basic en instagram_manage_insights aan; de rest mag uit. Kies als toegangscode “System-user access token” die niet verloopt. Vul als Redirect URL https://daniquekwakman.nl/admin/instagram in en bewaar.",
  "Kies bij “Generate access tokens” voor Add account en nodig je eigen Instagram-account uit als Instagram Tester.",
  "Accepteer de uitnodiging in Instagram op je computer: Instellingen → Websiterechten → Apps en websites → Uitnodigingen voor testers.",
  "Klik terug bij Meta op Generate token, log in en kopieer de toegangscode. Hij wordt maar één keer getoond.",
  "Zeg in de chat met Lovable “ik heb de Instagram-code”. Je krijgt dan een beveiligd invulveld; plak de code nooit in de chat zelf.",
];

export const Route = createFileRoute("/_authenticated/admin/instagram")({
  loader: ({ context }) => context.queryClient.ensureQueryData(instagram()),
  head: () => hqHead("Instagram"),
  component: Instagram,
  errorComponent: () => (
    <p role="alert">
      Instagram kon niet laden. Vernieuw de pagina of log opnieuw in.
    </p>
  ),
  notFoundComponent: () => <p>Deze pagina bestaat niet.</p>,
});
function Instagram() {
  const { data } = useSuspenseQuery(instagram());
  const cache = useQueryClient();
  const [message, setMessage] = useState("");
  const [goal, setGoal] = useState(String(data.state.goal));
  const refresh = () => cache.invalidateQueries({ queryKey: ["hq"] });
  const runSync = useServerFn(syncHQInstagram);
  const runGoal = useServerFn(saveHQInstagramGoal);
  const sync = useMutation({
    mutationFn: () => runSync(),
    onSuccess: async (r) => {
      setMessage(
        `Bijgewerkt: ${count(r.followers)} volgers en ${r.posts} ${r.posts === 1 ? "post" : "posts"} opgehaald.`,
      );
      await refresh();
    },
    onError: async (e) => {
      setMessage(e.message);
      await refresh();
    },
  });
  const saveGoal = useMutation({
    mutationFn: (value: number) => runGoal({ data: { goal: value } }),
    onSuccess: async () => {
      setMessage("Je doel is opgeslagen.");
      await refresh();
    },
    onError: (e) => setMessage(e.message),
  });
  const progress = goalProgress(data.state.followers, data.state.goal);
  const latest = data.weeks.find((w) => w.growth !== null);
  return (
    <div className="space-y-7">
      <header className="flex flex-wrap justify-between gap-4 items-end">
        <div>
          <p className="hq-label mb-2">Danique HQ</p>
          <h1 className="font-serif text-4xl">Instagram</h1>
          <p className="mt-3">
            Je volgers, bereik en posts per week, op weg naar je doel.
          </p>
          <p className="mt-2 text-xs">
            {data.state.synced_at
              ? `Laatst opgehaald${data.state.username ? ` van @${data.state.username}` : ""}: ${moment(data.state.synced_at)}`
              : "Nog niets opgehaald uit Instagram."}
          </p>
        </div>
        {data.configured && (
          <button
            className={buttonClass}
            disabled={sync.isPending}
            onClick={() => sync.mutate()}
          >
            {sync.isPending ? "Bezig met ophalen…" : "Haal Instagram op"}
          </button>
        )}
      </header>
      {message && <Message>{message}</Message>}
      {data.warning && <Message>{data.warning}</Message>}
      {(!data.configured || data.state.problem === "Koppeling") && (
        <section className="rounded-md border border-border bg-card p-5 space-y-4">
          <h2 className="font-serif text-2xl">Zo koppel je Instagram</h2>
          <p className="text-sm">
            HQ leest alleen je cijfers. Er wordt niets geplaatst of gewijzigd
            op Instagram.
          </p>
          <ol className="list-decimal pl-5 space-y-2 text-sm">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="text-sm">
            Zie je bij Meta “API setup with Instagram login” in plaats van
            Unified login? Dan werkt de toegangscode van daar ook; HQ
            vernieuwt die elke week vanzelf.
          </p>
        </section>
      )}
      <div className="grid sm:grid-cols-2 gap-4">
        <section className="rounded-md border border-border bg-card p-5">
          <h2 className="hq-label">Volgers</h2>
          <p className="font-serif text-4xl mt-3">
            {count(data.state.followers)}
          </p>
          <p className="text-sm mt-2">
            {latest && latest.growth !== null
              ? `${signed(latest.growth)} in week ${isoWeek(latest.week_start).week}`
              : "Groei verschijnt na de tweede dag met cijfers."}
          </p>
        </section>
        <section className="rounded-md border border-border bg-card p-5 space-y-3">
          <h2 className="hq-label">
            Doel: {data.state.goal.toLocaleString("nl-NL")} volgers
          </h2>
          <div
            className="h-2 rounded-md border border-border overflow-hidden"
            role="progressbar"
            aria-label="Voortgang naar je volgersdoel"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.share}
          >
            <div className="h-full bg-olive" style={{ width: `${progress.share}%` }} />
          </div>
          <p className="text-sm">
            {data.state.followers === null
              ? "Nog geen volgersstand."
              : progress.left === 0
                ? "Doel gehaald."
                : `${progress.share}% · nog ${progress.left.toLocaleString("nl-NL")} te gaan`}
          </p>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = goalSchema.safeParse({ goal: Number(goal) });
              if (!parsed.success) {
                setMessage(parsed.error.issues[0]?.message ?? "Controleer het doel.");
                return;
              }
              saveGoal.mutate(parsed.data.goal);
            }}
          >
            <label className="block space-y-1.5 text-sm">
              <span>Doel aanpassen</span>
              <input
                className={`${inputClass} w-32`}
                inputMode="numeric"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              />
            </label>
            <button className={buttonClass} disabled={saveGoal.isPending}>
              Opslaan
            </button>
          </form>
        </section>
      </div>
      <section className="rounded-md border border-border bg-card p-5">
        <h2 className="font-serif text-2xl mb-3">Per week</h2>
        {data.weeks.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[520px]">
              <thead>
                <tr className="text-left border-b border-border">
                  <th className="py-2 pr-4 font-normal">Week</th>
                  <th className="py-2 pr-4 font-normal text-right">Volgers</th>
                  <th className="py-2 pr-4 font-normal text-right">Groei</th>
                  <th className="py-2 pr-4 font-normal text-right">Bereik</th>
                  <th className="py-2 font-normal text-right">Weergaven</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.weeks.map((w) => (
                  <tr key={w.week_start}>
                    <td className="py-2.5 pr-4">
                      Week {isoWeek(w.week_start).week} ·{" "}
                      {formatDate(w.week_start)} t/m{" "}
                      {formatDate(addDays(w.week_start, 6))}
                    </td>
                    <td className="py-2.5 pr-4 text-right">{count(w.followers)}</td>
                    <td className="py-2.5 pr-4 text-right">
                      {w.growth === null ? "–" : signed(w.growth)}
                    </td>
                    <td className="py-2.5 pr-4 text-right">{count(w.reach)}</td>
                    <td className="py-2.5 text-right">{count(w.views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm">Nog geen weekcijfers.</p>
        )}
        <p className="text-xs mt-4">
          Volgers worden één keer per dag vastgelegd, dus groei telt vanaf de
          dag van koppelen. Instagram geeft bereik en weergaven tot ongeveer 90
          dagen terug.
        </p>
      </section>
      <section className="rounded-md border border-border bg-card p-5">
        <h2 className="font-serif text-2xl mb-3">Laatste posts</h2>
        {data.posts.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[760px]">
              <thead>
                <tr className="text-left border-b border-border">
                  <th className="py-2 pr-4 font-normal">Post</th>
                  <th className="py-2 pr-4 font-normal text-right">Saves</th>
                  <th className="py-2 pr-4 font-normal text-right">Shares</th>
                  <th className="py-2 pr-4 font-normal text-right">Reacties</th>
                  <th className="py-2 pr-4 font-normal text-right">Likes</th>
                  <th className="py-2 pr-4 font-normal text-right">Bereik</th>
                  <th className="py-2 font-normal text-right">Weergaven</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.posts.map((p) => (
                  <tr key={p.media_id}>
                    <td className="py-2.5 pr-4 max-w-[280px]">
                      <span className="block text-xs">
                        {formatDate(p.posted_at)} · {p.kind}
                      </span>
                      {p.permalink.startsWith("https://") ? (
                        <a
                          href={p.permalink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline block truncate"
                        >
                          {p.caption || "Post zonder tekst"}
                        </a>
                      ) : (
                        <span className="block truncate">
                          {p.caption || "Post zonder tekst"}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 text-right">{count(p.saves)}</td>
                    <td className="py-2.5 pr-4 text-right">{count(p.shares)}</td>
                    <td className="py-2.5 pr-4 text-right">{count(p.comments)}</td>
                    <td className="py-2.5 pr-4 text-right">{count(p.likes)}</td>
                    <td className="py-2.5 pr-4 text-right">{count(p.reach)}</td>
                    <td className="py-2.5 text-right">{count(p.views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm">Nog geen posts opgehaald.</p>
        )}
      </section>
    </div>
  );
}
