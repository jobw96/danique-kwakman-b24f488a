import React from 'react';
import { m } from 'framer-motion';
import { Section } from '@/components/Section';
import { FadeIn } from '@/components/Animations';
import { ArrowRight, Sparkles, CheckCircle2, CalendarDays, Leaf, ShoppingBasket } from 'lucide-react';
import weekmenuCover from '@/assets/weekmenu-omslag.webp.asset.json';

/** Gratis aanmelding loopt via een eigen Plug&Pay-checkout voor dit weekmenu. */
export const WEEKMENU_CHECKOUT_URL = 'https://daniquekwakman.plugandpay.com/checkout/hormoon-en-darmproof-weekmenu-1c6gwn';

const CheckoutButton = () => (
  <m.a
    href={WEEKMENU_CHECKOUT_URL}
    target="_blank"
    rel="noopener noreferrer"
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-8 py-4 rounded-md font-medium hover:bg-primary/90 transition-colors"
  >
    Ontvang gratis e-book
    <ArrowRight className="w-5 h-5" />
  </m.a>
);

const SectionTag = ({ text }: { text: string }) => (
  <div className="inline-block bg-primary text-primary-foreground text-xs px-4 py-1.5 rounded-full mb-6 font-medium tracking-wide">
    {text}
  </div>
);

const FEATURES = [
  { icon: CalendarDays, title: 'Overzicht in je week', desc: '15 recepten voor ontbijt, lunch en diner.' },
  { icon: Leaf, title: 'Hormoonproof en darmvriendelijk', desc: 'De recepten zijn overwegend koemelk-, gluten- en suikervrij.' },
  { icon: ShoppingBasket, title: 'Boodschappen geregeld', desc: 'Inclusief complete boodschappenlijst.' },
];

const YOU_GET = [
  '15 hormoonproof en darmvriendelijke recepten',
  'Ontbijt, lunch en diner',
  'Een complete boodschappenlijst',
  'Recepten die zijn samengesteld met een stabiele energie gedurende de dag in gedachten',
  'Meer structuur en minder keuzestress',
];

const FOR_YOU = [
  'Je veel recepten opslaat, maar het geen geheel wordt',
  'Je goed voor je hormonen en darmen wilt zorgen en niet weet waar je moet beginnen',
  'Je niet elke dag wilt nadenken over wat je gaat eten',
];

const EbookWeekmenu = () => {

  return (
    <div className="min-h-screen">
      <Section className="pt-12 md:pt-20 bg-background">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center gap-16 mb-20">
            <div className="lg:w-[65%]">
              <FadeIn>
                <SectionTag text="Gratis E-book" />
                <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl lg:text-6xl text-foreground mb-6 leading-tight">
                  Gratis hormoon- en <span className="italic text-secondary">darmproof</span> weekmenu
                </h1>
                <p className="text-lg text-muted-foreground leading-relaxed mb-8">
                  Last van een opgeblazen buik, energiedips of trek in zoet? Met dit weekmenu zie je in één oogopslag wat je kunt eten, zodat je niet elke dag opnieuw hoeft na te denken.
                </p>
                <CheckoutButton />
              </FadeIn>
            </div>
            <div className="lg:w-[35%] w-full max-w-sm lg:max-w-none">
              <FadeIn delay={0.2} className="relative rounded-[2rem] overflow-hidden">
                <img
                  src={weekmenuCover.url}
                  alt="Omslag van het weekmenu van Danique Kwakman: handen die drie citroenen vasthouden voor een linnen jurk op het strand"
                  title="Omslag van het gratis weekmenu van Danique Kwakman"
                  width={1200}
                  height={1697}
                  className="w-full h-auto"
                  decoding="async"
                />
              </FadeIn>
            </div>
          </div>

          <FadeIn>
            <div className="max-w-3xl mx-auto mb-20">
              <p className="text-xs uppercase tracking-[0.2em] text-primary mb-4">Hormoon en darmproof weekmenu</p>
              <h2 className="font-serif text-3xl md:text-4xl text-foreground mb-6">Je hoeft niet meer elke dag na te denken over wat je eet!</h2>
              <div className="space-y-4 text-lg text-muted-foreground leading-relaxed">
                <p>Door alle informatie en losse recepten online zie je vaak niet meer wat nu écht bij jou past. Je slaat van alles op, maar het voelt niet als één geheel. En rond etenstijd sta je weer voor de koelkast: wat eten we vandaag?</p>
                <p>Met dit weekmenu bouw je stap voor stap aan een stabiele basis voor je hormonen en darmen. Je ziet in één oogopslag wat je kunt eten, zodat je niet meer elke dag hoeft na te denken.</p>
              </div>
              <h3 className="font-serif text-2xl text-foreground mt-10 mb-5">Dit krijg je:</h3>
              <ul className="space-y-3">
                {YOU_GET.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-muted-foreground">
                    <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-muted-foreground">De recepten zijn overwegend koemelk-, gluten- en suikervrij.</p>
              <div className="mt-8"><CheckoutButton /></div>
            </div>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-20">
            {FEATURES.map((item, i) => (
              <FadeIn key={item.title} delay={i * 0.1}>
                <m.div
                  className="bg-white p-8 rounded-2xl border border-secondary/30 h-full"
                  whileHover={{ y: -8 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                >
                  <div className="w-12 h-12 bg-background rounded-full flex items-center justify-center text-primary mb-6">
                    <item.icon size={24} />
                  </div>
                  <h3 className="font-serif text-xl text-foreground mb-3">{item.title}</h3>
                  <p className="text-muted-foreground">{item.desc}</p>
                </m.div>
              </FadeIn>
            ))}
          </div>

          <FadeIn>
            <div className="bg-white rounded-3xl p-4 sm:p-8 md:p-12 border border-secondary/30 mb-20">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
                <div>
                  <h2 className="font-serif text-3xl md:text-4xl text-foreground mb-6">In dit e-book laat ik je zien:</h2>
                  <div className="space-y-6 text-muted-foreground leading-relaxed">
                    <p>Hoe je stap voor stap bouwt aan een stabiele basis voor je hormonen en darmen, zonder streng dieet.</p>
                    <div>
                      <p className="font-medium text-foreground mb-4">Dit e-book is voor jou als:</p>
                      <div className="space-y-3">
                        {FOR_YOU.map((item, i) => (
                          <m.div
                            key={item}
                            className="flex items-start gap-3"
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.1 }}
                          >
                            <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0 mt-0.5">
                              <Sparkles size={14} />
                            </div>
                            <span>{item}</span>
                          </m.div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div id="download-form">
                  <m.div
                    className="p-4 sm:p-8 rounded-2xl sticky top-24"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 }}
                  >
                    <p className="text-muted-foreground leading-relaxed mb-6">Vraag het weekmenu gratis aan en je ontvangt het direct in je mailbox.</p>
                    <CheckoutButton />
                  </m.div>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </Section>
    </div>
  );
};

export default EbookWeekmenu;
