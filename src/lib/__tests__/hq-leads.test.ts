import { describe, expect, it } from "vitest";
import {
  buildRequests,
  downloadStats,
  leadSchema,
  needsFollowUp,
  suggestDownload,
} from "../hq-leads";

const lead = {
  name: "Anna",
  email: "",
  instagram: "",
  source: "Instagram-DM",
  interest: null,
  warmth: "Koud",
  status: "Open",
  follow_up: "",
};

describe("Lead opvolgen", () => {
  it("meldt een open lead na meer dan 3 dagen zonder activiteit", () => {
    const base = { status: "Open", follow_up: null };
    expect(needsFollowUp({ ...base, last_activity: "2026-12-24T10:00:00Z" }, "2026-12-28")).toBe(true);
    expect(needsFollowUp({ ...base, last_activity: "2026-12-25T10:00:00Z" }, "2026-12-28")).toBe(false);
  });
  it("volgt de opvolgdatum zodra die is ingevuld", () => {
    const old = { status: "Open", last_activity: "2026-11-01T10:00:00Z" };
    expect(needsFollowUp({ ...old, follow_up: "2027-01-05" }, "2026-12-28")).toBe(false);
    expect(needsFollowUp({ ...old, follow_up: "2026-12-28" }, "2026-12-28")).toBe(true);
  });
  it("meldt geen leads die klant werden of zijn afgesloten", () => {
    const old = { follow_up: null, last_activity: "2026-11-01T10:00:00Z" };
    expect(needsFollowUp({ ...old, status: "Klant geworden" }, "2026-12-28")).toBe(false);
    expect(needsFollowUp({ ...old, status: "Afgesloten" }, "2026-12-28")).toBe(false);
  });
});

describe("Lead invoeren", () => {
  it("vraagt een e-mailadres of een Instagramnaam", () => {
    expect(leadSchema.safeParse(lead).success).toBe(false);
    expect(leadSchema.safeParse({ ...lead, email: "geen-email" }).success).toBe(false);
  });
  it("accepteert een Instagram-DM zonder e-mail en haalt de @ weg", () => {
    const parsed = leadSchema.parse({ ...lead, instagram: "@anna.voorbeeld" });
    expect(parsed).toMatchObject({ email: null, instagram: "anna.voorbeeld", follow_up: null });
  });
  it("kent alleen de warmtes Koud, Lauw, Warm en Heet", () => {
    for (const warmth of ["Koud", "Lauw", "Warm", "Heet"])
      expect(leadSchema.safeParse({ ...lead, instagram: "anna", warmth }).success).toBe(true);
    expect(leadSchema.safeParse({ ...lead, instagram: "anna", warmth: "IJskoud" }).success).toBe(false);
  });
});

describe("Aanvragen uit MailBlue", () => {
  const data = {
    sources: [
      { kind: "Tag", mb_id: 4, download_id: "weekmenu" },
      { kind: "Lijst", mb_id: 29, download_id: "weekmenu" },
      { kind: "Tag", mb_id: 22, download_id: null },
    ],
    contactTags: [
      { contact: "224", tag: "4", cdate: "2026-05-11T05:30:04-05:00" },
      { contact: "224", tag: "22", cdate: "2026-05-11T05:30:04-05:00" },
      { contact: "999", tag: "4", cdate: "2026-05-12T05:30:04-05:00" },
    ],
    contactLists: [{ contact: "224", list: "29", sdate: "2026-04-01T08:00:00-05:00" }],
    contacts: [
      { id: "224", email: " Anna@Voorbeeld.nl", firstName: "Anna", lastName: "Jansen", deleted: "0" },
    ],
    instagram: [{ contact: "224", value: "@anna.voorbeeld" }],
  };
  it("geeft één aanvraag per contact en download, op de vroegste datum", () => {
    expect(buildRequests(data)).toEqual([
      {
        contact_id: 224,
        email: "anna@voorbeeld.nl",
        name: "Anna Jansen",
        instagram: "anna.voorbeeld",
        download_id: "weekmenu",
        requested_at: "2026-04-01T13:00:00.000Z",
      },
    ]);
  });
  it("slaat tags en lijsten zonder download over", () => {
    expect(buildRequests({ ...data, sources: [{ kind: "Tag", mb_id: 22, download_id: null }] })).toEqual([]);
  });
});

