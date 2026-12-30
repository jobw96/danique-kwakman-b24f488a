import { describe, expect, it } from "vitest";
import { groupOfferings, offeringSchema, offeringSections } from "../hq-offerings";

describe("Aanbod", () => {
  it("houdt de vier secties vast en sorteert binnen een sectie op de opgeslagen volgorde", () => {
    const groups = groupOfferings([
      { id: "b", section: "1:1 trajecten", position: 20, created_at: "2026-12-30" },
      { id: "a", section: "1:1 trajecten", position: 10, created_at: "2026-12-30" },
      { id: "c", section: "Online verkoop", position: 10, created_at: "2026-12-30" },
    ]);
    expect(groups.map((group) => group.section)).toEqual(offeringSections);
    expect(groups[0]?.items.map((item) => item.id)).toEqual(["a", "b"]);
    expect(groups[2]?.items.map((item) => item.id)).toEqual(["c"]);
  });

  it("maakt lege optionele velden leeg en accepteert alleen een volledige https-link", () => {
    const values = {
      name: "Nourish Your Body (e-book)",
      section: "Online verkoop",
      kind: "E-book",
      price: "€ 19,99",
      duration: "",
      link: "",
    };
    expect(offeringSchema.parse(values)).toMatchObject({ duration: null, link: null });
    expect(offeringSchema.safeParse({ ...values, link: "http://example.com" }).success).toBe(false);
    expect(
      offeringSchema.safeParse({ ...values, link: "https://example.com/checkout" }).success,
    ).toBe(true);
  });
});
