// Lyric animations: how each line, word or letter comes in, moves while it's up, and goes out.
// Written for this app's canvas renderer. Every effect is a pure function of time, so the
// preview and a frame-by-frame export always match, and seeking backwards just works.
// (DOM text-animation libraries such as Textify.js or AnimText animate HTML elements, which
// can't be rendered into an exported video frame, so none are used here.)

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = {
  out: p => 1 - Math.pow(1 - p, 3),
  inOut: p => p < .5 ? 4*p*p*p : 1 - Math.pow(-2*p + 2, 3)/2,
  back: p => { const c = 1.9; return 1 + (c + 1)*Math.pow(p - 1, 3) + c*Math.pow(p - 1, 2); },
  elastic: p => p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -10*p)*Math.sin((p*10 - .75)*(2*Math.PI/3)) + 1,
  bounce: p => { const n = 7.5625, d = 2.75; if(p < 1/d) return n*p*p; if(p < 2/d) return n*(p -= 1.5/d)*p + .75; if(p < 2.5/d) return n*(p -= 2.25/d)*p + .9375; return n*(p -= 2.625/d)*p + .984375; },
};
// Repeatable "random" numbers, so scattered letters land the same way every frame and every export.
export const hash = (a, b = 0) => { const s = Math.sin(a*127.1 + b*311.7)*43758.5453; return s - Math.floor(s); };

// Each animation: unit (line, word or char), stagger between units (s), in/out durations (s),
// enter(p, k, c) returning a transform while p goes 0 → 1, optional exit (defaults to enter played
// backwards), optional hold(time-on-screen, k, c) for movement while the line is up, and an
// optional special renderer (typewriter cursor, glitch, neon, scramble, wipe).
// A transform: {dx, dy, s, sx, sy, r, a, blur, sk}. c carries fs (font size), W, H, pulse, n.
const T = o => Object.assign({dx: 0, dy: 0, s: 1, sx: 1, sy: 1, r: 0, a: 1, blur: 0, sk: 0}, o);

