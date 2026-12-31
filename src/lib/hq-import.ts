import { estimates, isDate, offers, statuses, taskStatuses } from "./hq";

// ---------- Importeren: klanten, leads en taken uit CSV ----------
// Pure rules: the same plan drives the preview and the confirmed import.
export const importKinds = ["klanten", "leads", "taken"] as const;
export type ImportKind = (typeof importKinds)[number];
export const UNKNOWN = "Onbekend";
export const offerLabel = (offer: string) =>
  offer === UNKNOWN ? "Aanbod onbekend" : offer;

export const importColumns = {
  klanten: [
    { key: "name", label: "naam", target: "Naam" },
    { key: "email", label: "e-mail", target: "E-mailadres" },
    { key: "status", label: "status", target: "Status" },
    { key: "offer", label: "aanbod", target: "Aanbod (aankoop en tijdlijn)" },
    { key: "start_date", label: "startdatum", target: "Startdatum (aankoop en tijdlijn)" },
    { key: "end_date", label: "einddatum", target: "Einddatum (aankoop en tijdlijn)" },
  ],
  leads: [
    { key: "name", label: "naam", target: "Naam" },
    { key: "email", label: "e-mail", target: "E-mailadres" },
    { key: "instagram", label: "instagram", target: "Instagram" },
    { key: "kind", label: "type", target: "Type" },
    { key: "warmth", label: "warmte", target: "Warmte" },
    { key: "downloads", label: "downloads", target: "Downloads" },
    { key: "last_request", label: "laatste aanvraag", target: "Laatste aanvraag" },
    { key: "bought", label: "aankopen", target: "Aankopen" },
    { key: "last_bought", label: "laatste aankoop", target: "Laatste aankoop" },
    { key: "archived", label: "gearchiveerd", target: "Gearchiveerd (status Afgesloten)" },
  ],
  taken: [
    { key: "title", label: "naam", target: "Taak" },
    { key: "client", label: "klant", target: "Klant" },
    { key: "planned_date", label: "geplande datum", target: "Geplande datum" },
    { key: "deadline", label: "deadline", target: "Deadline" },
    { key: "estimate", label: "geschatte tijd", target: "Geschatte tijd" },
    { key: "status", label: "status", target: "Status" },
  ],
} as const satisfies Record<ImportKind, readonly { key: string; label: string; target: string }[]>;

export type ImportRow = Record<string, string>;
export type ImportOp = {
  t: "hq_clients" | "hq_purchases" | "hq_leads" | "hq_tasks" | "hq_downloads" | "hq_lead_downloads";
  a: "insert" | "update";
  id: string;
  v: Record<string, unknown>;
};
export type ImportLine = {
  line: number;
  label: string;
  action: "new" | "updated" | "skipped" | "doubt";
  note: string;
};
export type ImportDoubt = {
  key: string;
  line: number;
  question: string;
  options: { value: string; label: string }[];
};
export type ImportPlan = {
  ops: ImportOp[];
  lines: ImportLine[];
  doubts: ImportDoubt[];
  counts: { new: number; updated: number; skipped: number; doubt: number };
};
export type ImportState = {
  clients: { id: string; name: string; email: string | null; status: string }[];
  purchases: { id: string; client_id: string; offer: string; start_date: string | null; end_date: string | null }[];
  leads: {
    id: string;
    name: string;
    email: string | null;
    instagram: string;
    warmth: string;
    status: string;
    client_id: string | null;
    kind: string | null;
    bought: string[];
    last_bought: string | null;
  }[];
  downloads: { id: string; name: string }[];
  leadDownloads: { id: string; lead_id: string; download_id: string; requested_at: string | null }[];
  tasks: {
    id: string;
    title: string;
    client_id: string | null;
    planned_date: string | null;
    deadline: string | null;
    estimate: string | null;
    status: string;
  }[];
};
export const emptyState = (): ImportState => ({
  clients: [],
  purchases: [],
  leads: [],
  downloads: [],
  leadDownloads: [],
  tasks: [],
});
type Context = {
  decisions: Record<string, string>;
  today: string;
  newId: () => string;
};

