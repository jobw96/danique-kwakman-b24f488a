import { describe, expect, it } from "vitest";
import { emptyState, planClients, planLeads, planTasks, type ImportOp, type ImportState } from "../hq-import";

const ctx = (decisions: Record<string, string> = {}) => {
  let n = 0;
  return { decisions, today: "2026-12-28", newId: () => `id-${++n}` };
};
/** Plays the planned changes on the state, like the database does. */
function apply(state: ImportState, ops: ImportOp[]): ImportState {
  const next = structuredClone(state);
  const tables = {
    hq_clients: next.clients,
    hq_purchases: next.purchases,
    hq_leads: next.leads,
    hq_tasks: next.tasks,
    hq_downloads: next.downloads,
    hq_lead_downloads: next.leadDownloads,
  } as Record<string, { id: string }[]>;
  for (const op of ops) {
    const rows = tables[op.t] ?? [];
    if (op.a === "insert") rows.push({ status: "Nieuw", warmth: "Koud", ...op.v, id: op.id } as { id: string });
    else Object.assign(rows.find((r) => r.id === op.id) ?? {}, op.v);
  }
  return next;
}
const klant = (v: Record<string, string>) => ({ name: "", email: "", status: "", offer: "", start_date: "", end_date: "", ...v });

describe("Importeren: klanten", () => {
  const rows = [
    klant({ name: "Anna Jansen", email: "Anna@Voorbeeld.nl", status: "Actief", offer: "hormoontraject", start_date: "2027-01-04", end_date: "2027-04-05" }),
    klant({ name: "Bea de Wit", status: "Gearchiveerd", start_date: "2024-06-12", end_date: "2024-08-13" }),
    klant({ name: "Cato", status: "Nieuw" }),
  ];
  it("maakt klanten en zet aanbod en datums als aankoop in de tijdlijn, zonder iets te verzinnen", () => {
    const plan = planClients(rows, emptyState(), ctx());
    expect(plan.counts).toMatchObject({ new: 3, updated: 0, skipped: 0 });
    const purchases = plan.ops.filter((o) => o.t === "hq_purchases").map((o) => o.v);
    expect(purchases).toEqual([
      expect.objectContaining({ offer: "Hormoontraject", start_date: "2027-01-04", end_date: "2027-04-05", payment_status: "Onbekend" }),
      expect.objectContaining({ offer: "Onbekend", start_date: "2024-06-12", end_date: "2024-08-13" }),
    ]);
    const clients = plan.ops.filter((o) => o.t === "hq_clients").map((o) => o.v);
    expect(clients[0]).toMatchObject({ email: "anna@voorbeeld.nl" });
    expect(clients[1]).toMatchObject({ email: null });
  });
  it("maakt niets dubbel als hetzelfde bestand twee keer komt", () => {
    const first = planClients(rows, emptyState(), ctx());
    const again = planClients(rows, apply(emptyState(), first.ops), ctx());
    expect(again.ops).toEqual([]);
    expect(again.counts).toMatchObject({ new: 0, updated: 0, skipped: 3 });
  });
  it("koppelt op e-mail, anders op naam, en overschrijft een ingevuld veld niet met een leeg veld", () => {
    const state = emptyState();
    state.clients = [
      { id: "a", name: "Anna J.", email: "anna@voorbeeld.nl", status: "Actief" },
      { id: "b", name: "Bea de Wit", email: "bea@voorbeeld.nl", status: "Nazorg" },
    ];
    state.purchases = [{ id: "p", client_id: "b", offer: "Darmtraject", start_date: "2024-06-12", end_date: "2024-08-13" }];
    const plan = planClients(
      [klant({ name: "Anna Jansen", email: "anna@voorbeeld.nl" }), klant({ name: "bea  de wit", start_date: "2024-06-12" })],
      state,
      ctx(),
    );
    expect(plan.ops).toEqual([{ t: "hq_clients", a: "update", id: "a", v: { name: "Anna Jansen" } }]);
    expect(plan.lines[1]).toMatchObject({ action: "skipped", note: "Staat er al" });
  });
  it("vraagt het bij twijfel en doet pas iets na een keuze", () => {
    const state = emptyState();
    state.clients = [{ id: "a", name: "Anna Jansen", email: "anna@oud.nl", status: "Actief" }];
    const row = [klant({ name: "Anna Jansen", email: "anna@nieuw.nl" })];
    const open = planClients(row, state, ctx());
    expect(open.ops).toEqual([]);
    expect(open.doubts).toHaveLength(1);
    expect(planClients(row, state, ctx({ "2": "use:a" })).ops).toEqual([
      { t: "hq_clients", a: "update", id: "a", v: { email: "anna@nieuw.nl" } },
    ]);
    expect(planClients(row, state, ctx({ "2": "new" })).counts.new).toBe(1);
    expect(planClients(row, state, ctx({ "2": "skip" })).counts.skipped).toBe(1);
  });
  it("slaat een regel met een onbekende waarde over", () => {
    const plan = planClients([klant({ name: "Dee", status: "Bezig" }), klant({ name: "Eef", start_date: "12-06-2024" })], emptyState(), ctx());
    expect(plan.ops).toEqual([]);
    expect(plan.counts.skipped).toBe(2);
  });
});

