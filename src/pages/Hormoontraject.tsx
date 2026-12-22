import React, { useState } from 'react';
import { m } from 'framer-motion';
import { ArrowUpRight, Check, ChevronDown } from 'lucide-react';
import { FadeIn, ParallaxImage } from '@/components/Animations';
import { CustomButton } from '@/components/CustomButton';
import { TrajectPrice } from '@/components/TrajectPrice';
import { trajectPrices } from '@/data/traject-prices';
import { Testimonials } from '@/components/Testimonials';
import { useBookingModal } from '@/components/BookingModal';
import { Link } from '@/lib/router-compat';
import { HORMOON_TESTIMONIALS } from '@/data/testimonials';
import daniqueMatchCall from '@/assets/danique-match-call.webp';
import granaatappelTraject from '@/assets/sfeer/granaatappel-traject-3x4.webp.asset.json';
const granaatappelTrajectUrl = granaatappelTraject.url;
import daniqueAbout from '@/assets/danique-about.webp';
import daniqueWalkingBeach from '@/assets/danique-walking-beach.webp';
import daniqueGlowup from '@/assets/danique-glowup.webp';
import kookboekAsset from '@/assets/sfeer/kookboek-strandlaken.webp.asset.json';

/** De signalen uit de sectie "Je bent niet elke week dezelfde versie van jezelf". */
const signalen = [
  'Je merkt dat je energie, stemming en klachten gedurende je cyclus sterk kunnen veranderen',
  'Je hebt regelmatig PMS klachten, cravings, stemmingswisselingen of hebt PCOS/PMOS',
  'Je menstruatie is pijnlijk, zwaar of onregelmatig',
  'Je zit in een nieuwe levensfase, zoals na het stoppen met anticonceptie, rondom een kinderwens, zwangerschap of de overgang',
  'Je hebt het gevoel dat je hormonen uit balans zijn, maar weet niet meer waar je moet beginnen',
];

/** De vijf onderdelen die tijdens het traject naast elkaar worden gelegd. */
const aandachtsvelden = [
  {
    title: 'Hormonen & cyclus',
    description:
      'We kijken naar je hormonale klachten en als je een cyclus hebt, naar het verloop daarvan. We brengen in kaart wanneer klachten ontstaan, wat er verandert en welke patronen opvallen.',
  },
  {
    title: 'Darmen',
    description:
      'Je wilt niet alleen voldoende vetten, eiwitten, vitaminen en mineralen binnenkrijgen, maar ze ook goed kunnen verteren en opnemen. Deze voedingsstoffen zijn nodig voor allerlei processen in je lichaam, waaronder je hormoonhuishouding. Daarom kijken we ook naar je spijsvertering en darmgezondheid.',
  },
  {
    title: 'Bloedsuiker & energie',
    description:
      'Een stabiele bloedsuikerspiegel vormt een belangrijke basis voor je energie en hormonale gezondheid. We kijken niet alleen naar wat je eet, maar ook hoe je lichaam daarop reageert en hoe je maaltijden zijn opgebouwd, zeker bij klachten zoals PMS of PCOS.',
  },
  {
    title: 'Voeding & leefstijl',
    description:
      'Je voeding levert de bouwstoffen die je lichaam nodig heeft om hormonen aan te maken. Daarom kijken we naar wat je eet of je voldoende binnenkrijgt en waar we jouw voeding kunnen aanpassen om hormonale disbalans aan te pakken.',
  },
  {
    title: 'Slaap & stress',
    description:
      'Ook slaap en stress nemen we mee. Voldoende slaap en herstel zijn belangrijk voor je hormoonhuishouding. Langdurige stress kan daarnaast invloed hebben op je hormonen, cyclus en energieniveau. Daarom kijken we naar hoe jij slaapt, herstelt en omgaat met de belasting in je dagelijks leven.',
  },
];

