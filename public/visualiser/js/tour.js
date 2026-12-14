// Walkthrough: a guided tour of the app, and a help popover beside the settings that need explaining.
const $ = id => document.getElementById(id);

const STEPS = [
  {sel: '#mon', title: 'This is your video', body: 'Everything you change shows here live. What you see is exactly what exports. Press play (or space) once a track is loaded.'},
  {sel: '#aBtn', open: 'Track', title: 'Start with a track', body: 'Load a WAV, MP3, AIFF, FLAC or M4A, or drag one onto the window. It never leaves your computer. The app finds the tempo and the drops for you.'},
  {sel: '#tpls', open: 'Templates', title: 'Pick a template', body: 'Templates set the style, colours, effects, text and export sizes in one click: a Release reel, a Presave clip, an LED screen loop and more. Your track and title stay put. Tweak anything, then save your own.'},
  {sel: '#styles', open: 'Style', title: 'Choose a style', body: 'Halo is the layered centre circle. Ring, Bars, Wave and the rest each react differently. 3D styles use your graphics chip. None leaves just the background, for a MilkDrop-only video.'},
  {sel: '#looks', open: 'Look', title: 'Set the colours', body: 'Presets set the main, second and background colours. Use your release artwork’s colours, then Save look to reuse them.'},
  {sel: 'input[data-k=sharp]', open: 'Motion', title: 'Sensitivity and sharpness', body: 'Sensitivity is how big everything moves. Sharpness ignores steady bass so only the hits push out. Turn it up if shapes look like solid blobs on a loud master.'},
  {sel: 'input[data-k=milkOn]', open: 'MilkDrop', title: 'MilkDrop backgrounds', body: 'About 400 classic audio-reactive backgrounds. Hold one for the whole video, or Shuffle so it changes on each drop or every few bars.'},
  {sel: '#bgBtn', open: 'Background', title: 'Your artwork', body: 'Add a background image or video. A crop window opens so you can frame it.'},
  {sel: '#lgBtn', open: 'Logo', title: 'Your logo', body: 'Add a logo picture or a looping logo video. Put it inside the visualiser, in a corner or along an edge, or anywhere you like, and set its size, shape and opacity.'},
  {sel: '#lotBtn', open: 'Lottie overlay', title: 'Animated stickers', body: 'Lottie files are small vector animations: a NEW RELEASE badge, sparkles, a pre-save arrow. Get free ones at lottiefiles.com (download as Lottie JSON) and drop one on top. They stay sharp at any size. Set times lets you choose exactly when it appears and for how long.'},
  {sel: 'input[data-k=title3d]', open: 'Text', title: 'Title, artist and intros', body: 'Show the title and artist, make the title 3D, and animate it in with a rise, pop or typewriter. Fade in and out from black for a clean start and finish.'},
  {sel: '#lyListen', open: 'Lyrics', title: 'Lyric videos', body: 'Listen and write hears the vocal and writes timed lines, right on your device. Paste your own lyrics first and it times them instead. Fix any line in the list: click its time to jump there, edit the words, or press ⤓ to start it at the playhead. Karaoke style lights up each word.'},
  {sel: 'input[data-k=ctaOn]', open: 'Call to action', title: 'Send people to your release', body: 'A PRE-SAVE NOW badge with your droplr link, a date line and a QR code. Show it the whole time or just in the last 5 seconds.'},
  {sel: '#fxBody', open: 'Effects', title: 'Effects', body: 'Shake, glitch, VHS, god rays and more. Tick beat on an effect to make it hit harder on the kick. Surprise me picks three at random.'},
  {sel: '#drops', open: 'Export', title: 'Export', body: 'Jump the start to a drop, pick a length and a size, tick any extra sizes, then Export MP4. It renders frame by frame, so the file matches the preview exactly.'},
];

