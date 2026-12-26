import type { FleetPhoto } from "./catalog";
import { drawFleetIvory } from "./fleetIvory";

export interface ExportProgress {
  current: number;
  total: number;
  label: string;
}

export interface ExportFailure {
  key: string;
  label: string;
  slot: number;
  url: string;
  reason: "cors" | "not_found" | "decode" | "logo" | "unknown";
  message: string;
}

export interface ExportResult {
  exportedCount: number;
  failedItems: ExportFailure[];
  filename: string | null;
  isZip: boolean;
}

export class FleetExportError extends Error {
  readonly failedItems: ExportFailure[];
  readonly reason: "cors" | "not_found" | "decode" | "logo" | "empty" | "unknown";

  constructor(
    message: string,
    failedItems: ExportFailure[] = [],
    reason: "cors" | "not_found" | "decode" | "logo" | "empty" | "unknown" = "unknown",
  ) {
    super(message);
    this.name = "FleetExportError";
    this.failedItems = failedItems;
    this.reason = reason;
  }
}

async function loadImage(src: string, crossOrigin = true): Promise<HTMLImageElement> {
  const img = new Image();
  if (crossOrigin) {
    img.crossOrigin = "anonymous";
  }
  const loaded = new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Image load failed"));
  });
  img.src = src;
  await loaded;
  if (typeof img.decode === "function") {
    try {
      await img.decode();
    } catch {
      // Some browsers already decoded on onload; verify natural dimensions below.
    }
  }
  if (!img.naturalWidth || !img.naturalHeight) {
    throw new Error("Image decoded empty");
  }
  return img;
}

/**
 * Loads a cross-origin photo safely for canvas export.
 * If the initial anonymous <img> load hits a poisoned non-CORS browser cache entry
 * (from an earlier display <img> request without crossOrigin), retries once via
 * CORS fetch with `cache: "reload"` — no permanent query-string cache busting.
 */
