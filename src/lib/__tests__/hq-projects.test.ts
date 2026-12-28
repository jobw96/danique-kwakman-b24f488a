import { describe, expect, it } from "vitest";
import { photoPathOk, projectProgress, stepTaskTitle, yearCards } from "../hq-projects";

describe("Projecten", () => {
  it("toont x van y stappen en de eerste open stap als volgende", () => {
    const steps = [
      { id: "b", title: "Mail schrijven", position: 20, done: false, due_date: null },
      { id: "a", title: "Pagina maken", position: 10, done: true, due_date: "2027-01-05" },
      { id: "c", title: "Aankondigen", position: 30, done: false, due_date: null },
    ];
    expect(projectProgress(steps)).toMatchObject({ done: 1, total: 3, share: 33, next: { id: "b" } });
    expect(projectProgress([])).toEqual({ done: 0, total: 0, share: 0, next: null });
  });
  it("geeft de taak bij een stap de projectnaam en laat een foto alleen in de eigen map toe", () => {
    expect(stepTaskTitle("Lancering weekmenu", "Mail schrijven")).toBe("Lancering weekmenu: Mail schrijven");
    const id = "11111111-1111-4111-8111-111111111111";
    expect(photoPathOk(id, `${id}/22222222-2222-4222-8222-222222222222.webp`)).toBe(true);
    expect(photoPathOk(id, `33333333-3333-4333-8333-333333333333/22222222-2222-4222-8222-222222222222.webp`)).toBe(false);
    expect(photoPathOk(id, `${id}/../x.webp`)).toBe(false);
  });
});

describe("Jaaroverzicht", () => {
  it("vult twaalf maandkaarten met trajecten, inkomsten, lanceringen en data", () => {
    const cards = yearCards({
      year: 2027,
      today: "2027-02-10",
      purchases: [
        { offer: "Hormoontraject", start_date: "2027-01-15", end_date: "2027-04-15", hq_clients: { name: "Anna", status: "Actief" } },
        { offer: "Losse 1:1 call", start_date: "2027-01-20", end_date: null, hq_clients: { name: "Bea", status: "Actief" } },
        { offer: "Darmtraject", start_date: "2026-11-01", end_date: "2027-03-01", hq_clients: { name: "Cas", status: "Gearchiveerd" } },
      ],
      orders: [
        { status: "Betaald", paid_at: "2027-01-10T10:00:00Z", amount_incl: 200 },
        { status: "Betaald", paid_at: "2026-12-31T23:30:00Z", amount_incl: 50 },
      ],
      subscriptions: [{ amount_incl: 100, upcoming: ["2027-02-01", "2027-03-01", "2027-04-01"] }],
      projects: [{ id: "p", title: "Lancering weekmenu", category: "Lancering", key_date: "2027-03-12" }],
      dates: [{ id: "d", day: "2027-03-20", title: "Beurs" }],
    });
    expect(cards).toHaveLength(12);
    expect(cards[0]).toMatchObject({ month: "2027-01", starts: ["Anna · Hormoontraject"], received: 250, expected: 0 });
    expect(cards[0]?.dates.map((d) => d.title)).toEqual(["Btw-aangifte kwartaal 4 2026"]);
    expect(cards[1]?.expected).toBe(0);
    expect(cards[2]).toMatchObject({ expected: 100, ends: [] });
    expect(cards[2]?.launches[0]).toMatchObject({ title: "Lancering weekmenu", day: "2027-03-12" });
    expect(cards[2]?.dates.map((d) => d.title)).toEqual(["Beurs"]);
    expect(cards[3]).toMatchObject({ ends: ["Anna · Hormoontraject"], expected: 100 });
    expect(cards[3]?.dates.map((d) => d.title)).toEqual(["Btw-aangifte kwartaal 1 2027"]);
  });
});
