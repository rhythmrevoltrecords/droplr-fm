import { Fredoka, Martian_Mono, Newsreader, Special_Gothic } from "next/font/google";
import type { BioFontId } from "@/lib/bio-themes";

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

/** Class to put on the page shell. Element-level font-family beats the inherited body font. */
export function bioFontClass(id: BioFontId): string {
  return CLASSES[id] ?? CLASSES.clean;
}
