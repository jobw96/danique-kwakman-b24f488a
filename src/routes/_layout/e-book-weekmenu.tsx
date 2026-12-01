import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import { PageTransition } from "@/components/Animations";
import EbookWeekmenu from "@/pages/EbookWeekmenu";

export const Route = createFileRoute("/_layout/e-book-weekmenu")({
  head: () => seoHead({ path: "/e-book-weekmenu", title: "Gratis hormoon- en darmproof weekmenu", description: "Gratis weekmenu met 15 recepten voor ontbijt, lunch en diner, overwegend koemelk-, gluten- en suikervrij, inclusief complete boodschappenlijst." }),
  component: () => (
    <PageTransition>
      <EbookWeekmenu />
    </PageTransition>
  ),
});
