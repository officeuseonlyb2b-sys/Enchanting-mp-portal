/**
 * ENCHANTING MADHYA PRADESH | MEMORY GALLERY MASTER SETTINGS
 *
 * ROUTINE EDITS (Ctrl+F the setting name):
 * 1A. Envelope size and shape
 * 1B. Company logo seal
 * 1C. Photo preview, spread, border and viewer
 * 1D. Animation timings
 * 1E. Main heading, envelope name, memory count and section size
 * 2.  Four theme palettes: Nature, Heritage, Wildlife, Spirituality
 * 3.  Optional individual destination overrides
 *
 * Sections 4 onward are implementation and compatibility. Keep unchanged.
 *
 * Default settings below preserve all values from your uploaded file,
 * including desktopWidthPx 872 and sealSizePct 15 / sealLeftPct 44.
 * Size is bounded by responsive fit. For an 872px target, changing only
 * desktopWidthPx may have no effect when viewport limits are reached.
 * Check maxViewportWidthRatio and maxViewportHeightRatio if needed.
 * Do not remove collision protection. Test mobile after changing size.
 *
 * Colors: use a hex code (#12382C), rgba(), or CSS gradient as appropriate.
 * Units: px = pixels, % = percentage, ms = milliseconds.
 * cqw = 1% of the envelope container width.
 * A per-theme override affects that theme only. A per-destination override
 * affects only that destination. Runtime settings may supply overrides too.
 * Legacy compatibility properties remain for the existing project imports.
 * Theme and layout changes do not edit original CDN images or backend calls.
 */
import type { GalleryOverrides } from "./config/galleryConfig";

export type GalleryBackgroundMode = "solid" | "gradient";

// =============================================================================
// 1. COMMON SETTINGS | ALL DESTINATIONS
// =============================================================================
export const memoryGalleryDefaults: MemoryGalleryConfig = {
  // ===== A. ENVELOPE SIZE, SHAPE, PLACEMENT =====
  envelope: {
    desktopWidthPx: 872,  // Desktop envelope width (px) | Bada/chhota karne ki main setting
    tabletWidthPx: 520,  // Tablet envelope width (px)
    mobileWidthPx: 335,  // Mobile envelope width (px)
    aspectRatio: 1.58,  // Width / height | Value kam = zyada height
    closedScale: 1,  // Closed envelope scale | 1 = normal, 1.1 = 10% larger
    expandedScaleFactor: 1,  // Photos spread hone ke baad center envelope ka scale
    expandedMaxScale: 0.88,  // Expanded envelope maximum scale (collision protection)
    minWidthPx: 180,  // Minimum envelope width (px)
    maxViewportWidthRatio: 0.92,  // Screen width limit | 0.92 = 92%
    maxViewportHeightRatio: 0.78,  // Screen height limit | 0.78 = 78%
    verticalOffsetRatioClosed: 0.136,  // Closed position | Value badhao = neeche
    verticalOffsetRatioExpanded: 0.05,  // Expanded position | Value badhao = neeche
    peekVerticalShiftRatio: 0.021,  // Hover par envelope ka vertical movement
    borderRadiusPx: 5,  // Envelope corners ka radius (px)
    shadowCss: "0 24px 34px -10px rgba(0, 0, 0, 0.56), 0 2px 3px rgba(0, 0, 0, 0.4)",  // Shadow (CSS) | Is block ke object ka shadow

    // ----- B. COMPANY LOGO / SEAL -----
    sealSizePct: 15,  // Company logo seal width (% of envelope)
    sealLeftPct: 44,  // Logo horizontal position (%) | Center ke liye (100 - sealSizePct) / 2
    sealTopPct: 39,  // Logo vertical position (%) | Value badhao = neeche
    sealRimPaddingCss: "0.45cqw",  // Seal outer rim ki thickness
    sealRimBackground: "linear-gradient(140deg, #fff2bd, #b3813a 57%, #eac989)",  // Seal outer ring ka colour / gradient
    sealShadowCss: "0 4px 6px rgba(0, 0, 0, 0.45)",  // Logo seal ka shadow
    sealInnerBg: "#fff2d4",  // Logo ke peeche circular background colour
    sealInnerBorderWidthPx: 2,  // Logo inner ring thickness (px)
    sealInnerBorderColor: "#855d2d",  // Logo inner ring colour
    sealLogoPaddingPct: 6,  // Logo ke andar padding (%) | Value kam = logo bada
  },
  // ===== C. PHOTO PREVIEW, SPREAD & FULLSCREEN VIEWER =====
  photoLayout: {
    hoverPreviewCount: 3,  // Hover / first tap par kitni photos dikhen
    // ----- Hover preview sizes -----
    peekCenterWidthRatio: 0.405,  // Center preview photo width | 0.405 = 40.5% of envelope
    peekSideWidthRatio: 0.32,  // Side preview photo width | 0.32 = 32% of envelope
    peekSpreadXRatio: 0.253,  // Preview photos ke beech horizontal distance
    peekLiftYRatio: 0.409,  // Preview photos kitni upar niklengi
    peekTiltDeg: 13,  // Preview side cards ka tilt (degrees)

    // ----- Expanded photo layout -----
    expandedPhotoScale: 1,  // Spread photos scale | 1 = normal
    cellWidthFill: 0.83,  // Spread grid cell width fill | 0.83 = 83%
    cellHeightFill: 0.82,  // Spread grid cell height fill | 0.82 = 82%
    maxWidthToEnvelopeRatio: 0.68,  // Spread photo maximum width relative to envelope
    spreadCenterYRatio: 0.55,  // Spread layout vertical center anchor
    aspectProportions: {
      portrait: 0.74,  // Portrait ratio (fallback only)
      landscape: 1.29,  // Landscape ratio (fallback only)
      wide: 1.8,  // Wide photo ratio (fallback only)
      square: 1,  // Square photo ratio (fallback only)
    },
    photoRotationsDeg: [-4, 0, 4, 2, -3, -4, 3, 2, -2, 3, -3, 3],  // Spread photos ke individual tilt angles (degrees)

    // ----- Photo print styling -----
    cardBackgroundColor: "#fff9e9",  // Photo print border / mat colour
    borderWidthCss: "clamp(2px, .34vw, 6px)",  // Photo print border thickness
    borderRadiusCss: "6%",  // Photo print rounded corners
    shadowCss: "0 11px 24px -6px rgba(0, 0, 0, 0.4)",  // Shadow (CSS) | Is block ke object ka shadow
    hoverZoom: 1.055,  // Photo hover zoom | 1.055 = 5.5% zoom

    // ----- Fullscreen photo viewer -----
    viewerMaxWidthCss: "85vw",  // Fullscreen photo maximum desktop width
    viewerMaxHeightCss: "80dvh",  // Fullscreen photo maximum desktop height
    viewerMobileMaxWidthCss: "95vw",  // Fullscreen photo maximum mobile width
    viewerMobileMaxHeightCss: "68dvh",  // Fullscreen photo maximum mobile height
    viewerBorderWidthPx: 4,  // Fullscreen photo border thickness (px)
    viewerBorderColor: "ivory",  // Fullscreen photo border colour
    viewerBorderRadiusPx: 7,  // Fullscreen photo corner radius (px)
    photosPerPage: 12,  // Maximum photos per spread page | Keep default 12 unless tested
  },
  // ===== D. ANIMATION SPEED & MOTION =====
  animations: {
    hoverPreviewDurationMs: 655,  // Hover open duration (ms)
    hoverCloseDurationMs: 520,  // Hover close duration (ms)
    openDurationMs: 1605,  // Total gallery open duration (ms)
    flapOpenDurationMs: 354,  // Flap opening duration (ms)
    photoSpreadDurationMs: 648,  // Individual photo spread duration (ms)
    photoStaggerDelayMs: 26,  // Photos ke beech delay (ms)
    closeDurationMs: 1274,  // Gallery close duration (ms)
    viewerTransitionDurationMs: 240,  // Photo viewer transition duration (ms)
    photoArcTravelRatio: 0.207,  // Photo travel arc height relative to envelope
    easingCss: "cubic-bezier(0.22, 1, 0.36, 1)",  // CSS UI transitions ki easing curve
    respectReducedMotion: true,  // OS reduced motion preference respect kare
  },
  // ===== E. TEXT, FONT & SECTION HEIGHT =====
  section: {
    headingFont: '"Cormorant Garamond", Georgia, serif',  // Heading aur envelope title ka font
    uiFont: "Outfit, Arial, sans-serif",  // Instructions aur captions ka font
    headingSizeDesktopCss: "min(6.5svh, 6.5vw)",  // Main heading size desktop
    headingSizeTabletCss: "min(6.5svh, 6.5vw)",  // Main heading size tablet
    headingSizeMobileCss: "min(8.2vw, 5svh)",  // Main heading size mobile
    subtitleSizeCss: "clamp(15px, 2.4svh, 26px)",  // Subtitle / tagline text size
    // ----- Envelope text size -----
    envelopeNameMaxCqw: 6.4,  // Envelope par destination name size | 8.4 = max 8.4% of envelope width; long names auto-fit
    photoCountSizeCqw: 1.9,  // Envelope par Memories counter size | 2.4 = 2.4% of envelope width
    instructionTextSizeCss: "clamp(9px, 1.22svh, 14px)",  // Eyebrow / hint / viewer caption text size desktop
    instructionMobileSizeCss: "9px",  // Eyebrow / hint text size mobile

    // ----- Section height / placement -----
    sectionHeightCss: "100svh",  // Full embedded gallery scene height
    sectionMinHeightPx: 490,  // Minimum gallery scene height (px), nav clearance excluded
    stickyNavbarClearancePx: 80,  // Sticky navbar ke neeche clearance (px)
    titleTopDesktopCss: "4%",  // Desktop heading ki top position
    titleTopMobileCss: "6%",  // Mobile heading ki top position
    hintBottomCss: "5%",  // Bottom hint ki position
  },
};

