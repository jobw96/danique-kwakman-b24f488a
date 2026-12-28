import { describe, expect, it } from "vitest";
import {
  clientSchema,
  purchaseSchema,
  mapCsvRow,
  parseCsv,
  remainingWeeks,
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