export const LYRIC_ANIMS = {
  fade:      {name: 'Fade', unit: 'line', stagger: 0, inDur: .3, outDur: .3, enter: p => T({a: ease.out(p)})},
  rise:      {name: 'Rise up', unit: 'line', stagger: 0, inDur: .45, outDur: .35,
              enter: (p, k, c) => T({a: ease.out(p), dy: (1 - ease.out(p))*c.fs*.7}),
              exit: (p, k, c) => T({a: p, dy: -(1 - p)*c.fs*.5})},
  slide:     {name: 'Slide across', unit: 'line', stagger: 0, inDur: .45, outDur: .35,
              enter: (p, k, c) => T({a: ease.out(p), dx: -(1 - ease.out(p))*c.W*.12}),
              exit: (p, k, c) => T({a: p, dx: (1 - p)*c.W*.12})},
  zoom:      {name: 'Zoom in', unit: 'line', stagger: 0, inDur: .5, outDur: .35,
              enter: p => T({a: ease.out(p), s: 1 + (1 - ease.out(p))*1.4, blur: (1 - p)*6}),
              exit: p => T({a: p, s: 1 - (1 - p)*.25})},
  blur:      {name: 'Focus pull', unit: 'word', stagger: .08, inDur: .55, outDur: .4,
              enter: p => T({a: ease.out(p), blur: (1 - ease.out(p))*14, s: 1.06 - .06*ease.out(p)})},
  pop:       {name: 'Pop', unit: 'word', stagger: .07, inDur: .4, outDur: .25, sung: true,
              enter: p => T({a: clamp(p*3), s: Math.max(0, ease.back(p))}),
              exit: p => T({a: p, s: .6 + .4*p})},
  drop:      {name: 'Drop and bounce', unit: 'word', stagger: .07, inDur: .6, outDur: .3, sung: true,
              enter: (p, k, c) => T({a: clamp(p*4), dy: -(1 - ease.bounce(p))*c.fs*1.4}),
              exit: (p, k, c) => T({a: p, dy: (1 - p)*c.fs*.8})},
  stamp:     {name: 'Stamp', unit: 'word', stagger: .09, inDur: .28, outDur: .25, sung: true,
              enter: (p, k, c) => { const e = ease.out(p); const shake = p > .7 ? Math.sin(p*60)*(1 - p)*c.fs*.08 : 0; return T({a: clamp(p*5), s: 1 + (1 - e)*.9, dx: shake, dy: shake*.6}); },
              exit: p => T({a: p, s: 1 + (1 - p)*.15})},
  elastic:   {name: 'Elastic', unit: 'word', stagger: .07, inDur: .7, outDur: .3, sung: true,
              enter: p => { const e = ease.elastic(p); return T({a: clamp(p*4), sy: e, sx: 2 - Math.max(.4, e)}); },
              exit: p => T({a: p, sy: p})},
  float:     {name: 'Float', unit: 'word', stagger: .1, inDur: .6, outDur: .5,
              enter: (p, k, c) => T({a: ease.out(p), dy: (1 - ease.out(p))*c.fs*.5}),
              hold: (h, k, c) => T({dy: Math.sin(h*1.6 + k*.9)*c.fs*.06, r: Math.sin(h*1.1 + k)*.02})},
  typewriter:{name: 'Typewriter', unit: 'char', stagger: .035, inDur: .01, outDur: .25, render: 'typewriter',
              enter: p => T({a: p > 0 ? 1 : 0}), exit: p => T({a: p})},
  wave:      {name: 'Wave', unit: 'char', stagger: .025, inDur: .4, outDur: .3,
              enter: (p, k, c) => T({a: ease.out(p), dy: (1 - ease.out(p))*c.fs*.6}),
              hold: (h, k, c) => T({dy: Math.sin(h*4 - k*.45)*c.fs*.07})},
  cascade:   {name: 'Falling letters', unit: 'char', stagger: .03, inDur: .55, outDur: .4,
              enter: (p, k, c) => T({a: clamp(p*3), dy: -(1 - ease.bounce(p))*c.fs*1.6}),
              exit: (p, k, c) => T({a: p, dy: (1 - p)*(.6 + hash(k, 3))*c.fs*1.4, r: (1 - p)*(hash(k, 4) - .5)})},
  scatter:   {name: 'Scatter in', unit: 'char', stagger: .012, inDur: .7, outDur: .45,
              enter: (p, k, c) => { const e = ease.out(p), q = 1 - e; return T({a: e, dx: (hash(k, 1) - .5)*c.fs*6*q, dy: (hash(k, 2) - .5)*c.fs*4*q, r: (hash(k, 3) - .5)*3*q, s: 1 + q*.6}); }},
  spin:      {name: 'Spin in', unit: 'char', stagger: .03, inDur: .5, outDur: .3,
              enter: (p, k) => { const e = ease.back(p); return T({a: clamp(p*2), r: (1 - e)*(k % 2 ? 1.6 : -1.6), s: Math.max(0, e)}); }},
  tracking:  {name: 'Letter spread', unit: 'char', stagger: 0, inDur: .7, outDur: .4, spread: true,
              enter: p => T({a: ease.out(p)})},
  scramble:  {name: 'Decode', unit: 'char', stagger: .03, inDur: .35, outDur: .25, render: 'scramble',
              enter: p => T({a: clamp(p*4)})},
  wipe:      {name: 'Wipe reveal', unit: 'line', stagger: 0, inDur: .55, outDur: .4, render: 'wipe',
              enter: p => T({wipe: ease.inOut(p)}), exit: p => T({wipe: -ease.inOut(p)})},
  neon:      {name: 'Neon flicker', unit: 'line', stagger: 0, inDur: .7, outDur: .3, render: 'neon',
              enter: (p, k) => { const f = p < 1 ? (hash(Math.floor(p*14), k + 7) > .45 + .4*(1 - p) ? 1 : .15) : 1; return T({a: f*Math.min(1, p*1.4)}); },
              exit: p => T({a: p})},
  glitch:    {name: 'Glitch', unit: 'line', stagger: 0, inDur: .45, outDur: .3, render: 'glitch',
              enter: (p, k, c) => T({a: hash(Math.floor(p*12), 9) > .3*(1 - p) ? 1 : .2, dx: p < 1 ? (hash(Math.floor(p*20), k) - .5)*c.fs*.6*(1 - p) : 0, glitch: 1 - p}),
              exit: (p, k, c) => T({a: p, dx: (hash(Math.floor(p*20), k + 3) - .5)*c.fs*.5*(1 - p), glitch: 1 - p})},
};
export const LYRIC_ANIM_ORDER = ['fade', 'rise', 'slide', 'zoom', 'blur', 'pop', 'drop', 'stamp', 'elastic', 'float', 'typewriter', 'wave', 'cascade', 'scatter', 'spin', 'tracking', 'scramble', 'wipe', 'neon', 'glitch'];