// =============================================================================
// 2. INDIVIDUAL THEME COLOURS | EDIT THE THEME YOU WANT
// =============================================================================
export const natureGalleryTheme: GalleryThemeConfig = {
  theme: "nature",  // Theme ID | DO NOT rename
  // ----- BACKGROUND COLOUR & GRADIENT -----
  galleryBg: "#153B2F",  // Section background SOLID colour
  galleryFullscreenBg: "#0B241C",  // Expanded gallery backdrop / viewer fallback colour
  galleryBackgroundMode: "gradient",  // "gradient" ya "solid"
  galleryGradient: "linear-gradient(180deg, #1A4436 0%, #153B2F 45%, #0B241C 100%)",  // Section background GRADIENT colour
  galleryGlowOpacity: 0.25,  // Radial glow opacity | 0 = none, 1 = full
  galleryOverlayOpacity: 1,  // Legacy atmosphere compatibility
  galleryTextureOpacity: 0.09,  // Legacy paper texture setting

  // ----- TEXT COLOURS -----
  galleryTextColor: "#F7F1E6",  // Heading / main text colour
  galleryMutedColor: "rgba(247, 241, 230, 0.72)",  // Muted text colour
  galleryAccentColor: "#C9D5AC",  // Accent text / decorative colour, subtitle fallback

  // ----- ENVELOPE COLOURS -----
  envelopeBodyColor: "#153B2F",  // Envelope body colour
  envelopeFrontColor: "#1A4235",  // Envelope front / bottom pocket colour
  gallerySurfaceColor: "#1A4235",  // Legacy envelope surface alias
  envelopeBackColor: "#133328",  // Envelope back colour
  envelopeFlapColor: "#1E4E3F",  // Envelope top flap colour
  envelopeLiningColor: "#265F4D",  // Envelope inside lining colour

  // ----- BORDERS & LEGACY APPEARANCE -----
  envelopeBorderColor: "rgba(201, 213, 172, 0.28)",  // Envelope outline / border colour
  galleryBorderColor: "rgba(201, 213, 172, 0.28)",  // Legacy border alias
  envelopeBorderBrightColor: "rgba(201, 213, 172, 0.65)",  // Legacy border highlight
  envelopeShadowColor: "rgba(0, 0, 0, 0.5)",  // Legacy shadow colour
  envelopeShadowIntensity: 1,  // Legacy shadow intensity
  envelopeTextureOpacity: 1,  // Legacy envelope texture setting

  // ----- LEGACY SEAL (active logo settings in 1B) -----
  waxSealColor: "#0D2A20",  // Legacy wax seal colour | Actual logo seal settings above
  waxSealMid: "#153F31",  // Legacy wax seal mid colour
  waxSealHighlight: "#235E4B",  // Legacy wax seal highlight
  sealTextColor: "#F7F1E6",  // Legacy seal text colour
  monogramColor: "#C9D5AC",  // Legacy monogram colour

  envelopeAccentColor: "#C9D5AC",  // Legacy envelope accent colour
  envelopeAccentBrightColor: "#E2EDC8",  // Legacy bright accent colour

  // ----- PHOTO VIEWER CONTROLS -----
  photoFrameBorder: "rgba(201, 213, 172, 0.25)",  // Legacy photo frame colour | Use photoLayout above
  printBorderColor: "#F7F1E6",  // Legacy print border colour | Use photoLayout above
  navButtonBg: "rgba(21, 59, 47, 0.45)",  // Photo viewer controls background
  navButtonBorder: "rgba(201, 213, 172, 0.35)",  // Photo viewer controls border
  navButtonColor: "#F7F1E6",  // Photo viewer controls text / icon colour
  // OPTIONAL: Remove // only for overrides you need.
  // memoryOverrides: {
  //   envelope: { desktopWidthPx: 872, sealSizePct: 15, sealLeftPct: 42.5 },
  //   section: { envelopeNameMaxCqw: 8.4, photoCountSizeCqw: 2.4 },
  //   photoLayout: { cardBackgroundColor: "#fff9e9" },
  //   colors: {
  //     envelopeLeftColor: "#265F4D",
  //     envelopeRightColor: "#1E4E3F",
  //     subtitleColor: "#C9D5AC",
  //     viewerBg: "#0B241C",
  //   },
  // },
};

