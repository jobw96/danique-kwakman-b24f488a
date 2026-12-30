import darmenGezondTips from '@/assets/darmen-gezond-tips.webp';
import ontlastingSignalen from '@/assets/ontlasting-gezondheid-signalen.webp';
import ontbijtjesCover from '@/assets/blog/hormoonproof-ontbijtjes.webp.asset.json';
import chocoladeSmoothie from '@/assets/blog/chocolade-smoothie.webp.asset.json';
import sensorPortret from '@/assets/bloedsuiker/danique-glucosesensor-portret.webp.asset.json';
import bloedsuikerSignalen from '@/assets/blog/signalen-bloedsuiker-uit-balans.webp.asset.json';
import pcosPmos from '@/assets/blog/pcos-pmos-vrouw.webp.asset.json';
import pmsRoze from '@/assets/blog/wat-is-pms.webp.asset.json';
import cyclusFoto from '@/assets/blog/eten-volgens-je-cyclus.webp.asset.json';
import overgangFoto from '@/assets/blog/overgang-tips-v2.webp.asset.json';
import zoeteCravingsKoekjes from '@/assets/blog/zoete-cravings-koekjes.webp.asset.json';

export const BLOG_TOPICS = ['Hormonen & cyclus', 'PMS', 'PCOS', 'Overgang', 'Darmen', 'Bloedsuiker'] as const;
export type BlogTopic = typeof BLOG_TOPICS[number];

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  image: string;
  date: string;
  readTime: string;
  category: string;
  /** Onderwerpen voor de filters op /blog. */
  topics: BlogTopic[];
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
  id: '14',
  slug: 'eten-volgens-je-cyclus',
  title: 'Eten volgens je cyclus: wat eet je in welke fase?',
  seoTitle: 'Eten volgens je cyclus: voeding per fase | Danique Kwakman',
  excerpt: 'Eten volgens je cyclus: lees wat je lichaam in elke fase van je menstruatiecyclus kan gebruiken en hoe je dat praktisch toepast.',
  image: cyclusFoto.url,
  imageAlt: 'Toast met avocado, radijs, tomaat en een gepocheerd ei op een bord',
  imagePosition: 'object-center',
  imageDetailPosition: 'object-center',
  imageWidth: 1200,
  imageHeight: 630,
  date: '7 december 2026',
  readTime: '5 min',
  category: 'Hormonen',
  topics: ['Hormonen & cyclus', 'PMS', 'Bloedsuiker']
}, {
  id: '13',
  slug: 'overgang-tips',
  title: 'De overgang: 10 tips die je klachten kunnen verlichten',
  seoTitle: 'De overgang: 10 tips bij klachten | Danique Kwakman',
  excerpt: 'Overgangsklachten? Lees 10 praktische tips voor meer energie, betere slaap en een stabielere bloedsuiker in de overgang, naast medische opties.',
  image: overgangFoto.url,
  imageAlt: 'Vrouw met lang bruin haar en een witte blouse kijkt uit over de zee op het strand',
  imagePosition: 'object-center',
  imageDetailPosition: 'object-center',
  imageWidth: 1200,
  imageHeight: 630,
  date: '20 november 2026',
  readTime: '5 min',
  category: 'Hormonen',
  topics: ['Hormonen & cyclus', 'Overgang', 'Darmen', 'Bloedsuiker']
}, {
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
  date: '5 november 2026',
  readTime: '6 min',
  category: 'Hormonen',
  topics: ['Hormonen & cyclus', 'PMS']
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
  category: 'Hormonen',
  topics: ['Hormonen & cyclus', 'PCOS', 'Bloedsuiker']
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
  category: 'Voeding',
  topics: ['Bloedsuiker']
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
  category: 'Voeding',
  topics: ['Bloedsuiker']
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
  category: 'Voeding',
  topics: ['Hormonen & cyclus', 'Bloedsuiker']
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
  category: 'Voeding',
  topics: ['Hormonen & cyclus', 'Bloedsuiker']
}, {
  id: '6',
  slug: 'hormoonproof-darmvriendelijke-ontbijtjes',
  title: '5 hormoonproof en darmvriendelijke ontbijtjes die je energie een boost geven',
  excerpt: 'Een voedzaam ontbijt houdt je bloedsuiker stabiel en ondersteunt je hormonen én darmen. Ontdek 5 van mijn favoriete hormoonproof ontbijtjes.',
  image: ontbijtjesCover.url,
  date: '9 augustus 2026',
  readTime: '8 min',
  category: 'Voeding',
  topics: ['Hormonen & cyclus', 'Darmen', 'Bloedsuiker']
}, {
  id: '5',
  slug: 'wat-je-ontlasting-zegt-over-je-gezondheid',
  title: 'Wat jouw ontlasting je vertelt over je gezondheid',
  excerpt: 'Je ontlasting is misschien wel de meest eerlijke feedback die je lichaam je iedere dag geeft. Ontdek wat kleur, frequentie en vorm vertellen over je darmgezondheid.',
  image: ontlastingSignalen,
  imagePosition: 'object-[50%_30%]',
  date: '7 juli 2026',
  readTime: '6 min',
  category: 'Darmgezondheid',
  topics: ['Darmen']
}, {
  id: '4',
  slug: 'darmen-gezond-houden-5-tips',
  title: '5 simpele tips om je darmen gezond te houden',
  excerpt: 'Je darmen worden niet voor niets je tweede brein genoemd. Ontdek 5 eenvoudige dagelijkse gewoontes om je darmgezondheid te ondersteunen.',
  image: darmenGezondTips,
  date: '29 juni 2026',
  readTime: '7 min',
  category: 'Darmgezondheid',
  topics: ['Darmen']
}];