/** De drie onderwerpen in het uitklapmenu bij "Wat jouw lichaam nodig heeft, verschilt per levensfase." */
const levensfaseOnderwerpen = [
  {
    title: 'Hormonale disbalans',
    description:
      'Hormonale klachten kunnen zich op verschillende manieren uiten. Denk aan PMS, pijnlijke of onregelmatige menstruaties, acne, cravings, stemmingswisselingen, vermoeidheid of klachten passend bij PCOS of een progesteron tekort. We kijken naar jouw klachten, waar de disbalans is ontstaan en hoe we deze aanpakken.',
  },
  {
    title: 'Jouw levensfase',
    description:
      'Je hormonen veranderen mee met de fase van je leven. Misschien ben je net gestopt met anticonceptie, heb je een kinderwens en lukt zwanger worden niet zoals je had gehoopt, ben je net bevallen of merk je veranderingen richting de overgang. Wat er in je lichaam gebeurt en wat je nodig hebt, kan in iedere fase anders zijn. Ik stem mijn begeleiding af op waar jij nu staat en wat je op dit moment nodig hebt.',
  },
  {
    title: 'Je cyclus',
    description:
      'Je cyclus kan veel vertellen over je hormonale gezondheid. Misschien heb je een lange of onregelmatige cyclus, veel PMS, pijn tijdens je menstruatie, spotting of merk je dat je klachten steeds op een bepaald moment in je cyclus toenemen. We kijken naar deze patronen en wat ze vertellen over je hormonale disbalans. Van daaruit kijken we wat jouw lichaam nodig heeft.',
  },
];

/** Wat je na drie maanden weet. */
const resultaten = [
  'Weet je wat er in elke fase van je cyclus verandert en hoe je je lichaam optimaal ondersteunt voor een cyclus zonder klachten',
  'Weet je welke maaltijden en voedingsstoffen je kunt inzetten om je lichaam te voorzien van de bouwstoffen voor hormoonaanmaak',
  'Heb je concrete aanpassingen gedaan in je voeding, slaap, stress en beweging die passen bij jouw dagelijks leven en die je klachten hebben laten verdwijnen',
  'Heb je een persoonlijk plan waarmee je ook na het traject precies weet wat jouw lijf nodig heeft',
  'Beïnvloeden je hormonale klachten niet langer je dagelijks leven',
];