export const heritageGalleryTheme: GalleryThemeConfig = {
  theme: "heritage",  // Theme ID | DO NOT rename
  // ----- BACKGROUND COLOUR & GRADIENT -----
  galleryBg: "#4B2922",  // Section background SOLID colour
  galleryFullscreenBg: "#2A1410",  // Expanded gallery backdrop / viewer fallback colour
  galleryBackgroundMode: "gradient",  // "gradient" ya "solid"
  galleryGradient: "linear-gradient(180deg, #5C332B 0%, #4B2922 45%, #2A1410 100%)",  // Section background GRADIENT colour
  galleryGlowOpacity: 0.25,  // Radial glow opacity | 0 = none, 1 = full
  galleryOverlayOpacity: 1,  // Legacy atmosphere compatibility
  galleryTextureOpacity: 0.09,  // Legacy paper texture setting

  // ----- TEXT COLOURS -----
  galleryTextColor: "#FFF1E3",  // Heading / main text colour
  galleryMutedColor: "rgba(255, 241, 227, 0.72)",  // Muted text colour
  galleryAccentColor: "#D8AF79",  // Accent text / decorative colour, subtitle fallback

  // ----- ENVELOPE COLOURS -----
  envelopeBodyColor: "#8f4c4c",  // Envelope body colour
  envelopeFrontColor: "#5C332B",  // Envelope front / bottom pocket colour
  gallerySurfaceColor: "#5C332B",  // Legacy envelope surface alias
  envelopeBackColor: "#3F221C",  // Envelope back colour
  envelopeFlapColor: "#683931",  // Envelope top flap colour
  envelopeLiningColor: "#7B4339",  // Envelope inside lining colour

  // ----- BORDERS & LEGACY APPEARANCE -----
  envelopeBorderColor: "rgba(216, 175, 121, 0.28)",  // Envelope outline / border colour
  galleryBorderColor: "rgba(216, 175, 121, 0.28)",  // Legacy border alias
  envelopeBorderBrightColor: "rgba(216, 175, 121, 0.65)",  // Legacy border highlight
  envelopeShadowColor: "rgba(0, 0, 0, 0.55)",  // Legacy shadow colour
  envelopeShadowIntensity: 1,  // Legacy shadow intensity
  envelopeTextureOpacity: 1,  // Legacy envelope texture setting

  // ----- LEGACY SEAL (active logo settings in 1B) -----
  waxSealColor: "#2C1410",  // Legacy wax seal colour | Actual logo seal settings above
  waxSealMid: "#45201A",  // Legacy wax seal mid colour
  waxSealHighlight: "#6E342B",  // Legacy wax seal highlight
  sealTextColor: "#FFF1E3",  // Legacy seal text colour
  monogramColor: "#D8AF79",  // Legacy monogram colour

  envelopeAccentColor: "#D8AF79",  // Legacy envelope accent colour
  envelopeAccentBrightColor: "#ECD0A6",  // Legacy bright accent colour

  // ----- PHOTO VIEWER CONTROLS -----
  photoFrameBorder: "rgba(216, 175, 121, 0.25)",  // Legacy photo frame colour | Use photoLayout above
  printBorderColor: "#FFF1E3",  // Legacy print border colour | Use photoLayout above
  navButtonBg: "rgba(75, 41, 34, 0.45)",  // Photo viewer controls background
  navButtonBorder: "rgba(216, 175, 121, 0.35)",  // Photo viewer controls border
  navButtonColor: "#FFF1E3",  // Photo viewer controls text / icon colour
  // OPTIONAL: Remove // only for overrides you need.
  // memoryOverrides: {
  //   envelope: { desktopWidthPx: 872, sealSizePct: 15, sealLeftPct: 42.5 },
  //   section: { envelopeNameMaxCqw: 8.4, photoCountSizeCqw: 2.4 },
  //   photoLayout: { cardBackgroundColor: "#fff9e9" },
  //   colors: {
  //     envelopeLeftColor: "#7B4339",
  //     envelopeRightColor: "#683931",
  //     subtitleColor: "#D8AF79",
  //     viewerBg: "#2A1410",
  //   },
  // },
};

