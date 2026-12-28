import { describe, expect, it } from "vitest";
import {
  capacityMonths,
  composeMail,
  firstName,
  funnel,
  mailDue,
  payout,
  quarterRange,
  testSchema,
  testState,
  vatCsv,
  vatQuarters,
  vatReminder,
} from "../hq-extras";

const lead = (over: object) => ({
  created_at: "2026-12-05T10:00:00Z",
  channel: "Instagram",
  status: "Open",
  intro_date: null,
  lost_reason: "",
  client_id: null,
  ...over,
});

describe("Van kennismaking naar klant", () => {
  it("telt per bron leads, kennismakingen, klanten en waar mensen afhaken", () => {
    const result = funnel(
      [
        lead({}),
        lead({ intro_date: "2026-12-10" }),
        lead({ intro_date: "2026-12-10", status: "Klant geworden", client_id: "c1" }),
        lead({ status: "Afgesloten", lost_reason: "Prijs" }),
        lead({ status: "Afgesloten", intro_date: "2026-12-12", lost_reason: "prijs" }),
        lead({ channel: "Website", created_at: "2026-11-03T10:00:00Z" }),
        lead({ created_at: "2025-01-03T10:00:00Z" }),
      ],
      [
        { id: "c1", created_at: "2026-12-11T10:00:00Z", channel: null },
        { id: "c2", created_at: "2026-12-20T10:00:00Z", channel: "Doorverwijzing" },
      ],
      "2026-12-28",
    );
    const instagram = result.channels.find((c) => c.key === "Instagram");
    expect(instagram).toMatchObject({ leads: 5, intros: 3, clients: 1, lostBefore: 1, lostAfter: 1, direct: 0 });
    expect(result.channels.find((c) => c.key === "Doorverwijzing")).toMatchObject({ leads: 0, direct: 1 });
    expect(result.months[0]).toMatchObject({ key: "2026-12", leads: 5, direct: 1 });
    expect(result.months[1]).toMatchObject({ key: "2026-11", leads: 1 });
    expect(result.months).toHaveLength(12);
    expect(result.reasons).toEqual([
      { reason: "Prijs", stage: "Voor de kennismaking", count: 1 },
      { reason: "prijs", stage: "Na de kennismaking", count: 1 },
    ]);
  });
});

describe("Ruimte voor nieuwe klanten", () => {
  it("rekent plek per maand uit op basis van start- en einddata", () => {
    const p = (client_id: string, start_date: string | null, end_date: string | null, offer = "Hormoontraject", status = "Actief") => ({
      client_id, offer, start_date, end_date, hq_clients: { status },
    });
    const room = capacityMonths(
      [
        p("a", "2026-10-01", "2027-01-15"),
        p("a", "2026-12-01", "2027-01-31", "Darmtraject"),
        p("b", "2027-02-10", "2027-05-10"),
        p("c", "2026-12-01", null),
        p("d", null, null),
        p("e", "2026-12-01", "2027-06-01", "Losse 1:1 call"),
        p("f", "2026-12-01", "2027-06-01", "Hormoontraject", "Gearchiveerd"),
      ],
      3,
      "2026-12-28",
    );
    expect(room.rows[0]).toEqual({ month: "2026-12", active: 2, free: 1 });
    expect(room.rows[1]).toEqual({ month: "2027-01", active: 2, free: 1 });
    expect(room.rows[2]).toEqual({ month: "2027-02", active: 2, free: 1 });
    expect(room.rows[6]).toEqual({ month: "2027-06", active: 1, free: 2 });
    expect(room.rows).toHaveLength(12);
    expect(room.undated).toBe(1);
    expect(room.openEnded).toBe(1);
  });
});

describe("Onderzoeken volgen", () => {
  const base = {
    kind: "Ontlastingsonderzoek",
    requested_on: "2026-12-01",
    kit_sent_on: null, returned_on: null, result_in_on: null, discussed_on: null,
    invoice_received_on: null, invoice_paid_on: null,
  };
  it("geeft een signaal na meer dan 3 weken op dezelfde stap", () => {
    expect(testState(base, "2026-12-22")).toMatchObject({ step: "Aangevraagd", stalled: false });
    expect(testState(base, "2026-12-23")).toMatchObject({ step: "Aangevraagd", stalled: true });
    expect(testState({ ...base, kit_sent_on: "2026-12-20" }, "2026-12-28")).toMatchObject({ step: "Kit verstuurd", since: "2026-12-20", stalled: false });
    expect(testState({ ...base, discussed_on: "2026-12-02" }, "2027-03-01")).toMatchObject({ done: true, stalled: false });
  });
  it("wacht bij bloedonderzoek ook op de betaalde factuur van Salt", () => {
    const blood = { ...base, kind: "Bloedonderzoek", discussed_on: "2026-12-02" };
    expect(testState(blood, "2026-12-28")).toMatchObject({ done: false, stalled: true });
    expect(testState({ ...blood, invoice_received_on: "2026-12-03", invoice_paid_on: "2026-12-04" }, "2027-03-01")).toMatchObject({ done: true, step: "Factuur van Salt betaald" });
  });
  it("heeft geen veld voor uitslagen en weigert een Salt-factuur bij ander onderzoek", () => {
    const input = { ...base, client_id: "00000000-0000-4000-8000-000000000000", uitslag: "x" };
    const parsed = testSchema.parse(input);
    expect(Object.keys(parsed)).not.toContain("uitslag");
    expect(testSchema.safeParse({ ...input, invoice_paid_on: "2026-12-05" }).success).toBe(false);
    expect(testSchema.safeParse({ ...input, kit_sent_on: "2026-11-30" }).success).toBe(false);
  });
});

