import {
  FLEET_AVAILABLE_CACHE_TTL_MS,
  FLEET_DISCOVERY_CONCURRENCY,
  FLEET_HERO_URL,
  FLEET_MISSING_CACHE_TTL_MS,
  FLEET_NETWORK_ERROR_RETRY_MS,
  allFleetPhotoCandidates,
  fleetCarouselBoundedCandidates,
  fleetCoverCandidates,
  vehicles,
  type FleetPhoto,
} from "./catalog";

export type FleetProbeStatus = "available" | "missing" | "forbidden" | "network-error";

type CacheEntry = {
  ok: boolean;
  status: FleetProbeStatus;
  checkedAt: number;
};

type OriginHeadMode = "unknown" | "supported" | "image-only";

export interface FleetMediaSnapshot {
  heroAvailable: boolean;
  availablePhotos: FleetPhoto[];
  coverChecked: boolean;
  discoveryDone: boolean;
  priorityVehicleId: string | null;
}

const vehicleOrderMap = new Map(vehicles.map((vehicle, index) => [vehicle.id, index]));
const availabilityCache = new Map<string, CacheEntry>();
const originHeadMode = new Map<string, OriginHeadMode>();
const originProbeLocks = new Map<string, Promise<OriginHeadMode>>();
const inflightProbes = new Map<string, Promise<boolean>>();
const listeners = new Set<() => void>();

let pendingQueue: FleetPhoto[] = [];
let queuedKeys = new Set<string>();
let activeWorkers = 0;
let discoveryRunning = false;
let priorityVehicleId: string | null = null;
let carouselDiscoveryActivated = false;
let discoveryPaused = false;
let activeEpoch = 0;
let coverDiscoveryQueued = false;
let requestedCoverIds = new Set<string>();

let snapshot: FleetMediaSnapshot = {
  heroAvailable: false,
  availablePhotos: [],
  coverChecked: false,
  discoveryDone: false,
  priorityVehicleId: null,
};

function notify(): void {
  listeners.forEach((listener) => listener());
}

function getUrlOrigin(url: string): string {
  try {
    return new URL(url, typeof window !== "undefined" ? window.location.origin : "http://127.0.0.1").origin;
  } catch {
    return "unknown";
  }
}

function sortPhotos(list: FleetPhoto[]): FleetPhoto[] {
  return [...list].sort((a, b) => {
    const orderDiff = (vehicleOrderMap.get(a.vehicleId) ?? 99) - (vehicleOrderMap.get(b.vehicleId) ?? 99);
    if (orderDiff !== 0) return orderDiff;
    return a.slot - b.slot;
  });
}

function isCacheFresh(entry: CacheEntry | undefined, now = Date.now()): boolean {
  if (!entry) return false;
  if (entry.status === "network-error") {
    return now - entry.checkedAt < FLEET_NETWORK_ERROR_RETRY_MS;
  }
  const ttl = entry.ok ? FLEET_AVAILABLE_CACHE_TTL_MS : FLEET_MISSING_CACHE_TTL_MS;
  return now - entry.checkedAt < ttl;
}

function probeViaImage(url: string): Promise<{ ok: boolean; status: FleetProbeStatus }> {
  return new Promise<{ ok: boolean; status: FleetProbeStatus }>((resolve) => {
    if (typeof Image === "undefined") {
      resolve({ ok: false, status: "missing" });
      return;
    }
    const img = new Image();
    img.decoding = "async";
    const finish = (ok: boolean) => {
      img.onload = null;
      img.onerror = null;
      const offline = typeof navigator !== "undefined" && navigator.onLine === false;
      resolve({
        ok,
        status: ok ? "available" : offline ? "network-error" : "missing",
      });
    };
    img.onload = () => finish(img.naturalWidth > 0);
    img.onerror = () => finish(false);
    img.src = url;
  });
}