export const wildlifeGalleryTheme: GalleryThemeConfig = {
  theme: "wildlife",  // Theme ID | DO NOT rename
  // ----- BACKGROUND COLOUR & GRADIENT -----
  galleryBg: "#0D281F",  // Section background SOLID colour
  galleryFullscreenBg: "#061711",  // Expanded gallery backdrop / viewer fallback colour
  galleryBackgroundMode: "gradient",  // "gradient" ya "solid"
  galleryGradient: "linear-gradient(180deg, #13382C 0%, #0D281F 45%, #061711 100%)",  // Section background GRADIENT colour
  galleryGlowOpacity: 0.25,  // Radial glow opacity | 0 = none, 1 = full
  galleryOverlayOpacity: 1,  // Legacy atmosphere compatibility
  galleryTextureOpacity: 0.09,  // Legacy paper texture setting

  // ----- TEXT COLOURS -----
  galleryTextColor: "#F3F3E8",  // Heading / main text colour
  galleryMutedColor: "rgba(243, 243, 232, 0.72)",  // Muted text colour
  galleryAccentColor: "#C1CD9A",  // Accent text / decorative colour, subtitle fallback

  // ----- ENVELOPE COLOURS -----
  envelopeBodyColor: "#0D281F",  // Envelope body colour
  envelopeFrontColor: "#13382C",  // Envelope front / bottom pocket colour
  gallerySurfaceColor: "#13382C",  // Legacy envelope surface alias
  envelopeBackColor: "#0A2018",  // Envelope back colour
  envelopeFlapColor: "#194637",  // Envelope top flap colour
  envelopeLiningColor: "#215846",  // Envelope inside lining colour

  // ----- BORDERS & LEGACY APPEARANCE -----
  envelopeBorderColor: "rgba(193, 205, 154, 0.28)",  // Envelope outline / border colour
  galleryBorderColor: "rgba(193, 205, 154, 0.28)",  // Legacy border alias
  envelopeBorderBrightColor: "rgba(193, 205, 154, 0.65)",  // Legacy border highlight
  envelopeShadowColor: "rgba(0, 0, 0, 0.5)",  // Legacy shadow colour
  envelopeShadowIntensity: 1,  // Legacy shadow intensity
  envelopeTextureOpacity: 1,  // Legacy envelope texture setting

  // ----- LEGACY SEAL (active logo settings in 1B) -----
  waxSealColor: "#06150F",  // Legacy wax seal colour | Actual logo seal settings above
  waxSealMid: "#0E291F",  // Legacy wax seal mid colour
  waxSealHighlight: "#1B4A39",  // Legacy wax seal highlight
  sealTextColor: "#F3F3E8",  // Legacy seal text colour
  monogramColor: "#C1CD9A",  // Legacy monogram colour

  envelopeAccentColor: "#C1CD9A",  // Legacy envelope accent colour
  envelopeAccentBrightColor: "#D9E4B7",  // Legacy bright accent colour

  // ----- PHOTO VIEWER CONTROLS -----
  photoFrameBorder: "rgba(193, 205, 154, 0.25)",  // Legacy photo frame colour | Use photoLayout above
  printBorderColor: "#F3F3E8",  // Legacy print border colour | Use photoLayout above
  navButtonBg: "rgba(13, 40, 31, 0.45)",  // Photo viewer controls background
  navButtonBorder: "rgba(193, 205, 154, 0.35)",  // Photo viewer controls border
  navButtonColor: "#F3F3E8",  // Photo viewer controls text / icon colour
  // OPTIONAL: Remove // only for overrides you need.
  // memoryOverrides: {
  //   envelope: { desktopWidthPx: 872, sealSizePct: 15, sealLeftPct: 42.5 },
  //   section: { envelopeNameMaxCqw: 8.4, photoCountSizeCqw: 2.4 },
  //   photoLayout: { cardBackgroundColor: "#fff9e9" },
  //   colors: {
  //     envelopeLeftColor: "#215846",
  //     envelopeRightColor: "#194637",
  //     subtitleColor: "#C1CD9A",
  //     viewerBg: "#061711",
  //   },
  // },
};

