/**
 * The colours of a public page, made from one colour: the accent pulled from the artwork, or the
 * glow colour its owner picked. Pure module, no imports, so the server, the editor preview and the
 * contrast sweep in scripts/test-fan-palette.ts all run the same code.
 *
 * Worked out in OKLCH because lightness there matches what the eye sees: fixing L fixes how dark the
 * page is whatever the hue, so a yellow cover and a navy one both end up behind readable white text.
 */
export type FanPalette = {
  /** Page ground, then three pools of light over it. */
  sky: [string, string, string, string];
  /** The main button, and the text on it. */
  cta: string;
  ctaInk: string;
};

const FALLBACK = "#8B5CF6";

function toOklch(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  const n = parseInt(m ? m[1] : FALLBACK.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const q = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * q + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * q - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * q - 0.0040720468 * s, Math.hypot(a, bb), Math.atan2(bb, a)];
}

function toHex(L: number, C: number, h: number): string {
  // Out-of-gamut colours lose chroma, never lightness: lightness is what the contrast rests on.
  for (let c = C; ; c -= 0.005) {
    const cc = Math.max(0, c), a = cc * Math.cos(h), b = cc * Math.sin(h);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const q = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [
      4.0767416621 * l - 3.3077115913 * q + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * q - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * q + 1.707614701 * s,
    ];
    if (cc === 0 || rgb.every((v) => v >= -0.001 && v <= 1.001)) {
      return "#" + rgb.map((v) => {
        const x = Math.min(1, Math.max(0, v));
        const e = x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055;
        return Math.round(e * 255).toString(16).padStart(2, "0");
      }).join("");
    }
  }
}

/**
 * Four bright, flat tones that sit together, all light enough for near-black text. The looks that
 * paint solid colour (Disco, Arcade, Jelly) use these; `loud` is the strongest version of the
 * cover's own colour, for a whole page of it.
 */
export function fanTones(accent: string | null | undefined): { tones: [string, string, string, string]; loud: string } {
  const [L, C, h] = toOklch(accent || FALLBACK);
  const k = Math.min(1, C / 0.06);
  // Yellow only looks yellow when it is light; at the others' depth it goes olive.
  const t = (l: number, c: number, turn: number) => {
    const deg = (((h / TURN + turn) % 360) + 360) % 360;
    return toHex(deg > 78 && deg < 128 ? Math.max(l, 0.87) : l, c * k, h + turn * TURN);
  };
  return {
    tones: [t(0.74, 0.18, 0), t(0.79, 0.16, 32), t(0.77, 0.15, -36), t(0.8, 0.16, 66)],
    loud: toHex(Math.min(0.88, Math.max(0.55, L)), Math.max(C, 0.19) * k, h),
  };
}

const TURN = Math.PI / 180;

/**
 * Dark yellow is brown and dark lime is olive, whatever the maths says about hue. So on dark pages the
 * yellow range is pulled to ember, and lime to green. The button is light, where yellow is still
 * yellow, so it keeps the cover's real hue.
 */
function rich(h: number): number {
  const deg = ((h / TURN) % 360 + 360) % 360;
  if (deg > 42 && deg <= 114) return 42 * TURN;
  if (deg > 114 && deg < 140) return 140 * TURN;
  return h;
}

export function fanPalette(accent: string | null | undefined, mode: "dark" | "light", button?: string | null): FanPalette {
  const [, C, h] = toOklch(accent || FALLBACK);
  // A black-and-white cover gets a black-and-white page: a grey has no real hue to amplify.
  const k = Math.min(1, C / 0.06);
  const [, bC, bh] = button ? toOklch(button) : [0, C, h];
  const bk = Math.min(1, bC / 0.06);
  if (mode === "light") {
    return {
      sky: [toHex(0.955, 0.02 * k, h), toHex(0.86, 0.1 * k, h), toHex(0.89, 0.08 * k, h + 30 * TURN), toHex(0.9, 0.07 * k, h - 28 * TURN)],
      cta: toHex(0.36, 0.13 * bk, bh),
      ctaInk: "#ffffff",
    };
  }
  const d = rich(h);
  return {
    sky: [toHex(0.2, 0.06 * k, d), toHex(0.385, 0.165 * k, d), toHex(0.36, 0.14 * k, rich(d + 30 * TURN)), toHex(0.33, 0.13 * k, rich(d - 28 * TURN))],
    cta: toHex(0.89, 0.11 * bk, bh),
    ctaInk: toHex(0.2, 0.05 * bk, bh),
  };
}

/** Biggest headline that keeps the longest word on one line of a phone, stepping down as titles grow. */
export function titleSize(title: string): number {
  const len = title.length;
  const byLength = len <= 12 ? 3.25 : len <= 22 ? 2.7 : len <= 36 ? 2.15 : 1.75;
  const longest = Math.max(1, ...title.split(/\s+/).map((w) => w.length));
  return Math.max(1.4, Math.min(byLength, Math.round((21.2 / (0.72 * longest)) * 100) / 100));
}
