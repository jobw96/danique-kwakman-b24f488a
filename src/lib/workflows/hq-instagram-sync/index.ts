import { createWorkflow } from "@lovable.dev/workflows-sdk";
import { syncInstagramDaily } from "../hq-instagram.server";

export const hqInstagramSync = createWorkflow({
  id: "hq-instagram-sync",
  version: "v1",
  description:
    "Haalt elke ochtend de Instagram-cijfers op voor Danique HQ en vernieuwt de koppeling als dat nodig is.",
}).handler(async (ctx) => {
  return await ctx.step("sync-instagram", () => syncInstagramDaily(), {
    retry: { maxAttempts: 3, backoff: "exponential", baseMs: 5000 },
    meta: {
      title: "Haal Instagram op",
      description: `Leest volgers, bereik, weergaven en de laatste 20 posts uit Instagram en bewaart ze.
- Alleen lezen: er wordt niets geplaatst of gewijzigd op Instagram.
- Bewaart één volgersstand per dag en werkt deze en vorige week bij; opnieuw draaien geeft geen dubbelingen.
- Vernieuwt de toegangscode wekelijks als die kan verlopen, en meldt het in HQ als de koppeling niet meer werkt.`,
    },
  });
});