export const spiritualityGalleryTheme: GalleryThemeConfig = {
  theme: "spirituality",  // Theme ID | DO NOT rename
  // ----- BACKGROUND COLOUR & GRADIENT -----
  galleryBg: "#390E13",  // Section background SOLID colour
  galleryFullscreenBg: "#1D0508",  // Expanded gallery backdrop / viewer fallback colour
  galleryBackgroundMode: "gradient",  // "gradient" ya "solid"
  galleryGradient: "linear-gradient(180deg, #4A151B 0%, #390E13 45%, #1D0508 100%)",  // Section background GRADIENT colour
  galleryGlowOpacity: 0.25,  // Radial glow opacity | 0 = none, 1 = full
  galleryOverlayOpacity: 1,  // Legacy atmosphere compatibility
  galleryTextureOpacity: 0.09,  // Legacy paper texture setting

  // ----- TEXT COLOURS -----
  galleryTextColor: "#F9EDDB",  // Heading / main text colour
  galleryMutedColor: "rgba(249, 237, 219, 0.72)",  // Muted text colour
  galleryAccentColor: "#D6B77F",  // Accent text / decorative colour, subtitle fallback

  // ----- ENVELOPE COLOURS -----
  envelopeBodyColor: "#390E13",  // Envelope body colour
  envelopeFrontColor: "#4A151B",  // Envelope front / bottom pocket colour
  gallerySurfaceColor: "#4A151B",  // Legacy envelope surface alias
  envelopeBackColor: "#2C0A0E",  // Envelope back colour
  envelopeFlapColor: "#591A21",  // Envelope top flap colour
  envelopeLiningColor: "#691E28",  // Envelope inside lining colour

  // ----- BORDERS & LEGACY APPEARANCE -----
  envelopeBorderColor: "rgba(214, 183, 127, 0.28)",  // Envelope outline / border colour
  galleryBorderColor: "rgba(214, 183, 127, 0.28)",  // Legacy border alias
  envelopeBorderBrightColor: "rgba(214, 183, 127, 0.65)",  // Legacy border highlight
  envelopeShadowColor: "rgba(0, 0, 0, 0.55)",  // Legacy shadow colour
  envelopeShadowIntensity: 1,  // Legacy shadow intensity
  envelopeTextureOpacity: 1,  // Legacy envelope texture setting

  // ----- LEGACY SEAL (active logo settings in 1B) -----
  waxSealColor: "#1D0508",  // Legacy wax seal colour | Actual logo seal settings above
  waxSealMid: "#320B10",  // Legacy wax seal mid colour
  waxSealHighlight: "#54151C",  // Legacy wax seal highlight
  sealTextColor: "#F9EDDB",  // Legacy seal text colour
  monogramColor: "#D6B77F",  // Legacy monogram colour

  envelopeAccentColor: "#D6B77F",  // Legacy envelope accent colour
  envelopeAccentBrightColor: "#ECD3A4",  // Legacy bright accent colour

  // ----- PHOTO VIEWER CONTROLS -----
  photoFrameBorder: "rgba(214, 183, 127, 0.25)",  // Legacy photo frame colour | Use photoLayout above
  printBorderColor: "#F9EDDB",  // Legacy print border colour | Use photoLayout above
  navButtonBg: "rgba(57, 14, 19, 0.45)",  // Photo viewer controls background
  navButtonBorder: "rgba(214, 183, 127, 0.35)",  // Photo viewer controls border
  navButtonColor: "#F9EDDB",  // Photo viewer controls text / icon colour
  // OPTIONAL: Remove // only for overrides you need.
  // memoryOverrides: {
  //   envelope: { desktopWidthPx: 872, sealSizePct: 15, sealLeftPct: 42.5 },
  //   section: { envelopeNameMaxCqw: 8.4, photoCountSizeCqw: 2.4 },
  //   photoLayout: { cardBackgroundColor: "#fff9e9" },
  //   colors: {
  //     envelopeLeftColor: "#691E28",
  //     envelopeRightColor: "#591A21",
  //     subtitleColor: "#D6B77F",
  //     viewerBg: "#1D0508",
  //   },
  // },
};

// =============================================================================
// 3. OPTIONAL DESTINATION OVERRIDES | EXAMPLE, KEEP COMMENTED BY DEFAULT
// =============================================================================
// Example: "bhedaghat": { envelope: { desktopWidthPx: 920 },
//   colors: { galleryBackgroundMode: "solid", galleryBg: "#153B2F" } },
export const memoryGalleryDestinationOverrides: Record<string, MemoryGalleryOverrides> = {};

// =============================================================================
// 4. TYPES | DO NOT EDIT FOR ROUTINE CUSTOMIZATION
// =============================================================================
export interface MemoryEnvelopeSizeSettings {
  /** Envelope width on desktop (> 1024px) in px (configured: 872). Bounded by responsive limits. */
  desktopWidthPx: number;
  /** Envelope width on tablet (651px..1024px) in px (default: 520). */
  tabletWidthPx: number;
  /** Envelope width on mobile (<= 650px) in px (default: 335). */
  mobileWidthPx: number;
  /** Envelope width / height aspect ratio (default: 1.58). */
  aspectRatio: number;
  /** Closed-state envelope scale multiplier (default: 1.0). */
  closedScale: number;
  /** Expanded-state scale multiplier relative to central viewport ring (default: 1.0). */
  expandedScaleFactor: number;
  /** Maximum expanded scale allowed inside center opening so spread cards never collide (default: 0.88). */
  expandedMaxScale: number;
  /** Minimum pixel width guard even on ultra-narrow viewports (default: 180). */
  minWidthPx: number;
  /** Collision guard: maximum fraction of stage width the envelope may occupy (default: 0.92). */
  maxViewportWidthRatio: number;
  /** Collision guard: maximum fraction of stage height the envelope height may occupy (default: 0.78). */
  maxViewportHeightRatio: number;
  /** Vertical offset ratio from stage center when closed (fraction of stage height; default: 0.136). */
  verticalOffsetRatioClosed: number;
  /** Vertical offset ratio from stage center when expanded (fraction of stage height; default: 0.05). */
  verticalOffsetRatioExpanded: number;
  /** Additional subtle vertical shift ratio during hover peek (default: 0.021). */
  peekVerticalShiftRatio: number;
  /** Envelope corner border radius in px (default: 5). */
  borderRadiusPx: number;
  /** Envelope drop shadow when closed/open. */
  shadowCss: string;

  // Company Logo Seal Controls
  /** Wax/logo seal width as % of envelope width (configured: 15). */
  sealSizePct: number;
  /** Seal left position as % of envelope width (configured: 44; adjust to 42.5 for exact centering at 15% size). */
  sealLeftPct: number;
  /** Seal top position as % of envelope height (default: 39). */
  sealTopPct: number;
  /** Seal gold rim padding in cqw units (configured: "0.45cqw"). */
  sealRimPaddingCss: string;
  /** Seal gold outer metallic rim background gradient. */
  sealRimBackground: string;
  /** Seal drop shadow CSS. */
  sealShadowCss: string;
  /** Seal circular logo disc background color (default: "#fff2d4"). */
  sealInnerBg: string;
  /** Seal inner ring border width in px (default: 2). */
  sealInnerBorderWidthPx: number;
  /** Seal inner ring border color (default: "#855d2d"). */
  sealInnerBorderColor: string;
  /** Inner logo breathing padding inside circle in % (default: 6). */
  sealLogoPaddingPct: number;
}