const HELP = {
  sens: 'How far everything moves with the music. Lower it for loud masters, raise it for quiet ones.',
  sharp: 'Ignores steady energy and shows the hits. 0 is the raw spectrum. 0.6 suits most tracks. Turn it up if the top of Halo stays solid.',
  smooth: 'How quickly shapes fall back after a hit. Low is twitchy and sharp, high is smooth and floaty.',
  bars: 'How many bars or spokes Ring, Bars and Arc draw.',
  glow: 'A soft light around the visual in its main colour.',
  pulseAmt: 'How much the logo, centre circle and background zoom on each kick.',
  haloLayers: 'How many coloured outlines sit behind Halo. More layers give a thicker rainbow fringe.',
  haloColors: 'Rainbow cycles through the spectrum, Your colours uses the Look colours, White is clean and minimal.',
  dust: 'Floating particles behind the visual that speed up on the kick.',
  milkBlendT: 'How long one MilkDrop preset takes to fade into the next.',
  milkOpacity: 'Lower it to let your background image show through MilkDrop.',
  milkMix: 'Screen and Add brighten what’s underneath, Multiply darkens it, Normal sits on top.',
  bgDim: 'Darkens the background so the visual and text stand out.',
  bgBlur: 'Softens the background so it doesn’t compete with the visual.',
  bgMirror: 'Copies one half of the background onto the other for a symmetrical look.',
  logoMode: 'Circle crop fills the centre circle. As is keeps a transparent PNG logo’s own shape.',
  ovKeyC: 'The colour to remove from a green screen clip. Pick the backdrop colour.',
  ovThr: 'How much of the key colour is removed. Raise it until the backdrop disappears.',
  ovSoft: 'Feathers the cut-out edge so it blends instead of looking jagged.',
  ovLayer: 'Put the overlay behind the visual or on top of it.',
  lotScale: 'Size of the Lottie animation compared with the video.',
  lotSpeed: 'Plays the animation faster or slower than it was made.',
  introDur: 'How long the title and logo intros take, from the start of the clip.',
  lyricStyle: 'Line shows the current line with the next one under it. Karaoke lights up each word as it’s sung.',
  ctaWhen: 'The last 5 seconds keeps the start clean and lands the ask right at the end.',
  fps: '30 fps suits social media. 60 fps is smoother for YouTube but takes twice as long to render.',
  customW: 'Width × height of your custom export in pixels. Use it for venue screens and any size not in the list. Kept to even numbers, 4K max.',
  lyLang: 'The language the vocal is sung in. Setting it right makes a big difference.',
  lyClipOnly: 'Listens to just the part you are exporting, which is much faster than the whole track. Lines elsewhere are kept.',
  lyricFont: 'The font for the lyrics only. Leave it on Same as the title font to match the title.',
  lyricY: 'Moves the lyrics up and down: left is the top of the video, the middle is centre, right is the bottom. Centre in the video puts it back in the middle.',
  milkFavOnly: 'In Shuffle, change only between your starred presets. Star them in the list, or with Favourite this while one is playing. Needs at least two favourites; otherwise it uses all of them.',
  titleB: 'Bold, italic and underline for the title. They work with every font: bold thickens the letters even on fonts that are already heavy, and italic slants fonts that have no italic of their own.',
  lyricB: 'Bold, italic and underline for the lyrics, with any font.',
  logoPos: 'Where the logo goes. Inside the visualiser puts it in the middle of the circle or bars. The other choices put it on the video itself: a corner, an edge, the centre, or Anywhere with your own position.',
  logoInSize: 'How big the logo is inside the visualiser. 1 fills the space the style leaves for it; lower shrinks it, higher lets it grow over the visuals.',
  logoSize: 'How big a placed logo is, compared with the short side of the video.',
  logoOpacity: 'See-through amount for the logo. Lower is more see-through.',
  logoKey: 'Makes a solid background behind the logo see-through. Black suits glowing logos on black (glows fade out smoothly), White suits logos on white, and A colour removes a green screen or any flat colour you pick.',
  logoThr: 'How much of the background is removed. Raise it if a faint box is still showing; lower it if parts of the logo start disappearing.',
  logoSoft: 'How gradually the edges fade. Higher gives softer edges and smoother glows.',
  lyricAnim: 'How each line arrives. Some move the whole line (Fade, Rise up, Zoom, Wipe, Neon, Glitch), some go word by word as they are sung (Pop, Drop, Stamp, Elastic), and some letter by letter (Typewriter, Wave, Falling letters, Scatter, Spin, Decode).',
  lyricExit: 'How a line leaves: the reverse of its animation, a plain fade, or a straight cut.',
  lyricAnimSpeed: 'Speeds the lyric animations up or slows them down. 1 is normal.',
  lyricCase: 'Capitals for the lyrics only: follow the title setting, keep them as typed, ALL CAPS or all lowercase.',
  lyricBeat: 'Lyrics pulse slightly with the kick, like the visualiser.',
  fadeInLen: 'How long the fade in from black lasts, from the start of the clip.',
  fadeOutLen: 'How long the fade out to black lasts, ending at the end of the clip.',
  fadeAudio: 'Fades the sound in the exported video over the same lengths. The preview stays at full volume.',
  ovX: 'Moves the overlay left or right. 0 is centred.',
  ovY: 'Moves the overlay up or down. 0 is centred.',
  lotX: 'Nudges the animation left or right from the position you picked.',
  lotY: 'Nudges the animation up or down from the position you picked.',
  ovFade: 'How long the overlay takes to fade in and out at its start and end times.',
  lotFade: 'How long the animation takes to fade in and out at its start and end times.',
  clipStart: 'Where the clip starts in the track. The Drop buttons set it a bar before each drop.',
};

