import React, { useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { Instagram, Linkedin, Mail, Mic, Calendar, Globe, Compass, Heart, ShoppingBag } from 'lucide-react';
import { WhatsAppIcon, TikTokIcon, SpotifyIcon } from '@/components/BrandIcons';
import { Link } from '@/lib/router-compat';
import { useBookingModal } from '@/components/BookingModal';
import logoFull from '@/assets/logo-full.svg';
import daniquePortret from '@/assets/danique-portret.webp';
import nourishCover from '@/assets/nourish-your-body-cover-2.webp.asset.json';
import weekmenuCover from '@/assets/weekmenu-omslag.webp.asset.json';


const NOURISH_HREF = '/webshop/nourish-your-body';

const LINKS = [
  {
    title: "Plan je gratis kennismaking in",
    href: "",
    icon: Calendar,
    internal: false,
    isBooking: true
  },
  {
    title: "Klik hier voor mijn aanbod en trajecten",
    href: "/behandelingen",
    icon: Compass,
    internal: true
  },
  {
    title: "Bekijk hier mijn website",
    href: "/",
    icon: Globe,
    internal: true
  }
];

const CONNECT_LINKS = [
  {
    title: "Beluister mijn podcast",
    subtitle: "Health and Hormone Secrets",
    href: "https://open.spotify.com/show/21JMWSXjs1SziLcNNNFHZf?si=iyjN2HWLQn6QvpWlDB8PRA",
    icon: Mic,
    internal: false
  },
  {
    title: "Mijn verhaal en missie",
    href: "/over-mij",
    icon: Heart,
    internal: true
  },
  {
    title: "Nieuwsbrief",
    subtitle: "Gratis inspiratie, tips en inzichten",
    href: "/nieuwsbrief",
    icon: Mail,
    internal: true
  }
];

const SHOP_LINKS = [
  {
    title: "Nourish Your Body – 50+ hormoonproof recepten",
    href: NOURISH_HREF,
    icon: ShoppingBag,
    internal: true
  }
];

const SOCIAL_LINKS = [
  { name: "E-mail", href: "mailto:info@daniquekwakman.nl", icon: Mail },
  { name: "WhatsApp", href: "https://wa.me/31682018727", icon: WhatsAppIcon },
  { name: "Instagram", href: "https://instagram.com/daniquekwakman", icon: Instagram },
  { name: "TikTok", href: "https://www.tiktok.com/@danique.kwakman?_r=1", icon: TikTokIcon },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/daniquekwakman", icon: Linkedin },
  { name: "Spotify", href: "https://open.spotify.com/show/21JMWSXjs1SziLcNNNFHZf?si=iyjN2HWLQn6QvpWlDB8PRA", icon: SpotifyIcon }
];


const containerVariants = {
  hidden: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? 48 : -48
  }),
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      x: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const },
      opacity: { duration: 0.2 },
      staggerChildren: 0.03,
      delayChildren: 0.02
    }
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? -48 : 48,
    transition: { duration: 0.16, ease: "easeIn" as const }
  })
};

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const }
  },
  exit: { opacity: 0, transition: { duration: 0.1 } }
};



type LinkItem = { title: string; subtitle?: string; href: string; icon: any; internal: boolean; isBooking?: boolean };