async function loadPhotoForExport(url: string): Promise<HTMLImageElement> {
  try {
    return await loadImage(url, true);
  } catch {
    const isCrossOrigin =
      /^https?:\/\//i.test(url) && !url.startsWith(window.location.origin);
    if (!isCrossOrigin) {
      throw new Error("Image load failed");
    }
    const resp = await fetch(url, {
      mode: "cors",
      credentials: "omit",
      cache: "reload",
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    const blob = await resp.blob();
    const objUrl = URL.createObjectURL(blob);
    try {
      return await loadImage(objUrl, false);
    } finally {
      URL.revokeObjectURL(objUrl);
    }
  }
}

// Uncompressed ZIP for already-compressed JPEGs.
function createZipArchive(entries: { name: string; bytes: Uint8Array }[]): Blob {
  const data: BlobPart[] = [];
  const directory: BlobPart[] = [];
  let offset = 0;
  let size = 0;

  for (const { name, bytes } of entries) {
    const label = new TextEncoder().encode(name);
    let crc = -1;
    for (const byte of bytes) {
      crc ^= byte;
      for (let i = 0; i < 8; i += 1) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }

    const local = new Uint8Array(30);
    const view = new DataView(local.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(12, 33, true);
    view.setUint32(14, ~crc, true);
    view.setUint32(18, bytes.length, true);
    view.setUint32(22, bytes.length, true);
    view.setUint16(26, label.length, true);

    const header = new Uint8Array(46);
    header.set([80, 75, 1, 2, 20, 0]);
    header.set(local.subarray(4), 6);
    new DataView(header.buffer).setUint32(42, offset, true);

    data.push(local, label, new Uint8Array(bytes));
    directory.push(header, label);
    size += 46 + label.length;
    offset += 30 + label.length + bytes.length;
  }

  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, entries.length, true);
  endView.setUint16(10, entries.length, true);
  endView.setUint32(12, size, true);
  endView.setUint32(16, offset, true);

  return new Blob([...data, ...directory, end], { type: "application/zip" });
}

function classifyFailure(item: FleetPhoto, err: unknown): ExportFailure {
  const isCrossOrigin = /^https?:\/\//i.test(item.url) && !item.url.startsWith(window.location.origin);
  if (err instanceof DOMException && err.name === "SecurityError") {
    return {
      key: item.key,
      label: item.label,
      slot: item.slot,
      url: item.url,
      reason: "cors",
      message: "CDN CORS headers are required to export this branded photo.",
    };
  }
  if (isCrossOrigin) {
    return {
      key: item.key,
      label: item.label,
      slot: item.slot,
      url: item.url,
      reason: "cors",
      message: "Could not read original photo due to CDN CORS permissions or unavailability.",
    };
  }
  return {
    key: item.key,
    label: item.label,
    slot: item.slot,
    url: item.url,
    reason: "decode",
    message: "Original photo could not be decoded for export.",
  };
}

export async function exportBrandedFleetPhotos(
  items: readonly FleetPhoto[],
  compact: boolean,
  zipFilename = "EMP-Fleet.zip",
  onProgress?: (progress: ExportProgress) => void,
): Promise<ExportResult> {
  if (items.length === 0) {
    throw new FleetExportError("Please select at least one photograph to download.", [], "empty");
  }

  let logo: HTMLImageElement;
  let fort: HTMLImageElement;
  try {
    [logo, fort] = await Promise.all([
      loadImage("/images/branding/emp-logo.webp", true),
      loadImage("/images/branding/gwalior-gold.png", true),
    ]);
  } catch {
    throw new FleetExportError(
      "Company branding assets could not be loaded. Please refresh and try again.",
      [],
      "logo",
    );
  }

  const entries: { name: string; bytes: Uint8Array }[] = [];
  const failedItems: ExportFailure[] = [];

  for (let idx = 0; idx < items.length; idx += 1) {
    const item = items[idx];
    onProgress?.({
      current: idx + 1,
      total: items.length,
      label: `${item.label} · Photo ${String(item.slot).padStart(2, "0")}`,
    });

    try {
      const img = await loadPhotoForExport(item.url);
      const scale = compact ? Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)) : 1;
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const strip = Math.max(1, Math.round(w * 0.145));

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h + strip;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Canvas context unavailable");
      }

      ctx.drawImage(img, 0, 0, w, h);

      // Subtle central watermark
      ctx.globalAlpha = 0.17;
      ctx.drawImage(
        logo,
        w * 0.39,
        h / 2 - w * 0.12,
        w * 0.22,
        (w * 0.22 * logo.naturalHeight) / logo.naturalWidth,
      );
      ctx.globalAlpha = 1;

      // Branded Ivory & Champagne-Gold footer strip
      drawFleetIvory(ctx, logo, fort, w, h, strip);

      const blob = await new Promise<Blob | null>((resolve, reject) => {
        try {
          canvas.toBlob(resolve, "image/jpeg", compact ? 0.78 : 0.96);
        } catch (err) {
          reject(err);
        }
      });
      if (!blob) {
        throw new Error("JPEG export failed");
      }

      const safeKey = item.key.replace(/[^a-zA-Z0-9_-]/g, "-");
      entries.push({
        name: `EMP-${safeKey}.jpg`,
        bytes: new Uint8Array(await blob.arrayBuffer()),
      });
    } catch (err) {
      failedItems.push(classifyFailure(item, err));
    }
  }

  if (entries.length === 0) {
    const hasCors = failedItems.some((f) => f.reason === "cors");
    const msg = hasCors
      ? "Browser export was blocked because the CDN does not currently send CORS headers (Access-Control-Allow-Origin) for this domain. Once CORS is enabled on DigitalOcean Spaces, branded downloads will work automatically."
      : "None of the selected photographs could be prepared for download. Please retry.";
    throw new FleetExportError(msg, failedItems, hasCors ? "cors" : "unknown");
  }

  const single = entries.length === 1;
  const filename = single ? entries[0].name : zipFilename;
  const blob = single
    ? new Blob([new Uint8Array(entries[0].bytes)], { type: "image/jpeg" })
    : createZipArchive(entries);

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);

  return {
    exportedCount: entries.length,
    failedItems,
    filename,
    isZip: !single,
  };
}
