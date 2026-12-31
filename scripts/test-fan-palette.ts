/**
 * Public page colours (lib/fan-palette). Pure: no database, no server.
 *
 * What this defends: a page is coloured by whatever artwork someone uploads, so readability can't be
 * checked by eye. Every accent in a 216-colour sweep has to leave the text and the button readable.
 */
import { fanPalette, fanTones, titleSize } from "../src/lib/fan-palette";
import { contrastRatio, posterFill, readableTextOn } from "../src/lib/bio-themes";

let passed = 0;
const failures: string[] = [];
function check(name: string, ok: boolean, detail: unknown = "") {
  if (ok) passed++; else failures.push(name);
  console.log(`${ok ? "  ✓" : "  ✗"} ${name}${!ok && detail !== "" ? ` (${detail})` : ""}`);
}
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const over = (top: number[], a: number, under: number[]) => top.map((v, i) => v * a + under[i] * (1 - a));
const WHITE = [255, 255, 255], INK = [10, 10, 10];

const sweep: string[] = [];
for (let r = 0; r < 256; r += 51) for (let g = 0; g < 256; g += 51) for (let b = 0; b < 256; b += 51)
  sweep.push("#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join(""));

const worst = { dark: 99, chip: 99, light: 99, ctaDark: 99, ctaLight: 99 };
for (const c of sweep) {
  const d = fanPalette(c, "dark"), l = fanPalette(c, "light");
  for (const s of d.sky) {
    // The lightest a glass panel gets: its 6% fill plus the full 11% sheen, on the brightest pool.
    const glass = over(WHITE, 0.11, over(WHITE, 0.06, rgb(s)));
    worst.dark = Math.min(worst.dark, contrastRatio(over(WHITE, 0.85, glass), glass));
    const chip = over(WHITE, 0.12, glass);
    worst.chip = Math.min(worst.chip, contrastRatio(WHITE, chip));
  }
  for (const s of l.sky) worst.light = Math.min(worst.light, contrastRatio(over(INK, 0.72, rgb(s)), rgb(s)));
  worst.ctaDark = Math.min(worst.ctaDark, contrastRatio(rgb(d.cta), rgb(d.ctaInk)));
  worst.ctaLight = Math.min(worst.ctaLight, contrastRatio(rgb(l.cta), WHITE));
}
for (const [k, v] of Object.entries(worst)) check(`${k}: every accent clears 4.5:1 (worst ${v.toFixed(2)})`, v >= 4.5);

let tone = 99, loud = 99;
for (const c of sweep) {
  const { tones, loud: l } = fanTones(c);
  // Small print on a tone is near-black at 88%, on the darkest part of an Arcade button's face.
  for (const t of tones) tone = Math.min(tone, contrastRatio(over(INK, 0.88, rgb(t)), rgb(t)));
  const ground = posterFill(l), ink = readableTextOn(ground) === "#ffffff" ? WHITE : INK;
  loud = Math.min(loud, contrastRatio(ink, rgb(ground)));
}
check(`tones: near-black text clears 4.5:1 on every one (worst ${tone.toFixed(2)})`, tone >= 4.5);
check(`loud: the page colour always has a text colour that clears 4.5:1 (worst ${loud.toFixed(2)})`, loud >= 4.5);

const spread = (h: string) => { const c = rgb(h); return Math.max(...c) - Math.min(...c); };
check("a grey cover gets a grey page, not an invented colour", fanPalette("#777777", "dark").sky.every((c) => spread(c) <= 2));
check("a chosen button colour drives the button and leaves the sky alone",
  fanPalette("#0000ff", "dark", "#ff6600").cta !== fanPalette("#0000ff", "dark").cta && fanPalette("#0000ff", "dark", "#ff6600").sky.join() === fanPalette("#0000ff", "dark").sky.join());
check("a missing or malformed accent falls back to droplr purple",
  fanPalette(null, "dark").cta === fanPalette("#8B5CF6", "dark").cta && fanPalette("red", "dark").cta === fanPalette("#8B5CF6", "dark").cta);
check("a yellow cover never makes an olive page", sweep.every((c) => fanPalette(c, "dark").sky.every((s) => { const [r, g, b] = rgb(s); return !(r > 40 && Math.abs(r - g) < 8 && r - b > 30); })));
check("every colour is a full six-digit hex", sweep.every((c) => (["dark", "light"] as const).every((m) => { const p = fanPalette(c, m); return [...p.sky, p.cta, p.ctaInk].every((x) => /^#[0-9a-f]{6}$/.test(x)); })));

check("short titles are bigger than long ones", titleSize("Brixton") > titleSize("Lowlands After Dark (Extended Club Mix)"));
check("one very long word shrinks to fit", titleSize("Supercalifragilistic") < titleSize("Super cali fragi"));
check("nothing drops below a readable headline", titleSize("x".repeat(200)) >= 1.4 && titleSize("") > 0);

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
