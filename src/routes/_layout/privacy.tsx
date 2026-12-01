import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import { PageTransition } from "@/components/Animations";
import Privacy from "@/pages/Privacy";

export const Route = createFileRoute("/_layout/privacy")({
  head: () => seoHead({ path: "/privacy", title: "Privacybeleid", description: "Lees het privacybeleid van Danique Kwakman: welke persoonsgegevens worden verwerkt, waarom, hoe lang ze bewaard blijven en wat je rechten zijn." }),
  component: () => (
    <PageTransition>
      <Privacy />
    </PageTransition>
  ),
});