/** Same person or thing, whatever the capitals, accents or extra spaces. */
export const sameKey = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
const cell = (row: ImportRow, key: string) => (row[key] ?? "").trim();
const pick = <T extends string>(list: readonly T[], v: string) =>
  list.find((o) => sameKey(o) === sameKey(v));
const emailOk = (v: string) => v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const list = (v: string) => [
  ...new Map(
    v
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => [sameKey(s), s] as const),
  ).values(),
];

/** Column per field: the header with the same name, to adjust by hand. */
export function autoMapping(kind: ImportKind, headers: string[]) {
  const mapping: Record<string, string> = {};
  for (const c of importColumns[kind]) {
    const i = headers.findIndex((h) => sameKey(h) === c.label);
    mapping[c.key] = i >= 0 ? String(i) : "-";
  }
  return mapping;
}
export function mapRows(kind: ImportKind, rows: string[][], mapping: Record<string, string>): ImportRow[] {
  return rows.map((r) => {
    const out: ImportRow = {};
    for (const c of importColumns[kind]) {
      const i = mapping[c.key];
      out[c.key] = i === undefined || i === "-" ? "" : (r[Number(i)] ?? "").trim();
    }
    return out;
  });
}

type Person = { id: string; name: string; email: string | null };
type Match =
  | { kind: "match"; id: string }
  | { kind: "none" }
  | { kind: "doubt"; candidates: Person[] };
/** E-mail first, then name. A name with another e-mail address, or several people with one name, is a doubt. */
export function matchPerson(name: string, email: string, people: Person[]): Match {
  if (email) {
    const byMail = people.find((p) => p.email === email);
    if (byMail) return { kind: "match", id: byMail.id };
  }
  const named = people.filter((p) => sameKey(p.name) === sameKey(name));
  if (!named.length) return { kind: "none" };
  const first = named[0];
  if (named.length === 1 && first && !(email && first.email)) return { kind: "match", id: first.id };
  return { kind: "doubt", candidates: named };
}
const describe = (p: Person) => `${p.name}${p.email ? ` (${p.email})` : " (zonder e-mail)"}`;

function finish(ops: ImportOp[], lines: ImportLine[], doubts: ImportDoubt[]): ImportPlan {
  const counts = { new: 0, updated: 0, skipped: 0, doubt: 0 };
  for (const l of lines) counts[l.action]++;
  return { ops, lines, doubts, counts };
}
const dateProblem = (label: string, v: string) =>
  v && !isDate(v) ? `${label} is geen geldige datum (JJJJ-MM-DD)` : "";