export interface MemoryPhotoLayoutSettings {
  /** Number of peek cards lifted on hover / mobile first tap (default: 3). */
  hoverPreviewCount: number;
  /** Center peek card width fraction relative to envelope width (default: 0.405). */
  peekCenterWidthRatio: number;
  /** Side peek card width fraction relative to envelope width (default: 0.32). */
  peekSideWidthRatio: number;
  /** Horizontal fan offset ratio for side peek cards (default: 0.253). */
  peekSpreadXRatio: number;
  /** Vertical lift ratio for peek cards above envelope center (default: 0.409). */
  peekLiftYRatio: number;
  /** Side peek card rotation in degrees (default: 13). */
  peekTiltDeg: number;

  /** Spread photo scale multiplier (default: 1.0). Values 0.7..1.25 scale spread card sizes cleanly. */
  expandedPhotoScale: number;
  /** Perimeter grid cell horizontal fill ratio (default: 0.83). */
  cellWidthFill: number;
  /** Perimeter grid cell vertical fill ratio (default: 0.82). */
  cellHeightFill: number;
  /** Max spread card width relative to envelope width (default: 0.68). */
  maxWidthToEnvelopeRatio: number;
  /** Perimeter grid vertical center anchor (default: 0.55). */
  spreadCenterYRatio: number;
  /** Fallback proportions before image natural dimensions resolve. */
  aspectProportions: {
    portrait: number;
    landscape: number;
    wide: number;
    square: number;
  };
  /** Rotation angle (degrees) applied per spread card slot index (cycles 0..11). */
  photoRotationsDeg: readonly number[];

  /** Photo card print background/mat color (default: "#fff9e9"). */
  cardBackgroundColor: string;
  /** Photo border thickness CSS (default: "clamp(2px, .34vw, 6px)"). */
  borderWidthCss: string;
  /** Photo corner border radius CSS (default: "6%"). */
  borderRadiusCss: string;
  /** Photo card shadow CSS (default: "0 11px 24px -6px rgba(0, 0, 0, 0.4)"). */
  shadowCss: string;
  /** Photo hover zoom multiplier (default: 1.055). */
  hoverZoom: number;

  /** Fullscreen enlarged viewer image max width on desktop (default: "85vw"). */
  viewerMaxWidthCss: string;
  /** Fullscreen enlarged viewer image max height on desktop (default: "80dvh"). */
  viewerMaxHeightCss: string;
  /** Fullscreen enlarged viewer image max width on mobile <=650px (default: "95vw"). */
  viewerMobileMaxWidthCss: string;
  /** Fullscreen enlarged viewer image max height on mobile <=650px (default: "68dvh"). */
  viewerMobileMaxHeightCss: string;
  /** Fullscreen viewer photo frame border width in px (default: 4). */
  viewerBorderWidthPx: number;
  /** Fullscreen viewer photo frame border color (default: "ivory"). */
  viewerBorderColor: string;
  /** Fullscreen viewer photo frame border radius in px (default: 7). */
  viewerBorderRadiusPx: number;
  /** Photos shown per spread page before pagination arrows appear (default: 12). */
  photosPerPage: number;
}

export interface MemoryAnimationSettings {
  /** Duration of hover peek (0 -> 1) in milliseconds (default: 655). */
  hoverPreviewDurationMs: number;
  /** Duration of hover unpeek (1 -> 0) in milliseconds (default: 520). */
  hoverCloseDurationMs: number;
  /** Total envelope expansion duration (closed -> full spread) in milliseconds (default: 1605). */
  openDurationMs: number;
  /** Flap flip window duration relative to peek/open (default: 354ms, corresponding to phase span 0.54). */
  flapOpenDurationMs: number;
  /** Individual photo spread travel duration in milliseconds (default: 648). */
  photoSpreadDurationMs: number;
  /** Delay stagger between consecutive photos leaving envelope in milliseconds (default: 26). */
  photoStaggerDelayMs: number;
  /** Full envelope fold-back closing duration in milliseconds (default: 1274). */
  closeDurationMs: number;
  /** Photo viewer open zoom fade duration in milliseconds (default: 240). */
  viewerTransitionDurationMs: number;
  /** Vertical arc lift height ratio during photo flight (default: 0.207). */
  photoArcTravelRatio: number;
  /** Easing curve CSS string applied to hover zoom and UI transitions. */
  easingCss: string;
  /** When true, respects OS/browser `prefers-reduced-motion: reduce` (snaps cleanly without motion). */
  respectReducedMotion: boolean;
}

export interface MemoryTypographyAndSectionSettings {
  /** Display serif font stack for headings & envelope title. */
  headingFont: string;
  /** Sans-serif font stack for eyebrows, captions & instructions. */
  uiFont: string;
  /** Main section heading size on desktop (default: "min(6.5svh, 6.5vw)"). */
  headingSizeDesktopCss: string;
  /** Main section heading size on tablet 651px..1024px (default: "min(6.5svh, 6.5vw)"). */
  headingSizeTabletCss: string;
  /** Main section heading size on mobile <=650px (default: "min(8.2vw, 5svh)"). */
  headingSizeMobileCss: string;
  /** Tagline / subtitle font size CSS (default: "clamp(15px, 2.4svh, 26px)"). */
  subtitleSizeCss: string;
  /** Maximum envelope script name size in cqw (scaled inversely for long names; default: 8.4). */
  envelopeNameMaxCqw: number;
  /** Photo counter size inside envelope in cqw (default: 2.4). */
  photoCountSizeCqw: number;
  /** Eyebrow, bottom hint, and viewer caption size on desktop (default: "clamp(9px, 1.22svh, 14px)"). */
  instructionTextSizeCss: string;
  /** Eyebrow & bottom hint size on mobile <=650px (default: "9px"). */
  instructionMobileSizeCss: string;

  /** Embedded gallery scene height (default: "100svh"). */
  sectionHeightCss: string;
  /** Embedded gallery scene minimum height excluding sticky nav clearance (default: 490). */
  sectionMinHeightPx: number;
  /** Sticky navigation top clearance in px (default: 80). */
  stickyNavbarClearancePx: number;
  /** Title top offset on desktop (default: "4%"). */
  titleTopDesktopCss: string;
  /** Title top offset on mobile <=650px (default: "6%"). */
  titleTopMobileCss: string;
  /** Bottom instruction hint offset (default: "5%"). */
  hintBottomCss: string;
}

