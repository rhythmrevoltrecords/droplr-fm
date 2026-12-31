import {
  Anton, Bagel_Fat_One, Big_Shoulders, Bodoni_Moda, Bowlby_One, Fredoka, Martian_Mono, Michroma, Newsreader,
  Permanent_Marker, Pirata_One, Pixelify_Sans, Shrikhand, Special_Gothic, Tilt_Neon,
} from "next/font/google";
import type { BioFontId, BioThemeId } from "@/lib/bio-themes";

/**
 * The four public page fonts. Separate from lib/bio-themes so that pure module stays free of the
 * font loader: this one is imported by the renderer and the admin form.
 *
 * All four are variable files self-hosted by next/font at build time, so no fan's browser ever talks
 * to Google. Each covers the headline and the small text with one download: Special Gothic and
 * Martian Mono carry a width axis, which is where the wide headlines come from (.fan-title).
 * next/font has no metrics for Special Gothic, so it names its own fallbacks instead of a resized one.
 * Only the default is preloaded. The others load when a page actually uses them.
 */
const clean = Special_Gothic({ subsets: ["latin", "latin-ext"], axes: ["wdth"], display: "swap", adjustFontFallback: false, fallback: ["system-ui", "Arial", "sans-serif"] });
const serif = Newsreader({ subsets: ["latin", "latin-ext"], display: "swap", preload: false });
const rounded = Fredoka({ subsets: ["latin", "latin-ext"], display: "swap", preload: false });
const typewriter = Martian_Mono({ subsets: ["latin", "latin-ext"], axes: ["wdth"], display: "swap", preload: false });

const CLASSES: Record<BioFontId, string> = {
  clean: clean.className,
  serif: `${serif.className} fan-serif`,
  rounded: `${rounded.className} fan-round`,
  typewriter: `${typewriter.className} fan-mono`,
};

/**
 * Headline faces that belong to one look. They only publish --face; app/fan-themes.css puts it on
 * the headlines and leaves the small text in Special Gothic. Never preloaded: a page that uses one
 * downloads one, and every other page downloads none.
 */
const bowlby = Bowlby_One({ subsets: ["latin"], weight: "400", display: "swap", preload: false, variable: "--face" });
const anton = Anton({ subsets: ["latin"], weight: "400", display: "swap", preload: false, variable: "--face" });
const marker = Permanent_Marker({ subsets: ["latin"], weight: "400", display: "swap", preload: false, variable: "--face" });
const shoulders = Big_Shoulders({ subsets: ["latin"], display: "swap", adjustFontFallback: false, preload: false, variable: "--face" });
const neon = Tilt_Neon({ subsets: ["latin"], display: "swap", preload: false, variable: "--face" });
const bodoni = Bodoni_Moda({ subsets: ["latin"], display: "swap", preload: false, variable: "--face" });
const pirata = Pirata_One({ subsets: ["latin"], weight: "400", display: "swap", preload: false, variable: "--face" });
const pixel = Pixelify_Sans({ subsets: ["latin"], display: "swap", preload: false, variable: "--face" });
const michroma = Michroma({ subsets: ["latin"], weight: "400", display: "swap", preload: false, variable: "--face" });
const bagel = Bagel_Fat_One({ subsets: ["latin"], weight: "400", display: "swap", preload: false, variable: "--face" });
const shrikhand = Shrikhand({ subsets: ["latin"], weight: "400", display: "swap", preload: false, variable: "--face" });

const FACES: Partial<Record<BioThemeId, string>> = {
  vinyl: bowlby.variable, flyer: anton.variable, street: marker.variable, ticket: shoulders.variable,
  neon: neon.variable, gallery: bodoni.variable, gothic: pirata.variable, arcade: pixel.variable,
  chrome: michroma.variable, jelly: bagel.variable, disco: shrikhand.variable,
};

/** The look's own headline face, unless the owner picked a different font for the page. */
export function themeFaceClass(theme: BioThemeId, font: BioFontId): string {
  const face = font === "clean" ? FACES[theme] : undefined;
  return face ? `${face} fan-own` : "";
}

/** Class to put on the page shell. Element-level font-family beats the inherited body font. */
export function bioFontClass(id: BioFontId): string {
  return CLASSES[id] ?? CLASSES.clean;
}