describe("Overzicht per download", () => {
  it("telt aanvragen en hoeveel daarvan klant werden", () => {
    expect(
      downloadStats(
        [
          { id: "a", name: "Weekmenu" },
          { id: "b", name: "Snacks" },
        ],
        [
          { download_id: "a", status: "Open" },
          { download_id: "a", status: "Klant geworden" },
          { download_id: "a", status: "Afgesloten" },
          { download_id: "a", status: "Klant geworden" },
        ],
      ),
    ).toEqual([
      { id: "a", name: "Weekmenu", requests: 4, converted: 2, rate: 50 },
      { id: "b", name: "Snacks", requests: 0, converted: 0, rate: 0 },
    ]);
  });
  it("stelt alleen 'Gratis:'-tags voor als download, geen kennismaking", () => {
    expect(suggestDownload("Tag", "Gratis: Weekmenu")).toBe("Weekmenu");
    expect(suggestDownload("Tag", "Gratis:  Zoete cravings")).toBe("Zoete cravings");
    expect(suggestDownload("Tag", "Gratis: Kennismaking ingepland")).toBeNull();
    expect(suggestDownload("Tag", "Klant: Hormoontraject")).toBeNull();
    expect(suggestDownload("Lijst", "Gratis: Weekmenu")).toBeNull();
  });
});

import { instagramProfile, lastContact, lastRequest, leadGroups } from "../hq-leads";
describe("leadbord", () => {
  const rows = [
    { id: "a", warmth: "Lauw", interest: "Darmtraject" },
    { id: "b", warmth: "Koud", interest: null },
    { id: "c", warmth: "Koud", interest: "Hormoontraject" },
  ];
  it("toont in de tabel alle leads in één groep", () => {
    expect(leadGroups(rows, "tabel")).toEqual([{ title: null, leads: rows }]);
  });
  it("groepeert per status van koud naar heet en laat lege groepen weg", () => {
    expect(leadGroups(rows, "status").map((g) => [g.title, g.leads.map((l) => l.id)])).toEqual([
      ["Koud", ["b", "c"]],
      ["Lauw", ["a"]],
    ]);
  });
  it("toont per 1:1 traject alleen leads voor dat aanbod", () => {
    expect(leadGroups(rows, "hormonen")[0]?.leads.map((l) => l.id)).toEqual(["c"]);
    expect(leadGroups(rows, "darmen")[0]?.leads.map((l) => l.id)).toEqual(["a"]);
    expect(leadGroups(rows, "bloedsuiker")[0]?.leads).toEqual([]);
  });
  it("kiest het laatste contactmoment en de laatste bekende aanvraag", () => {
    expect(
      lastContact([
        { contact_date: "2026-06-01", channel: "E-mail" },
        { contact_date: "2026-08-08", channel: "Instagram-DM" },
      ])?.channel,
    ).toBe("Instagram-DM");
    expect(lastContact([])).toBeNull();
    expect(lastRequest([{ requested_at: null }, { requested_at: "2025-06-28" }])).toBe("2025-06-28");
    expect(lastRequest([{ requested_at: null }])).toBeNull();
  });
  it("maakt van een Instagramnaam of profieladres dezelfde naam en link", () => {
    const expected = { handle: "anjadeligter", href: "https://www.instagram.com/anjadeligter/" };
    expect(instagramProfile("https://www.instagram.com/anjadeligter?igsh=abc")).toEqual(expected);
    expect(instagramProfile("@anjadeligter")).toEqual(expected);
    expect(instagramProfile("")).toBeNull();
  });
});