export interface MemoryGalleryOverrideColors {
  galleryBg?: string;
  galleryFullscreenBg?: string;
  viewerBg?: string;
  galleryBackgroundMode?: GalleryBackgroundMode;
  galleryGradient?: string;
  galleryGlowOpacity?: number;
  galleryTextColor?: string;
  galleryMutedColor?: string;
  galleryAccentColor?: string;
  subtitleColor?: string;
  envelopeBodyColor?: string;
  envelopeFrontColor?: string;
  envelopeBackColor?: string;
  envelopeLeftColor?: string;
  envelopeRightColor?: string;
  envelopeFlapColor?: string;
  envelopeLiningColor?: string;
  envelopeBorderColor?: string;
  navButtonBg?: string;
  navButtonBorder?: string;
  navButtonColor?: string;
}

export interface MemoryGalleryConfig {
  envelope: MemoryEnvelopeSizeSettings;
  photoLayout: MemoryPhotoLayoutSettings;
  animations: MemoryAnimationSettings;
  section: MemoryTypographyAndSectionSettings;
}

export interface MemoryGalleryOverrides {
  envelope?: Partial<MemoryEnvelopeSizeSettings>;
  photoLayout?: Partial<Omit<MemoryPhotoLayoutSettings, "aspectProportions">> & {
    aspectProportions?: Partial<MemoryPhotoLayoutSettings["aspectProportions"]>;
  };
  animations?: Partial<MemoryAnimationSettings>;
  section?: Partial<MemoryTypographyAndSectionSettings>;
  colors?: MemoryGalleryOverrideColors;
}

export interface GalleryThemeConfig {
  /** Canonical theme identifier */
  theme: "nature" | "heritage" | "wildlife" | "spirituality";

  // Section Background & Atmosphere
  /** Actual Gallery section background color (e.g. "#153B2F", "#FFFFFF") */
  galleryBg: string;
  /** Fullscreen expanded gallery background color */
  galleryFullscreenBg: string;
  /** Enlarged fullscreen photo viewer backdrop (defaults to galleryFullscreenBg) */
  viewerBg?: string;
  /** Background mode: "solid" for unclouded color, "gradient" for rich wash */
  galleryBackgroundMode: GalleryBackgroundMode;
  /** Optional section gradient (active in gradient mode) */
  galleryGradient: string;
  /** Radial glow wash opacity behind envelope (0 in solid mode, 0.25 default in gradient mode) */
  galleryGlowOpacity?: number;
  /** Atmosphere & mist wash opacity (0 = flat color only, 1 = full atmosphere) [Legacy overlay alias] */
  galleryOverlayOpacity: number;
  /** Decorative paper/grain texture opacity */
  galleryTextureOpacity: number;

  // Typography & Labels
  galleryTextColor: string;
  galleryMutedColor: string;
  galleryAccentColor: string;
  subtitleColor?: string;

  // Envelope Surfaces & Panels
  envelopeBodyColor: string;
  envelopeFrontColor: string;
  gallerySurfaceColor: string;
  envelopeBackColor: string;
  /** Left pocket wing color (defaults to envelopeLiningColor) */
  envelopeLeftColor?: string;
  /** Right pocket wing color (defaults to envelopeFlapColor) */
  envelopeRightColor?: string;
  envelopeFlapColor: string;
  envelopeLiningColor: string;

  // Envelope Borders & Shadows
  envelopeBorderColor: string;
  galleryBorderColor: string;
  envelopeBorderBrightColor: string;
  envelopeShadowColor: string;
  envelopeShadowIntensity: number;
  envelopeTextureOpacity: number;

  // Seal & Monogram
  waxSealColor: string;
  waxSealMid: string;
  waxSealHighlight: string;
  sealTextColor: string;
  monogramColor: string;

  // Decorative Accents
  envelopeAccentColor: string;
  envelopeAccentBrightColor: string;

  // Photo Frames & Navigation Controls
  photoFrameBorder: string;
  printBorderColor: string;
  navButtonBg: string;
  navButtonBorder: string;
  navButtonColor: string;

  /** Optional MemoryEnvelope geometry, layout, animation or color overrides for this theme alone */
  memoryOverrides?: MemoryGalleryOverrides;
}

// =============================================================================
// 5. CONFIG RESOLVER & COMPATIBILITY | DO NOT EDIT
// =============================================================================
export const galleryThemes: Record<string, GalleryThemeConfig> = {
  nature: natureGalleryTheme,
  heritage: heritageGalleryTheme,
  wildlife: wildlifeGalleryTheme,
  spirituality: spiritualityGalleryTheme,
};

export function getGalleryTheme(themeSlugOrLabel?: string): GalleryThemeConfig {
  if (!themeSlugOrLabel) return natureGalleryTheme;
  const key = themeSlugOrLabel.trim().toLowerCase();
  return galleryThemes[key] || natureGalleryTheme;
}

export interface ResolvedMemoryGalleryConfig extends MemoryGalleryConfig {
  colors: {
    galleryBg: string;
    galleryFullscreenBg: string;
    viewerBg: string;
    galleryBackgroundMode: GalleryBackgroundMode;
    galleryGradient: string;
    galleryGlowOpacity: number;
    galleryTextColor: string;
    galleryMutedColor: string;
    galleryAccentColor: string;
    subtitleColor: string;
    envelopeBodyColor: string;
    envelopeFrontColor: string;
    envelopeBackColor: string;
    envelopeLeftColor: string;
    envelopeRightColor: string;
    envelopeFlapColor: string;
    envelopeLiningColor: string;
    envelopeBorderColor: string;
    navButtonBg: string;
    navButtonBorder: string;
    navButtonColor: string;
  };
}

function mergeOverrides(base: MemoryGalleryConfig, over?: MemoryGalleryOverrides): MemoryGalleryConfig {
  if (!over) return base;
  return {
    envelope: { ...base.envelope, ...over.envelope },
    photoLayout: {
      ...base.photoLayout,
      ...over.photoLayout,
      aspectProportions: {
        ...base.photoLayout.aspectProportions,
        ...over.photoLayout?.aspectProportions,
      },
    },
    animations: { ...base.animations, ...over.animations },
    section: { ...base.section, ...over.section },
  };
}

