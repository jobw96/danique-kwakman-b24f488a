import { createWorkflow } from "@lovable.dev/workflows-sdk";
import { syncMailBlueDaily } from "../hq-mailblue.server";

export const hqMailBlueSync = createWorkflow({
  id: "hq-mailblue-sync",
  version: "v1",
  description:
    "Haalt elke ochtend en middag nieuwe aanvragen van gratis downloads uit MailBlue op voor Leads in Danique HQ.",
}).handler(async (ctx) => {
  return await ctx.step("sync-mailblue", () => syncMailBlueDaily(), {
    retry: { maxAttempts: 3, backoff: "exponential", baseMs: 5000 },
    meta: {
      title: "Haal MailBlue op",
      description: `Leest tags, lijsten en contacten uit MailBlue en zet nieuwe aanvragen in de leadlijst.
- Alleen lezen: er verandert niets in MailBlue en bestaande automatiseringen blijven ongemoeid.
- Alleen tags en lijsten die aan een gratis download zijn gekoppeld leveren leads op.
- Eén lead per e-mailadres; opnieuw draaien geeft geen dubbelingen.`,
    },
  });
});
