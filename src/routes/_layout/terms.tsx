import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import { PageTransition } from "@/components/Animations";
import Terms from "@/pages/Terms";

export const Route = createFileRoute("/_layout/terms")({
  head: () => seoHead({ path: "/terms", title: "Algemene Voorwaarden", description: "De algemene voorwaarden van orthomoleculair therapeut Danique Kwakman voor de 1:1 trajecten, afspraken, betalingen en producten uit de webshop." }),
  component: () => (
    <PageTransition>
      <Terms />
    </PageTransition>
  ),
});
