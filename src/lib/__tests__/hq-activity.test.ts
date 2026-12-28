import { describe, expect, it } from "vitest";
import { activityOfKind, homeNews, isNewActivity, distinctPersonActivity, linkPersonActivity, orderActivityKind, type PersonActivity } from "../hq-activity";
const row: PersonActivity = { id: "1", name: "Voorbeeld", email: "persoon@example.nl", client_id: null, lead_id: null, title: "Nourish your body", date: null, kind: "Aankoop", source: "Plug&Pay" };
describe("Aanvragen en kleine aankopen", () => {
  it("scheidt aanvragen en aankopen met de nieuwste datum bovenaan", () => {
    const items = [{ ...row, id: "oud", date: "2026-01-01" }, { ...row, id: "aanvraag", kind: "Aanvraag" as const }, { ...row, id: "nieuw", date: "2026-12-28" }];
    expect(activityOfKind(items, "Aankoop").map((item) => item.id)).toEqual(["nieuw", "oud"]);
    expect(activityOfKind(items, "Aanvraag").map((item) => item.id)).toEqual(["aanvraag"]);
  });
  it("toont bij Nieuw op de startpagina maximaal vijf nieuwe aanvragen of aankopen, nieuwste eerst", () => {
    const items = [
      ...Array.from({ length: 7 }, (_, i) => ({ ...row, id: `n${i}`, date: `2026-12-2${i}` })),
      { ...row, id: "oud", date: "2026-10-01" }, { ...row, id: "onbekend", date: null },
    ];
    expect(homeNews(items, "2026-12-28").map((item) => item.id)).toEqual(["n6", "n5", "n4", "n3", "n2"]);
  });
  it("markeert alleen aanvragen of aankopen van de laatste dertig dagen als nieuw", () => {
    expect(isNewActivity("2026-11-29", "2026-12-28")).toBe(true);
    expect(isNewActivity("2026-11-28", "2026-12-28")).toBe(false);
    expect(isNewActivity("2026-12-28", "2026-12-28")).toBe(true);
    expect(isNewActivity("2026-12-29", "2026-12-28")).toBe(false);
    expect(isNewActivity(null, "2026-12-28")).toBe(false);
    expect(isNewActivity("2026-11-28T23:30:00Z", "2026-12-28")).toBe(true);
  });
  it("toont een gratis checkout als aanvraag en een betaald product als aankoop", () => {
    expect(orderActivityKind(0)).toBe("Aanvraag");
    expect(orderActivityKind(39.99)).toBe("Aankoop");
  });
  it("koppelt op e-mail zonder een klant of traject aan te maken", () => {
    expect(linkPersonActivity([row], [{ id: "klant", name: "Andere naam", email: "PERSOON@example.nl" }])[0]?.client_id).toBe("klant");
  });
  it("koppelt zonder e-mail alleen op een unieke naam", () => {
    const clients = [{ id: "a", name: "Voorbeeld", email: null }];
    expect(linkPersonActivity([{ ...row, email: null }], clients)[0]?.client_id).toBe("a");
    expect(linkPersonActivity([{ ...row, email: null }], [...clients, { ...clients[0]!, id: "b" }])[0]?.client_id).toBeNull();
    expect(linkPersonActivity([row], clients)[0]?.client_id).toBe("a");
    expect(linkPersonActivity([row], [{ ...clients[0]!, email: "anders@example.nl" }])[0]?.client_id).toBeNull();
  });
  it("toont een geïmporteerde aankoop niet dubbel naast dezelfde Plug&Pay-aankoop", () => {
    expect(distinctPersonActivity([row, { ...row, id: "2", source: "Import" }])).toEqual([row]);
    expect(distinctPersonActivity([row, { ...row, id: "2", source: "Import", title: "Ander boek" }])).toHaveLength(2);
  });
});