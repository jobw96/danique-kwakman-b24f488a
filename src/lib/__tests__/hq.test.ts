import { describe, expect, it } from "vitest";
import {
  clientSchema,
  purchaseSchema,
  mapCsvRow,
  parseCsv,
  remainingWeeks,
  homeTasks,
  activeClientCount,
  homeAttention,
  clientViewStatuses,
  collaborationRows,
  collaborationStatus,
  compactPeriod,
  clientListRows,
  progressForPurchases,
} from "../hq";
const purchase = {
  client_id: "00000000-0000-4000-8000-000000000000",
  offer: "Hormoontraject",
  start_date: "2026-12-28",
  end_date: "2027-03-28",
  next_appointment: null,
  payment_status: "Openstaand",
  completed_sessions: 1,
  total_sessions: 5,
};
describe("Danique HQ bedrijfsregels", () => {
  it("houdt eerdere trajecten gearchiveerd en een volgend traject actief voor dezelfde klant", () => {
    const p = { ...purchase, id: "a", hq_clients: { name: "Voorbeeld", status: "Actief" } };
    expect(collaborationStatus({ ...p, end_date: "2026-12-27" }, "2026-12-28")).toBe("Gearchiveerd");
    expect(collaborationStatus({ ...p, end_date: "2026-12-28" }, "2026-12-28")).toBe("Actief");
    expect(collaborationStatus({ ...p, start_date: "2027-01-03", end_date: null }, "2026-12-28")).toBe("Actief");
    expect(collaborationStatus({ ...p, hq_clients: { name: "Voorbeeld", status: "Gearchiveerd" } }, "2026-12-28")).toBe("Gearchiveerd");
  });
  it("toont compacte periodes zonder ontbrekende datums te verzinnen", () => {
    expect(compactPeriod("2027-01-03", "2027-04-03")).toBe("3 jan - 3 april");
    expect(compactPeriod("2027-01-03", "2027-04-03", true)).toBe("3 jan 2027 - 3 april 2027");
    expect(compactPeriod("2026-12-03", "2027-04-03")).toBe("3 dec 2026 - 3 april 2027");
    expect(compactPeriod("2027-01-03", null)).toBe("Vanaf 3 jan");
    expect(compactPeriod(null, "2027-04-03")).toBe("Tot 3 april");
    expect(compactPeriod(null, null)).toBe("Datums nog niet ingesteld");
  });
  it("houdt twee trajecten van dezelfde klant als afzonderlijke samenwerkingen", () => {
    const first = { ...purchase, id: "a", hq_clients: { name: "Voorbeeld", status: "Actief" } };
    const second = { ...first, id: "b", offer: "Darmtraject", start_date: "2027-04-01" };
    expect(collaborationRows([first, second], "").map((p) => p.id)).toEqual(["b", "a"]);
    expect(collaborationRows([first, second], "voorbeeld", "Darmtraject").map((p) => p.id)).toEqual(["b"]);
  });
  it("zet samenwerkingen van nieuwst naar oud, ongeacht de naam", () => {
    const older = { ...purchase, id: "c", start_date: "2026-01-05", hq_clients: { name: "Zoya", status: "Actief" } };
    const newer = { ...purchase, id: "d", start_date: "2027-06-01", hq_clients: { name: "Aap", status: "Actief" } };
    const undated = { ...purchase, id: "e", start_date: null, hq_clients: { name: "Mim", status: "Actief" } };
    expect(collaborationRows([older, undated, newer], "").map((p) => p.id)).toEqual(["d", "c", "e"]);
  });
  it("toont hetzelfde traject één keer per klant en sorteert op startdatum", () => {
    const client = { id: "client-a", name: "Amber", status: "Actief" };
    const other = { id: "client-b", name: "Bert", status: "Nieuw" };
    const imported = { ...purchase, id: "imported", client_id: client.id, start_date: "2026-12-21", hq_clients: { name: client.name, status: client.status } };
    const order = { ...imported, id: "order", start_date: null, end_date: null };
    const newer = { ...imported, id: "newer", client_id: other.id, start_date: "2027-01-03", hq_clients: { name: other.name, status: other.status } };
    const rows = clientListRows([client, other], [imported, order, newer]);
    expect(rows.map((row) => row.purchase?.id)).toEqual(["newer", "imported"]);
    expect(rows[1]?.purchases.map((row) => row.id)).toEqual(["imported", "order"]);
  });
  it("houdt een klant zonder traject in de lijst en kiest een beschikbare checklist", () => {
    const client = { id: "client-a", name: "Amber", status: "Actief" };
    expect(clientListRows([client], [])).toEqual([{ client, purchase: null, purchases: [] }]);
    const first = { ...purchase, id: "dated", hq_clients: { name: client.name, status: client.status } };
    const second = { ...first, id: "with-progress", start_date: null };
    const progress = [
      { purchase_id: "with-progress", done: 3, total: 18 },
      { purchase_id: "dated", done: 1, total: 18 },
    ];
    expect(progressForPurchases([first, second], progress)?.purchase_id).toBe("dated");
    expect(progressForPurchases([second], progress)?.done).toBe(3);
  });
  it("neemt nieuwe klanten mee in actieve klanten en toont iedereen bij alle klanten", () => {
    expect(clientViewStatuses("Actieve klanten")).toEqual(["Nieuw", "Actief"]);
    expect(clientViewStatuses("Alle klanten")).toEqual([]);
    expect(clientViewStatuses("Nazorg")).toEqual(["Nazorg"]);
    expect(clientViewStatuses("Gearchiveerd")).toEqual(["Gearchiveerd"]);
  });
  it("telt nieuwe klanten mee bij actieve klanten op de startpagina", () => {
    const rows = [
      { status: "Nieuw", count: 3 }, { status: "Actief", count: 4 },
      { status: "Nazorg", count: 5 }, { status: "Gearchiveerd", count: 6 },
    ];
    expect(activeClientCount(rows)).toBe(7);
  });
  it("toont op de startpagina maximaal drie taken in totaal, ook met oudere taken", () => {
    const tasks = Array.from({ length: 8 }, (_, i) => ({
      title: `Taak ${i}`, status: "To do", planned_date: i < 3 ? "2026-12-27" : "2026-12-28",
    }));
    expect(homeTasks(tasks).map((task) => task.title)).toEqual(["Taak 0", "Taak 1", "Taak 2"]);
    expect(homeTasks(tasks.slice(0, 2))).toHaveLength(2);
  });
  it("toont op de startpagina maximaal drie aandachtspunten", () => {
    const items = Array.from({ length: 6 }, (_, i) => ({ key: `s${i}`, label: `Punt ${i}` }));
    expect(homeAttention(items).map((item) => item.key)).toEqual(["s0", "s1", "s2"]);
    expect(homeAttention(items.slice(0, 2))).toHaveLength(2);
  });
  it("normaliseert e-mail voor één klant met meerdere aankopen", () =>
    expect(
      clientSchema.parse({ name: "Danique", email: " INFO@DANIQUEKWAKMAN.NL " })
        .email,
    ).toBe("info@daniquekwakman.nl"));
  it("beperkt een losse call tot één afspraak", () =>
    expect(
      purchaseSchema.safeParse({
        ...purchase,
        offer: "Losse 1:1 call",
        total_sessions: 2,
      }).success,
    ).toBe(false));
  it("staat één losse call toe", () =>
    expect(
      purchaseSchema.safeParse({
        ...purchase,
        offer: "Losse 1:1 call",
        total_sessions: 1,
      }).success,
    ).toBe(true));
  it("weigert voortgang boven het aantal afspraken", () =>
    expect(
      purchaseSchema.safeParse({ ...purchase, completed_sessions: 6 }).success,
    ).toBe(false));
  it("weigert een einddatum voor de start", () =>
    expect(
      purchaseSchema.safeParse({ ...purchase, end_date: "2026-12-01" }).success,
    ).toBe(false));
  it("weigert een ongeldige kalenderdatum zonder te crashen", () =>
    expect(
      purchaseSchema.safeParse({ ...purchase, end_date: "2027-02-30" }).success,
    ).toBe(false));
  it("neemt de volgende afspraak mee uit gekoppelde CSV-kolommen", () =>
    expect(
      mapCsvRow(["Test", "test@example.test", "2027-01-04T10:00:00+01:00"], {
        name: "0", email: "1", next_appointment: "2",
      }).next_appointment,
    ).toBe("2027-01-04T10:00:00+01:00"));
  it("toont resterende weken en geen negatieve weken", () => {
    expect(remainingWeeks("2027-01-11", "2026-12-28")).toBe(2);
    expect(remainingWeeks("2026-12-01", "2026-12-28")).toBe(0);
    expect(remainingWeeks(null, "2026-12-28")).toBeNull();
  });
  it("leest puntkomma, BOM, quotes en regeleinden uit een Notion export", () =>
    expect(
      parseCsv('\uFEFFNaam;E-mail\r\n"Test; klant";test@example.test\r\n').rows,
    ).toEqual([["Test; klant", "test@example.test"]]));
  it("importeert geen onbekende of medische kolommen", () =>
    expect(
      mapCsvRow(["Test", "test@example.test", "Medische inhoud"], {
        name: "0",
        email: "1",
        notes: "2",
      } as never),
    ).toEqual({
      name: "Test",
      email: "test@example.test",
      phone: "",
      status: "Nieuw",
    }));
  it("weigert ongeldig klantadres vóór import", () =>
    expect(() =>
      mapCsvRow(["Test", "geen-adres"], { name: "0", email: "1" }),
    ).toThrow());
  it("weigert onvolledige CSV quotes", () =>
    expect(() => parseCsv('Naam,E-mail\n"Test,test@example.test')).toThrow());
  it("weigert meer dan 200 importregels", () =>
    expect(() =>
      parseCsv(
        "Naam,E-mail\n" +
          Array.from(
            { length: 201 },
            (_, i) => `Test ${i},test${i}@example.test`,
          ).join("\n"),
      ),
    ).toThrow());
});

