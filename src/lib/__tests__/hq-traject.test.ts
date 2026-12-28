import { describe, expect, it } from "vitest";
import { isLate, needsPlanning, stepsByPhase, trajectAttention, trajectName, trajectOffers, trajectProgress, whenLabel } from "../hq-traject";

const step = (position: number, kind: string, done: boolean, due_date: string | null = null) => ({
  id: `s${position}`,
  purchase_id: "p1",
  client_id: "c1",
  client: "Emma",
  position,
  phase: position < 3 ? "Onboarding" : "Tijdens het traject",
  title: `Stap ${position}`,
  kind,
  due_date,
  done,
  optional: false,
});

describe("checklist 1:1 hormoontraject", () => {
  it("telt de voortgang en noemt de eerste open stap als volgende stap", () => {
    const steps = [step(3, "Ik", false), step(1, "Klant", true), step(2, "Ik", true)];
    const progress = trajectProgress(steps);
    expect([progress.done, progress.total, progress.next?.title]).toEqual([2, 3, "Stap 3"]);
    expect(trajectProgress([step(1, "Ik", true)]).next).toBeNull();
  });
  it("laat een optionele stap de voortgang en de volgende stap niet tegenhouden", () => {
    const optional = { ...step(2, "Ik", false), optional: true };
    const open = trajectProgress([step(1, "Ik", true), optional, step(3, "Ik", false)]);
    expect([open.done, open.total, open.next?.title]).toEqual([1, 2, "Stap 3"]);
    const ticked = trajectProgress([step(1, "Ik", true), { ...optional, done: true }, step(3, "Ik", true)]);
    expect([ticked.done, ticked.total, ticked.next]).toEqual([3, 3, null]);
  });
  it("geeft elk traject met een vaste checklist zijn eigen naam", () => {
    expect(trajectOffers).toEqual(["Hormoontraject", "Mommy (to be)", "Darmtraject"]);
    expect(trajectName("Darmtraject")).toBe("1:1 darmtraject");
    expect(trajectName("Mommy (to be)")).toBe("1:1 Mommy (to be) traject");
  });
  it("vraagt alleen eigen stappen en afspraken zonder datum in te plannen", () => {
    expect(needsPlanning(step(1, "Ik", false))).toBe(true);
    expect(needsPlanning(step(1, "Afspraak", false))).toBe(true);
    expect(needsPlanning(step(1, "Klant", false))).toBe(false);
    expect(needsPlanning(step(1, "Automatisch", false))).toBe(false);
    expect(needsPlanning(step(1, "Ik", false, "2027-01-04"))).toBe(false);
    expect(needsPlanning(step(1, "Ik", true))).toBe(false);
  });
  it("noemt alleen eigen open stappen met een datum in het verleden te laat", () => {
    expect(isLate(step(1, "Ik", false, "2027-01-03"), "2027-01-04")).toBe(true);
    expect(isLate(step(1, "Ik", false, "2027-01-04"), "2027-01-04")).toBe(false);
    expect(isLate(step(1, "Ik", true, "2027-01-03"), "2027-01-04")).toBe(false);
    expect(isLate(step(1, "Klant", false, "2027-01-03"), "2027-01-04")).toBe(false);
    expect(isLate(step(1, "Afspraak", false, "2027-01-03"), "2027-01-04")).toBe(false);
  });
  it("zet late eigen stappen en een volgende stap zonder datum bij Aandacht", () => {
    const items = trajectAttention(
      [step(1, "Ik", false, "2027-01-01"), step(2, "Klant", false), step(3, "Ik", false)],
      "2027-01-04",
    );
    expect(items.map((i) => i.label)).toEqual(["Checkliststap te laat"]);
    const planning = trajectAttention([step(1, "Klant", true), step(2, "Afspraak", false), step(3, "Ik", false)], "2027-01-04");
    expect(planning.map((i) => [i.label, i.detail])).toEqual([["Stap nog inplannen", "Emma · Stap 2"]]);
  });
  it("toont stappen per fase in volgorde en beschrijft wanneer een stap valt", () => {
    expect(stepsByPhase([step(4, "Ik", false), step(1, "Ik", false)]).map((g) => [g.phase, g.steps.length])).toEqual([
      ["Onboarding", 1],
      ["Tijdens het traject", 1],
    ]);
    expect(whenLabel("Einde", 90)).toBe("90 dagen na: einddatum");
    expect(whenLabel("Intake", 0)).toBe("Dag van de intake");
    expect(whenLabel("Geen", 5)).toBe("Zelf inplannen");
  });
});