// Ready-made looks: font, animation and layout in one tap. Only lyric settings change.
export const LYRIC_LOOKS = [
  {name: 'Clean pop', s: {lyricFont: 'Montserrat', lyricAnim: 'pop', lyricStyle: 'karaoke', lyricExit: 'match', lyricB: false, lyricI: false, lyricU: false, lyricBeat: false, lyricCase: 'as'}},
  {name: 'Kinetic', s: {lyricFont: 'Anton', lyricAnim: 'stamp', lyricStyle: 'single', lyricExit: 'match', lyricB: false, lyricI: false, lyricU: false, lyricBeat: true, lyricCase: 'upper'}},
  {name: 'Typewriter', s: {lyricFont: 'Space Mono', lyricAnim: 'typewriter', lyricStyle: 'single', lyricExit: 'fade', lyricB: false, lyricI: false, lyricU: false, lyricBeat: false, lyricCase: 'as'}},
  {name: 'Neon nights', s: {lyricFont: 'Audiowide', lyricAnim: 'neon', lyricStyle: 'single', lyricExit: 'match', lyricB: false, lyricI: false, lyricU: false, lyricBeat: true, lyricCase: 'upper'}},
  {name: 'Glitch', s: {lyricFont: 'Rubik Mono One', lyricAnim: 'glitch', lyricStyle: 'single', lyricExit: 'match', lyricB: false, lyricI: false, lyricU: false, lyricBeat: true, lyricCase: 'upper'}},
  {name: 'Cinematic', s: {lyricFont: 'Playfair Display', lyricAnim: 'blur', lyricStyle: 'single', lyricExit: 'match', lyricB: false, lyricI: true, lyricU: false, lyricBeat: false, lyricCase: 'as'}},
  {name: 'Handwritten', s: {lyricFont: 'Permanent Marker', lyricAnim: 'wipe', lyricStyle: 'line', lyricExit: 'match', lyricB: false, lyricI: false, lyricU: false, lyricBeat: false, lyricCase: 'as'}},
  {name: 'Retro wave', s: {lyricFont: 'Righteous', lyricAnim: 'wave', lyricStyle: 'single', lyricExit: 'match', lyricB: false, lyricI: false, lyricU: false, lyricBeat: false, lyricCase: 'as'}},
  {name: 'Bubbly', s: {lyricFont: 'Fredoka', lyricAnim: 'elastic', lyricStyle: 'karaoke', lyricExit: 'match', lyricB: false, lyricI: false, lyricU: false, lyricBeat: true, lyricCase: 'as'}},
  {name: 'Falling', s: {lyricFont: 'Bungee', lyricAnim: 'cascade', lyricStyle: 'single', lyricExit: 'match', lyricB: false, lyricI: false, lyricU: false, lyricBeat: false, lyricCase: 'upper'}},
  {name: 'Decode', s: {lyricFont: 'VT323', lyricAnim: 'scramble', lyricStyle: 'single', lyricExit: 'fade', lyricB: false, lyricI: false, lyricU: false, lyricBeat: false, lyricCase: 'upper'}},
  {name: 'Dreamy', s: {lyricFont: 'DM Serif Display', lyricAnim: 'float', lyricStyle: 'single', lyricExit: 'match', lyricB: false, lyricI: true, lyricU: false, lyricBeat: false, lyricCase: 'as'}},
];

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$*+=?';
export const scrambleChar = (ch, k, t) => /\s/.test(ch) ? ch : GLYPHS[Math.floor(hash(k, Math.floor(t*24))*GLYPHS.length)];