describe("Uitbetalen en btw", () => {
  it("rekent stap voor stap: ontvangen min btw, reservering, vaste kosten en potjes", () => {
    const result = payout({ received_incl: 1210, received_excl: 1000, tax_percent: 30, costs_month: 150, deposits: 100 });
    expect(result.vat).toBe(210);
    expect(result.tax).toBe(300);
    expect(result.result).toBe(450);
    expect(result.steps.map((s) => s.amount)).toEqual([1210, -210, 1000, -300, -150, -100]);
  });
  it("telt omzet en btw per kwartaal en kent de aangiftedatum", () => {
    expect(quarterRange("2026-Q4")).toMatchObject({ from: "2026-10-01", to: "2026-12-31", deadline: "2027-01-31" });
    expect(quarterRange("2027-Q1").deadline).toBe("2027-04-30");
    const rows = vatQuarters(
      [
        { status: "Betaald", paid_at: "2026-12-31T22:30:00Z", amount_incl: 121, amount_excl: 100 },
        { status: "Betaald", paid_at: "2026-12-31T23:30:00Z", amount_incl: 242, amount_excl: 200 },
        { status: "Niet afgerond", paid_at: null, amount_incl: 500, amount_excl: 400 },
      ],
      "2027-01-05",
    );
    expect(rows[0]).toMatchObject({ quarter: "2027-Q1", excl: 200, vat: 42, incl: 242 });
    expect(rows[1]).toMatchObject({ quarter: "2026-Q4", excl: 100, vat: 21, incl: 121, orders: 1 });
    expect(rows).toHaveLength(8);
  });
  it("herinnert aan de aangifte van het afgelopen kwartaal tot die is gedaan", () => {
    expect(vatReminder([], "2027-01-05")).toMatchObject({ quarter: "2026-Q4", deadline: "2027-01-31", late: false });
    expect(vatReminder([], "2027-02-01")).toMatchObject({ late: true });
    expect(vatReminder(["2026-Q4"], "2027-01-05")).toBeNull();
  });
  it("maakt een CSV met puntkomma's en decimale komma's", () => {
    const csv = vatCsv([
      { paid_at: "2026-12-05T10:00:00Z", invoice_number: "F-1", name: "Anna; de Vries", title: "Traject", amount_excl: 100, amount_incl: 121 },
    ]);
    expect(csv.split("\r\n")[1]).toBe('2026-12-05;F-1;"Anna; de Vries";Traject;100,00;21,00;121,00');
  });
});

describe("Ochtendmail", () => {
  const settings = { mail_enabled: true, mail_days: [1, 2, 3, 4, 5], mail_hour: 7, mail_sent_on: null };
  it("is aan de beurt op een gekozen werkdag in het gekozen uur, één keer per dag", () => {
    expect(mailDue(settings, new Date("2026-12-28T06:10:00Z"))).toEqual({ today: "2026-12-28", due: true });
    expect(mailDue(settings, new Date("2026-12-28T05:59:00Z")).due).toBe(false);
    expect(mailDue(settings, new Date("2026-12-28T07:01:00Z")).due).toBe(false);
    expect(mailDue(settings, new Date("2026-12-27T06:10:00Z")).due).toBe(false);
    expect(mailDue({ ...settings, mail_sent_on: "2026-12-28" }, new Date("2026-12-28T06:10:00Z")).due).toBe(false);
    expect(mailDue({ ...settings, mail_enabled: false }, new Date("2026-12-28T06:10:00Z")).due).toBe(false);
    expect(mailDue(settings, new Date("2026-07-06T05:10:00Z")).due).toBe(true);
  });
  it("gebruikt alleen voornamen", () => {
    expect(firstName("Anna de Vries")).toBe("Anna");
    const mail = composeMail({ title: "maandag 28 dec", tasks: ["Intake (Anna)"], appointments: [], attention: [] });
    expect(mail.text).toContain("- Intake (Anna)");
    expect(mail.text).toContain("Geen afspraken vandaag.");
  });
});
