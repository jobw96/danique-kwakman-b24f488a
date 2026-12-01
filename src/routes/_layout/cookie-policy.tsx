import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import { PageTransition } from "@/components/Animations";
import CookiePolicy from "@/pages/CookiePolicy";

export const Route = createFileRoute("/_layout/cookie-policy")({
  head: () => seoHead({ path: "/cookie-policy", title: "Cookiebeleid", description: "Lees welke cookies de website van Danique Kwakman gebruikt, waarvoor ze dienen en hoe je je cookievoorkeuren zelf kunt aanpassen." }),
  component: () => (
    <PageTransition>
      <CookiePolicy />
    </PageTransition>
  ),
});