export function probeFleetAssetUrl(url: string, force = false): Promise<boolean> {
  if (!force) {
    const cached = availabilityCache.get(url);
    if (isCacheFresh(cached)) {
      return Promise.resolve(cached!.ok);
    }
  }

  const inflight = inflightProbes.get(url);
  if (inflight) {
    return inflight;
  }

  const promise = (async () => {
    const origin = getUrlOrigin(url);
    const existingLock = originProbeLocks.get(origin);
    if (existingLock) {
      await existingLock;
    }

    const mode = originHeadMode.get(origin) ?? "unknown";
    let result: { ok: boolean; status: FleetProbeStatus };

    if (typeof fetch === "function" && mode !== "image-only") {
      let resolveLock: ((resolvedMode: OriginHeadMode) => void) | undefined;
      if (mode === "unknown") {
        const lockPromise = new Promise<OriginHeadMode>((resolve) => {
          resolveLock = resolve;
        });
        originProbeLocks.set(origin, lockPromise);
      }

      const finishOriginMode = (resolved: OriginHeadMode) => {
        originHeadMode.set(origin, resolved);
        if (resolveLock) {
          resolveLock(resolved);
          originProbeLocks.delete(origin);
          resolveLock = undefined;
        }
      };

      try {
        const response = await fetch(url, { method: "HEAD", cache: "no-cache" });
        const contentType = response.headers.get("content-type") || "";
        if (response.ok) {
          if (contentType.toLowerCase().includes("text/html")) {
            finishOriginMode("supported");
            result = { ok: false, status: "missing" };
          } else {
            finishOriginMode("supported");
            result = { ok: true, status: "available" };
          }
        } else if (response.status === 404 || response.status === 410) {
          // Definitive missing object: do NOT follow up with an Image GET.
          finishOriginMode("supported");
          result = { ok: false, status: "missing" };
        } else if (response.status === 401 || response.status === 403) {
          // Permission / access-denied response: do NOT follow up with an Image GET.
          finishOriginMode("supported");
          result = { ok: false, status: "forbidden" };
        } else if (response.status === 405 || response.status === 501) {
          // Origin rejects HEAD: remember image-only mode and fall back once to Image().
          finishOriginMode("image-only");
          result = await probeViaImage(url);
        } else {
          finishOriginMode("supported");
          result = { ok: false, status: "missing" };
        }
      } catch {
        if (typeof navigator !== "undefined" && navigator.onLine === false) {
          if (resolveLock) {
            resolveLock("unknown");
            originProbeLocks.delete(origin);
            resolveLock = undefined;
          }
          result = { ok: false, status: "network-error" };
        } else {
          // Cross-origin CORS policy prevented HEAD inspection: switch this origin to single-request Image probes.
          finishOriginMode("image-only");
          result = await probeViaImage(url);
        }
      }
    } else {
      result = await probeViaImage(url);
    }

    availabilityCache.set(url, {
      ok: result.ok,
      status: result.status,
      checkedAt: Date.now(),
    });
    return result.ok;
  })().finally(() => {
    inflightProbes.delete(url);
  });

  inflightProbes.set(url, promise);
  return promise;
}

function updateHeroState(ok: boolean): void {
  if (snapshot.heroAvailable === ok) return;
  snapshot = { ...snapshot, heroAvailable: ok };
  notify();
}

function syncAvailablePhoto(candidate: FleetPhoto, ok: boolean): void {
  const exists = snapshot.availablePhotos.some((item) => item.url === candidate.url);
  if (ok && !exists) {
    snapshot = {
      ...snapshot,
      availablePhotos: sortPhotos([...snapshot.availablePhotos, candidate]),
    };
    notify();
  } else if (!ok && exists) {
    snapshot = {
      ...snapshot,
      availablePhotos: snapshot.availablePhotos.filter((item) => item.url !== candidate.url),
    };
    notify();
  }
}

function sortQueueWithPriority(): void {
  pendingQueue.sort((a, b) => {
    const aPrio = priorityVehicleId && a.vehicleId === priorityVehicleId ? 0 : 1;
    const bPrio = priorityVehicleId && b.vehicleId === priorityVehicleId ? 0 : 1;
    if (aPrio !== bPrio) return aPrio - bPrio;
    if (a.slot === 1 && b.slot !== 1) return -1;
    if (b.slot === 1 && a.slot !== 1) return 1;
    return a.slot - b.slot;
  });
}

function enqueueCandidate(candidate: FleetPhoto): void {
  if (queuedKeys.has(candidate.key)) return;
  pendingQueue.push(candidate);
  queuedKeys.add(candidate.key);
}

