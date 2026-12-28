import { createWorkflow } from "@lovable.dev/workflows-sdk";
import { syncPlugPayDaily } from "../hq-plugpay.server";

export const hqPlugPaySync = createWorkflow({
  id: "hq-plugpay-sync",
  version: "v1",
  description:
    "Haalt elke ochtend de bestellingen en lopende termijnen uit Plug&Pay op voor Financiën in Danique HQ.",
}).handler(async (ctx) => {
  return await ctx.step("sync-plugpay", () => syncPlugPayDaily(), {
    retry: { maxAttempts: 3, backoff: "exponential", baseMs: 5000 },
    meta: {
      title: "Haal Plug&Pay op",
      description: `Leest bestellingen, termijnen en producten uit Plug&Pay en werkt Financiën bij.
- Alleen lezen: er verandert niets in Plug&Pay en er wordt niets naar klanten gestuurd.
- Een betaalde bestelling van een ingesteld traject of losse call wordt één keer aan een klant gekoppeld.
- Opnieuw draaien geeft geen dubbele klanten of aankopen.`,
    },
  });
});