export function planClients(rows: ImportRow[], state: ImportState, ctx: Context): ImportPlan {
  const clients = state.clients.map((c) => ({ ...c }));
  const purchases = state.purchases.map((p) => ({ ...p }));
  const leads = state.leads.map((l) => ({ ...l }));
  const ops: ImportOp[] = [];
  const lines: ImportLine[] = [];
  const doubts: ImportDoubt[] = [];
  rows.forEach((row, i) => {
    const line = i + 2;
    const name = cell(row, "name");
    const email = cell(row, "email").toLowerCase();
    const start = cell(row, "start_date");
    const end = cell(row, "end_date");
    const status = cell(row, "status") ? pick(statuses, cell(row, "status")) : undefined;
    const offer = cell(row, "offer") ? pick(offers, cell(row, "offer")) : undefined;
    const skip = (note: string): void => {
      lines.push({ line, label: name || "(geen naam)", action: "skipped", note });
    };
    if (!name || name.length > 120) return skip("Naam ontbreekt of is te lang");
    if (email && !emailOk(email)) return skip("E-mailadres is niet geldig");
    if (cell(row, "status") && !status) return skip(`Status "${cell(row, "status")}" bestaat niet`);
    if (cell(row, "offer") && !offer) return skip(`Aanbod "${cell(row, "offer")}" bestaat niet`);
    const bad = dateProblem("Startdatum", start) || dateProblem("Einddatum", end);
    if (bad) return skip(bad);
    if (start && end && end < start) return skip("Einddatum ligt voor de startdatum");

    let found = matchPerson(name, email, clients);
    if (found.kind === "doubt") {
      const answer = ctx.decisions[String(line)];
      if (answer === "skip") return skip("Overgeslagen op jouw keuze");
      const chosen = found.candidates.find((c) => `use:${c.id}` === answer);
      if (chosen) found = { kind: "match", id: chosen.id };
      else if (answer === "new") found = { kind: "none" };
      else {
        doubts.push({
          key: String(line),
          line,
          question: `${name}${email ? ` (${email})` : ""}: is dit dezelfde klant?`,
          options: [
            ...found.candidates.map((c) => ({ value: `use:${c.id}`, label: `Ja, ${describe(c)}` })),
            { value: "new", label: "Nee, nieuwe klant" },
            { value: "skip", label: "Sla deze regel over" },
          ],
        });
        lines.push({ line, label: name, action: "doubt", note: "Wacht op jouw keuze" });
        return;
      }
    }
    const notes: string[] = [];
    let action: ImportLine["action"] = "skipped";
    let client: (typeof clients)[number];
    if (found.kind === "match") {
      const id = found.id;
      client = clients.find((c) => c.id === id) as (typeof clients)[number];
      const v: Record<string, unknown> = {};
      if (sameKey(client.name) !== sameKey(name)) v["name"] = name;
      if (email && client.email !== email) {
        if (clients.some((c) => c.id !== client.id && c.email === email))
          return skip("Dit e-mailadres hoort al bij een andere klant");
        v["email"] = email;
      }
      if (status && client.status !== status) v["status"] = status;
      if (Object.keys(v).length) {
        ops.push({ t: "hq_clients", a: "update", id: client.id, v });
        Object.assign(client, v);
        action = "updated";
        notes.push("Klantgegevens aangevuld");
      }
    } else {
      client = { id: ctx.newId(), name, email: email || null, status: status ?? "Nieuw" };
      // The database links a lead with this e-mail address by itself; logging its status keeps undo exact.
      for (const l of leads)
        if (email && l.email === email && !l.client_id) {
          if (l.status !== "Klant geworden")
            ops.push({ t: "hq_leads", a: "update", id: l.id, v: { status: "Klant geworden" } });
          l.client_id = client.id;
          l.status = "Klant geworden";
        }
      ops.push({
        t: "hq_clients",
        a: "insert",
        id: client.id,
        v: { name, email: email || null, ...(status ? { status } : {}) },
      });
      clients.push(client);
      action = "new";
      notes.push("Nieuwe klant");
    }
    if (offer || start || end) {
      const wanted = offer ?? UNKNOWN;
      const own = purchases.filter(
        (p) => p.client_id === client.id && (p.offer === wanted || p.offer === UNKNOWN || wanted === UNKNOWN),
      );
      const match =
        own.find((p) => (p.start_date ?? "") === start) ?? own.find((p) => !p.start_date || !start);
      if (match) {
        const v: Record<string, unknown> = {};
        if (offer && match.offer !== offer) v["offer"] = offer;
        if (start && match.start_date !== start) v["start_date"] = start;
        if (end && match.end_date !== end) v["end_date"] = end;
        const newStart = start || match.start_date;
        const newEnd = end || match.end_date;
        if (newStart && newEnd && newEnd < newStart) return skip("Einddatum ligt voor de bestaande startdatum");
        if (Object.keys(v).length) {
          ops.push({ t: "hq_purchases", a: "update", id: match.id, v });
          Object.assign(match, v);
          if (action === "skipped") action = "updated";
          notes.push("Aankoop aangevuld");
        }
      } else {
        const id = ctx.newId();
        const v = {
          client_id: client.id,
          offer: wanted,
          start_date: start || null,
          end_date: end || null,
          payment_status: UNKNOWN,
        };
        ops.push({ t: "hq_purchases", a: "insert", id, v });
        purchases.push({ id, ...v });
        if (action === "skipped") action = "updated";
        notes.push(`Aankoop in tijdlijn: ${offerLabel(wanted)}`);
      }
    }
    lines.push({ line, label: name, action, note: notes.join(" · ") || "Staat er al" });
  });
  return finish(ops, lines, doubts);
}

