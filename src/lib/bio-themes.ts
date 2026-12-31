/**
 * Bio page looks. Pure module (no prisma, no next/font): the client form and the
 * server renderer both import it.
 *
 * Four plain looks and twelve with a world of their own. Still not a style editor: each look is a
 * finished page an artist picks whole, with its own way of showing the cover, its own headline face
 * and its own buttons, and any cover has to come out readable in it (scripts/test-fan-palette.ts).
 * A new one needs an entry here, a face in components/public/bio-fonts if it has one, and a block in
 * app/fan-themes.css. Stored as the id, so never rename or remove an id.
 */

export type BioThemeId =
  | "midnight" | "paper" | "mono" | "poster"
  | "bigcover" | "vinyl" | "flyer" | "street" | "ticket" | "neon"
  | "gallery" | "gothic" | "arcade" | "chrome" | "jelly" | "disco";
export type BioFontId = "clean" | "serif" | "rounded" | "typewriter";

export type BioThemeMeta = {
  id: BioThemeId;
  /** Shown on the picker tile. Plain words, no design jargon. */
  name: string;
  blurb: string;
  /** Dark text on a light page. */
  light?: boolean;
  /** False when the look has no glow to switch off or recolour. */
  glow?: boolean;
  /** The colour the page's text sits on, or null when it comes from the cover and can't be known here. */
  base: string | null;
};

export const BIO_THEMES: readonly BioThemeMeta[] = [
  { id: "midnight", name: "Midnight", blurb: "Dark glass, coloured by your cover.", base: "#0b0b10" },
  { id: "bigcover", name: "Big cover", blurb: "Your picture fills the screen. Best with a photo.", base: "#0b0b10" },
  { id: "vinyl", name: "Vinyl", blurb: "Your cover as a sleeve, with the record sliding out.", base: "#0b0b10" },
  { id: "flyer", name: "Flyer", blurb: "Huge title on a loud colour, like a rave flyer.", glow: false, base: null },
  { id: "street", name: "Street", blurb: "Your cover pasted across a wall, over and over.", glow: false, base: null },
  { id: "neon", name: "Neon", blurb: "Your title as a lit sign over a dark club.", base: "#0b0b10" },
  { id: "disco", name: "Disco", blurb: "Bold stripes and warm, curvy lettering.", base: "#0b0b10" },
  { id: "ticket", name: "Ticket", blurb: "The page is a ticket stub, barcode and all.", light: true, glow: false, base: "#f4f4f5" },
  { id: "chrome", name: "Chrome", blurb: "Polished metal, very early 2000s.", light: true, base: "#dfe3e8" },
  { id: "jelly", name: "Jelly", blurb: "Soft, squishy and bright.", light: true, base: "#f1e8f5" },
  { id: "arcade", name: "Arcade", blurb: "Chunky pixels and buttons that press in.", base: "#0b0b10" },
  { id: "gothic", name: "Gothic", blurb: "Black and white cover, old blackletter title.", glow: false, base: "#000000" },
  { id: "gallery", name: "Gallery", blurb: "Your cover framed on a white wall.", light: true, glow: false, base: "#f0f2f3" },
  { id: "paper", name: "Paper", blurb: "Light and clean, white buttons.", light: true, base: "#fafafa" },
  { id: "mono", name: "Mono", blurb: "Flat black, square edges, no glow.", glow: false, base: "#000000" },
  { id: "poster", name: "Poster", blurb: "Big title, solid buttons in your own colour.", base: "#0b0b10" },
] as const;

export type BioFontMeta = { id: BioFontId; name: string; blurb: string };

export const BIO_FONTS: readonly BioFontMeta[] = [
  { id: "clean", name: "Clean", blurb: "The look's own headline, plain small text." },
  { id: "serif", name: "Classic", blurb: "Serif, a bit editorial." },
  { id: "rounded", name: "Friendly", blurb: "Soft and rounded." },
  { id: "typewriter", name: "Typewriter", blurb: "Monospaced, technical." },
] as const;

export const DEFAULT_BIO_THEME: BioThemeId = "midnight";
export const DEFAULT_BIO_FONT: BioFontId = "clean";

