// Every font the visualiser can use, all self-hosted (vendor/fonts.css, vendor/fonts-more.css).
// One weight per font; `w` is the weight that's loaded.
export const FONTS = [
  {name: "Anton", w: 400, cat: "Tall"},
  {name: "Bebas Neue", w: 400, cat: "Tall"},
  {name: "Archivo Black", w: 400, cat: "Loud"},
  {name: "Poppins", w: 700, cat: "Clean"},
  {name: "Space Grotesk", w: 700, cat: "Clean"},
  {name: "Syne", w: 800, cat: "Clean"},
  {name: "Montserrat", w: 800, cat: "Clean"},
  {name: "Inter Tight", w: 800, cat: "Clean"},
  {name: "Kanit", w: 700, cat: "Clean"},
  {name: "Exo 2", w: 800, cat: "Clean"},
  {name: "Unbounded", w: 800, cat: "Clean"},
  {name: "Fredoka", w: 700, cat: "Clean"},
  {name: "Oswald", w: 700, cat: "Tall"},
  {name: "Teko", w: 600, cat: "Tall"},
  {name: "Barlow Condensed", w: 800, cat: "Tall"},
  {name: "League Gothic", w: 400, cat: "Tall"},
  {name: "Big Shoulders Display", w: 900, cat: "Tall"},
  {name: "Staatliches", w: 400, cat: "Tall"},
  {name: "Bungee", w: 400, cat: "Loud"},
  {name: "Rubik Mono One", w: 400, cat: "Loud"},
  {name: "Russo One", w: 400, cat: "Loud"},
  {name: "Bowlby One", w: 400, cat: "Loud"},
  {name: "Lilita One", w: 400, cat: "Loud"},
  {name: "Alfa Slab One", w: 400, cat: "Loud"},
  {name: "Climate Crisis", w: 400, cat: "Loud"},
  {name: "Black Ops One", w: 400, cat: "Loud"},
  {name: "Bangers", w: 400, cat: "Loud"},
  {name: "Orbitron", w: 800, cat: "Tech"},
  {name: "Audiowide", w: 400, cat: "Tech"},
  {name: "Michroma", w: 400, cat: "Tech"},
  {name: "Syncopate", w: 700, cat: "Tech"},
  {name: "Space Mono", w: 700, cat: "Tech"},
  {name: "Major Mono Display", w: 400, cat: "Tech"},
  {name: "VT323", w: 400, cat: "Tech"},
  {name: "Press Start 2P", w: 400, cat: "Tech"},
  {name: "Silkscreen", w: 400, cat: "Tech"},
  {name: "Righteous", w: 400, cat: "Retro"},
  {name: "Monoton", w: 400, cat: "Retro"},
  {name: "Shrikhand", w: 400, cat: "Retro"},
  {name: "Abril Fatface", w: 400, cat: "Retro"},
  {name: "Playfair Display", w: 800, cat: "Retro"},
  {name: "DM Serif Display", w: 400, cat: "Retro"},
  {name: "Lobster", w: 400, cat: "Retro"},
  {name: "Permanent Marker", w: 400, cat: "Hand"},
  {name: "Rock Salt", w: 400, cat: "Hand"},
  {name: "Caveat", w: 700, cat: "Hand"},
  {name: "Dancing Script", w: 700, cat: "Hand"},
  {name: "Pacifico", w: 400, cat: "Hand"},
  {name: "Rubik Glitch", w: 400, cat: "Effect"},
  {name: "Rubik Wet Paint", w: 400, cat: "Effect"}
];
export const FONT_GROUPS = [["Clean", "Clean"], ["Tall", "Tall and condensed"], ["Loud", "Big and heavy"], ["Tech", "Tech and pixel"], ["Retro", "Retro and serif"], ["Hand", "Handwritten"], ["Effect", "Textured"]];
const W = Object.fromEntries(FONTS.map(f => [f.name, f.w]));
export const fw = name => W[name] || 700;
// <option>s grouped by style, for a <select>. `extra` goes first (e.g. "Same as title").
export function fontOptions(extra = ''){
  return extra + FONT_GROUPS.map(([c, label]) => `<optgroup label="${label}">` + FONTS.filter(f => f.cat === c).sort((a, b) => a.name.localeCompare(b.name)).map(f => `<option style="font-family:'${f.name}'">${f.name}</option>`).join('') + '</optgroup>').join('');
}