/** De onderdelen van "Wat is inbegrepen?". */
const included = [
  {
    title: 'Online kennismakingsgesprek',
    description:
      'We starten met een vrijblijvend online gesprek om jouw hulpvraag helder te krijgen. We bespreken waar je nu tegenaan loopt, wat je graag wilt veranderen en of het 1:1 hormoontraject bij je past.',
  },
  {
    title: 'Uitgebreide intake',
    description:
      'Tijdens de uitgebreide intake brengen we jouw situatie uitgebreid in kaart. We kijken onder andere naar je klachten, cyclus, voeding, darmen, bloedsuiker, slaap, stress, beweging en leefstijl. Zo krijgen we zicht op de belangrijke puzzelstukjes binnen jouw situatie en krijgen we inzicht in de oorzaak van jouw probleem.',
  },
  {
    title: 'Vervolgconsulten',
    description:
      'Na de intake hebben we nog twee persoonlijke vervolgconsulten. We bespreken wat je hebt ervaren, wat er verandert en waar je tegenaan loopt. Op basis daarvan sturen we je persoonlijke plan steeds bij.',
  },
  {
    title: '3 maanden persoonlijke begeleiding',
    description:
      'Drie maanden lang sta ik naast je. Mijn begeleiding stopt niet zodra onze 1:1 sessie voorbij is. Ook tussen de sessies door kun je bij mij terecht met vragen, ervaringen en dingen waar je tegenaan loopt. We kijken samen wat er speelt, sturen bij waar nodig en bepalen steeds wat voor jou de volgende stap is.',
  },
  {
    title: 'WhatsApp-begeleiding',
    description:
      'Heb je tussen de afspraken door een vraag, loop je ergens tegenaan of wil je iets overleggen? Dan kun je me via WhatsApp bereiken. Zo hoef je niet te wachten tot onze volgende afspraak.',
  },
  {
    title: 'Persoonlijk plan',
    description:
      'We kijken naar het geheel: van je hormonen en darmgezondheid tot voeding, slaap, stress, leefstijl, mindset en je cyclus. Tijdens het traject evalueren we wat er verandert, wat wel en niet werkt en wat er in jouw dagelijks leven speelt. Op basis daarvan pas ik je persoonlijke behandelplan steeds aan, zodat het blijft aansluiten bij jouw klachten, behoeften en voortgang.',
  },
  {
    title: 'Jouw persoonlijke online health dashboard',
    description:
      'Een online omgeving die je helpt je lichaam beter te begrijpen en praktische stappen te zetten die passen bij jou. Alles wat je tijdens je traject nodig hebt, vind je overzichtelijk op één plek: van 100+ recepten en een maaltijdplanner tot cyclus-trackers, inzichten over je hormonen en darmen en praktische tools voor slaap, stress en ontspanning.',
  },
  {
    title: 'Praktische tools en opdrachten',
    description:
      'Je krijgt praktische tools en opdrachten waarmee je de inzichten uit onze gesprekken kunt vertalen naar je dagelijks leven. Geen enorme lijst met dingen die je moet afvinken, maar stappen die passen bij waar jij op dat moment staat.',
  },
  {
    title: 'Nourish Your Body e-book',
    description:
      'Je ontvangt mijn Nourish Your Body e-book met 50+ hormoonproof recepten, cyclusgerichte voeding en praktische inspiratie voor maaltijden die passen binnen een hormoon- en darmvriendelijke leefstijl.\u00a0\nT.w.v. €39,99\n',
  },
  {
    title: 'Aanvullend onderzoek indien passend',
    description:
      'Wanneer we tijdens het traject aanleiding zien voor aanvullend onderzoek, bespreken we samen welke informatie relevant kan zijn. Eventuele onderzoeken en supplementen zijn niet inbegrepen in de investering.',
  },
];

