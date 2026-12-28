import { createWorkflow } from "@lovable.dev/workflows-sdk";
import { planNextWeek } from "../hq-weeks.server";

export const hqWeekPlanning = createWorkflow({
  id: "hq-week-planning",
  version: "v1",
  description:
    "Maakt op zondagavond de weekplanning van Danique HQ voor de week die maandag begint.",
}).handler(async (ctx) => {
  return await ctx.step("plan-next-week", () => planNextWeek(), {
    retry: { maxAttempts: 3, backoff: "exponential", baseMs: 2000 },
    meta: {
      title: "Maak de weekplanning",
      description: `Maakt de weekplanning voor de week die de volgende maandag begint, volgens Nederlandse tijd.
- Elke week wordt maar één keer aangemaakt; bestaat de planning al, dan verandert er niets.
- Taken van de afgelopen week die nog niet klaar zijn, schuiven door naar maandag.
- Oudere taken en taken die al voor later gepland staan, blijven staan.
- Er wordt niets naar klanten gestuurd.`,
    },
  });
});
