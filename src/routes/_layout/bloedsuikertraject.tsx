import { createFileRoute } from "@tanstack/react-router";
import { seoHead, breadcrumbs, serviceSchema } from "@/lib/seo";
import { PageTransition } from "@/components/Animations";
import Bloedsuikertraject from "@/pages/Bloedsuikertraject";
import { trajectPrices } from '@/data/traject-prices';
import { getTrajectPriceAt } from '@/lib/promo-countdown';

export const Route = createFileRoute("/_layout/bloedsuikertraject")({
  head: () => {
    const pricing = getTrajectPriceAt(trajectPrices.bloedsuikertraject, Date.now());
    return seoHead({
      path: "/bloedsuikertraject",
      title: "1:1 Bloedsuikertraject",
      description: "Ontdek in 14 dagen hoe voeding, beweging, slaap en stress jouw glucose beïnvloeden met een sensor en persoonlijke begeleiding van Danique Kwakman.",
      schemas: [
        serviceSchema({
          name: "1:1 Bloedsuikertraject",
          description: "Traject van twee weken met een glucosesensor en persoonlijke begeleiding voor stabiele energie en minder cravings.",
          path: "/bloedsuikertraject",
          price: pricing.price,
          ...(pricing.validThrough ? { priceValidUntil: pricing.validThrough } : {}),
          duration: "P2W",
        }),
        breadcrumbs([
          { name: "Aanbod", path: "/behandelingen" },
          { name: "1:1 Bloedsuikertraject", path: "/bloedsuikertraject" },
        ]),
      ],
    });
  },
  component: () => (
    <PageTransition>
      <Bloedsuikertraject />
    </PageTransition>
  ),
});
