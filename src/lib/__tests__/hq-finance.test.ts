import { describe, expect, it } from "vitest";
import {
  costTotals,
  financeClients,
  financeMonths,
  guessOffer,
  mapOrder,
  mapSubscription,
  orderStatus,
  parseAmount,
  productSchema,
  type FinanceOrder,
  type FinanceSubscription,
} from "../hq-finance";

const order = (o: Partial<FinanceOrder>): FinanceOrder => ({
  order_id: 1,
  email: "a@voorbeeld.nl",
  name: "Anna",
  title: "1:1 hormoontraject",
  status: "Betaald",
  amount_excl: 163.92,
  amount_incl: 198.34,
  ordered_at: "2026-12-06T09:00:00Z",
  paid_at: "2026-12-06T09:00:00Z",
  client_id: null,
  subscription_id: 7,
  ...o,
});
const sub = (s: Partial<FinanceSubscription>): FinanceSubscription => ({
  subscription_id: 7,
  email: "a@voorbeeld.nl",
  name: "Anna",
  label: "1:1 hormoontraject",
  amount_excl: 163.92,
  amount_incl: 198.34,
  terms_total: 3,
  terms_paid: 1,
  upcoming: ["2027-01-06", "2027-02-06"],
  latest_status: "paid",
  client_id: null,
  ...s,
});

describe("Plug&Pay betaalstatus", () => {
  it("telt een niet afgeronde eerste betaling niet als mislukt", () => {
    expect(orderStatus({ status: "open", transaction_status: "expired" }, true)).toBe("Niet afgerond");
    expect(orderStatus({ status: "open", transaction_status: "canceled" }, true)).toBe("Niet afgerond");
  });
  it("ziet een niet geïnde vervolgtermijn als mislukt", () => {
    expect(orderStatus({ status: "open", transaction_status: "expired" }, false)).toBe("Mislukt");
    expect(orderStatus({ status: "open", transaction_status: "failed" }, true)).toBe("Mislukt");
  });
  it("herkent betaald, openstaand en gecrediteerd", () => {
    expect(orderStatus({ status: "paid", transaction_status: "paid" }, true)).toBe("Betaald");
    expect(orderStatus({ status: "open", transaction_status: null }, true)).toBe("Openstaand");
    expect(orderStatus({ status: "credited" }, true)).toBe("Gecrediteerd");
  });
});

describe("Plug&Pay gegevens omzetten", () => {
  it("leest bedragen incl. en excl. btw, e-mail en termijn uit een bestelling", () => {
    const row = mapOrder({
      id: 5,
      mode: "live",
      is_first: true,
      amount: "163.92",
      amount_with_tax: "198.34",
      created_at: "2026-12-06T09:08:01.000000Z",
      billing: { contact: { email: " Anna@Voorbeeld.NL ", firstname: "Anna", lastname: "Jansen" } },
      items: [{ label: "1:1 hormoontraject", product_id: 412273, subscription: { id: 7 } }],
      payment: { status: "paid", transaction_status: "paid", paid_at: "2026-12-06T09:08:14.000000Z" },
    });
    expect(row).toMatchObject({
      order_id: 5,
      email: "anna@voorbeeld.nl",
      name: "Anna Jansen",
      amount_excl: 163.92,
      amount_incl: 198.34,
      status: "Betaald",
      subscription_id: 7,
      product_ids: [412273],
    });
  });
  it("slaat verwijderde bestellingen over", () => {
    expect(mapOrder({ id: 5, deleted_at: "2026-12-06", created_at: "2026-12-06", amount: "1", amount_with_tax: "1" })).toBeNull();
  });
  it("leest termijn x van y en de volgende incasso", () => {
    const row = mapSubscription({
      id: 7,
      mode: "live",
      label: "1:1 hormoontraject",
      product: { id: 412273 },
      pricing: { amount: "163.92", amount_with_tax: "198.34" },
      billing: {
        contact: { email: "anna@voorbeeld.nl" },
        schedule: {
          dates: ["2027-01-06T00:00:00.000000Z", "2027-02-06T00:00:00.000000Z"],
          last: 3,
          latest: 1,
          latest_status: "paid",
          next_at: "2027-01-06",
          termination_at: null,
        },
      },
    });
    expect(row).toMatchObject({
      terms_total: 3,
      terms_paid: 1,
      next_at: "2027-01-06",
      upcoming: ["2027-01-06", "2027-02-06"],
      amount_incl: 198.34,
    });
  });
  it("telt een mislukte laatste termijn niet als betaald", () => {
    const row = mapSubscription({
      id: 7,
      billing: { schedule: { dates: [], last: 3, latest: 2, latest_status: "failed" } },
    });
    expect(row?.terms_paid).toBe(1);
  });
});

