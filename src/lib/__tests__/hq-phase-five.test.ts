import { describe, expect, it } from "vitest";
import {
  goalProgress,
  insightTotals,
  linkWarning,
  shouldRefresh,
  tokenKind,
  weekGrowth,
  weekRange,
} from "../hq-instagram";
import { hoursSchema, hourTotals, kbSchema, parseHours } from "../hq-practice";

describe("Instagram", () => {
  it("rekent groei per week uit vanaf de laatste stand ervoor", () => {
    const days = [
      { day: "2026-12-20", followers: 3000 },
      { day: "2026-12-21", followers: 3010 },
      { day: "2026-12-27", followers: 3045 },
    ];
    expect(weekGrowth(days, "2026-12-21")).toEqual({ followers: 3045, growth: 45 });
    expect(weekGrowth(days, "2026-12-28")).toEqual({ followers: null, growth: null });
  });
  it("meet het doel van 5000 volgers", () => {
    expect(goalProgress(3000, 5000)).toEqual({ share: 60, left: 2000 });
    expect(goalProgress(5200, 5000)).toEqual({ share: 100, left: 0 });
  });
  it("vernieuwt alleen een Instagram-token, wekelijks en niet binnen 24 uur", () => {
    const now = Date.parse("2026-12-28T05:00:00Z");
    const far = "2027-02-20T00:00:00Z";
    expect(tokenKind("IGAAtest")).toBe("Instagram");
    expect(tokenKind("EAAtest")).toBe("Meta");
    expect(shouldRefresh("Instagram", "2026-12-27T12:00:00Z", null, now)).toBe(false);
    expect(shouldRefresh("Instagram", "2026-12-26T05:00:00Z", null, now)).toBe(true);
    expect(shouldRefresh("Instagram", "2026-12-25T05:00:00Z", far, now)).toBe(false);
    expect(shouldRefresh("Instagram", "2026-12-20T05:00:00Z", far, now)).toBe(true);
    expect(shouldRefresh("Meta", "2026-01-01T05:00:00Z", null, now)).toBe(false);
  });
  it("waarschuwt als de koppeling verloopt of niet meer werkt", () => {
    const now = Date.parse("2026-12-28T05:00:00Z");
    expect(linkWarning({ problem: "", token_expires_at: null }, now)).toBeNull();
    expect(linkWarning({ problem: "", token_expires_at: "2027-02-20T00:00:00Z" }, now)).toBeNull();
    expect(linkWarning({ problem: "", token_expires_at: "2027-01-02T05:00:00Z" }, now)).toContain("over 5 dagen");
    expect(linkWarning({ problem: "", token_expires_at: "2026-12-27T05:00:00Z" }, now)).toContain("verlopen");
    expect(linkWarning({ problem: "Koppeling", token_expires_at: null }, now)).toContain("werkt niet meer");
  });
  it("leest totalen en neemt de Nederlandse week als bereik", () => {
    expect(
      insightTotals({ data: [{ name: "reach", total_value: { value: 1200 } }, { name: "views", values: [{ value: 9 }] }] }),
    ).toEqual({ reach: 1200, views: 9 });
    expect(insightTotals({})).toEqual({});
    const range = weekRange("2026-12-21", Date.parse("2027-01-10T00:00:00Z"));
    expect(new Date(range.since * 1000).toISOString()).toBe("2026-12-20T23:00:00.000Z");
    expect(new Date(range.until * 1000).toISOString()).toBe("2026-12-27T22:59:59.000Z");
  });
});

describe("Gewerkte uren", () => {
  it("leest uren met komma, punt of als tijd", () => {
    expect(parseHours("7,5")).toBe(7.5);
    expect(parseHours("7:15")).toBe(7.25);
    expect(parseHours("8 uur")).toBe(8);
    expect(parseHours("veel")).toBeNull();
  });
  it("accepteert alleen kwartieren tussen 0 en 24 uur", () => {
    const base = { day: "2026-12-28", note: "" };
    expect(hoursSchema.safeParse({ ...base, hours: 7.25 }).success).toBe(true);
    expect(hoursSchema.safeParse({ ...base, hours: 7.1 }).success).toBe(false);
    expect(hoursSchema.safeParse({ ...base, hours: 0 }).success).toBe(false);
    expect(hoursSchema.safeParse({ ...base, hours: 25 }).success).toBe(false);
  });
  it("telt per week de hele week en per maand alleen die maand", () => {
    const totals = hourTotals(
      [
        { day: "2026-11-30", hours: 4 },
        { day: "2026-12-01", hours: 6 },
        { day: "2026-12-03", hours: 2.5 },
        { day: "2026-12-31", hours: 8 },
        { day: "2027-01-01", hours: 3 },
      ],
      "2026-12",
    );
    expect(totals.month).toBe(16.5);
    expect(totals.days).toBe(3);
    expect(totals.weeks[0]).toEqual({ start: "2026-11-30", week: 49, total: 12.5 });
    expect(totals.weeks.at(-1)).toEqual({ start: "2026-12-28", week: 53, total: 11 });
  });
});

describe("Kennisbank", () => {
  it("vraagt bij een snelle link een https-adres en anders een tekst", () => {
    const link = { category: "Snelle link", title: "MijnDiAd", body: "" };
    expect(kbSchema.safeParse({ ...link, url: "https://www.mijndiad.nl" }).success).toBe(true);
    expect(kbSchema.safeParse({ ...link, url: "" }).success).toBe(false);
    expect(kbSchema.safeParse({ ...link, url: "http://www.mijndiad.nl" }).success).toBe(false);
    expect(kbSchema.safeParse({ category: "Standaardtekst", title: "Welkom", body: "", url: "" }).success).toBe(false);
    expect(kbSchema.safeParse({ category: "Standaardtekst", title: "Welkom", body: "Fijn dat je er bent.", url: "" }).success).toBe(true);
  });
});