const lead = (v: Record<string, string>) => ({
  name: "", email: "", instagram: "", kind: "", warmth: "", downloads: "", last_request: "", bought: "", last_bought: "", archived: "", ...v,
});
describe("Importeren: leads", () => {
  const state = () => {
    const s = emptyState();
    s.clients = [
      { id: "a", name: "Anna Jansen", email: "anna@voorbeeld.nl", status: "Actief" },
      { id: "b", name: "Bea de Wit", email: null, status: "Gearchiveerd" },
    ];
    return s;
  };
  const rows = [
    lead({ name: "Anna J", email: "anna@voorbeeld.nl", kind: "Klant", downloads: "Weekmenu; Breakfast club", last_request: "2026-06-10", bought: "Groep; E-book", last_bought: "2026-07-27" }),
    lead({ name: "Bea de Wit", email: "bea@voorbeeld.nl", kind: "Oud-klant", warmth: "Lauw" }),
    lead({ name: "Cato", instagram: "@cato", kind: "Lead", downloads: "weekmenu", last_request: "2026-04-15", archived: "ja" }),
  ];
  it("splitst downloads en aankopen op puntkomma en koppelt de lead aan de klant op e-mail, anders op naam", () => {
    const plan = planLeads(rows, state(), ctx());
    const leads = plan.ops.filter((o) => o.t === "hq_leads").map((o) => o.v);
    expect(leads[0]).toMatchObject({ client_id: "a", status: "Klant geworden", bought: ["Groep", "E-book"], last_bought: "2026-07-27" });
    expect(leads[1]).toMatchObject({ client_id: "b", status: "Klant geworden", warmth: "Lauw" });
    expect(leads[2]).toMatchObject({ client_id: null, status: "Afgesloten", instagram: "cato" });
    expect(plan.ops.filter((o) => o.t === "hq_downloads").map((o) => o.v["name"])).toEqual(["Weekmenu", "Breakfast club"]);
    const requests = plan.ops.filter((o) => o.t === "hq_lead_downloads").map((o) => o.v["requested_at"]);
    expect(requests).toEqual([null, null, "2026-04-15T12:00:00+00:00"]);
  });
  it("maakt niets dubbel bij een tweede upload", () => {
    const first = planLeads(rows, state(), ctx());
    const again = planLeads(rows, apply(state(), first.ops), ctx());
    expect(again.ops).toEqual([]);
    expect(again.counts.skipped).toBe(3);
  });
  it("vraagt of het dezelfde klant is bij dezelfde naam met een ander e-mailadres", () => {
    const row = [lead({ name: "Anna Jansen", email: "anna@anders.nl" })];
    expect(planLeads(row, state(), ctx()).doubts[0]?.key).toBe("2:klant");
    const no = planLeads(row, state(), ctx({ "2:klant": "none" }));
    expect(no.ops[0]?.v).toMatchObject({ client_id: null, status: "Open" });
  });
});

const taak = (v: Record<string, string>) => ({ title: "", client: "", planned_date: "", deadline: "", estimate: "", status: "", ...v });
describe("Importeren: taken", () => {
  const rows = [
    taak({ title: "Nieuwsbrief schrijven", planned_date: "2026-12-14", estimate: "1 uur", status: "To do" }),
    taak({ title: "Boekhouding", planned_date: "2026-12-01", status: "Klaar" }),
    taak({ title: "Planning januari", planned_date: "2027-01-04", estimate: "2+ uur" }),
  ];
  it("schuift niet-afgeronde taken uit het verleden door naar deze week en laat de rest staan", () => {
    const plan = planTasks(rows, emptyState(), ctx());
    expect(plan.ops.map((o) => o.v["planned_date"])).toEqual(["2026-12-28", "2026-12-01", "2027-01-04"]);
    expect(plan.lines[0]?.note).toBe("Doorgeschoven naar deze week");
  });
  it("maakt niets dubbel en heropent geen afgeronde taak bij een tweede upload", () => {
    const first = planTasks(rows, emptyState(), ctx());
    const state = apply(emptyState(), first.ops);
    const done = state.tasks[0];
    if (done) done.status = "Klaar";
    const again = planTasks(rows, state, ctx());
    expect(again.ops).toEqual([]);
    expect(again.counts).toMatchObject({ new: 0, updated: 0, skipped: 3 });
  });
  it("vraagt wat te doen als de klant niet in het dashboard staat", () => {
    const row = [taak({ title: "Bellen", client: "Onbekende Klant", planned_date: "2027-01-05" })];
    expect(planTasks(row, emptyState(), ctx()).doubts).toHaveLength(1);
    expect(planTasks(row, emptyState(), ctx({ "2": "none" })).ops[0]?.v).toMatchObject({ client_id: null });
  });
});