describe("Financiën per maand", () => {
  it("toont 12 maanden vooruit met ontvangen en verwacht, incl. en excl. btw", () => {
    const months = financeMonths([order({})], [sub({})], "2026-12-28");
    expect(months.at(-1)?.month).toBe("2027-12");
    expect(months.find((m) => m.month === "2026-12")).toMatchObject({
      received_incl: 198.34,
      received_excl: 163.92,
      expected_incl: 0,
    });
    expect(months.find((m) => m.month === "2027-01")).toMatchObject({
      expected_incl: 198.34,
      expected_excl: 163.92,
    });
    expect(months.find((m) => m.month === "2027-02")?.expected_incl).toBe(198.34);
    expect(months.find((m) => m.month === "2027-03")?.expected_incl).toBe(0);
  });
  it("telt alleen betaalde bestellingen als ontvangen, op Nederlandse datum", () => {
    const months = financeMonths(
      [
        order({ paid_at: "2026-11-30T23:30:00Z" }),
        order({ order_id: 2, status: "Niet afgerond", paid_at: null }),
        order({ order_id: 3, status: "Gecrediteerd" }),
      ],
      [],
      "2026-12-28",
    );
    expect(months.find((m) => m.month === "2026-12")?.received_incl).toBe(198.34);
    expect(months.find((m) => m.month === "2026-11")?.received_incl).toBe(0);
  });
});

describe("Financiën per klant", () => {
  it("geeft totaal, betaald, openstaand, termijn x van y en volgende incasso", () => {
    const [client] = financeClients([order({})], [sub({})], "2026-12-28");
    expect(client).toMatchObject({
      paid_incl: 198.34,
      open_incl: 396.68,
      open_excl: 327.84,
      terms_paid: 1,
      terms_total: 3,
      next_at: "2027-01-06",
      failed: false,
    });
  });
  it("zet klanten met een mislukte betaling bovenaan", () => {
    const clients = financeClients(
      [
        order({}),
        order({ order_id: 2, email: "b@voorbeeld.nl", name: "Bo", status: "Mislukt", paid_at: null, subscription_id: null }),
      ],
      [],
      "2026-12-28",
    );
    expect(clients[0]).toMatchObject({ email: "b@voorbeeld.nl", failed: true, open_incl: 198.34 });
  });
  it("laat niet afgeronde en gratis bestellingen weg", () => {
    expect(
      financeClients(
        [
          order({ status: "Niet afgerond", paid_at: null }),
          order({ order_id: 2, email: "c@voorbeeld.nl", amount_incl: 0, amount_excl: 0 }),
        ],
        [],
        "2026-12-28",
      ),
    ).toEqual([]);
  });
});

describe("Potjes, vaste kosten en producten", () => {
  it("rekent vaste kosten om naar maand en jaar", () => {
    expect(
      costTotals([
        { amount: 30, period: "Maand" },
        { amount: 120, period: "Jaar" },
      ]),
    ).toEqual({ month: 40, year: 480 });
  });
  it("leest Nederlandse bedragen", () => {
    expect(parseAmount("1.250,50")).toBe(1250.5);
    expect(parseAmount("€ 25")).toBe(25);
    expect(parseAmount("1.000")).toBe(1000);
    expect(parseAmount("12.500,75")).toBe(12500.75);
    expect(parseAmount("12.5")).toBe(12.5);
    expect(parseAmount("abc")).toBeNull();
  });
  it("stelt alleen trajecten en de losse call voor als klantaankoop", () => {
    expect(guessOffer("1:1 hormoontraject")).toBe("Hormoontraject");
    expect(guessOffer("1:1 mommy ( to be) traject")).toBe("Mommy (to be)");
    expect(guessOffer("1:1 call met Danique")).toBe("Losse 1:1 call");
    expect(guessOffer("Add- on bloedsuiker meter")).toBeNull();
    expect(guessOffer("Nourish your body")).toBeNull();
  });
  it("staat bij een losse call precies één afspraak toe", () => {
    expect(productSchema.safeParse({ product_id: 1, offer: "Losse 1:1 call", terms: 1, sessions: 2 }).success).toBe(false);
    expect(productSchema.safeParse({ product_id: 1, offer: "Hormoontraject", terms: 3, sessions: 6 }).success).toBe(true);
    expect(productSchema.safeParse({ product_id: 1, offer: null, terms: 1, sessions: 1 }).success).toBe(true);
  });
});