const THEME_IDS = BIO_THEMES.map((t) => t.id);
const FONT_IDS = BIO_FONTS.map((f) => f.id);

export const BIO_THEME_IDS = THEME_IDS as readonly BioThemeId[];
export const BIO_FONT_IDS = FONT_IDS as readonly BioFontId[];

/** Anything unrecognised (old row, hand-edited value, dropped column) falls back to the default. */
export function bioThemeOf(value: string | null | undefined): BioThemeId {
  return THEME_IDS.includes(value as BioThemeId) ? (value as BioThemeId) : DEFAULT_BIO_THEME;
}

export function bioFontOf(value: string | null | undefined): BioFontId {
  return FONT_IDS.includes(value as BioFontId) ? (value as BioFontId) : DEFAULT_BIO_FONT;
}

export function bioThemeMeta(id: BioThemeId): BioThemeMeta {
  return BIO_THEMES.find((t) => t.id === id) ?? BIO_THEMES[0];
}

export function bioThemeIsLight(id: BioThemeId): boolean {
  return !!bioThemeMeta(id).light;
}

/** Looks that are flat by design have no glow, so the glow controls don't apply to them. */
export function bioThemeHasGlow(id: BioThemeId): boolean {
  return bioThemeMeta(id).glow !== false;
}

const PLAIN: readonly BioThemeId[] = ["midnight", "paper", "mono", "poster"];

/** fan-x marks the looks styled in app/fan-themes.css, which share one set of panel and ink rules. */
export function bioSkinClass(id: BioThemeId): string {
  return PLAIN.includes(id) ? `bio-skin-${id}` : `bio-skin-${id} fan-x`;
}

/**
 * Black or white text for a solid block of `hex`, by WCAG relative luminance.
 *
 * Poster paints buttons in the artist's own accent colour, and that colour is
 * extracted from their artwork — a pale yellow cover would otherwise put white
 * text on a near-white button. Nothing stops that but this.
 */
export function readableTextOn(hex: string | null | undefined): "#ffffff" | "#0a0a0a" {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex ?? "").trim());
  if (!m) return "#ffffff";
  const n = parseInt(m[1], 16);
  const chan = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const lum = 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
  // Contrast against white vs against near-black; pick the better one.
  return (1.05 / (lum + 0.05)) >= ((lum + 0.05) / 0.0906) ? "#ffffff" : "#0a0a0a";
}

/**
 * A shade of `hex` that small text can actually sit on, keeping the hue.
 *
 * readableTextOn alone is not enough. A mid-tone accent like #339999 tops out around 3.4:1
 * against black OR white — no choice of text colour clears 4.5:1, because the problem is the
 * button, not the letters. So Poster darkens (or lightens) the fill in a straight line toward
 * black or white until the text clears, which moves the colour a little and keeps it recognisably
 * theirs. Returns the original when it already passes, so most accents are untouched.
 */
export function posterFill(hex: string | null | undefined): string {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex ?? "").trim());
  if (!m) return "#7c3aed";
  const n = parseInt(m[1], 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const toward = readableTextOn(m[1]) === "#ffffff" ? 0 : 255;
  const ink = readableTextOn(m[1]) === "#ffffff" ? 255 : 10;
  const hexOf = (c: number[]) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  for (let t = 0; t <= 1.0001; t += 0.02) {
    // Round first, then measure: measuring the un-rounded shade returned a colour that
    // fell back below 4.5:1 once it was written as six hex digits (4.49:1 on #009933).
    const shade = rgb.map((v) => Math.round(v + (toward - v) * t));
    if (contrastRatio(shade, [ink, ink, ink]) >= 4.5) return hexOf(shade);
  }
  return toward === 0 ? "#000000" : "#ffffff";
}

function channelLum(v: number) {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** WCAG 2.1 contrast ratio between two sRGB triples. */
export function contrastRatio(a: number[], b: number[]): number {
  const l = (c: number[]) => 0.2126 * channelLum(c[0]) + 0.7152 * channelLum(c[1]) + 0.0722 * channelLum(c[2]);
  const [hi, lo] = [l(a), l(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