/** De vragen bij "Veelgestelde vragen". */
const faqs = [
  {
    question: 'Voor welke klachten kan ik het hormoontraject volgen?',
    answer: [
      'Het traject kan passend zijn wanneer je langere tijd klachten ervaart rondom je cyclus en hormonale gezondheid. Denk bijvoorbeeld aan PMS, een onregelmatige of pijnlijke menstruatie, vermoeidheid, acne, cravings, stemmingswisselingen, schommelingen in energie of PCOS/PMOS.\n\nMaar ook bij klachten die passen bij verschillende levensfases, denk aan: stoppen met anticonceptie, de overgang en alles rondom vruchtbaarheid en zwangerschap\n\n',
      'Tijdens de gratis kennismaking bespreken we jouw persoonlijke situatie.',
    ],
  },
  {
    question: 'Is dit traject ook geschikt als mijn bloedwaarden normaal zijn?',
    answer: [
      'Regulier bloedonderzoek is waardevol en wordt vooral ingezet om ziekten en medische afwijkingen op te sporen of uit te sluiten. Wanneer daar geen duidelijke afwijkingen uit komen, betekent dat niet automatisch dat er geen aanvullende informatie te verkrijgen is.\n\nIn mijn begeleiding kan aanvullend laboratoriumonderzoek van RP Sanitas Humanus worden ingezet om bepaalde puzzelstukjes verder te onderzoeken. Afhankelijk van jouw klachten en hulpvraag kan dit bijvoorbeeld informatie geven over hormonen, voedingsstoffen of andere relevante waarden.\n\nIk werk met laboratoriumonderzoek en niet met energetische of niet-laboratoriumgerichte testmethoden, zoals een EMB-test. De uitslagen zie ik altijd als aanvulling op de uitgebreide intake en mijn begeleiding met voeding en leefstijl.\n\nAanvullend onderzoek is geen standaard onderdeel van ieder traject. Eerst brengen we jouw klachten en situatie uitgebreid in kaart. Daarna kijken we of onderzoek iets kan toevoegen aan jouw begeleiding.\n',
    ],
  },
  {
    question: 'Wordt er altijd bloedonderzoek gedaan?',
    answer: [
      'Nee. Aanvullend onderzoek is niet standaard onderdeel van het traject. Wanneer we tijdens het traject aanleiding zien om verder te onderzoeken, bespreken we samen wat passend is.',
    ],
  },
  {
    question: 'Moet ik mijn voeding volledig omgooien?',
    answer: [
      'Nee, je krijgt geen streng voedingsschema mee. We kijken naar je huidige eetpatroon en bepalen samen welke aanpassingen voor jou relevant en haalbaar zijn. Het gaat er wel om dat je voeding tot je neemt die helpend zijn om je hormonale diabalans te helpen.',
    ],
  },
  {
    question: 'Krijg ik een supplementenadvies?',
    answer: [
      'Er is geen standaard supplementen advies dat voor iedereen werkt dus ik kijk individueel wat jouw lijf nodig heeft. Dit is altijd ter aanvulling en vervangt niet je voeding. Ik verkoop geen supplementen en ben dus ook niet gebonden aan bepaalde merken. Ik bekijk wat jouw lichaam nodig heeft en wat voor jouw klachten de beste aanvulling zou kunnen zijn.',
    ],
  },
  {
    question: 'Kan ik het traject online volgen?',
    answer: ['Ja. Het volledige traject kan online worden gevolgd.'],
  },
  {
    question:
      'Kan ik dit traject volgen als ik de pil slik of andere anticonceptie gebruik?',
    answer: [
      'Absoluut! Naast de pil of andere anticonceptie is het extra belangrijk om je lichaam te ondersteunen om alle stofjes te verwerken.',
    ],
  },
  {
    question: 'Hoe weet ik of dit traject bij mij past?',
    answer: [
      'Tijdens de gratis kennismaking bespreken we jouw klachten, hulpvraag en wat je graag wilt veranderen. Het gesprek is volledig vrijblijvend. Zo kun je rustig ontdekken of mijn manier van werken en het traject bij je passen.',
    ],
  },
];

/**
 * Opschrift boven een kop: kleine kapitalen met wat meer letterafstand.
 *
 * Het blauw van de site is de accentkleur van deze pagina, net als op de
 * bloedsuikertrajectpagina. Het lichtste blauw haalt op de cremekleur maar
 * 2,4:1, dus is voor de kleine labeltjes het diepe blauw gekozen (4,79:1).
 * Op de donkerblauwe band staat het label in het wit.
 */
const SectionLabel = ({ text, opDonker = false }: { text: string; opDonker?: boolean }) => (
  <p
    className={`mb-5 text-xs font-medium uppercase tracking-[0.16em] ${
      opDonker ? 'text-primary-foreground' : 'text-primary-deep'
    }`}
  >
    {text}
  </p>
);

/**
 * Zelfde vinkje als op de bloedsuikertrajectpagina: een licht rondje met een
 * blauwe vink erin. Op de donkerblauwe band is dat blauw zelf de achtergrond,
 * dus krijgt het rondje daar een lichte doorschijnende vulling met een witte vink.
 */