import {
  attentionItems,
  amsterdamStart,
  isoWeek,
  mondayOf,
  nextWeekStart,
  previousWeekStart,
  sortTasks,
  taskSchema,
  taskMoveSchema,
  type HQPurchaseRow,
} from "../hq";
const row = (over: Partial<HQPurchaseRow> & { status?: string }): HQPurchaseRow => ({
  id: "p1",
  client_id: "c1",
  offer: "Hormoontraject",
  start_date: "2026-12-01",
  end_date: "2027-06-01",
  next_appointment: "2027-01-10T09:00:00.000Z",
  payment_status: "Betaald",
  completed_sessions: 1,
  total_sessions: 5,
  hq_clients: { name: "Klant", status: over.status ?? "Actief" },
  ...over,
});
const labels = (rows: HQPurchaseRow[]) =>
  attentionItems(rows, [], "2026-12-28", "2026-12-28T12:00:00.000Z").map(
    (a) => a.label,
  );
describe("Danique HQ fase 2", () => {
  it("bewaart een taak zonder datum en accepteert een latere planning", () => {
    const task = {
      title: "Bellen",
      client_id: null,
      planned_date: "",
      deadline: "",
      estimate: null,
      status: "To do",
    };
    expect(taskSchema.parse(task).planned_date).toBeNull();
    expect(taskSchema.parse({ ...task, planned_date: null }).planned_date).toBeNull();
    expect(taskSchema.safeParse({ ...task, planned_date: "2027-02-30" }).success).toBe(false);
    expect(
      taskSchema.safeParse({ ...task, planned_date: "2026-12-28" }).success,
    ).toBe(true);
  });
  it("verplaatst een taak met alleen een geldige nieuwe datum", () => {
    const id = "00000000-0000-0000-0000-000000000001";
    expect(
      taskMoveSchema.safeParse({ id, planned_date: "2026-12-30" }).success,
    ).toBe(true);
    expect(taskMoveSchema.safeParse({ id, planned_date: "" }).success).toBe(
      false,
    );
  });
  it("zet afgeronde taken onderaan", () =>
    expect(
      sortTasks([
        { status: "Klaar", planned_date: "2026-12-01", title: "a" },
        { status: "Wachten", planned_date: "2026-12-05", title: "b" },
        { status: "To do", planned_date: "2026-12-03", title: "c" },
      ]).map((t) => t.title),
    ).toEqual(["c", "b", "a"]));
  it("neemt taken zonder datum mee zonder gedateerde of afgeronde taken te verliezen", () => {
    expect(sortTasks([
      { status: "To do", planned_date: null, title: "Nog plannen" },
      { status: "Klaar", planned_date: "2026-12-01", title: "Afgerond" },
      { status: "To do", planned_date: "2026-12-31", title: "Vandaag" },
    ]).map((t) => t.title)).toEqual(["Vandaag", "Nog plannen", "Afgerond"]);
  });
  it("plant op zondag de week die maandag begint", () => {
    expect(nextWeekStart("2026-12-27")).toBe("2026-12-28");
    expect(mondayOf("2026-12-27")).toBe("2026-12-21");
    expect(previousWeekStart("2026-12-28")).toBe("2026-12-21");
  });
  it("rekent met ISO-weken rond de jaarwisseling", () => {
    expect(isoWeek("2026-12-28")).toEqual({ year: 2026, week: 53 });
    expect(isoWeek("2027-01-04")).toEqual({ year: 2027, week: 1 });
  });
  it("begint een Nederlandse dag in winter- en zomertijd op middernacht", () => {
    expect(amsterdamStart("2026-12-28")).toBe("2026-12-27T23:00:00.000Z");
    expect(amsterdamStart("2026-07-01")).toBe("2026-06-30T22:00:00.000Z");
  });
  it("meldt een mislukte betaling als eerste", () =>
    expect(
      labels([
        row({ payment_status: "Openstaand" }),
        row({ id: "p2", payment_status: "Mislukt" }),
      ]),
    ).toEqual(["Betaling mislukt", "Betaling openstaand"]));
  it("meldt een actieve klant zonder volgende afspraak", () => {
    expect(labels([row({ next_appointment: null })])).toEqual([
      "Actief zonder volgende afspraak",
    ]);
    expect(labels([row({ next_appointment: "2026-12-20T09:00:00.000Z" })])).toEqual(
      ["Actief zonder volgende afspraak"],
    );
    expect(labels([row({})])).toEqual([]);
  });
  it("meldt een traject dat binnen 4 weken eindigt, niet daarna", () => {
    expect(labels([row({ end_date: "2027-01-25" })])).toEqual([
      "Einde binnen 4 weken: nazorg of verlenging bespreken",
    ]);
    expect(labels([row({ end_date: "2027-01-26" })])).toEqual([]);
  });
  it("meldt een aankoop zonder start of afspraak en slaat archief over", () => {
    expect(
      labels([row({ status: "Nieuw", start_date: null, next_appointment: null })]),
    ).toEqual(["Aankoop zonder startdatum", "Aankoop zonder afspraak"]);
    expect(
      labels([
        row({ status: "Gearchiveerd", payment_status: "Mislukt", start_date: null }),
      ]),
    ).toEqual([]);
  });
  it("meldt alleen taken waarvan de deadline voorbij is", () =>
    expect(
      attentionItems(
        [],
        [
          { id: "t1", title: "Factuur", deadline: "2026-12-27", client_id: null, hq_clients: null },
          { id: "t2", title: "Mail", deadline: "2026-12-28", client_id: null, hq_clients: null },
        ],
        "2026-12-28",
        "2026-12-28T12:00:00.000Z",
      ).map((a) => a.detail),
    ).toEqual(["Factuur"]));
});