let i = 0, ring = null, card = null;
function openSection(name){
  if(!name) return;
  const d = [...document.querySelectorAll('aside details')].find(x => x.querySelector('summary').textContent.trim().startsWith(name));
  if(d) d.open = true;
}
function place(){
  const s = STEPS[i]; openSection(s.open);
  const el = document.querySelector(s.sel); if(!el) return;
  el.scrollIntoView({block: 'center', behavior: 'instant'});
  requestAnimationFrame(() => {
    const r = el.getBoundingClientRect(), pad = 8;
    Object.assign(ring.style, {top: r.top - pad + 'px', left: r.left - pad + 'px', width: r.width + pad*2 + 'px', height: r.height + pad*2 + 'px'});
    card.querySelector('h3').textContent = s.title; card.querySelector('p').textContent = s.body;
    card.querySelector('.tcount').textContent = `${i + 1} of ${STEPS.length}`;
    card.querySelector('[data-a=back]').disabled = i === 0;
    card.querySelector('[data-a=next]').textContent = i === STEPS.length - 1 ? 'Finish' : 'Next';
    const cw = Math.min(340, innerWidth - 24), ch = card.offsetHeight || 190;
    let left = r.left - cw - 20, top = Math.max(12, Math.min(innerHeight - ch - 12, r.top));
    if(left < 12) left = r.right + 20;
    if(left + cw > innerWidth - 12){ left = Math.max(12, Math.min(innerWidth - cw - 12, r.left)); top = r.bottom + 16 + ch > innerHeight ? Math.max(12, r.top - ch - 16) : r.bottom + 16; }
    Object.assign(card.style, {left: left + 'px', top: top + 'px', width: cw + 'px'});
  });
}
function end(){ ring.remove(); card.remove(); ring = card = null; removeEventListener('resize', place); try { localStorage.setItem('rv-toured', '1'); } catch(e){} }
export function startTour(){
  if(ring) return; i = 0;
  ring = document.createElement('div'); ring.className = 'tring';
  card = document.createElement('div'); card.className = 'tcard'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-live', 'polite');
  card.innerHTML = '<span class="tcount"></span><h3></h3><p></p><div class="tbtns"><button class="btn" data-a="skip">Skip</button><span style="flex:1"></span><button class="btn" data-a="back">Back</button><button class="btn pri" data-a="next">Next</button></div>';
  card.addEventListener('click', e => { const a = e.target.closest('button')?.dataset.a; if(!a) return;
    if(a === 'skip') end(); else if(a === 'back'){ i = Math.max(0, i - 1); place(); } else { if(i === STEPS.length - 1) end(); else { i++; place(); } } });
  document.body.append(ring, card); addEventListener('resize', place); place();
  card.querySelector('[data-a=next]').focus();
}
export function initHelp(){
  const pop = document.createElement('div'); pop.className = 'hpop'; pop.setAttribute('role', 'tooltip'); pop.hidden = true; document.body.append(pop);
  let openFor = null;
  for(const [k, text] of Object.entries(HELP)){
    const input = document.querySelector(`[data-k="${k}"]`) || document.querySelector(`[data-tk="${k}"]`); if(!input) continue;
    const row = input.closest('.row') || input.closest('label'); const lab = row && row.querySelector('span'); if(!lab) continue;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hbtn'; b.setAttribute('aria-label', `What is ${lab.textContent}?`);
    b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/><path d="M6.3 6.2a1.8 1.8 0 1 1 2.5 1.7c-.5.2-.8.6-.8 1.1v.4M8 11.4v.1"/></svg>';
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation();
      if(openFor === b){ pop.hidden = true; openFor = null; return; }
      pop.textContent = text; pop.hidden = false; openFor = b;
      const r = b.getBoundingClientRect(), w = Math.min(280, innerWidth - 24);
      Object.assign(pop.style, {width: w + 'px', left: Math.max(12, Math.min(innerWidth - w - 12, r.left - w/2)) + 'px', top: r.bottom + 8 + 'px'});
      if(r.bottom + 8 + pop.offsetHeight > innerHeight) pop.style.top = r.top - pop.offsetHeight - 8 + 'px';
    });
    lab.append(b);
  }
  addEventListener('click', () => { pop.hidden = true; openFor = null; });
  addEventListener('keydown', e => { if(e.key === 'Escape'){ pop.hidden = true; openFor = null; if(ring) end(); } });
  document.querySelector('aside').addEventListener('scroll', () => { pop.hidden = true; openFor = null; }, {passive: true});
}
export const toured = () => { try { return localStorage.getItem('rv-toured') === '1'; } catch(e){ return true; } };
