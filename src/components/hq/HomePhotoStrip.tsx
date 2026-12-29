import groceries from "@/assets/hq-home/hq-boodschappen-fruit.webp.asset.json";
import moodboard from "@/assets/hq-home/hq-moodboard-samenwerken.webp.asset.json";
import presentation from "@/assets/hq-home/hq-presentatie.webp.asset.json";
import laptop from "@/assets/hq-home/hq-werken-met-laptop.webp.asset.json";
import clients from "@/assets/hq-home/hq-honderd-nieuwe-klanten.webp.asset.json";
import followers from "@/assets/hq-home/hq-vijfduizend-volgers.webp.asset.json";
import social from "@/assets/hq-home/hq-social-media-iconen.webp.asset.json";

const photos = [
  {
    src: groceries.url,
    alt: "Boodschappentas met fruit",
    width: 900,
    height: 1350,
    className: "h-32 w-24 rounded-[2rem] sm:h-36 sm:w-28",
    position: "center 68%",
  },
  {
    src: moodboard.url,
    alt: "Twee vrouwen werken samen aan een moodboard",
    width: 1199,
    height: 1799,
    className: "h-36 w-32 rounded-2xl sm:h-40 sm:w-36",
    position: "center 45%",
  },
  {
    src: presentation.url,
    alt: "Presentatie bij een groot scherm",
    width: 1179,
    height: 1740,
    className: "h-28 w-24 rounded-[2.5rem] sm:h-32 sm:w-28",
    position: "center 38%",
  },
  {
    src: laptop.url,
    alt: "Ondernemer loopt met een laptop",
    width: 790,
    height: 1402,
    className: "h-36 w-28 rounded-[2rem] sm:h-44 sm:w-32",
    position: "center 42%",
  },
  {
    src: clients.url,
    alt: "100 new clients is calling",
    width: 1200,
    height: 1960,
    className: "h-32 w-24 rounded-2xl sm:h-36 sm:w-28",
    position: "center 24%",
  },
  {
    src: followers.url,
    alt: "5000 followers",
    width: 1200,
    height: 1200,
    className: "h-28 w-24 rounded-[2rem] sm:h-32 sm:w-28",
    position: "center",
  },
  {
    src: social.url,
    alt: "Social media-icoontjes met likes en volgers",
    width: 626,
    height: 626,
    className: "h-32 w-28 rounded-2xl sm:h-36 sm:w-32",
    position: "center",
  },
];

export function HomePhotoStrip() {
  return (
    <section
      aria-label="Sfeerbeelden"
      className="-mx-1 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <ol className="flex min-w-max items-center gap-3 px-1 sm:gap-4">
        {photos.map((photo, index) => (
          <li
            key={photo.src}
            className={`shrink-0 overflow-hidden border border-border/60 bg-card ${photo.className}`}
          >
            <img
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading="eager"
              fetchPriority={index === 0 ? "high" : "low"}
              decoding="async"
              className="h-full w-full object-cover"
              style={{ objectPosition: photo.position }}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}
