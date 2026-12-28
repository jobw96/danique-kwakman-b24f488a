import { describe, expect, it } from "vitest";
import { distinctPersonActivity, linkPersonActivity, orderActivityKind, type PersonActivity } from "../hq-activity";
const row: PersonActivity = { id: "1", name: "Voorbeeld", email: "persoon@example.nl", client_id: null, lead_id: null, title: "Nourish your body", date: null, kind: "Aankoop", source: "Plug&Pay" };
describe("Aanvragen en kleine aankopen", () => {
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