import type { FootprintEvent } from "./footprints";

// These are event dates. No verified publication date was supplied.
export type MotionMarathon = Omit<FootprintEvent, "published"> & {
  published?: undefined;
  venue: string;
  status: "Past event";
};
export const motionMarathons: readonly MotionMarathon[] = [
  {
    "id": "pench-2025",
    "eventName": "Mowgli Land Half Marathon, 2025",
    "city": "Pench",
    "country": "India",
    "year": 2025,
    "shortDescription": "The 2025 Pench programme featured three distances, from a 5 km fun run to a 21.1 km half marathon.",
    "image": "https://enchanting-mp-b2b.blr1.cdn.digitaloceanspaces.com/footprints/pench-2025.jpg",
    "imageAlt": "Mowgli Land Half Marathon 2025 poster showing race distances and runners at Pench",
    "storyUrl": "/about/mp-in-motion?story=pench-2025",
    "eventDates": [
      "2025-09-21"
    ],
    "category": "Marathons",
    "readTime": "1 min read",
    "tags": [
      "Pench",
      "Marathon"
    ],
    "sourceTitle": "Mowgli Land Half Marathon, 2025",
    "sourceUrl": "https://enchantingmp.com/roadshows",
    "sourceImage": "https://arpita-travels-storage.blr1.cdn.digitaloceanspaces.com/agent-travel-project/2/Mowgliland_e655d9f9-17a4-4225-a38e-79f53a130124.jpg",
    "body": "Step Into the Wild at the MOWGLI LAND Half Marathon : 2025!\n\nRun where the jungle breathes, in the land that inspired The Jungle Book. The MOWGLI LAND Half Marathon returns with its thrilling mix of endurance, nature, and nostalgia : set amidst one of India's richest tiger reserves.\n\nRace Categories:\n\n* Baloo's Fun Run - 5 KM\n\n* Bagheera's Dash - 10 KM\n\n* Mowgli's Challenge - 21.1 KM\n\nEvery stride takes you deeper into Kipling's forest of tales - lush, untamed, and teeming with wonder. Whether you're chasing a new personal best or simply the joy of running wild, this is your moment.\n\nRun for Unity. Run for the wild within you.\n\nDate: 21st September 2025\n\nVenue: Khawasa Gate, Pench National Park, Madhya Pradesh",
    "venue": "Khawasa Gate, Pench National Park, Madhya Pradesh",
    "status": "Past event"
  },
  {
    "id": "pachmarhi-2025",
    "eventName": "Pachmarhi Monsoon Marathon - 2025",
    "city": "Pachmarhi",
    "country": "India",
    "year": 2025,
    "shortDescription": "The Pachmarhi Monsoon Marathon offered 5 km, 10 km, 21 km and 42 km routes through the hills.",
    "image": "https://enchanting-mp-b2b.blr1.cdn.digitaloceanspaces.com/footprints/pachmarhi-2025.webp",
    "imageAlt": "Runners on a tree-lined road in the Pachmarhi marathon listing",
    "storyUrl": "/about/mp-in-motion?story=pachmarhi-2025",
    "eventDates": [
      "2025-07-13"
    ],
    "category": "Marathons",
    "readTime": "1 min read",
    "tags": [
      "Pachmarhi",
      "Marathon"
    ],
    "sourceTitle": "Pachmarhi Monsoon Marathon - 2025",
    "sourceUrl": "https://enchantingmp.com/roadshows",
    "sourceImage": "https://arpita-travels-storage.blr1.cdn.digitaloceanspaces.com/agent-travel-project/2/The%206th%20Pachmarhi%20Monsoon%20Marathon,%20held%20on%2021st%20July%202024,%20saw%20enthusiastic%20participation%20from%201,115%20runners%20from%20various%20states,%20including%20300%20to%20400%20women,%20reflecting%20Madhya%20Pradesh's%20reputation%20as%20a%20safe%20desti_2c58d830-c7fd-4fa0-86da-6c53f21f529b.webp",
    "body": "Run Wild at the Pachmarhi Monsoon Marathon\n\nLace up for a run like no other - through mist-draped hills, dense green forests, and under the refreshing spell of monsoon showers.\n\nJoin the Pachmarhi Monsoon Marathon and experience the magic of endurance in the heart of nature.\n\nWith race categories of 5 KM, 10 KM, 21 KM, and 42 KM, there's a challenge for every runner.\n\nMore than just a marathon, it's a celebration of unity, movement, and the unstoppable human spirit.\n\nLet the rain fuel your passion. Let the hills test your strength. Let nature be your cheering crowd.\n\nDate: 13th July 2025\nVenue: MPT Glen View, Pachmarhi",
    "venue": "MPT Glen View, Pachmarhi",
    "status": "Past event"
  }
];
