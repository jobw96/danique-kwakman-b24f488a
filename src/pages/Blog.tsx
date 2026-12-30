import React from 'react';
import { Link } from '@/lib/router-compat';
import { m } from 'framer-motion';
import { Calendar, ArrowRight } from 'lucide-react';
import { Section } from '@/components/Section';
import { FadeIn } from '@/components/Animations';
import darmenGezondTips from '@/assets/darmen-gezond-tips.webp';
import ontlastingSignalen from '@/assets/ontlasting-gezondheid-signalen.webp';
import ontbijtjesCover from '@/assets/blog/hormoonproof-ontbijtjes.webp.asset.json';
import chocoladeSmoothie from '@/assets/blog/chocolade-smoothie.webp.asset.json';
import sensorPortret from '@/assets/bloedsuiker/danique-glucosesensor-portret.webp.asset.json';
import bloedsuikerSignalen from '@/assets/blog/signalen-bloedsuiker-uit-balans.webp.asset.json';
import pcosPmos from '@/assets/blog/pcos-pmos-vrouw.webp.asset.json';
import pmsRoze from '@/assets/blog/wat-is-pms.webp.asset.json';
import zoeteCravingsKoekjes from '@/assets/blog/zoete-cravings-koekjes.webp.asset.json';


export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  date: string;
  readTime: string;
  category: string;
  /** Optionele alt-tekst voor de hoofdafbeelding */
  imageAlt?: string;
  /** Optionele croppositie voor de foto in het blogoverzicht */
  imagePosition?: string;
  /** Optionele croppositie voor de hoofdafbeelding op de blogpagina */
  imageDetailPosition?: string;
  /** Afmetingen van de hoofdafbeelding, zodat de ruimte gereserveerd blijft */
  imageWidth?: number;
  imageHeight?: number;
  /** Optionele exacte title-tag zonder sitenaam-achtervoegsel */
  seoTitle?: string;
  /** Optionele tekst 'Laatst bijgewerkt' bovenaan de blog */
  updated?: string;
}
export const BLOG_POSTS: BlogPost[] = [{
  id: '12',
  slug: 'wat-is-pms',
  title: 'Alles wat jij moet weten over PMS',
  seoTitle: 'PMS: klachten, oorzaken en wat je eraan kunt doen | Danique Kwakman',
  excerpt: 'Alles wat je moet weten over PMS: de meest voorkomende klachten, waar ze vandaan kunnen komen en wat je zelf kunt doen om ze te verminderen.',
  image: pmsRoze.url,
  imageAlt: 'Roze gekreukeld papier als achtergrond',
  imagePosition: 'object-center',
  imageDetailPosition: 'object-center',
  imageWidth: 1200,
  imageHeight: 630,
  date: '20 januari 2027',
  readTime: '6 min',
  category: 'Hormonen'
}, {
  id: '11',
  slug: 'pcos-pmos',
  title: 'PCOS (PMOS): symptomen, oorzaken en wat je zelf kunt doen',
  seoTitle: 'PCOS (PMOS): symptomen en oorzaken | Danique Kwakman',
  excerpt: 'Wat is PCOS (sinds 2026 PMOS)? Lees over symptomen, oorzaken en wat je zelf kunt doen met voeding, bloedsuiker, slaap en beweging.',
  image: pcosPmos.url,
  imageAlt: 'Vrouw in witte top ligt op een bed en bedekt haar gezicht met haar handen',
  imagePosition: 'object-center',
  imageDetailPosition: 'object-center',
  imageWidth: 1200,
  imageHeight: 630,
  date: '30 oktober 2026',
  readTime: '8 min',
  category: 'Hormonen'
}, {
  id: '10',
  slug: 'signalen-bloedsuiker-uit-balans',
  title: '5 signalen dat je bloedsuikerspiegel uit balans is',
  seoTitle: '5 signalen dat je bloedsuiker uit balans is | Danique Kwakman',
  excerpt: 'Schommelt je bloedsuiker? Lees 5 signalen dat je bloedsuikerspiegel uit balans kan zijn, wat erachter zit en wat je er zelf aan kunt doen.',
  image: bloedsuikerSignalen.url,
  imageAlt: 'Houten tafel met verschillende kleurrijke maaltijden, ontbijtbowls en koppen koffie',
  imagePosition: 'object-[50%_45%]',
  imageDetailPosition: 'object-[50%_45%]',
  imageWidth: 1200,
  imageHeight: 1797,
  date: '21 oktober 2026',
  readTime: '6 min',
  category: 'Voeding'
}, {
  id: '9',
  slug: 'bloedsuikerspiegel-uitgelegd',
  title: 'Je bloedsuikerspiegel uitgelegd',
  seoTitle: 'Je bloedsuikerspiegel uitgelegd: zo werkt het | Danique Kwakman',
  excerpt: 'Wat is je bloedsuikerspiegel en wat gebeurt er na het eten? Een heldere uitleg over bloedsuiker en insuline, waarom je een dip krijgt en wat je zelf kunt doen.',
  image: sensorPortret.url,
  imageAlt: 'Danique Kwakman met een glucosesensor op haar arm, die meet hoe haar bloedsuiker stijgt en daalt na het eten',
  imagePosition: 'object-[50%_60%] md:object-[50%_45%]',
  date: '30 september 2026',
  updated: 'september 2026',
  readTime: '6 min',
  category: 'Voeding'
}, {
  id: '8',
  slug: 'zoete-cravings',
  title: 'Zoete cravings: waarom heb je steeds trek in suiker en wat kun je eraan doen?',
  seoTitle: 'Zoete cravings: waarom heb je trek in suiker? | Danique Kwakman',
  excerpt: 'Altijd trek in iets zoets? Lees waar zoete cravings vandaan komen, van bloedsuiker en slaap tot stress en je cyclus, en wat je eraan doet zonder jezelf iets te verbieden.',
  image: zoeteCravingsKoekjes.url,
  imageAlt: 'Vrouw met een kopje thee en iets zoets, op zoek naar een gezonde manier om zoete cravings te stillen',
  imagePosition: 'object-[50%_52%]',
  date: '14 september 2026',
  updated: 'september 2026',
  readTime: '6 min',
  category: 'Voeding'
}, {
  id: '7',
  slug: 'zoete-cravings-luteale-fase',
  title: 'Zoete cravings in je luteale fase: tips + chocolade smoothie',
  seoTitle: 'Zoete cravings in je luteale fase: tips + chocolade smoothie',
  excerpt: 'Zin in zoet in je luteale fase? Lees waarom je zoete cravings krijgt en maak in 5 minuten een gezonde chocolade smoothie die je langer verzadigt.',
  image: chocoladeSmoothie.url,
  imageAlt: 'Gezonde chocolade smoothie met banaan en cacao',
  imagePosition: 'object-[50%_38%]',
  date: '7 september 2026',
  readTime: '4 min',
  category: 'Voeding'
}, {
  id: '6',
  slug: 'hormoonproof-darmvriendelijke-ontbijtjes',
  title: '5 hormoonproof en darmvriendelijke ontbijtjes die je energie een boost geven',
  excerpt: 'Een voedzaam ontbijt houdt je bloedsuiker stabiel en ondersteunt je hormonen én darmen. Ontdek 5 van mijn favoriete hormoonproof ontbijtjes.',
  image: ontbijtjesCover.url,
  date: '9 augustus 2026',
  readTime: '8 min',
  category: 'Voeding'
}, {
  id: '5',
  slug: 'wat-je-ontlasting-zegt-over-je-gezondheid',
  title: 'Wat jouw ontlasting je vertelt over je gezondheid',
  excerpt: 'Je ontlasting is misschien wel de meest eerlijke feedback die je lichaam je iedere dag geeft. Ontdek wat kleur, frequentie en vorm vertellen over je darmgezondheid.',
  image: ontlastingSignalen,
  imagePosition: 'object-[50%_30%]',
  date: '7 juli 2026',
  readTime: '6 min',
  category: 'Darmgezondheid'
}, {
  id: '4',
  slug: 'darmen-gezond-houden-5-tips',
  title: '5 simpele tips om je darmen gezond te houden',
  excerpt: 'Je darmen worden niet voor niets je tweede brein genoemd. Ontdek 5 eenvoudige dagelijkse gewoontes om je darmgezondheid te ondersteunen.',
  image: darmenGezondTips,
  date: '29 juni 2026',
  readTime: '7 min',
  category: 'Darmgezondheid'
}];