/**
 * Resolves final active MemoryEnvelope settings in strict priority:
 * Common Defaults -> Theme Preset & Theme Overrides -> Destination Overrides & Runtime Settings
 */
export function resolveMemoryGalleryConfig(options: {
  themeConfig?: GalleryThemeConfig;
  themeLabel?: string;
  destinationId?: string;
  settings?: GalleryOverrides & { memory?: MemoryGalleryOverrides };
}): ResolvedMemoryGalleryConfig {
  const theme = options.themeConfig ?? getGalleryTheme(options.themeLabel);
  const destKey = options.destinationId?.trim().toLowerCase();
  const destOverride = destKey ? memoryGalleryDestinationOverrides[destKey] : undefined;

  const afterTheme = mergeOverrides(memoryGalleryDefaults, theme.memoryOverrides);
  const afterDest = mergeOverrides(afterTheme, destOverride);
  const finalConfig = mergeOverrides(afterDest, options.settings?.memory);

  const rawColors = options.settings?.colors;
  const destColors = destOverride?.colors;
  const themeColors = theme.memoryOverrides?.colors;

  const mode =
    destColors?.galleryBackgroundMode ??
    themeColors?.galleryBackgroundMode ??
    theme.galleryBackgroundMode;
  const bgColor =
    destColors?.galleryBg ??
    themeColors?.galleryBg ??
    rawColors?.forest ??
    theme.galleryBg;
  const bgGradient =
    destColors?.galleryGradient ??
    themeColors?.galleryGradient ??
    theme.galleryGradient;
  const darkBg =
    destColors?.galleryFullscreenBg ??
    themeColors?.galleryFullscreenBg ??
    rawColors?.forestDeep ??
    theme.galleryFullscreenBg;
  const accent =
    destColors?.galleryAccentColor ??
    themeColors?.galleryAccentColor ??
    rawColors?.copper ??
    theme.galleryAccentColor;
  const flapColor =
    destColors?.envelopeFlapColor ??
    themeColors?.envelopeFlapColor ??
    theme.envelopeFlapColor;
  const liningColor =
    destColors?.envelopeLiningColor ??
    themeColors?.envelopeLiningColor ??
    rawColors?.lining ??
    theme.envelopeLiningColor;

  return {
    ...finalConfig,
    colors: {
      galleryBg: mode === "solid" ? bgColor : bgGradient,
      galleryFullscreenBg: darkBg,
      viewerBg: destColors?.viewerBg ?? themeColors?.viewerBg ?? darkBg,
      galleryBackgroundMode: mode,
      galleryGradient: bgGradient,
      galleryGlowOpacity:
        destColors?.galleryGlowOpacity ??
        themeColors?.galleryGlowOpacity ??
        (mode === "solid" ? 0 : theme.galleryGlowOpacity ?? 0.25),
      galleryTextColor:
        destColors?.galleryTextColor ??
        themeColors?.galleryTextColor ??
        rawColors?.ivory ??
        theme.galleryTextColor,
      galleryMutedColor:
        destColors?.galleryMutedColor ??
        themeColors?.galleryMutedColor ??
        rawColors?.ivoryMuted ??
        theme.galleryMutedColor,
      galleryAccentColor: accent,
      subtitleColor:
        destColors?.subtitleColor ??
        themeColors?.subtitleColor ??
        theme.subtitleColor ??
        accent,
      envelopeBodyColor:
        destColors?.envelopeBodyColor ??
        themeColors?.envelopeBodyColor ??
        theme.envelopeBodyColor,
      envelopeFrontColor:
        destColors?.envelopeFrontColor ??
        themeColors?.envelopeFrontColor ??
        rawColors?.paper ??
        theme.envelopeFrontColor,
      envelopeBackColor:
        destColors?.envelopeBackColor ??
        themeColors?.envelopeBackColor ??
        rawColors?.paperLight ??
        theme.envelopeBackColor,
      envelopeLeftColor:
        destColors?.envelopeLeftColor ??
        themeColors?.envelopeLeftColor ??
        theme.envelopeLeftColor ??
        liningColor,
      envelopeRightColor:
        destColors?.envelopeRightColor ??
        themeColors?.envelopeRightColor ??
        theme.envelopeRightColor ??
        flapColor,
      envelopeFlapColor: flapColor,
      envelopeLiningColor: liningColor,
      envelopeBorderColor:
        destColors?.envelopeBorderColor ??
        themeColors?.envelopeBorderColor ??
        theme.envelopeBorderColor,
      navButtonBg:
        destColors?.navButtonBg ?? themeColors?.navButtonBg ?? theme.navButtonBg,
      navButtonBorder:
        destColors?.navButtonBorder ??
        themeColors?.navButtonBorder ??
        theme.navButtonBorder,
      navButtonColor:
        destColors?.navButtonColor ??
        themeColors?.navButtonColor ??
        theme.navButtonColor,
    },
  };
}

// =============================================================================
// 6. LEGACY COMPATIBILITY EXPORTS (Inactive for MemoryEnvelope)
// =============================================================================
/**
 * @deprecated Legacy adapter retained solely for archived CinematicEnvelopeGallery callers.
 */
export function galleryThemeToGalleryOverrides(theme: GalleryThemeConfig): GalleryOverrides {
  return {
    colors: {
      forest: theme.galleryBg,
      forestDeep: theme.galleryFullscreenBg,
      copper: theme.galleryAccentColor,
      copperBright: theme.envelopeAccentBrightColor,
      ivory: theme.galleryTextColor,
      ivoryMuted: theme.galleryMutedColor,
      wax: theme.waxSealColor,
      waxMid: theme.waxSealMid,
      waxHighlight: theme.waxSealHighlight,
      paper: theme.envelopeFrontColor,
      paperLight: theme.envelopeBackColor,
      lining: theme.envelopeLiningColor,
    },
    section: {
      atmosphereOpacity: String(theme.galleryOverlayOpacity),
    },
  };
}
