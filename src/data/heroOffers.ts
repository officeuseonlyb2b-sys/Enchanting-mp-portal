export const HERO_POSTER_CDN_BASE_URL =
  "https://enchanting-mp-b2b.blr1.cdn.digitaloceanspaces.com/homepage-hero";

export const HERO_MAX_POSTER_SLOTS = 15;
export const HERO_FALLBACK_FILENAME = "fallback.webp";
export const HERO_AUTOPLAY_MS = 6000;
export const HERO_TRANSITION_MS = 1000;
export const HERO_DISCOVERY_CONCURRENCY = 3;

export type HeroOffer = {
  slot: number;
  id: string;
  poster: string;
  alt: string;
  deskLabel: string;
  exploreUrl: string;
  queryUrl: string;
  objectPosition?: string;
};

export function buildHeroPosterUrl(filename: string): string {
  return `${HERO_POSTER_CDN_BASE_URL}/${filename}`;
}

export function createHeroOffer(slot: number): HeroOffer {
  const padded = String(slot).padStart(2, "0");
  const id = `offer-${padded}`;

  return {
    slot,
    id,
    poster: buildHeroPosterUrl(`${id}.webp`),
    alt: `Offer ${slot}`,
    deskLabel: `Offer ${slot}`,
    exploreUrl: "/offers",
    queryUrl: `/create-query?offer=${id}`,
    objectPosition: "center",
  };
}

export const heroOfferCandidates: readonly HeroOffer[] = Array.from(
  { length: HERO_MAX_POSTER_SLOTS },
  (_, index) => createHeroOffer(index + 1),
);

export const heroFallbackOffer: HeroOffer = {
  slot: 0,
  id: "fallback",
  poster: buildHeroPosterUrl(HERO_FALLBACK_FILENAME),
  alt: "Featured Madhya Pradesh travel offers",
  deskLabel: "Featured Offer",
  exploreUrl: "/offers",
  queryUrl: "/create-query",
  objectPosition: "center",
};

type ProbeResult = boolean;

type DiscoverySnapshot = {
  offers: HeroOffer[];
  discoveryDone: boolean;
  fallbackStatus: "idle" | "checking" | "ready" | "failed";
};

const probeCache = new Map<string, Promise<ProbeResult>>();
const probeResolved = new Map<string, ProbeResult>();
const listeners = new Set<() => void>();

let discoveryStarted = false;
let currentSnapshot: DiscoverySnapshot = {
  offers: [],
  discoveryDone: false,
  fallbackStatus: "idle",
};

function notifyListeners(): void {
  listeners.forEach((listener) => listener());
}

export function probePosterUrl(url: string): Promise<ProbeResult> {
  const cachedPromise = probeCache.get(url);
  if (cachedPromise) {
    return cachedPromise;
  }

  const promise = new Promise<ProbeResult>((resolve) => {
    if (typeof Image === "undefined") {
      probeResolved.set(url, false);
      resolve(false);
      return;
    }

    const img = new Image();
    img.decoding = "async";

    const cleanup = (ok: boolean) => {
      img.onload = null;
      img.onerror = null;
      probeResolved.set(url, ok);
      resolve(ok);
    };

    img.onload = () => cleanup(img.naturalWidth > 0);
    img.onerror = () => cleanup(false);
    img.src = url;
  });

  probeCache.set(url, promise);
  return promise;
}

function addValidOffer(candidate: HeroOffer): void {
  if (currentSnapshot.offers.some((item) => item.id === candidate.id)) {
    return;
  }
  const nextOffers = [...currentSnapshot.offers, candidate].sort(
    (a, b) => a.slot - b.slot,
  );
  currentSnapshot = {
    ...currentSnapshot,
    offers: nextOffers,
  };
  notifyListeners();
}

async function resolveFallbackPoster(): Promise<void> {
  if (currentSnapshot.offers.length > 0) {
    return;
  }

  currentSnapshot = {
    ...currentSnapshot,
    fallbackStatus: "checking",
  };
  notifyListeners();

  const ok = await probePosterUrl(heroFallbackOffer.poster);
  if (currentSnapshot.offers.length > 0) {
    currentSnapshot = {
      ...currentSnapshot,
      fallbackStatus: "idle",
    };
    notifyListeners();
    return;
  }

  currentSnapshot = {
    ...currentSnapshot,
    fallbackStatus: ok ? "ready" : "failed",
  };
  notifyListeners();
}

async function runProgressiveDiscovery(): Promise<void> {
  const [firstCandidate, ...restCandidates] = heroOfferCandidates;

  if (firstCandidate) {
    const firstOk = await probePosterUrl(firstCandidate.poster);
    if (firstOk) {
      addValidOffer(firstCandidate);
    }
  }

  let cursor = 0;
  const workerCount = Math.min(HERO_DISCOVERY_CONCURRENCY, restCandidates.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (cursor < restCandidates.length) {
      const index = cursor;
      cursor += 1;
      const candidate = restCandidates[index];
      if (!candidate) continue;
      const ok = await probePosterUrl(candidate.poster);
      if (ok) {
        addValidOffer(candidate);
      }
    }
  });

  await Promise.all(workers);

  currentSnapshot = {
    ...currentSnapshot,
    discoveryDone: true,
  };
  notifyListeners();

  if (currentSnapshot.offers.length === 0) {
    await resolveFallbackPoster();
  }
}

export function startHeroPosterDiscovery(): void {
  if (discoveryStarted) {
    return;
  }
  discoveryStarted = true;
  void runProgressiveDiscovery();
}

export function markHeroPosterBroken(id: string): void {
  if (id === heroFallbackOffer.id) {
    if (currentSnapshot.fallbackStatus !== "failed") {
      currentSnapshot = {
        ...currentSnapshot,
        fallbackStatus: "failed",
      };
      notifyListeners();
    }
    return;
  }

  const nextOffers = currentSnapshot.offers.filter((item) => item.id !== id);
  if (nextOffers.length === currentSnapshot.offers.length) {
    return;
  }

  currentSnapshot = {
    ...currentSnapshot,
    offers: nextOffers,
  };
  notifyListeners();

  if (nextOffers.length === 0 && currentSnapshot.discoveryDone) {
    void resolveFallbackPoster();
  }
}

export function subscribeHeroDiscovery(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getHeroDiscoverySnapshot(): DiscoverySnapshot {
  return currentSnapshot;
}