const containerVariants = {
  hidden: {
    opacity: 0
  },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.2
    }
  }
};
const cardVariants = {
  hidden: {
    opacity: 0,
    y: 30
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: "easeOut" as const
    }
  }
};
const Blog: React.FC = () => {
  return <div className="min-h-screen">
      {/* Hero Section */}
      <Section className="bg-muted/30 pt-12 md:pt-20 pb-10 md:pb-12">
        <div className="max-w-3xl mx-auto text-center">
          <FadeIn>
            <h1 className="font-serif text-3xl md:text-4xl lg:text-5xl text-foreground mb-3">
              Blog
            </h1>
          </FadeIn>
        </div>
      </Section>

      {/* Blog Posts Grid */}
      <Section className="py-10 md:py-12">
        <m.div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" variants={containerVariants} initial="hidden" animate="visible">
          {BLOG_POSTS.map(post => <m.article key={post.id} variants={cardVariants} className="group h-full">
              <Link to={`/blog/${post.slug}`} className="block h-full">
                <div className="bg-card rounded-xl overflow-hidden border border-border/50 h-full flex flex-col">
                  {/* Image */}
                  <div className="relative h-60 overflow-hidden">
                    <m.img loading="lazy" decoding="async" src={post.image} alt={post.imageAlt ?? post.title} width={post.imageWidth} height={post.imageHeight} className={`w-full h-full object-cover ${post.imagePosition ?? 'object-top'}`} whileHover={{
                  scale: 1.05
                }} transition={{
                  duration: 0.6,
                  ease: "easeOut"
                }} />
                  </div>

                  {/* Content */}
                  <div className="p-5 flex flex-col flex-grow">
                    {/* Meta */}
                    <div className="flex items-center gap-3 text-muted-foreground text-xs mb-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {post.date}
                      </span>
                    </div>

                    {/* Title */}
                    <h2 className="font-serif text-lg text-foreground mb-2 group-hover:text-primary transition-colors duration-300 line-clamp-2">
                      {post.title}
                    </h2>

                    {/* Excerpt */}
                    <p className="text-muted-foreground text-sm leading-relaxed flex-grow line-clamp-3">
                      {post.excerpt}
                    </p>

                    {/* Read More */}
                    <div className="flex items-center gap-2 text-primary font-medium text-sm mt-3 pt-3 border-t border-border/30">
                      <span>Lees meer</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
                    </div>
                  </div>
                </div>
              </Link>
            </m.article>)}
        </m.div>
      </Section>
    </div>;
};
export default Blog;