import { createWorkflow } from "@lovable.dev/workflows-sdk";
import { runMorningHourly } from "../hq-morning.server";

export const hqMorning = createWorkflow({
  id: "hq-morning",
  version: "v1",
  description:
    "Kijkt elk uur of de ochtendmail van Danique HQ aan de beurt is en maakt ontbrekende opvolgtaken na een traject aan.",
}).handler(async (ctx) => {
  return await ctx.step("morning", () => runMorningHourly(), {
    retry: { maxAttempts: 2, backoff: "exponential", baseMs: 5000 },
    meta: {
      title: "Ochtendmail en opvolgtaken",
      description: `Maakt per traject één keer de taken “Opvolging na 1 maand” en “Opvolging na 3 maanden” aan als die er nog niet zijn, en verstuurt daarna de ochtendmail als dag en uur kloppen.
- Draait elk uur, omdat Danique zelf de dagen en het uur kiest; buiten dat uur gebeurt er niets met de mail.
- Per dag gaat er hooguit één mail uit: de dag wordt eerst vastgelegd, dus een herhaalde run stuurt niets dubbel.
- De mail gaat alleen naar de eigenaar van het project en bevat alleen voornamen.`,
    },
  });
});