const Linktree: React.FC = () => {
  const { openModal } = useBookingModal();
  const [tab, setTab] = useState<'links' | 'shop'>('links');
  const linksRef = React.useRef<HTMLDivElement>(null);
  const shopRef = React.useRef<HTMLDivElement>(null);
  const [panelHeight, setPanelHeight] = useState<number | 'auto'>('auto');

  React.useLayoutEffect(() => {
    const measure = () => {
      const el = tab === 'links' ? linksRef.current : shopRef.current;
      if (el) setPanelHeight(el.offsetHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (linksRef.current) ro.observe(linksRef.current);
    if (shopRef.current) ro.observe(shopRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [tab]);





  const handleLinkClick = (link: LinkItem) => {
    if (link.isBooking) {
      openModal();
    } else if (link.internal) {
      window.location.href = link.href;
    } else {
      window.open(link.href, '_blank');
    }
  };

  const renderButton = (link: LinkItem, index: number) => (
    <m.button
      key={`${link.title}-${index}`}
      onClick={() => handleLinkClick(link)}
      className="w-full bg-background text-foreground rounded-full py-4 px-6 text-sm sm:text-base font-medium text-center transition-colors hover:bg-background/90"
      variants={itemVariants}
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
    >
      {link.title}
      {link.subtitle && (
        <span className="block mt-0.5 text-xs sm:text-sm font-normal text-foreground/60">
          {link.subtitle}
        </span>
      )}
    </m.button>
  );


  return (
    <div className="min-h-screen bg-background flex flex-col items-center px-4 py-6 md:py-10">
      <h1 className="sr-only">Danique Kwakman — Links en Resources</h1>

      <div className="w-full max-w-xl">
        {/* Card */}
        <m.div
          className="bg-primary rounded-3xl px-5 sm:px-8 pt-10 pb-12"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          {/* Avatar */}
          <div className="flex justify-center">
            <div className="w-24 h-24 rounded-full overflow-hidden ring-4 ring-background/40">
              <img width={400} height={400}
                src={daniquePortret}
                alt="Danique Kwakman"
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>

          {/* Logo */}
          <div className="flex justify-center mt-6">
            <img
              src={logoFull}
              alt="Danique Kwakman"
              className="h-7 w-auto brightness-0 invert opacity-95"
              loading="lazy"
              decoding="async"
            />
          </div>

          {/* Bio */}
          <p className="mt-5 text-center text-primary-foreground/90 text-sm sm:text-base leading-relaxed max-w-md mx-auto">
            Orthomoleculair hormoon- & darmtherapeut
          </p>

          {/* Tabs */}
          <div className="mt-7 mx-auto w-full max-w-xs bg-background/15 rounded-full p-1 flex relative">
            {/* Eén pil die meeschuift met een transform, in plaats van een
                layoutId per knop. Zelfde beweging, maar zonder de
                layout-feature van framer-motion. */}
            <m.span
              aria-hidden="true"
              className="absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] bg-background rounded-full"
              animate={{ x: tab === 'links' ? '0%' : '100%' }}
              transition={{ type: 'spring', stiffness: 700, damping: 40, mass: 0.5 }}
            />
            {(['links', 'shop'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`relative z-10 flex-1 rounded-full py-2 text-sm font-medium transition-colors ${
                  tab === t ? 'text-foreground' : 'text-primary-foreground/80'
                }`}
                aria-pressed={tab === t}
              >
                {t === 'links' ? 'Links' : 'Shop'}
              </button>
            ))}
          </div>

          {/* Links / Shop */}
          <m.div
            className="mt-6 -mx-5 sm:-mx-8 overflow-x-clip"
            animate={{ height: panelHeight }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <m.div
              className="flex items-start"
              animate={{ x: tab === 'links' ? '0%' : '-100%' }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <div
                ref={linksRef}
                className={`w-full shrink-0 px-5 sm:px-8 py-1 flex flex-col gap-3.5 ${tab === 'links' ? '' : 'pointer-events-none'}`}
                aria-hidden={tab !== 'links'}
              >
                <m.div variants={itemVariants} whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/e-book-weekmenu"
                    className="w-full bg-background text-foreground rounded-[28px] p-3 pr-5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 text-left transition-colors hover:bg-background/90"
                  >
                    <img
                      src={weekmenuCover.url}
                      alt="Omslag van het gratis weekmenu van Danique Kwakman met drie citroenen in haar handen"
                      title="Gratis hormoon- en darmproof weekmenu"
                      width={1200}
                      height={1697}
                      className="w-16 sm:w-20 h-auto rounded-2xl shrink-0"
                      decoding="async"
                    />
                    <span className="min-w-0 block">
                      <span className="block text-sm sm:text-base font-medium">Gratis hormoon- en darmproof weekmenu</span>
                      <span className="block mt-0.5 text-xs sm:text-sm font-normal text-foreground/60">
                        15 recepten voor ontbijt, lunch en diner, inclusief boodschappenlijst.
                      </span>
                      <span className="mt-2.5 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground px-4 py-1.5 text-xs font-medium">
                        Ontvang gratis e-book
                      </span>
                    </span>
                  </Link>
                </m.div>

                <p className="mt-4 text-center text-primary-foreground/80 text-xs font-semibold uppercase tracking-[0.18em]">
                  Ontdek hoe ik je kan helpen
                </p>

                {LINKS.map(renderButton)}

                <p className="mt-4 text-center text-primary-foreground/80 text-xs font-semibold uppercase tracking-[0.18em]">
                  Connect
                </p>

                {CONNECT_LINKS.map(renderButton)}
              </div>

              <div
                ref={shopRef}
                className={`w-full shrink-0 px-5 sm:px-8 py-1 flex flex-col gap-3.5 ${tab === 'shop' ? '' : 'pointer-events-none'}`}
                aria-hidden={tab !== 'shop'}
              >
                <m.div variants={itemVariants} whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    to="/e-book-weekmenu"
                    className="w-full bg-background text-foreground rounded-[28px] p-3 pr-5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 text-left transition-colors hover:bg-background/90"
                  >
                    <img
                      src={weekmenuCover.url}
                      alt="Omslag van het gratis weekmenu van Danique Kwakman met drie citroenen in haar handen"
                      title="Gratis hormoon- en darmproof weekmenu"
                      width={1200}
                      height={1697}
                      className="w-16 sm:w-20 h-auto rounded-2xl shrink-0"
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="min-w-0 block">
                      <span className="block text-sm sm:text-base font-medium">Gratis hormoon- en darmproof weekmenu</span>
                      <span className="block mt-0.5 text-xs sm:text-sm font-normal text-foreground/60">
                        15 recepten voor ontbijt, lunch en diner, inclusief boodschappenlijst.
                      </span>
                      <span className="mt-2.5 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground px-4 py-1.5 text-xs font-medium">
                        Bekijk het e-book
                      </span>
                    </span>
                  </Link>
                </m.div>

                <m.div variants={itemVariants} whileHover={{ scale: 1.02, y: -2 }} whileTap={{ scale: 0.98 }}>
                  <Link
                    to={NOURISH_HREF}
                    className="w-full bg-background text-foreground rounded-[28px] p-3 pr-5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 text-left transition-colors hover:bg-background/90"
                  >
                    <img
                      src={nourishCover.url}
                      alt="Nourish Your Body — 50+ hormoonproof recepten, cyclusgerichte voeding en maaltijden die je hormonen en darmen ondersteunen"
                      title="50+ hormoonproof recepten, cyclusgerichte voeding en maaltijden die je hormonen en darmen ondersteunen"
                      width={1080}
                      height={1101}
                      className="w-16 sm:w-20 h-auto rounded-2xl shrink-0"
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="min-w-0 block">
                      <span className="block text-sm sm:text-base font-medium">Nourish Your Body</span>
                      <span className="block mt-0.5 text-xs sm:text-sm font-normal text-foreground/60">
                        50+ hormoonproof recepten, cyclusgerichte voeding en maaltijden die je hormonen en darmen ondersteunen
                      </span>
                      <span className="mt-2.5 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground px-4 py-1.5 text-xs font-medium">
                        Bekijk e-book
                      </span>
                    </span>
                  </Link>
                </m.div>
              </div>
            </m.div>
          </m.div>




          {/* Socials */}
          <div className="mt-9 flex items-center justify-center gap-4 sm:gap-7">
            {SOCIAL_LINKS.map((social) => (
              <m.a
                key={social.name}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.name}
                title={social.name}
                className="text-primary-foreground shrink-0"
                whileHover={{
                  scale: 1.18,
                  y: -2,
                  transition: { type: "spring", stiffness: 400, damping: 22, mass: 0.5, delay: 0 },
                }}
                whileTap={{ scale: 0.94, transition: { duration: 0.1, delay: 0 } }}
              >
                <social.icon className="w-6 h-6" strokeWidth={1.75} />
              </m.a>
            ))}
          </div>

          <p className="mt-5 text-center text-[13px] font-light text-primary-foreground/70">
            Muntstraat 18 in Hoorn en online
          </p>
        </m.div>

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Danique Kwakman
        </p>
      </div>
    </div>
  );
};

export default Linktree;