async function pumpQueue(): Promise<void> {
  if (discoveryRunning || discoveryPaused) return;
  if (typeof document !== "undefined" && document.hidden) return;
  discoveryRunning = true;
  const epoch = activeEpoch;

  try {
    // Phase 1: probe hero + slot-1 vehicle covers first so visible cards appear immediately.
    const heroPromise =
      !isCacheFresh(availabilityCache.get(FLEET_HERO_URL))
        ? probeFleetAssetUrl(FLEET_HERO_URL).then(updateHeroState)
        : Promise.resolve();

    const coverCandidates = pendingQueue.filter((item) => item.slot === 1);
    pendingQueue = pendingQueue.filter((item) => item.slot !== 1);

    let coverCursor = 0;
    const runCoverWorker = async () => {
      while (coverCursor < coverCandidates.length) {
        if (discoveryPaused || epoch !== activeEpoch) return;
        const item = coverCandidates[coverCursor];
        coverCursor += 1;
        if (!item) continue;
        queuedKeys.delete(item.key);
        const ok = await probeFleetAssetUrl(item.url);
        syncAvailablePhoto(item, ok);
      }
    };

    const coverWorkers = Array.from(
      { length: Math.min(FLEET_DISCOVERY_CONCURRENCY, Math.max(1, coverCandidates.length)) },
      runCoverWorker,
    );
    await Promise.all([heroPromise, ...coverWorkers]);

    if (epoch === activeEpoch && !snapshot.coverChecked) {
      snapshot = { ...snapshot, coverChecked: true };
      notify();
    }

    // Phase 2: progressive bounded discovery for slots 2..20 only when requested/deferred.
    const runWorker = async () => {
      activeWorkers += 1;
      try {
        while (pendingQueue.length > 0) {
          if (discoveryPaused || epoch !== activeEpoch) return;
          sortQueueWithPriority();
          const next = pendingQueue.shift();
          if (!next) continue;
          queuedKeys.delete(next.key);
          const ok = await probeFleetAssetUrl(next.url);
          syncAvailablePhoto(next, ok);
        }
      } finally {
        activeWorkers -= 1;
      }
    };

    if (pendingQueue.length > 0 && !discoveryPaused && epoch === activeEpoch) {
      const workerCount = Math.min(FLEET_DISCOVERY_CONCURRENCY, pendingQueue.length);
      await Promise.all(Array.from({ length: workerCount }, runWorker));
    }

    if (epoch === activeEpoch && !discoveryPaused && pendingQueue.length === 0) {
      snapshot = { ...snapshot, discoveryDone: carouselDiscoveryActivated };
      notify();
    }
  } finally {
    discoveryRunning = false;
  }
}

/**
 * Demand-driven cover discovery: checks `hero.webp` plus slot-1 covers ONLY for
 * the currently visible/requested vehicle IDs (default: initial 9 cards -> 10 requests total),
 * rather than probing all 20 vehicles or 400 slots upfront.
 */
export function startFleetCoverDiscovery(visibleVehicleIds?: readonly string[]): void {
  discoveryPaused = false;
  const now = Date.now();
  let added = false;

  const targetIds = visibleVehicleIds
    ? new Set(visibleVehicleIds)
    : requestedCoverIds.size > 0
      ? requestedCoverIds
      : new Set(vehicles.slice(0, 9).map((v) => v.id));

  targetIds.forEach((id) => requestedCoverIds.add(id));

  const cachedHero = availabilityCache.get(FLEET_HERO_URL);
  if (isCacheFresh(cachedHero, now)) {
    updateHeroState(cachedHero!.ok);
  } else if (!coverDiscoveryQueued) {
    added = true;
  }
  coverDiscoveryQueued = true;

  for (const candidate of fleetCoverCandidates) {
    if (!targetIds.has(candidate.vehicleId)) continue;
    const cached = availabilityCache.get(candidate.url);
    if (isCacheFresh(cached, now)) {
      if (cached!.ok) syncAvailablePhoto(candidate, true);
      continue;
    }
    enqueueCandidate(candidate);
    added = true;
  }

  if (added || pendingQueue.length > 0 || !snapshot.coverChecked) {
    void pumpQueue();
  }
}

/**
 * Bounded progressive discovery triggered when the 3D carousel nears viewport:
 * probes only slots 1..FLEET_CAROUSEL_MAX_DISCOVERY_SLOT across vehicles (reusing cached covers)
 * instead of triggering all 400 slots on scroll.
 */