export function planLeads(rows: ImportRow[], state: ImportState, ctx: Context): ImportPlan {
  const leads = state.leads.map((l) => ({ ...l }));
  const downloads = state.downloads.map((d) => ({ ...d }));
  const leadDownloads = state.leadDownloads.map((d) => ({ ...d }));
  const ops: ImportOp[] = [];
  const lines: ImportLine[] = [];
  const doubts: ImportDoubt[] = [];
  rows.forEach((row, i) => {
    const line = i + 2;
    const name = cell(row, "name");
    const email = cell(row, "email").toLowerCase();
    const instagram = cell(row, "instagram").replace(/^@+/, "");
    const kind = cell(row, "kind");
    const warmth = cell(row, "warmth") ? pick(["Koud", "Lauw", "Warm", "Heet"] as const, cell(row, "warmth")) : undefined;
    const names = list(cell(row, "downloads"));
    const bought = list(cell(row, "bought"));
    const lastRequest = cell(row, "last_request");
    const lastBought = cell(row, "last_bought");
    const archived = sameKey(cell(row, "archived"));
    const skip = (note: string): void => {
      lines.push({ line, label: name || "(geen naam)", action: "skipped", note });
    };
    if (!name || name.length > 120) return skip("Naam ontbreekt of is te lang");
    if (email && !emailOk(email)) return skip("E-mailadres is niet geldig");
    if (instagram.length > 60) return skip("Instagramnaam is te lang");
    if (kind.length > 40) return skip("Type is te lang");
    if (cell(row, "warmth") && !warmth) return skip(`Warmte "${cell(row, "warmth")}" bestaat niet`);
    if (archived && archived !== "ja") return skip('Gearchiveerd moet "ja" of leeg zijn');
    if (names.some((n) => n.length > 80)) return skip("Een downloadnaam is te lang");
    const bad = dateProblem("Laatste aanvraag", lastRequest) || dateProblem("Laatste aankoop", lastBought);
    if (bad) return skip(bad);

    let found = matchPerson(name, email, leads);
    if (found.kind === "doubt") {
      const answer = ctx.decisions[String(line)];
      if (answer === "skip") return skip("Overgeslagen op jouw keuze");
      const chosen = found.candidates.find((c) => `use:${c.id}` === answer);
      if (chosen) found = { kind: "match", id: chosen.id };
      else if (answer === "new") found = { kind: "none" };
      else {
        doubts.push({
          key: String(line),
          line,
          question: `${name}${email ? ` (${email})` : ""}: is dit dezelfde lead?`,
          options: [
            ...found.candidates.map((c) => ({ value: `use:${c.id}`, label: `Ja, ${describe(c)}` })),
            { value: "new", label: "Nee, nieuwe lead" },
            { value: "skip", label: "Sla deze regel over" },
          ],
        });
        lines.push({ line, label: name, action: "doubt", note: "Wacht op jouw keuze" });
        return;
      }
    }
    const existing = found.kind === "match" ? leads.find((l) => l.id === (found as { id: string }).id) : undefined;
    if (found.kind === "none" && email && leads.some((l) => l.email === email))
      return skip("Dit e-mailadres hoort al bij een andere lead");

    // Same e-mail address as a client, otherwise the same name.
    let clientId = existing?.client_id ?? null;
    let linked = false;
    if (!clientId) {
      let client = matchPerson(name, email, state.clients);
      if (client.kind === "doubt") {
        const key = `${line}:klant`;
        const answer = ctx.decisions[key];
        const chosen = client.candidates.find((c) => `use:${c.id}` === answer);
        if (chosen) client = { kind: "match", id: chosen.id };
        else if (answer === "none") client = { kind: "none" };
        else {
          doubts.push({
            key,
            line,
            question: `${name}${email ? ` (${email})` : ""}: is dit deze klant in je dashboard?`,
            options: [
              ...client.candidates.map((c) => ({ value: `use:${c.id}`, label: `Ja, koppel aan ${describe(c)}` })),
              { value: "none", label: "Nee, niet koppelen" },
            ],
          });
          lines.push({ line, label: name, action: "doubt", note: "Wacht op jouw keuze" });
          return;
        }
      }
      if (client.kind === "match") {
        clientId = client.id;
        linked = true;
      }
    }
    const status =
      archived === "ja"
        ? "Afgesloten"
        : clientId || ["klant", "oud-klant"].includes(sameKey(kind))
          ? "Klant geworden"
          : "Open";
    const notes: string[] = [];
    let action: ImportLine["action"] = "skipped";
    let leadId: string;
    if (existing) {
      leadId = existing.id;
      const v: Record<string, unknown> = {};
      if (sameKey(existing.name) !== sameKey(name)) v["name"] = name;
      if (email && existing.email !== email) v["email"] = email;
      if (instagram && existing.instagram !== instagram) v["instagram"] = instagram;
      if (kind && existing.kind !== kind) v["kind"] = kind;
      if (warmth && existing.warmth !== warmth) v["warmth"] = warmth;
      if (lastBought && existing.last_bought !== lastBought) v["last_bought"] = lastBought;
      const all = [...existing.bought, ...bought.filter((b) => !existing.bought.some((e) => sameKey(e) === sameKey(b)))];
      if (all.length !== existing.bought.length) v["bought"] = all;
      if (linked) v["client_id"] = clientId;
      // An empty "gearchiveerd" never reopens a lead.
      if (status !== "Open" && existing.status !== status && existing.status !== "Afgesloten") v["status"] = status;
      if (Object.keys(v).length) {
        ops.push({ t: "hq_leads", a: "update", id: leadId, v });
        Object.assign(existing, v);
        action = "updated";
        notes.push(linked ? "Aangevuld en gekoppeld aan klant" : "Leadgegevens aangevuld");
      }
    } else {
      leadId = ctx.newId();
      const latest = [lastRequest, lastBought].filter(Boolean).sort().pop();
      const v = {
        name,
        email: email || null,
        instagram,
        kind: kind || null,
        ...(warmth ? { warmth } : {}),
        status,
        client_id: clientId,
        bought,
        last_bought: lastBought || null,
        ...(names.length ? { channel: "Gratis download" } : {}),
        ...(latest ? { last_activity: `${latest}T12:00:00Z` } : {}),
      };
      ops.push({ t: "hq_leads", a: "insert", id: leadId, v });
      leads.push({
        id: leadId,
        name,
        email: email || null,
        instagram,
        warmth: warmth ?? "Koud",
        status,
        client_id: clientId,
        kind: kind || null,
        bought,
        last_bought: lastBought || null,
      });
      action = "new";
      notes.push(clientId ? "Nieuwe lead, gekoppeld aan klant" : "Nieuwe lead");
    }
    // The file holds one date per lead, so only a single download gets it.
    const requested = names.length === 1 && lastRequest ? `${lastRequest}T12:00:00+00:00` : null;
    let added = 0;
    for (const n of names) {
      let download = downloads.find((d) => sameKey(d.name) === sameKey(n));
      if (!download) {
        download = { id: ctx.newId(), name: n };
        ops.push({ t: "hq_downloads", a: "insert", id: download.id, v: { name: n } });
        downloads.push(download);
      }
      const downloadId = download.id;
      const have = leadDownloads.find((d) => d.lead_id === leadId && d.download_id === downloadId);
      if (have) {
        if (requested && !have.requested_at) {
          ops.push({ t: "hq_lead_downloads", a: "update", id: have.id, v: { requested_at: requested } });
          have.requested_at = requested;
          added++;
        }
        continue;
      }
      const id = ctx.newId();
      const v = { lead_id: leadId, download_id: downloadId, requested_at: requested };
      ops.push({ t: "hq_lead_downloads", a: "insert", id, v });
      leadDownloads.push({ id, ...v });
      added++;
    }
    if (added) {
      if (action === "skipped") action = "updated";
      notes.push(`${added} ${added === 1 ? "download" : "downloads"}`);
    }
    lines.push({ line, label: name, action, note: notes.join(" · ") || "Staat er al" });
  });
  return finish(ops, lines, doubts);
}