const CheckList = ({ items, opDonker = false }: { items: string[]; opDonker?: boolean }) => (
  <ul className="space-y-3">
    {items.map((item) => (
      <li key={item} className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex h-6 w-6 min-w-6 shrink-0 items-center justify-center rounded-full ${
            opDonker ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-background text-primary'
          }`}
          aria-hidden="true"
        >
          <Check className="h-3.5 w-3.5" />
        </span>
        <span className={`leading-relaxed ${opDonker ? '' : 'text-muted-foreground'}`}>{item}</span>
      </li>
    ))}
  </ul>
);

const Hormoontraject = () => {
  const { openModal } = useBookingModal();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [openIncluded, setOpenIncluded] = useState<number | null>(0);
  const [openLevensfase, setOpenLevensfase] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-background text-muted-foreground">
      <section className="pb-16 pt-10 md:pb-24 md:pt-16">
        <div className="container mx-auto px-6">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
            <FadeIn immediate>
              <SectionLabel text="1:1 traject · 3 maanden" />
              <h1 className="max-w-3xl text-3xl leading-tight text-foreground sm:text-4xl md:text-5xl lg:text-6xl">
                1:1 hormoontraject
              </h1>
              <p className="mt-6 max-w-xl text-lg text-primary-deep md:text-xl">
                De ene week voel je je energiek en zit je lekker in je vel. Een paar dagen later ben je prikkelbaar, moe, opgeblazen en heb je alleen nog maar zin in chocola.
              </p>
              <div className="mt-7 max-w-xl space-y-4 leading-relaxed">
                <p>
                  Misschien heb je al eens bloed laten prikken, je voeding aangepast, supplementen geprobeerd of eindeloos gezocht naar informatie. En toch vraag je je af waarom je je ondanks alles wat je doet nog steeds niet goed voelt.
                  <br /><br />
                  In het 1:1 hormoontraject gaan we 3 maanden samen aan de slag. We brengen jouw klachten en alle puzzelstukjes in kaart.&nbsp;
                  <br /><br />
                  Zo krijgen we inzicht in wat er bij jou meespeelt en wat jouw lichaam nodig heeft om de hormonale disbalans aan te pakken.
                  <br /><br />
                </p>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <CustomButton onClick={openModal}>
                  Plan een gratis kennismaking
                </CustomButton>
                <a
                  href="https://daniquekwakman.plugandpay.com/checkout/11-hormoon-traject"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-dark md:px-6"
                >
                  Start hier direct!
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </FadeIn>

            <FadeIn immediate delay={0.15}>
              <div className="aspect-[4/5] overflow-hidden rounded-2xl">
                <ParallaxImage
                  src={daniqueMatchCall}
                  alt="Danique Kwakman, orthomoleculair hormoon- en darmtherapeut, staat op een duin tijdens het 1:1 hormoontraject"
                  title="Danique Kwakman, orthomoleculair hormoon- en darmtherapeut"
                  className="h-full w-full"
                  eager
                />
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      <section className="border-y border-secondary/40 bg-card py-16 md:py-24">
        <div className="container mx-auto px-6">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
            <FadeIn>
              <SectionLabel text="Je bent niet elke week dezelfde versie van jezelf" />
              <h2 className="text-3xl text-foreground md:text-4xl">
                Je wilt begrijpen wat er in jouw lichaam gebeurt en waar je hormonale disbalans vandaan komt.
              </h2>
              <p className="mt-6 max-w-md leading-relaxed text-muted-foreground">
                Herken je dit?
              </p>
            </FadeIn>
            <FadeIn delay={0.1}>
              <CheckList items={signalen} />
              <p className="mt-8 max-w-md leading-relaxed text-foreground">
                {"\n"}
              </p>
            </FadeIn>
          </div>
        </div>
      </section>


      {/* Levensfase, cyclus en hormonale disbalans in een uitklapmenu: foto links,
          de onderwerpen rechts. Onder lg passen twee kolommen niet, daar staat de
          foto boven de lijst met een vaste hoogte. */}
      <section className="lg:grid lg:grid-cols-2">
        <div className="h-[45vh] w-full overflow-hidden sm:h-[55vh] lg:h-auto">
          <img
            src={granaatappelTrajectUrl}
            alt="Opengebroken granaatappel op een terracotta ondergrond in de zon"
            title="Wat jouw lichaam nodig heeft, verschilt per levensfase"
            width={1000}
            height={1334}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="flex items-center px-6 py-16 md:py-20 lg:px-12 xl:px-16">
          <FadeIn className="w-full">
            <SectionLabel text="Van inzicht naar een plan dat bij jou past" />
            <h2 className="text-3xl text-foreground md:text-4xl">
              Wat jouw lichaam nodig heeft, verschilt per levensfase.
            </h2>
            <div className="mt-8 border-t border-secondary/40">
              {levensfaseOnderwerpen.map((onderwerp, index) => {
                const isOpen = openLevensfase === index;
                return (
                  <div key={onderwerp.title} className="border-b border-secondary/40">
                    <m.button
                      type="button"
                      onClick={() => setOpenLevensfase(isOpen ? null : index)}
                      className="flex w-full items-center justify-between gap-6 py-6 text-left"
                      aria-expanded={isOpen}
                      whileHover={{ x: 3 }}
                      transition={{ duration: 0.2 }}
                    >
                      <h3 className="text-lg text-foreground md:text-xl">{onderwerp.title}</h3>
                      <m.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        className="shrink-0 text-foreground"
                      >
                        <ChevronDown className="h-5 w-5" aria-hidden="true" />
                      </m.span>
                    </m.button>
                    <m.div
                      initial={false}
                      animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <p className="pb-6 leading-relaxed">{onderwerp.description}</p>
                    </m.div>
                  </div>
                );
              })}
            </div>
          </FadeIn>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container mx-auto px-6">
          <div className="mx-auto max-w-6xl">
            <FadeIn className="max-w-3xl">
              <SectionLabel text="Hormonen staan niet op zichzelf" />
              <h2 className="text-3xl text-foreground md:text-4xl">
                {"Een hormonale disbalans ontstaat meestal niet door één ding.\n"}
              </h2>
              <div className="mt-6 space-y-4 leading-relaxed text-muted-foreground">
                <p>
                  {"Voeding, bloedsuiker, stress, slaap, darmen, beweging en veranderingen in je levensfase kunnen allemaal meespelen.Daarom kijken we tijdens het traject niet alleen naar je hormonen, maar naar het hele plaatje en vooral naar\u00a0wat er bij jou meespeelt.."}
                </p>
                <p>
                  {"\n"}
                </p>
              </div>
            </FadeIn>

            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {aandachtsvelden.map((veld, index) => (
                <FadeIn
                  key={veld.title}
                  delay={index * 0.06}
                  className={`border border-secondary/40 bg-card p-8 ${
                    index === aandachtsvelden.length - 1 ? 'md:col-span-2' : ''
                  }`}
                >
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-primary-deep">
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <h3 className="mt-3 text-2xl text-foreground">{veld.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {veld.description}
                  </p>
                </FadeIn>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-primary-dark py-16 text-primary-foreground md:py-24">
        <div className="container mx-auto px-6">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <FadeIn>
              <div className="aspect-[4/5] overflow-hidden rounded-2xl">
                <img
                  src={daniqueWalkingBeach}
                  alt="Danique Kwakman rent in een lange crèmekleurige jurk langs de waterkant op het strand"
                  title="Drie maanden de tijd om stap voor stap verder te komen"
                  width={682}
                  height={1024}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
            </FadeIn>
            <FadeIn delay={0.1}>
              <SectionLabel text="RESULTAAT NA 3 MAANDEN" opDonker />
              <h2 className="text-3xl text-primary-foreground md:text-4xl">
                In 3 maanden tijd naar hormonale balans, rust en vertrouwen in je lijf
              </h2>
              <p className="mt-6 leading-relaxed text-primary-foreground/85">
                {`Met het 1:1 hormoontraject gaan we 3 maanden gericht aan de slag met jouw hormonale klachten. Waarom heb je zoveel last van moodswings, acne, PCOS-klachten of voel je je tijdens je luteale fase compleet anders?   \n\nWe brengen in kaart welke factoren jouw hormonale klachten beïnvloeden. Met voeding, leefstijl en waar nodig aanvullend onderzoek kijken we wat jouw lichaam nodig heeft en passen we dit gedurende het traject stap voor stap aan.\n`}
              </p>
              <p className="mt-4 leading-relaxed text-primary-foreground/85">
                {"\n"}
              </p>
              <p className="mt-8 leading-relaxed text-primary-foreground/85">Na 3 maanden:</p>
              <div className="mt-6 text-primary-foreground/90">
                <CheckList items={resultaten} opDonker />
              </div>
              <p className="mt-8 font-serif text-2xl text-primary-foreground md:text-3xl">
                {"\n"}
              </p>
              <CustomButton onClick={openModal} variant="white" className="mt-9">
                Plan een gratis kennismaking
              </CustomButton>
            </FadeIn>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container mx-auto px-6">
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <FadeIn>
              <div className="relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-t-full rounded-b-md bg-secondary/10 lg:max-w-none">
                <img
                  src={daniqueAbout}
                  alt="Danique Kwakman, orthomoleculair hormoon- en darmtherapeut in Hoorn"
                  title="Danique Kwakman, orthomoleculair hormoon- en darmtherapeut"
                  width="1280"
                  height="1920"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </FadeIn>
            <FadeIn delay={0.1}>
              <SectionLabel text="Hi, ik ben Danique" />
              <h2 className="text-3xl text-foreground md:text-4xl">
                Van jarenlang zoeken naar begrijpen wat mijn lichaam nodig heeft
              </h2>
              <p className="mt-6 leading-relaxed">
                Na 10+ jaar hormonale klachten kreeg ik de diagnose PCOS. Ik had last van onregelmatige cyclussen, vermoeidheid, acne en moodswings. De reguliere zorg hielp me aan de diagnose, maar ik miste de praktische handvatten om mijn klachten in het dagelijks leven te ondersteunen.
              </p>
              <p className="mt-4 leading-relaxed">
                Die ervaring vormt nog steeds de basis van hoe ik werk. Als orthomoleculair hormoon- en darmtherapeut en ex-verpleegkundige combineer ik mijn ervaring uit de reguliere zorg met mijn kennis over voeding, leefstijl en het lichaam.
              </p>
              <p className="mt-4 leading-relaxed">
                Ik weet hoe frustrerend het is als je voelt dat er meer speelt, maar niet weet waar je moet beginnen. Daar help ik je graag bij.
              </p>
              <Link to="/over-mij" className="mt-8 inline-block">
                <CustomButton>Lees meer over mij</CustomButton>
              </Link>
            </FadeIn>
          </div>
        </div>
      </section>

      <section className="border-y border-secondary/40 bg-card py-16 md:py-24">
        <div className="container mx-auto px-6">
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
            <FadeIn>
              <div className="lg:sticky lg:top-28">
                <SectionLabel text="Alles wat je nodig hebt" />
                <h2 className="text-3xl text-foreground md:text-4xl">Wat is inbegrepen?</h2>
                <figure className="mt-8 overflow-hidden rounded-2xl bg-background">
                  <img
                    src={kookboekAsset.url}
                    alt="Opengeslagen kookboek met een foto van geroosterde groenten, liggend op een geel-wit gestreepte handdoek in de zon"
                    title="Recepten en praktische tools tijdens het 1:1 hormoontraject"
                    width={886}
                    height={1570}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[4/5] w-full object-cover"
                  />
                </figure>
              </div>
            </FadeIn>
            <FadeIn delay={0.1}>
              <div className="border-t border-secondary/40">
                {included.map((item, index) => {
                  const isOpen = openIncluded === index;
                  return (
                    <div key={item.title} className="border-b border-secondary/40">
                      <m.button
                        type="button"
                        onClick={() => setOpenIncluded(isOpen ? null : index)}
                        className="flex w-full items-center justify-between gap-6 py-6 text-left"
                        aria-expanded={isOpen}
                        whileHover={{ x: 3 }}
                        transition={{ duration: 0.2 }}
                      >
                        <h3 className="text-lg text-foreground md:text-xl">{item.title}</h3>
                        <m.span animate={{ rotate: isOpen ? 180 : 0 }} className="shrink-0 text-foreground">
                          <ChevronDown className="h-5 w-5" aria-hidden="true" />
                        </m.span>
                      </m.button>
                      <m.div
                        initial={false}
                        animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <p className="pb-6 leading-relaxed">{item.description}</p>
                      </m.div>
                    </div>
                  );
                })}
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container mx-auto px-6">
          <div className="mx-auto max-w-6xl">
            <FadeIn className="text-center">
              <SectionLabel text="Ervaringen" />
              <h2 className="text-3xl text-foreground md:text-4xl">En zij gingen je voor</h2>
            </FadeIn>
            <FadeIn delay={0.1} className="mt-12">
              <Testimonials testimonials={HORMOON_TESTIMONIALS} />
            </FadeIn>
          </div>
        </div>
      </section>

      <section className="bg-secondary/20 py-16 md:py-24">
        <div className="container mx-auto px-6">
          <div className="mx-auto max-w-3xl">
            <FadeIn className="text-center">
              <h2 className="text-3xl text-foreground md:text-4xl">Veelgestelde vragen</h2>
            </FadeIn>
            <div className="mt-10 border-t border-secondary/60">
              {faqs.map((faq, index) => {
                const isOpen = openFaq === index;
                return (
                  <FadeIn key={faq.question} delay={index * 0.04}>
                    <div className="border-b border-secondary/60">
                      <m.button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : index)}
                        className="flex w-full items-center justify-between gap-6 py-6 text-left"
                        aria-expanded={isOpen}
                        whileHover={{ x: 3 }}
                        transition={{ duration: 0.2 }}
                      >
                        <h3 className="text-lg text-foreground md:text-xl">{faq.question}</h3>
                        <m.span animate={{ rotate: isOpen ? 180 : 0 }} className="shrink-0 text-foreground">
                          <ChevronDown className="h-5 w-5" aria-hidden="true" />
                        </m.span>
                      </m.button>
                      <m.div
                        initial={false}
                        animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-4 pb-6">
                          {faq.answer.map((paragraph, pIdx) => (
                            <p key={pIdx} className="leading-relaxed">
                              {paragraph}
                            </p>
                          ))}
                        </div>
                      </m.div>
                    </div>
                  </FadeIn>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container mx-auto px-6">
          <FadeIn className="mx-auto max-w-5xl overflow-hidden rounded-2xl border border-secondary/50 bg-card">
            <div className="grid lg:grid-cols-[0.85fr_1.15fr]">
              <img
                src={daniqueGlowup}
                alt="Danique Kwakman kijkt met opgeheven armen uit over zee op het strand"
                title="Drie maanden persoonlijke begeleiding tijdens het 1:1 hormoontraject"
                width={548}
                height={828}
                loading="lazy"
                decoding="async"
                className="h-72 w-full object-cover object-[center_35%] lg:h-full"
              />
              <div className="p-8 md:p-12">
                <SectionLabel text="Investering" />
                <h2 className="text-3xl text-foreground md:text-4xl">
                  Klaar om je hormonen in balans te brengen?
                </h2>
                <p className="mt-6 leading-relaxed">
                  Plan je gratis kennismakingsgesprek in.{"\u00a0"}
                </p>
                <p className="mt-4 leading-relaxed">
                  {"\n"}
                </p>
                <TrajectPrice pricing={trajectPrices.hormoontraject} />
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <a
                    href="https://daniquekwakman.plugandpay.com/checkout/11-hormoon-traject"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-dark md:px-6"
                  >
                    Start hier direct!
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <CustomButton onClick={openModal}>
                    Plan een gratis kennismaking
                  </CustomButton>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>
    </div>
  );
};

export default Hormoontraject;