export function startFleetGalleryDiscovery(vehicleId?: string): void {
  discoveryPaused = false;
  carouselDiscoveryActivated = true;
  if (vehicleId) {
    priorityVehicleId = vehicleId;
    snapshot = { ...snapshot, priorityVehicleId: vehicleId };
  }

  const now = Date.now();
  let added = false;

  for (const candidate of fleetCarouselBoundedCandidates) {
    requestedCoverIds.add(candidate.vehicleId);
    const cached = availabilityCache.get(candidate.url);
    if (isCacheFresh(cached, now)) {
      if (cached!.ok) syncAvailablePhoto(candidate, true);
      continue;
    }
    enqueueCandidate(candidate);
    added = true;
  }

  if (added) {
    snapshot = { ...snapshot, discoveryDone: false };
    notify();
  }
  if (added || pendingQueue.length > 0) {
    sortQueueWithPriority();
    void pumpQueue();
  } else if (!snapshot.discoveryDone) {
    snapshot = { ...snapshot, discoveryDone: true };
    notify();
  }
}

export function startFleetMediaDiscovery(): void {
  startFleetGalleryDiscovery();
}

export function prioritizeVehicleMedia(vehicleId: string | null): void {
  priorityVehicleId = vehicleId;
  snapshot = { ...snapshot, priorityVehicleId: vehicleId };

  if (!vehicleId) return;

  discoveryPaused = false;
  const now = Date.now();
  let queuedPriority = false;
  for (const candidate of allFleetPhotoCandidates) {
    if (candidate.vehicleId !== vehicleId) continue;
    const cached = availabilityCache.get(candidate.url);
    if (isCacheFresh(cached, now)) {
      if (cached!.ok) syncAvailablePhoto(candidate, true);
      continue;
    }
    enqueueCandidate(candidate);
    queuedPriority = true;
  }

  sortQueueWithPriority();
  if (queuedPriority) {
    void pumpQueue();
  }
}

/**
 * Guarantees all slots 1..20 for a single vehicle are checked before Download / Vehicle Gallery export.
 */
export async function ensureVehicleDiscovery(vehicleId: string): Promise<FleetPhoto[]> {
  prioritizeVehicleMedia(vehicleId);
  const vehicleCandidates = allFleetPhotoCandidates.filter((item) => item.vehicleId === vehicleId);

  const checkCandidate = async (candidate: FleetPhoto) => {
    const ok = await probeFleetAssetUrl(candidate.url);
    syncAvailablePhoto(candidate, ok);
    return ok ? candidate : null;
  };

  // Run with bounded concurrency matching FLEET_DISCOVERY_CONCURRENCY
  let cursor = 0;
  const discovered: FleetPhoto[] = [];
  const workerCount = Math.min(FLEET_DISCOVERY_CONCURRENCY, vehicleCandidates.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (cursor < vehicleCandidates.length) {
        const idx = cursor++;
        const item = vehicleCandidates[idx];
        if (!item) continue;
        queuedKeys.delete(item.key);
        const found = await checkCandidate(item);
        if (found) discovered.push(found);
      }
    }),
  );

  return sortPhotos(discovered);
}

export function pauseFleetMediaDiscovery(): void {
  discoveryPaused = true;
}

export function stopFleetMediaDiscovery(): void {
  activeEpoch += 1;
  discoveryPaused = true;
  pendingQueue = [];
  queuedKeys.clear();
  priorityVehicleId = null;
  carouselDiscoveryActivated = false;
  coverDiscoveryQueued = false;
  requestedCoverIds.clear();
}

export function revalidateStaleFleetMedia(): void {
  if (typeof document !== "undefined" && document.hidden) return;
  discoveryPaused = false;
  if (carouselDiscoveryActivated) {
    startFleetGalleryDiscovery(priorityVehicleId ?? undefined);
  } else {
    startFleetCoverDiscovery();
    if (priorityVehicleId) {
      prioritizeVehicleMedia(priorityVehicleId);
    }
  }
}

export function markFleetUrlBroken(url: string): void {
  availabilityCache.set(url, { ok: false, status: "missing", checkedAt: Date.now() });
  if (url === FLEET_HERO_URL) {
    updateHeroState(false);
    return;
  }
  const exists = snapshot.availablePhotos.some((item) => item.url === url);
  if (exists) {
    snapshot = {
      ...snapshot,
      availablePhotos: snapshot.availablePhotos.filter((item) => item.url !== url),
    };
    notify();
  }
}

export function subscribeFleetMedia(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getFleetMediaSnapshot(): FleetMediaSnapshot {
  return snapshot;
}