export function planTasks(rows: ImportRow[], state: ImportState, ctx: Context): ImportPlan {
  const ops: ImportOp[] = [];
  const lines: ImportLine[] = [];
  const doubts: ImportDoubt[] = [];
  // A second upload meets the tasks of the first one, in order.
  const waiting = new Map<string, ImportState["tasks"]>();
  const keyOf = (title: string, client: string | null) => `${sameKey(title)}|${client ?? ""}`;
  for (const t of state.tasks) {
    const k = keyOf(t.title, t.client_id);
    waiting.set(k, [...(waiting.get(k) ?? []), t]);
  }
  rows.forEach((row, i) => {
    const line = i + 2;
    const title = cell(row, "title");
    const clientName = cell(row, "client");
    const planned = cell(row, "planned_date");
    const deadline = cell(row, "deadline");
    const estimate = cell(row, "estimate") ? pick(estimates, cell(row, "estimate")) : undefined;
    const status = cell(row, "status") ? pick(taskStatuses, cell(row, "status")) : undefined;
    const skip = (note: string): void => {
      lines.push({ line, label: title || "(geen naam)", action: "skipped", note });
    };
    if (!title || title.length > 200) return skip("Naam ontbreekt of is te lang");
    if (cell(row, "estimate") && !estimate) return skip(`Geschatte tijd "${cell(row, "estimate")}" bestaat niet`);
    if (cell(row, "status") && !status) return skip(`Status "${cell(row, "status")}" bestaat niet`);
    const bad = dateProblem("Geplande datum", planned) || dateProblem("Deadline", deadline);
    if (bad) return skip(bad);

    let clientId: string | null = null;
    if (clientName) {
      const named = state.clients.filter(
        (c) => sameKey(c.name) === sameKey(clientName) || c.email === clientName.toLowerCase(),
      );
      const only = named.length === 1 ? named[0] : undefined;
      if (only) clientId = only.id;
      else {
        const answer = ctx.decisions[String(line)];
        if (answer === "skip") return skip("Overgeslagen op jouw keuze");
        const chosen = named.find((c) => `use:${c.id}` === answer);
        if (chosen) clientId = chosen.id;
        else if (answer !== "none") {
          doubts.push({
            key: String(line),
            line,
            question: named.length
              ? `Taak "${title}": welke klant is "${clientName}"?`
              : `Taak "${title}": klant "${clientName}" staat niet in je dashboard.`,
            options: [
              ...named.map((c) => ({ value: `use:${c.id}`, label: describe(c) })),
              { value: "none", label: "Importeer zonder klant" },
              { value: "skip", label: "Sla deze regel over" },
            ],
          });
          lines.push({ line, label: title, action: "doubt", note: "Wacht op jouw keuze" });
          return;
        }
      }
    }
    const done = (status ?? "To do") === "Klaar";
    const past = !!planned && planned < ctx.today;
    const date = !done && past ? ctx.today : planned || ctx.today;
    const moved = !done && past ? "Doorgeschoven naar deze week" : "";
    const existing = waiting.get(keyOf(title, clientId))?.shift();
    if (existing) {
      const v: Record<string, unknown> = {};
      if (deadline && existing.deadline !== deadline) v["deadline"] = deadline;
      if (estimate && existing.estimate !== estimate) v["estimate"] = estimate;
      // A finished task stays finished when the same file comes in again.
      const open = existing.status !== "Klaar";
      if (status && open && existing.status !== status) v["status"] = status;
      if (open && planned && existing.planned_date !== date && (!past || !existing.planned_date || existing.planned_date < ctx.today))
        v["planned_date"] = date;
      if (Object.keys(v).length) {
        ops.push({ t: "hq_tasks", a: "update", id: existing.id, v });
        lines.push({
          line,
          label: title,
          action: "updated",
          note: v["planned_date"] && moved ? moved : "Taak aangevuld",
        });
      } else lines.push({ line, label: title, action: "skipped", note: "Staat er al" });
      return;
    }
    ops.push({
      t: "hq_tasks",
      a: "insert",
      id: ctx.newId(),
      v: {
        title,
        client_id: clientId,
        planned_date: date,
        deadline: deadline || null,
        estimate: estimate ?? null,
        status: status ?? "To do",
      },
    });
    lines.push({ line, label: title, action: "new", note: moved || "Nieuwe taak" });
  });
  return finish(ops, lines, doubts);
}

export function planImport(kind: ImportKind, rows: ImportRow[], state: ImportState, ctx: Context) {
  if (kind === "klanten") return planClients(rows, state, ctx);
  if (kind === "leads") return planLeads(rows, state, ctx);
  return planTasks(rows, state, ctx);
}
