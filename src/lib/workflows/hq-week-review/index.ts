import { createWorkflow } from "@lovable.dev/workflows-sdk";
import { savePreviousWeekReview } from "../hq-weeks.server";

export const hqWeekReview = createWorkflow({
  id: "hq-week-review",
  version: "v1",
  description:
    "Bewaart op maandagochtend het weekoverzicht van Danique HQ over de afgelopen week.",
}).handler(async (ctx) => {
  return await ctx.step("save-week-review", () => savePreviousWeekReview(), {
    retry: { maxAttempts: 3, backoff: "exponential", baseMs: 2000 },
    meta: {
      title: "Bewaar het weekoverzicht",
      description: `Bewaart het overzicht van de week die net voorbij is, volgens Nederlandse tijd.
- Telt nieuwe klanten en aankopen, klanten per status, open en mislukte betalingen, afspraken en taken.
- Elke week wordt maar één keer bewaard; bestaat het overzicht al, dan verandert er niets.
- Er wordt niets naar klanten gestuurd.`,
    },
  });
});
