import type { DestinationDetailContent } from "../premium-destinations/destinationDetailTypes";

const CDN_BASE_URL =
  "https://enchanting-mp-b2b.blr1.cdn.digitaloceanspaces.com/destination-gallery";
const PACHMARHI_CDN_DIRECTORY = `${CDN_BASE_URL}/pachmarhi`;

export interface DestinationMediaAsset {
  filename: string;
  url: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface DestinationMediaGalleryItem {
  order: number;
  asset: DestinationMediaAsset;
  title: string;
  category: string;
  caption: string;
  focal: string;
  aspect: "landscape" | "portrait" | "wide" | "square";
  visualReviewRequired?: boolean;
}

export interface DestinationMediaCatalogueEntry {
  assets: Readonly<Record<string, DestinationMediaAsset>>;
  roles: {
    hero: DestinationMediaAsset;
    destinationCard: DestinationMediaAsset;
    highlights: Readonly<Record<string, DestinationMediaAsset>>;
    themes: Readonly<Record<string, DestinationMediaAsset>>;
  };
  gallery?: readonly DestinationMediaGalleryItem[];
}

interface DestinationMediaSource {
  filename: string;
  width: number;
  height: number;
}

interface DestinationMediaRoleMapping {
  hero: DestinationMediaSource;
  highlights: Readonly<Record<string, DestinationMediaSource>>;
  themes: Readonly<Record<string, DestinationMediaSource>>;
}

function createApprovedAsset(
  slug: string,
  source: DestinationMediaSource,
): DestinationMediaAsset {
  const { filename, width, height } = source;
  const label = filename
    .replace(/\.webp$/i, "")
    .replace(/^theme-/, "")
    .replace(/-/g, " ");
  const destination = slug.replace(/-/g, " ");

  return {
    filename,
    url: `${CDN_BASE_URL}/${slug}/${filename}`,
    alt: `${label} in ${destination}`,
    width,
    height,
  };
}

function createDestinationMedia(
  slug: string,
  mapping: DestinationMediaRoleMapping,
): DestinationMediaCatalogueEntry {
  const hero = createApprovedAsset(slug, mapping.hero);
  const highlights = Object.fromEntries(
    Object.entries(mapping.highlights).map(([id, filename]) => [
      id,
      createApprovedAsset(slug, filename),
    ]),
  );
  const themes = Object.fromEntries(
    Object.entries(mapping.themes).map(([id, filename]) => [
      id,
      createApprovedAsset(slug, filename),
    ]),
  );
  const assets = Object.fromEntries(
    [hero, ...Object.values(highlights), ...Object.values(themes)].map((asset) => [
      asset.filename,
      asset,
    ]),
  );

  return {
    assets,
    roles: {
      hero,
      destinationCard: hero,
      highlights,
      themes,
    },
  };
}

function createAsset(filename: string, alt: string) {
  return {
    filename,
    url: `${PACHMARHI_CDN_DIRECTORY}/${filename}`,
    alt,
  };
}

const pachmarhiAssets = {
  beeFalls: createAsset(
    "pachmarhi-beefalls.webp",
    "A tall waterfall plunging through dense monsoon forest at Bee Falls, Pachmarhi",
  ),
  dhoopgarh: createAsset(
    "pachmarhi-dhoopgarh.webp",
    "Golden hour light catching the highest peak of the Satpura range at Dhoopgarh",
  ),
  duchessFalls: createAsset(
    "pachmarhi-duchess.webp",
    "A secluded cascade tumbling over dark rock in the forests of Pachmarhi",
  ),
  hero: createAsset(
    "pachmarhi-hero.webp",
    "Verdant Pachmarhi valley unfolding across forested hills",
  ),
  jataShankar: createAsset(
    "pachmarhi-jatashankar.webp",
    "Limestone cave interior of Jata Shankar with sculptural rock formations",
  ),
  pandavCaves: createAsset(
    "pachmarhi-pandav.webp",
    "Ancient rock-cut cave chambers carved into a hillside in Pachmarhi",
  ),
  sunset: createAsset(
    "pachmarhi-sunset.webp",
    "Golden sunset over the layered Satpura hills",
  ),
  themeAdventure: createAsset(
    "theme-adventure.webp",
    "Pachmarhi soft-adventure experience",
  ),
  themeCaves: createAsset(
    "theme-caves.webp",
    "Pachmarhi caves and sacred-site experience",
  ),
  themeColonial: createAsset(
    "theme-colonial.webp",
    "Pachmarhi colonial heritage experience",
  ),
  themeNature: createAsset(
    "theme-nature.webp",
    "Pachmarhi nature and viewpoint experience",
  ),
} as const;

const pachmarhiCatalogueEntry = {
  assets: pachmarhiAssets,
  roles: {
    hero: pachmarhiAssets.hero,
    destinationCard: pachmarhiAssets.hero,
    highlights: {
      priyadarshini: pachmarhiAssets.sunset,
      dhoopgarh: pachmarhiAssets.dhoopgarh,
      beeFall: pachmarhiAssets.beeFalls,
      "bee-fall": pachmarhiAssets.beeFalls,
      duchessFall: pachmarhiAssets.duchessFalls,
      "duchess-fall": pachmarhiAssets.duchessFalls,
      pandavCaves: pachmarhiAssets.pandavCaves,
      "pandav-caves": pachmarhiAssets.pandavCaves,
      jataShankar: pachmarhiAssets.jataShankar,
      "jata-shankar": pachmarhiAssets.jataShankar,
    },
    themes: {
      nature: pachmarhiAssets.themeNature,
      caves: pachmarhiAssets.themeCaves,
      colonial: pachmarhiAssets.themeColonial,
      adventure: pachmarhiAssets.themeAdventure,
    },
  },
  gallery: [
    {
      order: 1,
      asset: pachmarhiAssets.beeFalls,
      title: "Bee Falls",
      category: "Waterfall",
      caption: "A silver column of monsoon water cutting through basalt, moss and wild bamboo.",
      focal: "center center",
      aspect: "portrait",
      visualReviewRequired: true,
    },
    {
      order: 2,
      asset: pachmarhiAssets.dhoopgarh,
      title: "Dhoopgarh Sunset",
      category: "Summit",
      caption: "The highest peak in the Satpura range, where the sun dissolves into a sea of forested ridges.",
      focal: "center 42%",
      aspect: "landscape",
      visualReviewRequired: true,
    },
    {
      order: 3,
      asset: pachmarhiAssets.duchessFalls,
      title: "Duchess Falls",
      category: "Waterfall",
      caption: "A secluded cascade hidden in the deep woods, heard long before it is seen.",
      focal: "center 28%",
      aspect: "portrait",
      visualReviewRequired: true,
    },
    {
      order: 4,
      asset: pachmarhiAssets.hero,
      title: "Pachmarhi",
      category: "Destination",
      caption: "",
      focal: "center center",
      aspect: "landscape",
      visualReviewRequired: true,
    },
    {
      order: 5,
      asset: pachmarhiAssets.jataShankar,
      title: "Jata Shankar",
      category: "Sacred Cave",
      caption: "A limestone sanctuary associated with Lord Shiva.",
      focal: "center 48%",
      aspect: "landscape",
      visualReviewRequired: true,
    },
    {
      order: 6,
      asset: pachmarhiAssets.pandavCaves,
      title: "Pandav Caves",
      category: "Heritage",
      caption: "Rock-hewn chambers said to have sheltered the Pandavas in exile.",
      focal: "center 55%",
      aspect: "landscape",
      visualReviewRequired: true,
    },
    {
      order: 7,
      asset: pachmarhiAssets.sunset,
      title: "Priyadarshini Point",
      category: "Viewpoint",
      caption: "Expansive valley views from a celebrated hilltop lookout.",
      focal: "center 46%",
      aspect: "landscape",
      visualReviewRequired: true,
    },
    {
      order: 8,
      asset: pachmarhiAssets.themeAdventure,
      title: "Soft Adventure",
      category: "Theme",
      caption: "",
      focal: "center center",
      aspect: "landscape",
      visualReviewRequired: true,
    },
    {
      order: 9,
      asset: pachmarhiAssets.themeCaves,
      title: "Caves & Sacred Sites",
      category: "Theme",
      caption: "",
      focal: "center center",
      aspect: "landscape",
      visualReviewRequired: true,
    },
    {
      order: 10,
      asset: pachmarhiAssets.themeColonial,
      title: "Colonial Charm",
      category: "Theme",
      caption: "",
      focal: "center center",
      aspect: "landscape",
      visualReviewRequired: true,
    },
    {
      order: 11,
      asset: pachmarhiAssets.themeNature,
      title: "Nature & Viewpoints",
      category: "Theme",
      caption: "",
      focal: "center center",
      aspect: "landscape",
      visualReviewRequired: true,
    },
  ],
} satisfies DestinationMediaCatalogueEntry;

const additionalDestinationMediaCatalogue = {
  "alirajpur": createDestinationMedia("alirajpur", {
    hero: { filename: "alirajpur-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "katthiwada-hills": { filename: "alirajpur-katthiwada.webp", width: 1083, height: 841 },
      "katthiwada-waterfall": { filename: "alirajpur-waterfall.webp", width: 1083, height: 841 },
      "pithora-art-aadharkaanch": { filename: "alirajpur-pithora.webp", width: 1083, height: 841 },
      "noorjahan-mango-heritage": { filename: "alirajpur-noorjahan.webp", width: 1083, height: 841 },
      "bhagoria-festival-haats": { filename: "alirajpur-bhagoria.webp", width: 1083, height: 841 },
      "narmada-backwaters-kherwada": { filename: "alirajpur-narmada-backwaters.webp", width: 1083, height: 841 },
    },
    themes: {
      "hills-seasonal-nature": { filename: "theme-hills.webp", width: 600, height: 840 },
      "traditional-art-crafts": { filename: "theme-crafts.webp", width: 600, height: 840 },
      "festivals-regional-culture": { filename: "theme-festivals.webp", width: 600, height: 840 },
      "backwaters-slow-travel": { filename: "theme-backwaters.webp", width: 600, height: 840 },
    },
  }),
  "amarkantak": createDestinationMedia("amarkantak", {
    hero: { filename: "amarkantak-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "amarkantak-narmada-udgam-kund": { filename: "amarkantak-narmada-udgam-kund.webp", width: 1083, height: 841 },
      "amarkantak-kalachuri-temples": { filename: "amarkantak-kalachuri-temples.webp", width: 1083, height: 841 },
      "amarkantak-kapildhara-waterfall": { filename: "amarkantak-kapildhara-waterfall.webp", width: 1083, height: 841 },
      "amarkantak-dugdh-dhara-waterfall": { filename: "amarkantak-dugdh-dhara-waterfall.webp", width: 1083, height: 841 },
      "amarkantak-mai-ki-bagiya": { filename: "amarkantak-mai-ki-bagiya.webp", width: 1083, height: 841 },
      "amarkantak-sonmuda-viewpoint": { filename: "amarkantak-sonmuda-viewpoint.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-narmada-udgam-sacred-traditions": { filename: "theme-narmada-udgam-sacred-traditions.webp", width: 600, height: 840 },
      "theme-kalachuri-temple-heritage-walk": { filename: "theme-kalachuri-temple-heritage-walk.webp", width: 600, height: 840 },
      "theme-kapildhara-dugdh-dhara-trail": { filename: "theme-kapildhara-dugdh-dhara-trail.webp", width: 600, height: 840 },
      "theme-kabir-forest-reflection": { filename: "theme-kabir-forest-reflection.webp", width: 600, height: 840 },
    },
  }),
  "bandhavgarh": createDestinationMedia("bandhavgarh", {
    hero: { filename: "bandhavgarh-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "bandhavgarh-tala-zone": { filename: "bandhavgarh-tala-zone.webp", width: 1083, height: 841 },
      "bandhavgarh-magdhi-zone": { filename: "bandhavgarh-magdhi-zone.webp", width: 1083, height: 841 },
      "bandhavgarh-khitauli-zone": { filename: "bandhavgarh-khitauli-zone.webp", width: 1083, height: 841 },
      "bandhavgarh-shesh-shaiya": { filename: "bandhavgarh-shesh-shaiya.webp", width: 1083, height: 841 },
      "bandhavgarh-fort-plateau": { filename: "bandhavgarh-fort-plateau.webp", width: 1083, height: 841 },
      "bandhavgarh-bamboo-woodlands": { filename: "bandhavgarh-bamboo-woodlands.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-jeep-safaris": { filename: "theme-jeep-safaris.webp", width: 600, height: 840 },
      "theme-tiger-tracking": { filename: "theme-tiger-tracking.webp", width: 600, height: 840 },
      "theme-shesh-shaiya-heritage": { filename: "theme-shesh-shaiya-heritage.webp", width: 600, height: 840 },
      "theme-birding-nature-walks": { filename: "theme-birding-nature-walks.webp", width: 600, height: 840 },
    },
  }),
  "bhedaghat": createDestinationMedia("bhedaghat", {
    hero: { filename: "bhedaghat-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "marble-gorge": { filename: "bhedaghat-marble-gorge.webp", width: 1083, height: 841 },
      "dhuandhar": { filename: "bhedaghat-dhuandhar.webp", width: 1083, height: 841 },
      "boat-ride": { filename: "bhedaghat-boat-ride.webp", width: 1083, height: 841 },
      "yogini-temple": { filename: "bhedaghat-yogini.webp", width: 1083, height: 841 },
      "ropeway": { filename: "bhedaghat-ropeway.webp", width: 1083, height: 841 },
      "moonlit-ride": { filename: "bhedaghat-moonlit.webp", width: 1083, height: 841 },
    },
    themes: {
      "marble": { filename: "theme-marble.webp", width: 600, height: 840 },
      "waterfall": { filename: "theme-waterfall.webp", width: 600, height: 840 },
      "heritage": { filename: "theme-heritage.webp", width: 600, height: 840 },
      "photography": { filename: "theme-photography.webp", width: 600, height: 840 },
    },
  }),
  "bhimbetka": createDestinationMedia("bhimbetka", {
    hero: { filename: "bhimbetka-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "bhimbetka-auditorium": { filename: "bhimbetka-auditorium.webp", width: 1083, height: 841 },
      "bhimbetka-zoo-rock": { filename: "bhimbetka-zoo-rock.webp", width: 1083, height: 841 },
      "bhimbetka-boar-rock": { filename: "bhimbetka-boar-rock.webp", width: 1083, height: 841 },
      "bhimbetka-turtle-rock": { filename: "bhimbetka-turtle-rock.webp", width: 1083, height: 841 },
      "bhimbetka-hunting-scenes": { filename: "bhimbetka-hunting-scenes.webp", width: 1083, height: 841 },
      "bhimbetka-rock-shelters": { filename: "bhimbetka-rock-shelters.webp", width: 1083, height: 841 },
    },
    themes: {
      "rock-art-walk": { filename: "theme-rock-art-walk.webp", width: 600, height: 840 },
      "human-history": { filename: "theme-human-history.webp", width: 600, height: 840 },
      "rock-landscape": { filename: "theme-rock-landscape.webp", width: 600, height: 840 },
      "bhojpur-excursion": { filename: "theme-bhojpur-excursion.webp", width: 600, height: 840 },
    },
  }),
  "bhojpur": createDestinationMedia("bhojpur", {
    hero: { filename: "bhojpur-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "bhojpur-bhojeshwar-mahadev-temple": { filename: "bhojpur-bhojeshwar-mahadev-temple.webp", width: 1083, height: 841 },
      "bhojpur-monumental-shiva-lingam": { filename: "bhojpur-monumental-shiva-lingam.webp", width: 1083, height: 841 },
      "bhojpur-monumental-pillars-carvings": { filename: "bhojpur-monumental-pillars-carvings.webp", width: 1083, height: 841 },
      "bhojpur-unfinished-architecture-ramps": { filename: "bhojpur-unfinished-architecture-ramps.webp", width: 1083, height: 841 },
      "bhojpur-ancient-dam-remains": { filename: "bhojpur-ancient-dam-remains.webp", width: 1083, height: 841 },
      "bhojpur-historic-jain-shrine": { filename: "bhojpur-historic-jain-shrine.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-bhojeshwar-mahadev-darshan": { filename: "theme-bhojeshwar-mahadev-darshan.webp", width: 600, height: 840 },
      "theme-raja-bhoj-architectural-interpretation": { filename: "theme-raja-bhoj-architectural-interpretation.webp", width: 600, height: 840 },
      "theme-ancient-engineering-betwa-landscape": { filename: "theme-ancient-engineering-betwa-landscape.webp", width: 600, height: 840 },
      "theme-bhojpur-bhimbetka-bhopal-circuit": { filename: "theme-bhojpur-bhimbetka-bhopal-circuit.webp", width: 600, height: 840 },
    },
  }),
  "bhopal": createDestinationMedia("bhopal", {
    hero: { filename: "bhopal-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "bhopal-taj-ul-masajid": { filename: "bhopal-taj-ul-masajid.webp", width: 1083, height: 841 },
      "bhopal-gauhar-mahal": { filename: "bhopal-gauhar-mahal.webp", width: 1083, height: 841 },
      "bhopal-shaukat-mahal": { filename: "bhopal-shaukat-mahal.webp", width: 1083, height: 841 },
      "bhopal-sadar-manzil": { filename: "bhopal-sadar-manzil.webp", width: 1083, height: 841 },
      "bhopal-moti-masjid": { filename: "bhopal-moti-masjid.webp", width: 1083, height: 841 },
      "bhopal-tribal-museum": { filename: "bhopal-tribal-museum.webp", width: 1083, height: 841 },
    },
    themes: {
      "begums-heritage": { filename: "theme-begums-heritage.webp", width: 600, height: 840 },
      "historic-mosques": { filename: "theme-historic-mosques.webp", width: 600, height: 840 },
      "museums-culture": { filename: "theme-museums-culture.webp", width: 600, height: 840 },
      "upper-lake": { filename: "theme-upper-lake.webp", width: 600, height: 840 },
    },
  }),
  "burhanpur": createDestinationMedia("burhanpur", {
    hero: { filename: "burhanpur-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "burhanpur-shahi-qila": { filename: "burhanpur-shahi-qila.webp", width: 1083, height: 841 },
      "burhanpur-asirgarh-fort": { filename: "burhanpur-asirgarh-fort.webp", width: 1083, height: 841 },
      "burhanpur-jama-masjid": { filename: "burhanpur-jama-masjid.webp", width: 1083, height: 841 },
      "burhanpur-kundi-bhandara": { filename: "burhanpur-kundi-bhandara.webp", width: 1083, height: 841 },
      "burhanpur-black-taj": { filename: "burhanpur-black-taj.webp", width: 1083, height: 841 },
      "burhanpur-ahukhana": { filename: "burhanpur-ahukhana.webp", width: 1083, height: 841 },
    },
    themes: {
      "mughal-heritage": { filename: "theme-mughal-heritage.webp", width: 600, height: 840 },
      "asirgarh-trail": { filename: "theme-asirgarh-trail.webp", width: 600, height: 840 },
      "water-engineering": { filename: "theme-water-engineering.webp", width: 600, height: 840 },
      "sacred-culture": { filename: "theme-sacred-culture.webp", width: 600, height: 840 },
    },
  }),
  "chanderi": createDestinationMedia("chanderi", {
    hero: { filename: "chanderi-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "chanderi-fort": { filename: "chanderi-fort.webp", width: 1083, height: 841 },
      "chanderi-badal-mahal": { filename: "chanderi-badal-mahal.webp", width: 1083, height: 841 },
      "chanderi-koshak-mahal": { filename: "chanderi-koshak-mahal.webp", width: 1083, height: 841 },
      "chanderi-kati-ghati": { filename: "chanderi-kati-ghati.webp", width: 1083, height: 841 },
      "chanderi-jama-masjid": { filename: "chanderi-jama-masjid.webp", width: 1083, height: 841 },
      "chanderi-raja-rani-mahal": { filename: "chanderi-raja-rani-mahal.webp", width: 1083, height: 841 },
    },
    themes: {
      "fort-heritage": { filename: "theme-fort-heritage.webp", width: 600, height: 840 },
      "handloom-weaving": { filename: "theme-handloom-weaving.webp", width: 600, height: 840 },
      "jain-heritage": { filename: "theme-jain-heritage.webp", width: 600, height: 840 },
      "medieval-museum": { filename: "theme-medieval-museum.webp", width: 600, height: 840 },
    },
  }),
  "chitrakoot": createDestinationMedia("chitrakoot", {
    hero: { filename: "chitrakoot-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "chitrakoot-ram-ghat-mandakini": { filename: "chitrakoot-ram-ghat-mandakini.webp", width: 1083, height: 841 },
      "chitrakoot-kamadgiri-kamtanath": { filename: "chitrakoot-kamadgiri-kamtanath.webp", width: 1083, height: 841 },
      "chitrakoot-janaki-kund": { filename: "chitrakoot-janaki-kund.webp", width: 1083, height: 841 },
      "chitrakoot-sati-anusuya-ashram": { filename: "chitrakoot-sati-anusuya-ashram.webp", width: 1083, height: 841 },
      "chitrakoot-hanuman-dhara": { filename: "chitrakoot-hanuman-dhara.webp", width: 1083, height: 841 },
      "chitrakoot-gupt-godavari-caves": { filename: "chitrakoot-gupt-godavari-caves.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-mandakini-ghats-evening-aarti": { filename: "theme-mandakini-ghats-evening-aarti.webp", width: 600, height: 840 },
      "theme-kamadgiri-parikrama-pilgrimage": { filename: "theme-kamadgiri-parikrama-pilgrimage.webp", width: 600, height: 840 },
      "theme-ramayana-sacred-heritage-circuit": { filename: "theme-ramayana-sacred-heritage-circuit.webp", width: 600, height: 840 },
      "theme-forest-caves-contemplative-landscapes": { filename: "theme-forest-caves-contemplative-landscapes.webp", width: 600, height: 840 },
    },
  }),
  "datia": createDestinationMedia("datia", {
    hero: { filename: "datia-hero.webp", width: 2400, height: 1350 },
    highlights: {
      "datia-pitambara-peeth": { filename: "datia-pitambara-peeth.webp", width: 1083, height: 841 },
      "datia-baglamukhi-shrine": { filename: "datia-baglamukhi-shrine.webp", width: 1083, height: 841 },
      "datia-dhumavati-shrine": { filename: "datia-dhumavati-shrine.webp", width: 1083, height: 841 },
      "datia-vankhandeshwar-shiva-temple": { filename: "datia-vankhandeshwar-shiva-temple.webp", width: 1083, height: 841 },
      "datia-sonagiri-jain-complex": { filename: "datia-sonagiri-jain-complex.webp", width: 1083, height: 841 },
      "datia-bir-singh-deo-palace": { filename: "datia-bir-singh-deo-palace.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-pitambara-peeth-shakti-traditions": { filename: "theme-pitambara-peeth-shakti-traditions.webp", width: 600, height: 840 },
      "theme-sacred-temples-heritage-walk": { filename: "theme-sacred-temples-heritage-walk.webp", width: 600, height: 840 },
      "theme-sonagiri-jain-pilgrimage": { filename: "theme-sonagiri-jain-pilgrimage.webp", width: 600, height: 840 },
      "theme-datia-palace-bundela-heritage": { filename: "theme-datia-palace-bundela-heritage.webp", width: 600, height: 840 },
    },
  }),
  "gulawat": createDestinationMedia("gulawat", {
    hero: { filename: "gulawat-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "pink-lotus-blooms": { filename: "gulawat-lotus-blooms.webp", width: 1083, height: 841 },
      "gulawat-wetland-lake": { filename: "gulawat-lake.webp", width: 1083, height: 841 },
      "scenic-wetland-bridge": { filename: "gulawat-bridge.webp", width: 1083, height: 841 },
      "bamboo-lined-greenery": { filename: "gulawat-bamboo.webp", width: 1083, height: 841 },
      "birdwatching-wetland-life": { filename: "gulawat-birdwatching.webp", width: 1083, height: 841 },
      "sunrise-golden-hour": { filename: "gulawat-sunrise.webp", width: 1083, height: 841 },
    },
    themes: {
      "lotus-wetland-discovery": { filename: "theme-lotus.webp", width: 600, height: 840 },
      "photography-scenic-moments": { filename: "theme-photography.webp", width: 600, height: 840 },
      "birdlife-nature": { filename: "theme-birdlife.webp", width: 600, height: 840 },
      "indore-countryside-escapes": { filename: "theme-countryside.webp", width: 600, height: 840 },
    },
  }),
  "gwalior": createDestinationMedia("gwalior", {
    hero: { filename: "gwalior-hero.webp", width: 2400, height: 1350 },
    highlights: {
      "gwalior-fort": { filename: "gwalior-fort.webp", width: 1083, height: 841 },
      "gwalior-man-mandir": { filename: "gwalior-man-mandir.webp", width: 1083, height: 841 },
      "gwalior-gujari-mahal": { filename: "gwalior-gujari-mahal.webp", width: 1083, height: 841 },
      "gwalior-sas-bahu": { filename: "gwalior-sas-bahu.webp", width: 1083, height: 841 },
      "gwalior-jai-vilas": { filename: "gwalior-jai-vilas.webp", width: 1083, height: 841 },
      "gwalior-tansen-tomb": { filename: "gwalior-tansen-tomb.webp", width: 1083, height: 841 },
    },
    themes: {
      "fort-heritage": { filename: "theme-fort-heritage.webp", width: 600, height: 840 },
      "scindia-palace": { filename: "theme-scindia-palace.webp", width: 600, height: 840 },
      "tansen-music": { filename: "theme-tansen-music.webp", width: 600, height: 840 },
      "jain-temples": { filename: "theme-jain-temples.webp", width: 600, height: 840 },
    },
  }),
  "hanuwantiya": createDestinationMedia("hanuwantiya", {
    hero: { filename: "hanuwantiya-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "indira-sagar-reservoir": { filename: "hanuwantiya-reservoir.webp", width: 1083, height: 841 },
      "scenic-boat-cruise": { filename: "hanuwantiya-boat-cruise.webp", width: 1083, height: 841 },
      "jal-mahotsav": { filename: "hanuwantiya-jal-mahotsav.webp", width: 1083, height: 841 },
      "water-adventure": { filename: "hanuwantiya-water-sports.webp", width: 1083, height: 841 },
      "hanuwantiya-resort": { filename: "hanuwantiya-resort.webp", width: 1083, height: 841 },
      "sunset-lakeside-views": { filename: "hanuwantiya-sunset.webp", width: 1083, height: 841 },
    },
    themes: {
      "water-adventure": { filename: "theme-water-adventure.webp", width: 600, height: 840 },
      "jal-mahotsav-events": { filename: "theme-festival.webp", width: 600, height: 840 },
      "lakeside-leisure": { filename: "theme-lakeside.webp", width: 600, height: 840 },
      "nature-photography": { filename: "theme-nature.webp", width: 600, height: 840 },
    },
  }),
  "indore": createDestinationMedia("indore", {
    hero: { filename: "indore-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "indore-rajwada": { filename: "indore-rajwada.webp", width: 1083, height: 841 },
      "indore-lalbagh": { filename: "indore-lalbagh.webp", width: 1083, height: 841 },
      "indore-krishnapura": { filename: "indore-krishnapura.webp", width: 1083, height: 841 },
      "indore-kanch-mandir": { filename: "indore-kanch-mandir.webp", width: 1083, height: 841 },
      "indore-gandhi-hall": { filename: "indore-gandhi-hall.webp", width: 1083, height: 841 },
      "indore-central-museum": { filename: "indore-central-museum.webp", width: 1083, height: 841 },
    },
    themes: {
      "holkar-walk": { filename: "theme-holkar-walk.webp", width: 600, height: 840 },
      "royal-palaces": { filename: "theme-royal-palaces.webp", width: 600, height: 840 },
      "art-museums": { filename: "theme-art-museums.webp", width: 600, height: 840 },
      "oldcity-food": { filename: "theme-oldcity-food.webp", width: 600, height: 840 },
    },
  }),
  "janapav": createDestinationMedia("janapav", {
    hero: { filename: "janapav-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "janapav-hilltop": { filename: "janapav-hilltop.webp", width: 1083, height: 841 },
      "janapav-parshuram-temple": { filename: "janapav-parshuram-temple.webp", width: 1083, height: 841 },
      "janapav-jamadagni-ashram": { filename: "janapav-jamadagni-ashram.webp", width: 1083, height: 841 },
      "janapav-sacred-kund": { filename: "janapav-sacred-kund.webp", width: 1083, height: 841 },
      "janapav-forest-trails": { filename: "janapav-forest-trails.webp", width: 1083, height: 841 },
      "janapav-kartik-purnima": { filename: "janapav-kartik-purnima.webp", width: 1083, height: 841 },
    },
    themes: {
      "hills-scenic-viewpoints": { filename: "theme-hills.webp", width: 600, height: 840 },
      "sacred-heritage-reflection": { filename: "theme-spirituality.webp", width: 600, height: 840 },
      "forests-photography": { filename: "theme-forest.webp", width: 600, height: 840 },
      "indore-mhow-nature-circuit": { filename: "theme-circuit.webp", width: 600, height: 840 },
    },
  }),
  "kanha": createDestinationMedia("kanha", {
    hero: { filename: "kanha-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "kanha-meadows": { filename: "kanha-meadows.webp", width: 1083, height: 841 },
      "kanha-barasingha": { filename: "kanha-barasingha.webp", width: 1083, height: 841 },
      "kanha-mukki": { filename: "kanha-mukki.webp", width: 1083, height: 841 },
      "kanha-kisli": { filename: "kanha-kisli.webp", width: 1083, height: 841 },
      "kanha-bamni-dadar": { filename: "kanha-bamni-dadar.webp", width: 1083, height: 841 },
      "kanha-interpretation": { filename: "kanha-interpretation.webp", width: 1083, height: 841 },
    },
    themes: {
      "wildlife-jeep-safari": { filename: "theme-jeep-safari.webp", width: 600, height: 840 },
      "barasingha-grassland-ecology": { filename: "theme-barasingha-ecology.webp", width: 600, height: 840 },
      "birdwatching-photography": { filename: "theme-birdwatching-photography.webp", width: 600, height: 840 },
      "conservation-nature-experiences": { filename: "theme-conservation-interpretation.webp", width: 600, height: 840 },
    },
  }),
  "khajuraho": createDestinationMedia("khajuraho", {
    hero: { filename: "khajuraho-hero.webp", width: 3645, height: 2025 },
    highlights: {
      "kandariya-mahadeva": { filename: "khajuraho-kandariya.webp", width: 1625, height: 1262 },
      "lakshmana-temple": { filename: "khajuraho-lakshmana.webp", width: 1625, height: 1262 },
      "vishvanatha-temple": { filename: "khajuraho-vishvanatha.webp", width: 1625, height: 1262 },
      "chitragupta-temple": { filename: "khajuraho-chitragupta.webp", width: 1625, height: 1262 },
      "eastern-jain-temples": { filename: "khajuraho-jain-temples.webp", width: 1625, height: 1262 },
      "duladeo-temple": { filename: "khajuraho-duladeo.webp", width: 1625, height: 1262 },
    },
    themes: {
      "temple-walk": { filename: "theme-temple-walk.webp", width: 900, height: 1260 },
      "sculpture-architecture": { filename: "theme-sculpture.webp", width: 900, height: 1260 },
      "jain-heritage": { filename: "theme-jain-heritage.webp", width: 900, height: 1260 },
      "cultural-experiences": { filename: "theme-cultural-experiences.webp", width: 900, height: 1260 },
    },
  }),
  "kuno": createDestinationMedia("kuno", {
    hero: { filename: "kuno-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "kuno-cheetah-landscape": { filename: "kuno-cheetah-landscape.webp", width: 1083, height: 841 },
      "kuno-river-corridor": { filename: "kuno-river-corridor.webp", width: 1083, height: 841 },
      "kuno-tikatoli-savannah": { filename: "kuno-tikatoli-savannah.webp", width: 1083, height: 841 },
      "kuno-kardhai-forests": { filename: "kuno-kardhai-forests.webp", width: 1083, height: 841 },
      "kuno-palpur-fort": { filename: "kuno-palpur-fort.webp", width: 1083, height: 841 },
      "kuno-indigenous-predators": { filename: "kuno-indigenous-predators.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-cheetah-safari": { filename: "theme-cheetah-safari.webp", width: 600, height: 840 },
      "theme-conservation-briefing": { filename: "theme-conservation-briefing.webp", width: 600, height: 840 },
      "theme-kuno-river-walks": { filename: "theme-kuno-river-walks.webp", width: 600, height: 840 },
      "theme-chambal-circuit": { filename: "theme-chambal-circuit.webp", width: 600, height: 840 },
    },
  }),
  "madhav-national-park": createDestinationMedia("madhav-national-park", {
    hero: { filename: "madhav-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "madhav-sakhya-sagar-lake": { filename: "madhav-sakhya-sagar-lake.webp", width: 1083, height: 841 },
      "madhav-tiger-reintroduction": { filename: "madhav-tiger-reintroduction.webp", width: 1083, height: 841 },
      "madhav-george-castle-crest": { filename: "madhav-george-castle-crest.webp", width: 1083, height: 841 },
      "madhav-leopard-kardhai-woodlands": { filename: "madhav-leopard-kardhai-woodlands.webp", width: 1083, height: 841 },
      "madhav-marsh-crocodiles": { filename: "madhav-marsh-crocodiles.webp", width: 1083, height: 841 },
      "madhav-sailing-club-wetlands": { filename: "madhav-sailing-club-wetlands.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-lake-forest-game-drives": { filename: "theme-lake-forest-game-drives.webp", width: 600, height: 840 },
      "theme-george-castle-panoramas": { filename: "theme-george-castle-panoramas.webp", width: 600, height: 840 },
      "theme-wetland-raptor-birding": { filename: "theme-wetland-raptor-birding.webp", width: 600, height: 840 },
      "theme-scindia-regal-trail": { filename: "theme-scindia-regal-trail.webp", width: 600, height: 840 },
    },
  }),
  "maheshwar": createDestinationMedia("maheshwar", {
    hero: { filename: "maheshwar-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "maheshwar-ahilya-fort-architecture": { filename: "maheshwar-ahilya-fort-architecture.webp", width: 1083, height: 841 },
      "maheshwar-ahilya-ghat-riverfront": { filename: "maheshwar-ahilya-ghat-riverfront.webp", width: 1083, height: 841 },
      "maheshwar-rajarajeshwar-temple": { filename: "maheshwar-rajarajeshwar-temple.webp", width: 1083, height: 841 },
      "maheshwar-ahilyeshwar-temple": { filename: "maheshwar-ahilyeshwar-temple.webp", width: 1083, height: 841 },
      "maheshwar-baneshwar-temple": { filename: "maheshwar-baneshwar-temple.webp", width: 1083, height: 841 },
      "maheshwar-handloom-weaving": { filename: "maheshwar-handloom-weaving.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-narmada-ghats-evening-aarti": { filename: "theme-narmada-ghats-evening-aarti.webp", width: 600, height: 840 },
      "theme-riverside-temple-heritage-walk": { filename: "theme-riverside-temple-heritage-walk.webp", width: 600, height: 840 },
      "theme-maheshwari-weaving-traditions": { filename: "theme-maheshwari-weaving-traditions.webp", width: 600, height: 840 },
      "theme-narmada-cultural-interpretation": { filename: "theme-narmada-cultural-interpretation.webp", width: 600, height: 840 },
    },
  }),
  "maihar": createDestinationMedia("maihar", {
    hero: { filename: "maihar-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "maihar-sharda-devi-temple": { filename: "maihar-sharda-devi-temple.webp", width: 1083, height: 841 },
      "maihar-trikuta-hill-ascent": { filename: "maihar-trikuta-hill-ascent.webp", width: 1083, height: 841 },
      "maihar-alha-udal-akhara": { filename: "maihar-alha-udal-akhara.webp", width: 1083, height: 841 },
      "maihar-golamath-shiva-temple": { filename: "maihar-golamath-shiva-temple.webp", width: 1083, height: 841 },
      "maihar-gharana-allauddin-khan": { filename: "maihar-gharana-allauddin-khan.webp", width: 1083, height: 841 },
      "maihar-fort-heritage": { filename: "maihar-fort-heritage.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-sharda-devi-darshan": { filename: "theme-sharda-devi-darshan.webp", width: 600, height: 840 },
      "theme-trikuta-hill-pilgrimage-experience": { filename: "theme-trikuta-hill-pilgrimage-experience.webp", width: 600, height: 840 },
      "theme-alha-udal-sacred-trail": { filename: "theme-alha-udal-sacred-trail.webp", width: 600, height: 840 },
      "theme-maihar-classical-music-heritage": { filename: "theme-maihar-classical-music-heritage.webp", width: 600, height: 840 },
    },
  }),
  "mandsaur": createDestinationMedia("mandsaur", {
    hero: { filename: "mandsaur-hero.webp", width: 2400, height: 1350 },
    highlights: {
      "mandsaur-pashupatinath-temple": { filename: "mandsaur-pashupatinath-temple.webp", width: 1083, height: 841 },
      "mandsaur-ashtamukhi-shiva-lingam": { filename: "mandsaur-ashtamukhi-shiva-lingam.webp", width: 1083, height: 841 },
      "mandsaur-shivna-riverfront": { filename: "mandsaur-shivna-riverfront.webp", width: 1083, height: 841 },
      "mandsaur-dharmrajeshwar-temple": { filename: "mandsaur-dharmrajeshwar-temple.webp", width: 1083, height: 841 },
      "mandsaur-yashodharman-heritage": { filename: "mandsaur-yashodharman-heritage.webp", width: 1083, height: 841 },
      "mandsaur-malwa-cultural-landscape": { filename: "mandsaur-malwa-cultural-landscape.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-pashupatinath-darshan": { filename: "theme-pashupatinath-darshan.webp", width: 600, height: 840 },
      "theme-shivna-river-experience": { filename: "theme-shivna-river-experience.webp", width: 600, height: 840 },
      "theme-dharmrajeshwar-excursion": { filename: "theme-dharmrajeshwar-excursion.webp", width: 600, height: 840 },
      "theme-dashpur-malwa-heritage-trail": { filename: "theme-dashpur-malwa-heritage-trail.webp", width: 600, height: 840 },
    },
  }),
  "mandu": createDestinationMedia("mandu", {
    hero: { filename: "mandu-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "mandu-jahaz-mahal": { filename: "mandu-jahaz-mahal.webp", width: 1083, height: 841 },
      "mandu-hindola-mahal": { filename: "mandu-hindola-mahal.webp", width: 1083, height: 841 },
      "mandu-roopmati-pavilion": { filename: "mandu-roopmati-pavilion.webp", width: 1083, height: 841 },
      "mandu-baz-bahadur": { filename: "mandu-baz-bahadur.webp", width: 1083, height: 841 },
      "mandu-hoshang-shah": { filename: "mandu-hoshang-shah.webp", width: 1083, height: 841 },
      "mandu-jami-masjid": { filename: "mandu-jami-masjid.webp", width: 1083, height: 841 },
    },
    themes: {
      "royal-enclave": { filename: "theme-royal-enclave.webp", width: 600, height: 840 },
      "roopmati-baz-bahadur": { filename: "theme-roopmati-baz-bahadur.webp", width: 600, height: 840 },
      "afghan-architecture": { filename: "theme-afghan-architecture.webp", width: 600, height: 840 },
      "monsoon-heritage": { filename: "theme-monsoon-heritage.webp", width: 600, height: 840 },
    },
  }),
  "morena": createDestinationMedia("morena", {
    hero: { filename: "morena-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "morena-bateshwar-temples": { filename: "morena-bateshwar-temples.webp", width: 1083, height: 841 },
      "morena-mitawali-temple": { filename: "morena-mitawali-temple.webp", width: 1083, height: 841 },
      "morena-padavali": { filename: "morena-padavali.webp", width: 1083, height: 841 },
      "morena-kakanmath": { filename: "morena-kakanmath.webp", width: 1083, height: 841 },
      "morena-sabalgarh-fort": { filename: "morena-sabalgarh-fort.webp", width: 1083, height: 841 },
      "morena-sihoniya-temples": { filename: "morena-sihoniya-temples.webp", width: 1083, height: 841 },
    },
    themes: {
      "temple-circuit": { filename: "theme-temple-circuit.webp", width: 600, height: 840 },
      "kakanmath-sihoniya": { filename: "theme-kakanmath-sihoniya.webp", width: 600, height: 840 },
      "sabalgarh-heritage": { filename: "theme-sabalgarh-heritage.webp", width: 600, height: 840 },
      "chambal-culture": { filename: "theme-chambal-culture.webp", width: 600, height: 840 },
    },
  }),
  "national-chambal-sanctuary": createDestinationMedia("national-chambal-sanctuary", {
    hero: { filename: "national-chambal-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "chambal-gharial-basking": { filename: "chambal-gharial-basking.webp", width: 1083, height: 841 },
      "chambal-gangetic-dolphin": { filename: "chambal-gangetic-dolphin.webp", width: 1083, height: 841 },
      "chambal-indian-skimmer": { filename: "chambal-indian-skimmer.webp", width: 1083, height: 841 },
      "chambal-sand-banks-ravines": { filename: "chambal-sand-banks-ravines.webp", width: 1083, height: 841 },
      "chambal-freshwater-turtles": { filename: "chambal-freshwater-turtles.webp", width: 1083, height: 841 },
      "chambal-deoraha-boat-wharf": { filename: "chambal-deoraha-boat-wharf.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-motorboat-river-safari": { filename: "theme-motorboat-river-safari.webp", width: 600, height: 840 },
      "theme-avian-sandbank-trails": { filename: "theme-avian-sandbank-trails.webp", width: 600, height: 840 },
      "theme-river-conservation-briefing": { filename: "theme-river-conservation-briefing.webp", width: 600, height: 840 },
      "theme-heritage-ravine-pairing": { filename: "theme-heritage-ravine-pairing.webp", width: 600, height: 840 },
    },
  }),
  "nauradehi": createDestinationMedia("nauradehi", {
    hero: { filename: "nauradehi-hero.webp", width: 3645, height: 2025 },
    highlights: {
      "nauradehi-savannah-grasslands": { filename: "nauradehi-savannah-grasslands.webp", width: 1625, height: 1262 },
      "nauradehi-indian-wolf-habitat": { filename: "nauradehi-indian-wolf-habitat.webp", width: 1625, height: 1262 },
      "nauradehi-veerangana-durgavati-tiger": { filename: "nauradehi-veerangana-durgavati-tiger.webp", width: 1625, height: 1262 },
      "nauradehi-cheola-wetlands": { filename: "nauradehi-cheola-wetlands.webp", width: 1625, height: 1262 },
      "nauradehi-teak-plateau-forests": { filename: "nauradehi-teak-plateau-forests.webp", width: 1625, height: 1262 },
      "nauradehi-sloth-bear-rocky-ridges": { filename: "nauradehi-sloth-bear-rocky-ridges.webp", width: 1625, height: 1262 },
    },
    themes: {
      "theme-open-savannah-jeep-safaris": { filename: "theme-open-savannah-jeep-safaris.webp", width: 900, height: 1260 },
      "theme-wolf-naturalist-tracking": { filename: "theme-wolf-naturalist-tracking.webp", width: 900, height: 1260 },
      "theme-wetland-waterfowl-birding": { filename: "theme-wetland-waterfowl-birding.webp", width: 900, height: 1260 },
      "theme-vindhyan-conservation-briefings": { filename: "theme-vindhyan-conservation-briefings.webp", width: 900, height: 1260 },
    },
  }),
  "omkareshwar": createDestinationMedia("omkareshwar", {
    hero: { filename: "omkareshwar-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "omkareshwar-jyotirlinga-shrine": { filename: "omkareshwar-jyotirlinga-shrine.webp", width: 1083, height: 841 },
      "omkareshwar-mamleshwar-temple": { filename: "omkareshwar-mamleshwar-temple.webp", width: 1083, height: 841 },
      "omkareshwar-mandhata-island": { filename: "omkareshwar-mandhata-island.webp", width: 1083, height: 841 },
      "omkareshwar-siddhanath-temple": { filename: "omkareshwar-siddhanath-temple.webp", width: 1083, height: 841 },
      "omkareshwar-narmada-ghats": { filename: "omkareshwar-narmada-ghats.webp", width: 1083, height: 841 },
      "omkareshwar-ekatma-dham-statue": { filename: "omkareshwar-ekatma-dham-statue.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-jyotirlinga-darshan-heritage": { filename: "theme-jyotirlinga-darshan-heritage.webp", width: 600, height: 840 },
      "theme-sacred-narmada-ghat-rituals": { filename: "theme-sacred-narmada-ghat-rituals.webp", width: 600, height: 840 },
      "theme-island-parikrama-pilgrimage": { filename: "theme-island-parikrama-pilgrimage.webp", width: 600, height: 840 },
      "theme-shankaracharya-philosophy": { filename: "theme-shankaracharya-philosophy.webp", width: 600, height: 840 },
    },
  }),
  "orchha": createDestinationMedia("orchha", {
    hero: { filename: "orchha-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "orchha-jahangir-mahal": { filename: "orchha-jahangir-mahal.webp", width: 1083, height: 841 },
      "orchha-raja-mahal": { filename: "orchha-raja-mahal.webp", width: 1083, height: 841 },
      "orchha-ram-raja-temple": { filename: "orchha-ram-raja-temple.webp", width: 1083, height: 841 },
      "orchha-chaturbhuj-temple": { filename: "orchha-chaturbhuj-temple.webp", width: 1083, height: 841 },
      "orchha-laxmi-narayan": { filename: "orchha-laxmi-narayan.webp", width: 1083, height: 841 },
      "orchha-royal-chhatris": { filename: "orchha-royal-chhatris.webp", width: 1083, height: 841 },
    },
    themes: {
      "bundela-fort": { filename: "theme-bundela-fort.webp", width: 600, height: 840 },
      "sacred-murals": { filename: "theme-sacred-murals.webp", width: 600, height: 840 },
      "betwa-chhatris": { filename: "theme-betwa-chhatris.webp", width: 600, height: 840 },
      "bundela-culture": { filename: "theme-bundela-culture.webp", width: 600, height: 840 },
    },
  }),
  "panna": createDestinationMedia("panna", {
    hero: { filename: "panna-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "panna-ken-river": { filename: "panna-ken-river.webp", width: 1083, height: 841 },
      "panna-tiger-recovery": { filename: "panna-tiger-recovery.webp", width: 1083, height: 841 },
      "panna-vulture-cliffs": { filename: "panna-vulture-cliffs.webp", width: 1083, height: 841 },
      "panna-madla-core": { filename: "panna-madla-core.webp", width: 1083, height: 841 },
      "panna-hinouta-plateau": { filename: "panna-hinouta-plateau.webp", width: 1083, height: 841 },
      "panna-pandav-falls": { filename: "panna-pandav-falls.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-core-jeep-safari": { filename: "theme-core-jeep-safari.webp", width: 600, height: 840 },
      "theme-ken-river-boating": { filename: "theme-ken-river-boating.webp", width: 600, height: 840 },
      "theme-vulture-birdwatching": { filename: "theme-vulture-birdwatching.webp", width: 600, height: 840 },
      "theme-heritage-safari-pairing": { filename: "theme-heritage-safari-pairing.webp", width: 600, height: 840 },
    },
  }),
  "patalkot": createDestinationMedia("patalkot", {
    hero: { filename: "patalkot-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "patalkot-valley-view": { filename: "patalkot-valley.webp", width: 1083, height: 841 },
      "doodhi-river-landscape": { filename: "patalkot-doodhi-river.webp", width: 1083, height: 841 },
      "tribal-village-experience": { filename: "patalkot-tribal-village.webp", width: 1083, height: 841 },
      "forested-escarpments": { filename: "patalkot-escarpment.webp", width: 1083, height: 841 },
      "herbal-indigenous-knowledge": { filename: "patalkot-herbal-landscape.webp", width: 1083, height: 841 },
      "sunrise-mist-viewpoints": { filename: "patalkot-mist-view.webp", width: 1083, height: 841 },
    },
    themes: {
      "valley-landscapes-viewpoints": { filename: "theme-landscape.webp", width: 600, height: 840 },
      "tribal-cultural-encounters": { filename: "theme-culture.webp", width: 600, height: 840 },
      "nature-walks-forest-discovery": { filename: "theme-forest.webp", width: 600, height: 840 },
      "tamia-patalkot-circuit": { filename: "theme-circuit.webp", width: 600, height: 840 },
    },
  }),
  "pench": createDestinationMedia("pench", {
    hero: { filename: "pench-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "pench-turia-gate": { filename: "pench-turia-gate.webp", width: 1083, height: 841 },
      "pench-river-landscape": { filename: "pench-river-landscape.webp", width: 1083, height: 841 },
      "pench-kipling-country": { filename: "pench-kipling-country.webp", width: 1083, height: 841 },
      "pench-dhole-packs": { filename: "pench-dhole-packs.webp", width: 1083, height: 841 },
      "pench-karmajhiri-zone": { filename: "pench-karmajhiri-zone.webp", width: 1083, height: 841 },
      "pench-rukhad-corridor": { filename: "pench-rukhad-corridor.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-jeep-safaris": { filename: "theme-jeep-safaris.webp", width: 600, height: 840 },
      "theme-kipling-interpretation": { filename: "theme-kipling-interpretation.webp", width: 600, height: 840 },
      "theme-rukhad-night-buffer": { filename: "theme-rukhad-night-buffer.webp", width: 600, height: 840 },
      "theme-birding-pottery-culture": { filename: "theme-birding-pottery-culture.webp", width: 600, height: 840 },
    },
  }),
  "raneh-falls": createDestinationMedia("raneh-falls", {
    hero: { filename: "raneh-falls-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "raneh-waterfall": { filename: "raneh-waterfall.webp", width: 1083, height: 841 },
      "ken-river-canyon": { filename: "raneh-canyon.webp", width: 1083, height: 841 },
      "multicoloured-granite": { filename: "raneh-granite.webp", width: 1083, height: 841 },
      "seasonal-cascades": { filename: "raneh-cascades.webp", width: 1083, height: 841 },
      "canyon-viewpoints": { filename: "raneh-viewpoints.webp", width: 1083, height: 841 },
      "ken-gharial-sanctuary": { filename: "raneh-gharial-sanctuary.webp", width: 1083, height: 841 },
    },
    themes: {
      "waterfalls-canyon-views": { filename: "theme-waterfalls.webp", width: 600, height: 840 },
      "geology-natural-wonders": { filename: "theme-geology.webp", width: 600, height: 840 },
      "nature-protected-landscapes": { filename: "theme-wildlife.webp", width: 600, height: 840 },
      "khajuraho-panna-circuit": { filename: "theme-circuit.webp", width: 600, height: 840 },
    },
  }),
  "rewa": createDestinationMedia("rewa", {
    hero: { filename: "rewa-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "purwa-falls": { filename: "rewa-purwa-falls.webp", width: 1083, height: 841 },
      "keoti-falls": { filename: "rewa-keoti-falls.webp", width: 1083, height: 841 },
      "bahuti-falls": { filename: "rewa-bahuti-falls.webp", width: 1083, height: 841 },
      "govindgarh-palace-lake": { filename: "rewa-govindgarh.webp", width: 1083, height: 841 },
      "mukundpur-safari": { filename: "rewa-white-tiger.webp", width: 1083, height: 841 },
      "rewa-fort": { filename: "rewa-fort.webp", width: 1083, height: 841 },
    },
    themes: {
      "waterfalls-landscapes": { filename: "theme-waterfalls.webp", width: 600, height: 840 },
      "royal-heritage": { filename: "theme-heritage.webp", width: 600, height: 840 },
      "wildlife-nature": { filename: "theme-wildlife.webp", width: 600, height: 840 },
      "photography-exploration": { filename: "theme-photography.webp", width: 600, height: 840 },
    },
  }),
  "sailani-island": createDestinationMedia("sailani-island", {
    hero: { filename: "sailani-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "narmada-backwaters": { filename: "sailani-backwaters.webp", width: 1083, height: 841 },
      "scenic-boat-cruise": { filename: "sailani-boat-cruise.webp", width: 1083, height: 841 },
      "speedboat-experience": { filename: "sailani-speedboat.webp", width: 1083, height: 841 },
      "water-adventure": { filename: "sailani-water-sports.webp", width: 1083, height: 841 },
      "sailani-resort": { filename: "sailani-resort.webp", width: 1083, height: 841 },
      "golden-hour-views": { filename: "sailani-sunset.webp", width: 1083, height: 841 },
    },
    themes: {
      "water-adventure": { filename: "theme-water-adventure.webp", width: 600, height: 840 },
      "cruises": { filename: "theme-cruises.webp", width: 600, height: 840 },
      "island-retreat": { filename: "theme-island-retreat.webp", width: 600, height: 840 },
      "spiritual-circuit": { filename: "theme-spiritual-circuit.webp", width: 600, height: 840 },
    },
  }),
  "salkanpur": createDestinationMedia("salkanpur", {
    hero: { filename: "salkanpur-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "salkanpur-vijayasan-temple": { filename: "salkanpur-vijayasan-temple.webp", width: 1083, height: 841 },
      "salkanpur-hilltop-temple-complex": { filename: "salkanpur-hilltop-temple-complex.webp", width: 1083, height: 841 },
      "salkanpur-pilgrimage-stairway": { filename: "salkanpur-pilgrimage-stairway.webp", width: 1083, height: 841 },
      "salkanpur-hilltop-views-landscape": { filename: "salkanpur-hilltop-views-landscape.webp", width: 1083, height: 841 },
      "salkanpur-navratri-devotion": { filename: "salkanpur-navratri-devotion.webp", width: 1083, height: 841 },
      "salkanpur-devi-lok-development": { filename: "salkanpur-devi-lok-development.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-vijayasan-devi-darshan": { filename: "theme-vijayasan-devi-darshan.webp", width: 600, height: 840 },
      "theme-sacred-hill-ascent": { filename: "theme-sacred-hill-ascent.webp", width: 600, height: 840 },
      "theme-navratri-shakti-worship": { filename: "theme-navratri-shakti-worship.webp", width: 600, height: 840 },
      "theme-temple-architecture-interpretation": { filename: "theme-temple-architecture-interpretation.webp", width: 600, height: 840 },
    },
  }),
  "sanchi": createDestinationMedia("sanchi", {
    hero: { filename: "sanchi-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "sanchi-great-stupa": { filename: "sanchi-great-stupa.webp", width: 1083, height: 841 },
      "sanchi-torana": { filename: "sanchi-torana.webp", width: 1083, height: 841 },
      "sanchi-stupa-2": { filename: "sanchi-stupa-2.webp", width: 1083, height: 841 },
      "sanchi-stupa-3": { filename: "sanchi-stupa-3.webp", width: 1083, height: 841 },
      "sanchi-ashokan-pillar": { filename: "sanchi-ashokan-pillar.webp", width: 1083, height: 841 },
      "sanchi-gupta-temple": { filename: "sanchi-gupta-temple.webp", width: 1083, height: 841 },
    },
    themes: {
      "stupa-walk": { filename: "theme-stupa-walk.webp", width: 600, height: 840 },
      "buddhist-art": { filename: "theme-buddhist-art.webp", width: 600, height: 840 },
      "museum-monasteries": { filename: "theme-museum-monasteries.webp", width: 600, height: 840 },
      "vidisha-udayagiri": { filename: "theme-vidisha-udayagiri.webp", width: 600, height: 840 },
    },
  }),
  "sanjay-dubri": createDestinationMedia("sanjay-dubri", {
    hero: { filename: "sanjay-dubri-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "sanjay-dubri-sal-forests": { filename: "sanjay-dubri-sal-forests.webp", width: 1083, height: 841 },
      "sanjay-dubri-core-zone": { filename: "sanjay-dubri-core-zone.webp", width: 1083, height: 841 },
      "sanjay-dubri-gopad-river": { filename: "sanjay-dubri-gopad-river.webp", width: 1083, height: 841 },
      "sanjay-dubri-elephant-corridor": { filename: "sanjay-dubri-elephant-corridor.webp", width: 1083, height: 841 },
      "sanjay-dubri-sloth-bear-terrain": { filename: "sanjay-dubri-sloth-bear-terrain.webp", width: 1083, height: 841 },
      "sanjay-dubri-white-tiger-heritage": { filename: "sanjay-dubri-white-tiger-heritage.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-uncrowded-jeep-safaris": { filename: "theme-uncrowded-jeep-safaris.webp", width: 600, height: 840 },
      "theme-naturalist-forest-tracking": { filename: "theme-naturalist-forest-tracking.webp", width: 600, height: 840 },
      "theme-riverine-birdwatching": { filename: "theme-riverine-birdwatching.webp", width: 600, height: 840 },
      "theme-tribal-village-interactions": { filename: "theme-tribal-village-interactions.webp", width: 600, height: 840 },
    },
  }),
  "satpura": createDestinationMedia("satpura", {
    hero: { filename: "satpura-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "satpura-madhai-gate": { filename: "satpura-madhai-gate.webp", width: 1083, height: 841 },
      "satpura-walking-trails": { filename: "satpura-walking-trails.webp", width: 1083, height: 841 },
      "satpura-denwa-canoeing": { filename: "satpura-denwa-canoeing.webp", width: 1083, height: 841 },
      "satpura-sloth-bear": { filename: "satpura-sloth-bear.webp", width: 1083, height: 841 },
      "satpura-churna-plateau": { filename: "satpura-churna-plateau.webp", width: 1083, height: 841 },
      "satpura-sandstone-gorges": { filename: "satpura-sandstone-gorges.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-walking-safaris": { filename: "theme-walking-safaris.webp", width: 600, height: 840 },
      "theme-boat-canoe-safari": { filename: "theme-boat-canoe-safari.webp", width: 600, height: 840 },
      "theme-jeep-safaris": { filename: "theme-jeep-safaris.webp", width: 600, height: 840 },
      "theme-night-buffer-drives": { filename: "theme-night-buffer-drives.webp", width: 600, height: 840 },
    },
  }),
  "shivpuri": createDestinationMedia("shivpuri", {
    hero: { filename: "shivpuri-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "shivpuri-royal-chhatris": { filename: "shivpuri-royal-chhatris.webp", width: 1083, height: 841 },
      "shivpuri-george-castle": { filename: "shivpuri-george-castle.webp", width: 1083, height: 841 },
      "shivpuri-survaya-garhi": { filename: "shivpuri-survaya-garhi.webp", width: 1083, height: 841 },
      "shivpuri-narwar-fort": { filename: "shivpuri-narwar-fort.webp", width: 1083, height: 841 },
      "shivpuri-tatya-tope": { filename: "shivpuri-tatya-tope.webp", width: 1083, height: 841 },
      "shivpuri-sakhya-sagar": { filename: "shivpuri-sakhya-sagar.webp", width: 1083, height: 841 },
    },
    themes: {
      "scindia-heritage": { filename: "theme-scindia-heritage.webp", width: 600, height: 840 },
      "forts-temples": { filename: "theme-forts-temples.webp", width: 600, height: 840 },
      "freedom-history": { filename: "theme-freedom-history.webp", width: 600, height: 840 },
      "lake-forest": { filename: "theme-lake-forest.webp", width: 600, height: 840 },
    },
  }),
  "tamia": createDestinationMedia("tamia", {
    hero: { filename: "tamia-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "patalkot-valley": { filename: "tamia-patalkot.webp", width: 1083, height: 841 },
      "tamia-viewpoint": { filename: "tamia-viewpoint.webp", width: 1083, height: 841 },
      "tamia-waterfalls": { filename: "tamia-waterfall.webp", width: 1083, height: 841 },
      "sunset-point": { filename: "tamia-sunset.webp", width: 1083, height: 841 },
      "chhota-mahadev": { filename: "tamia-chhota-mahadev.webp", width: 1083, height: 841 },
      "tribal-museum": { filename: "tamia-tribal-museum.webp", width: 1083, height: 841 },
    },
    themes: {
      "hills": { filename: "theme-hills.webp", width: 600, height: 840 },
      "forests": { filename: "theme-forest.webp", width: 600, height: 840 },
      "culture": { filename: "theme-culture.webp", width: 600, height: 840 },
      "photography": { filename: "theme-photography.webp", width: 600, height: 840 },
    },
  }),
  "tawa": createDestinationMedia("tawa", {
    hero: { filename: "tawa-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "tawa-reservoir": { filename: "tawa-reservoir.webp", width: 1083, height: 841 },
      "boat-cruise": { filename: "tawa-boat-cruise.webp", width: 1083, height: 841 },
      "birdwatching": { filename: "tawa-birdwatching.webp", width: 1083, height: 841 },
      "sunset-point": { filename: "tawa-sunset.webp", width: 1083, height: 841 },
      "tawa-dam": { filename: "tawa-dam.webp", width: 1083, height: 841 },
      "satpura-backwaters": { filename: "tawa-backwaters.webp", width: 1083, height: 841 },
    },
    themes: {
      "boating": { filename: "theme-boating.webp", width: 600, height: 840 },
      "nature": { filename: "theme-nature.webp", width: 600, height: 840 },
      "photography": { filename: "theme-photography.webp", width: 600, height: 840 },
      "eco": { filename: "theme-eco.webp", width: 600, height: 840 },
    },
  }),
  "ujjain": createDestinationMedia("ujjain", {
    hero: { filename: "ujjain-hero.webp", width: 2430, height: 1350 },
    highlights: {
      "ujjain-mahakaleshwar-jyotirlinga": { filename: "ujjain-mahakaleshwar-jyotirlinga.webp", width: 1083, height: 841 },
      "ujjain-mahakal-lok-corridor": { filename: "ujjain-mahakal-lok-corridor.webp", width: 1083, height: 841 },
      "ujjain-harsiddhi-mata-temple": { filename: "ujjain-harsiddhi-mata-temple.webp", width: 1083, height: 841 },
      "ujjain-kaal-bhairav-temple": { filename: "ujjain-kaal-bhairav-temple.webp", width: 1083, height: 841 },
      "ujjain-ram-ghat-kshipra": { filename: "ujjain-ram-ghat-kshipra.webp", width: 1083, height: 841 },
      "ujjain-sandipani-ashram": { filename: "ujjain-sandipani-ashram.webp", width: 1083, height: 841 },
    },
    themes: {
      "theme-mahakaleshwar-darshan-circuit": { filename: "theme-mahakaleshwar-darshan-circuit.webp", width: 600, height: 840 },
      "theme-kshipra-ghats-evening-rituals": { filename: "theme-kshipra-ghats-evening-rituals.webp", width: 600, height: 840 },
      "theme-spiritual-heritage-trail": { filename: "theme-spiritual-heritage-trail.webp", width: 600, height: 840 },
      "theme-pilgrimage-cultural-interpretation": { filename: "theme-pilgrimage-cultural-interpretation.webp", width: 600, height: 840 },
    },
  }),
} satisfies Record<string, DestinationMediaCatalogueEntry>;

export const destinationMediaCatalogue: Record<string, DestinationMediaCatalogueEntry> = {
  pachmarhi: pachmarhiCatalogueEntry,
  ...additionalDestinationMediaCatalogue,
};

function assetFilename(source: string): string {
  return source.split(/[?#]/, 1)[0].split("/").pop() ?? "";
}

function findApprovedAsset(
  entry: DestinationMediaCatalogueEntry,
  source: string,
): DestinationMediaAsset | undefined {
  const filename = assetFilename(source);
  return Object.values(entry.assets).find((asset) => asset.filename === filename);
}

function resolveRequiredRole(
  entry: DestinationMediaCatalogueEntry,
  source: string,
  role: DestinationMediaAsset,
  label: string,
): string {
  const filename = assetFilename(source);
  if (filename !== role.filename) {
    throw new Error(
      `Destination media mismatch for ${label}: expected ${role.filename}, got ${filename}`,
    );
  }
  const approvedAsset = findApprovedAsset(entry, source);
  if (!approvedAsset) {
    throw new Error(`No approved CDN asset found for ${label}: ${filename}`);
  }
  return approvedAsset.url;
}

export function resolveDestinationMedia(
  content: DestinationDetailContent,
): DestinationDetailContent {
  const entry = destinationMediaCatalogue[content.id];
  if (!entry) return content;

  const highlights = content.highlights.map((highlight) => {
    const role = entry.roles.highlights[highlight.id];
    if (!role) {
      throw new Error(
        `Missing approved highlight role ${highlight.id} for ${content.id}`,
      );
    }
    return {
      ...highlight,
      image: resolveRequiredRole(
        entry,
        highlight.image,
        role,
        `${content.id} highlight ${highlight.id}`,
      ),
    };
  });

  const themes = content.themes.map((theme) => {
    const role = entry.roles.themes[theme.id];
    if (!role) {
      throw new Error(`Missing approved theme role ${theme.id} for ${content.id}`);
    }
    return {
      ...theme,
      image: resolveRequiredRole(
        entry,
        theme.image,
        role,
        `${content.id} theme ${theme.id}`,
      ),
    };
  });

  const ctaBackgroundImage = content.ctaBackgroundImage
    ? findApprovedAsset(entry, content.ctaBackgroundImage)?.url
    : undefined;
  if (content.ctaBackgroundImage && !ctaBackgroundImage) {
    throw new Error(
      `No approved CDN asset found for ${content.id} CTA background: ${assetFilename(content.ctaBackgroundImage)}`,
    );
  }

  const storyAsset = content.story
    ? findApprovedAsset(entry, content.story.image)
    : undefined;

  return {
    ...content,
    heroImage: resolveRequiredRole(
      entry,
      content.heroImage,
      entry.roles.hero,
      `${content.id} hero`,
    ),
    ...(ctaBackgroundImage ? { ctaBackgroundImage } : {}),
    highlights,
    themes,
    ...(content.story && storyAsset
      ? { story: { ...content.story, image: storyAsset.url } }
      : {}),
  };
}
