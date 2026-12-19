import { prepTrack, Analyzer, bands, bassLevel, sliceBuffer } from './audio.js';
import { DRAW2D, reset2d, hex, mix, rgba, dust, timeLabel } from './styles2d.js';
import { loadTitle3d, title3dReady, renderTitle3d } from './title3d.js';
import { loadLottie, lottieFrame } from './overlay.js';
import { cropImage } from './crop.js';
import { startTour, initHelp, toured } from './tour.js';
import { load3d, ready3d, render3d, reset3d } from './styles3d.js';
import { FX, Keyer } from './fx.js';
import { parseLRC, plainLines, toLRC, drawLyrics, lineAt, fmtT, WSTAMP } from './lyrics.js';
import { voiceAudio, transcribe, stopTranscribe, cleanWords, wordsToLines, alignLyrics } from './lyricauto.js';
import { loadMilk, milkReady, milkNames, setMilkPreset, resizeMilk, renderMilk } from './milk.js';
import { analyseStructure, cutIndex, lastCutTime, hashPick } from './structure.js';
import qrcode from '../vendor/qrcode.mjs';
import { fw, fontOptions } from './fonts.js';
import { fontStr, drawStyled } from './textstyle.js';
import { LYRIC_ANIMS, LYRIC_ANIM_ORDER, LYRIC_LOOKS } from './lyricfx.js';

const $ = id => document.getElementById(id);
const EMBED = new URLSearchParams(location.search).has('embed');
if(EMBED) document.documentElement.classList.add('embed');
const FXLIST = [['shake','Camera shake',1],['zoom','Zoom blur',1],['dblur','Motion blur',0],['fish','Fisheye',0],['glitch','Glitch',1],['rgb','RGB split',1],['vhs','VHS',0],['trails','Trails',0],['grain','Film grain',0],['sharp','Sharpen',0],['vig','Vignette',0],['mono','Black & white',0],['flash','Drop flash',0],['rays','God rays',1],['liquify','Liquify',0],['hipass','Luma high-pass',0],['ghost','Ghost echo',0]];
const DEF = {style:'halo',c1:'#1ed760',c2:'#a5f230',bg:'#08070c',sens:1.2,sharp:.6,smooth:.8,bars:96,glow:.5,pulseAmt:.5,
  title:'Mess It Up',artist:'Ototo',showText:true,upper:true,showBar:false,textPos:'bottom',font:'Anton',
  bgDim:.55,bgBlur:.3,logoMode:'circle',logoPos:'inside',logoX:.5,logoY:.5,logoSize:.2,logoInSize:1,logoOpacity:1,logoBeat:true,logoKey:'off',logoKeyC:'#00ff00',logoThr:.12,logoSoft:.6,size:'1080x1920',customW:1280,customH:720,fps:'30',clipStart:0,clipLen:0,
  milkOn:false,milkPreset:'',milkFavOnly:false,milkCycle:'0',milkEvery:'b8',milkBlendT:2,milkOpacity:1,milkMix:'source-over',
  ovKey:true,ovKeyC:'#00ff00',ovThr:.35,ovSoft:.15,ovScale:1,ovOpacity:1,ovLayer:'below',
  lyricsOn:true,lyricStyle:'line',lyricAnim:'fade',lyricExit:'match',lyricAnimSpeed:1,lyricBeat:false,lyricCase:'follow',keepMark:false,lyricY:.5,lyricFont:'',lyricB:false,lyricI:false,lyricU:false,titleB:false,titleI:false,titleU:false,lyricSize:1,lrc:'',lyLang:'en',lyClipOnly:false,milkSeed:Math.floor(Math.random()*1e9),
  haloColors:'rainbow',haloLayers:7,dust:0,showTime:false,bgMirror:'off',bgDrift:false,title3d:false,introText:'none',introLogo:'none',introDur:1.2,fadeIn:false,fadeOut:false,fadeInLen:.8,fadeOutLen:.8,fadeAudio:true,
  lotPos:'center',lotScale:.5,lotOpacity:1,lotSpeed:1,lotBeat:true,lotLayer:'above',lotX:0,lotY:0,lotTiming:'all',lotStart:0,lotLen:0,lotFade:.3,lotLoop:true,
  ovX:0,ovY:0,ovTiming:'all',ovStart:0,ovLen:0,ovFade:.3,
  ctaOn:false,ctaText:'PRE-SAVE NOW',ctaLink:'droplr.fm/',ctaDate:'',ctaQR:true,ctaWhen:'always',batch:[],
  fx:Object.fromEntries(FXLIST.map(f => [f[0], 0])), fxb:Object.fromEntries(FXLIST.map(f => [f[0], !!f[2]]))};
const LOOKS = [
  {name:'droplr',c1:'#1ed760',c2:'#a5f230',bg:'#08070c'},{name:'Revolt',c1:'#ff4d2e',c2:'#ffb347',bg:'#08080b'},{name:'Ember',c1:'#e4242a',c2:'#ffffff',bg:'#000000'},
  {name:'Candy',c1:'#ff6ec7',c2:'#7fd8ff',bg:'#0a0610'},{name:'Ice',c1:'#5ee7ff',c2:'#ffffff',bg:'#04121c'},
  {name:'Garage',c1:'#b6ff3b',c2:'#2ee6a8',bg:'#060a06'},{name:'Mono',c1:'#ffffff',c2:'#8a8a96',bg:'#000000'}];
const STYLES = [
  ['halo','Halo','<circle cx="14" cy="10" r="4"/><path d="M14 1c3 0 4 3 6 4s5 2 5 5-3 4-5 5-3 4-6 4-4-3-6-4-5-2-5-5 3-4 5-5 3-4 6-4z"/>'],
  ['arc','Arc','<path d="M14 2a8 8 0 0 1 8 8M22 12a8 8 0 0 1-6 7M12 19a8 8 0 0 1-6-6M6 8a8 8 0 0 1 5-6"/>'],
  ['line','Line','<path d="M3 10h.1M6 8v4M9 6v8M12 9v2M15 4v12M18 7v6M21 9v2M24 10h.1"/>'],
  ['card','Card','<rect x="2" y="3" width="24" height="14" rx="2"/><rect x="4" y="5" width="8" height="10" rx="1"/><path d="M15 13v2M18 11v4M21 12v3"/>'],
  ['edges','Edges','<path d="M1 4h6M1 8h10M1 12h4M1 16h8M27 4h-8M27 8h-5M27 12h-9M27 16h-4"/>'],
  ['ring','Ring','<circle cx="14" cy="10" r="5"/><path d="M14 1v3M14 16v3M5 10h3M20 10h3M7.6 3.6l2 2M18.4 14.4l2 2M20.4 3.6l-2 2M9.6 14.4l-2 2"/>'],
  ['bars','Bars','<path d="M4 19V11M9 19V5M14 19V1M19 19V7M24 19V12"/>'],
  ['hills','Hills','<path d="M1 13c4 0 5-9 8-9s4 9 5 9 3-6 5-6 4 6 8 6"/>'],
  ['wave','Wave','<path d="M1 10c2-6 4-6 6 0s4 6 6 0 4-6 6 0 4 6 6 0"/>'],
  ['particles','Particles','<circle cx="14" cy="10" r="2"/><path d="M5 4h.1M23 3h.1M4 16h.1M24 17h.1M9 1h.1M19 19h.1"/>'],
  ['tunnel','Tunnel','<rect x="2" y="1" width="24" height="18" rx="2"/><rect x="8" y="5" width="12" height="10" rx="1"/>'],
  ['sphere','Sphere','<circle cx="14" cy="10" r="8"/><ellipse cx="14" cy="10" rx="8" ry="3"/><ellipse cx="14" cy="10" rx="3" ry="8"/>', 1],
  ['terrain','Terrain','<path d="M1 16l5-5 4 3 5-8 5 6 3-2 4 6"/><path d="M1 19h26"/>', 1],
  ['highway','Highway','<path d="M11 2L4 19M17 2l7 17M14 4v2M14 9v3M14 15v3"/>', 1],
  ['coin','Coin','<ellipse cx="14" cy="10" rx="6" ry="8"/><path d="M14 2c2 0 3 4 3 8s-1 8-3 8"/>', 1],
  ['none','None','<path d="M6 4l16 12M22 4L6 16"/>']];
const IS3D = s => s === 'sphere' || s === 'terrain' || s === 'coin' || s === 'highway';
// Font pickers are filled from js/fonts.js before the settings are applied to them.
document.querySelector('select[data-k=font]').innerHTML = fontOptions();
document.querySelector('select[data-k=lyricFont]').innerHTML = fontOptions('<option value="">Same as the title font</option>');
document.querySelector('select[data-k=lyricAnim]').innerHTML = LYRIC_ANIM_ORDER.map(k => `<option value="${k}">${LYRIC_ANIMS[k].name}</option>`).join('');
$('lyLooks').innerHTML = LYRIC_LOOKS.map((L, i) => `<button class="chip" data-look="${i}" style="font-family:'${L.s.lyricFont}'">${L.name}</button>`).join('');

const store = {get(k, d){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }};
const saved0 = store.get('rv2-state', {});
const S = Object.assign({}, DEF, saved0, {fx: Object.assign({}, DEF.fx, saved0.fx), fxb: Object.assign({}, DEF.fxb, saved0.fxb)});
if(S.lyricPos){ if(S.lyricY == null || S.lyricY === .5) S.lyricY = {lower: .72, top: .2}[S.lyricPos] || .5; delete S.lyricPos; }
// Sizes that were removed from the list (old LED presets) carry on as a custom size.
const SIZES = ['1080x1920', '1080x1350', '1080x1080', '1920x1080', '3840x2160'];
if(S.size !== 'custom' && !SIZES.includes(S.size)){ const [w, h] = String(S.size).split('x').map(Number); if(w && h){ S.customW = w; S.customH = h; } S.size = 'custom'; }
S.batch = (S.batch || []).filter(z => z === 'custom' || SIZES.includes(z));
let looks = store.get('rv-looks', []);
const persist = () => store.set('rv2-state', S);
const status = s => { $('status').textContent = s; };
const fmt = s => { s = Math.max(0, s|0); return (s/60|0) + ':' + String(s%60).padStart(2, '0'); };

/* ---------- audio ---------- */
let st = null, actx = null, track = null, src = null, startAt = 0, offset = 0, playing = false;
const an = new Analyzer(2048);
function ensureCtx(){ if(!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); return actx; }
const dur = () => track ? track.dur : 0;
const cur = () => playing ? Math.min(dur(), actx.currentTime - startAt) : offset;
function stopSrc(){ if(src){ src.onended = null; try{ src.stop(); }catch(e){} src.disconnect(); src = null; } playing = false; }
function play(){
  if(!track) return; actx.resume(); if(offset >= dur() - .05) offset = 0;
  src = actx.createBufferSource(); src.buffer = track.buf; src.connect(actx.destination); src.start(0, offset);
  startAt = actx.currentTime - offset; playing = true; src.onended = () => { offset = dur(); stopSrc(); setIcon(); };
  if(media.bg && media.bg.v) media.bg.v.play().catch(() => {}); if(media.ov && media.ov.v) media.ov.v.play().catch(() => {}); if(logoVid) logoVid.play().catch(() => {});
  setIcon();
}
function pause(){ if(!playing) return; offset = cur(); stopSrc(); setIcon(); }
function seek(t){ const was = playing; if(was) stopSrc(); offset = Math.max(0, Math.min(dur(), t)); an.reset(); bandAvg.clear(); if(was) play(); }
function setIcon(){ $('pico').setAttribute('d', playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l14 8-14 8z'); $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play'); }
async function loadAudio(file){
  ensureCtx(); status('Decoding ' + file.name + '…');
  let buf; try { buf = await actx.decodeAudioData(await file.arrayBuffer()); } catch(e){ status("Couldn't read that audio file. Try WAV or MP3."); return; }
  stopSrc(); track = prepTrack(buf); offset = 0; an.reset();
  st = analyseStructure(track); showStructure();
  $('aName').textContent = file.name; $('badge').classList.add('hide');
  if(S.title === DEF.title){ S.title = file.name.replace(/\.[^.]+$/, '').replace(/_+/g, ' '); syncInputs(); persist(); }
  status('Loaded · ' + fmt(buf.duration) + '. Press play or space.');
}

/* ---------- output size ---------- */
// 'custom' resolves to the custom width × height, kept even (H.264 needs it) and inside 64…3840 a side, 4K area max.
function dims(z = S.size){
  if(z !== 'custom') return z.split('x').map(Number);
  let w = Math.max(64, Math.min(3840, +S.customW || 1280)), h = Math.max(64, Math.min(3840, +S.customH || 720));
  const k = Math.min(1, Math.sqrt(3840*2160/(w*h))); return [Math.round(w*k/2)*2, Math.round(h*k/2)*2];
}
/* ---------- media layers ---------- */
const media = {bg: null, ov: null, logo: null}, orig = {bg: null, ov: null, logo: null};
function cropAspects(slot){
  const [W, H] = dims();
  if(slot === 'logo') return [{label: 'Square', v: 1}, {label: 'Original'}];
  return [{label: `Output ${W}×${H}`, v: W/H}, {label: 'Original'}, {label: 'Square', v: 1}];
}
async function setCropped(slot, im, ask = true){
  let src = im;
  if(ask){ const c = await cropImage(im, cropAspects(slot)); if(c) src = c; }
  const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height;
  media[slot] = slot === 'logo' ? src : {im: src, w, h};
}
async function recrop(slot){ if(orig[slot]) await setCropped(slot, orig[slot]); else status('Crop works on images. Load one first.'); }
let lot = null;
// A video logo is copied frame by frame into a canvas, so everything that draws the logo (the
// visualiser's centre, the album card, a placed logo) treats it like a picture.
let logoVid = null; const logoCv = document.createElement('canvas');
function updateLogoVideo(){
  if(!logoVid || logoVid.readyState < 2) return;
  const w = logoVid.videoWidth, h = logoVid.videoHeight;
  if(logoCv.width !== w || logoCv.height !== h){ logoCv.width = w; logoCv.height = h; }
  const c = logoCv.getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(logoVid, 0, 0, w, h);
}
// Remove a logo's solid background (black, white or a picked colour) with its own keyer, so it can
// run in the same frame as the green-screen overlay's.
const LOGO_KEY = {colour: 1, black: 2, white: 3};
function keyedLogo(){
  const L = media.logo; if(!L || S.logoKey === 'off' || !logoKeyer.ok) return L;
  const w = L.naturalWidth || L.width, h = L.naturalHeight || L.height; if(!w || !h) return L;
  return logoKeyer.run(L, w, h, hex(S.logoKeyC), S.logoThr, S.logoSoft, LOGO_KEY[S.logoKey] || 0);
}
function dropLogoVideo(){ if(logoVid){ logoVid.pause(); logoVid.removeAttribute('src'); logoVid = null; } }
function loadMedia(file, slot, nameEl){
  const url = URL.createObjectURL(file);
  if(slot === 'logo') dropLogoVideo();
  if(file.type.startsWith('video') && slot === 'logo'){
    const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    v.onloadeddata = () => { logoVid = v; orig.logo = null; updateLogoVideo(); media.logo = logoCv; $(nameEl).textContent = file.name; v.play().catch(() => {}); };
    v.onerror = () => status("Couldn't read that video. MP4 (H.264), WebM, or MOV from an iPhone work best.");
  } else if(file.type.startsWith('video')){
    const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    v.onloadeddata = () => { media[slot] = {v, w: v.videoWidth, h: v.videoHeight}; $(nameEl).textContent = file.name; if(playing) v.play().catch(() => {}); };
    v.onerror = () => status("Couldn't read that video. MP4 (H.264) or MOV work best.");
  } else {
    const im = new Image(); im.onload = async () => { orig[slot] = im; $(nameEl).textContent = file.name; await setCropped(slot, im); };
    im.onerror = () => status("Couldn't read that image."); im.src = url;
  }
}
const srcOf = m => m.v || m.im;
async function seekVideos(t){
  const vids = [['bg', media.bg], ['ov', media.ov], ['logo', logoVid ? {v: logoVid} : null]];
  for(const [k, m] of vids){
    if(!m || !m.v || !m.v.duration) continue;
    const tt = (k === 'ov' ? layerTime('ov', t) : t) % m.v.duration; if(Math.abs(m.v.currentTime - tt) < .001) continue;
    await new Promise(r => { const done = () => { m.v.removeEventListener('seeked', done); r(); }; m.v.addEventListener('seeked', done); m.v.currentTime = tt; setTimeout(done, 800); });
  }
}

/* ---------- render pipeline ---------- */
const comp = document.createElement('canvas'), cx2 = comp.getContext('2d');
const fx = new FX(), keyer = new Keyer(), logoKeyer = new Keyer();
const out = document.createElement('canvas'), ox = out.getContext('2d');
$('mon').prepend(out);
const bandAvg = new Map();
let bgT = 0, C1 = [255,77,46], C2 = [255,179,71], pulse = 0, milkLoaded = null, manual = null, flashT = -1e9;

function background(x, W, H, u){
  x.fillStyle = S.bg; x.fillRect(0, 0, W, H);
  const m = media.bg;
  if(m){
    const s0 = srcOf(m), dz = S.bgDrift ? 1.06 + .05*Math.sin(bgT*.12) : 1, z = (1 + pulse*.035*S.pulseAmt*2)*dz, s = Math.max(W/m.w, H/m.h)*z*(S.bgBlur > 0 ? 1.08 : 1);
    const px = S.bgDrift ? Math.sin(bgT*.09)*W*.025 : 0, py = S.bgDrift ? Math.cos(bgT*.07)*H*.02 : 0;
    x.save(); if(S.bgBlur > 0) x.filter = `blur(${S.bgBlur*u*.03}px)`;
    x.drawImage(s0, (W - m.w*s)/2 + px, (H - m.h*s)/2 + py, m.w*s, m.h*s); x.restore();
    if(S.bgMirror !== 'off'){
      x.save(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(comp, 0, 0, Math.ceil(W/2), H, 0, 0, Math.ceil(W/2), H); x.restore();
      if(S.bgMirror === 'quad'){ x.save(); x.translate(0, H); x.scale(1, -1); x.drawImage(comp, 0, 0, W, Math.ceil(H/2), 0, 0, W, Math.ceil(H/2)); x.restore(); }
    }
    x.fillStyle = `rgba(0,0,0,${S.bgDim})`; x.fillRect(0, 0, W, H);
  } else if(!S.milkOn){
    const g = x.createRadialGradient(W/2, H/2, 0, W/2, H/2, Math.max(W, H)*.7);
    g.addColorStop(0, rgba(C1, .08 + pulse*.1*S.pulseAmt)); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  }
}
// When a timed layer shows: 0 = hidden, 1 = fully visible, fading at either end. Times are track time.
function layerAlpha(p, t){
  if(S[p + 'Timing'] !== 'range') return 1;
  const a = +S[p + 'Start'] || 0, len = +S[p + 'Len'] || 0, end = len > 0 ? a + len : Infinity, f = Math.max(.001, +S[p + 'Fade'] || 0);
  if(t < a || t > end) return 0;
  return Math.min(1, (t - a)/f, end === Infinity ? 1 : (end - t)/f);
}
// Time inside a timed layer: 0 at the moment it appears, so its clip or animation starts from the top.
const layerTime = (p, t) => S[p + 'Timing'] === 'range' ? Math.max(0, t - (+S[p + 'Start'] || 0)) : t;
function overlay(x, W, H, t){
  const m = media.ov; if(!m || S.ovOpacity <= 0) return;
  const a = layerAlpha('ov', t); if(a <= 0) return;
  if(m.v && !EX && playing && m.v.duration){ const want = layerTime('ov', t) % m.v.duration; if(Math.abs(m.v.currentTime - want) > .35) m.v.currentTime = want; }
  const kc = keyer.ok ? keyer.run(srcOf(m), m.w, m.h, hex(S.ovKeyC), S.ovThr, S.ovSoft, S.ovKey) : srcOf(m);
  const s = Math.max(W/m.w, H/m.h)*S.ovScale;
  x.save(); x.globalAlpha = S.ovOpacity*a; x.drawImage(kc, (W - m.w*s)/2 + S.ovX*W, (H - m.h*s)/2 + S.ovY*H, m.w*s, m.h*s); x.restore();
}
const EASE = {
  out: p => 1 - Math.pow(1 - p, 3),
  back: p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3*Math.pow(p - 1, 3) + c1*Math.pow(p - 1, 2); },
  expo: p => p >= 1 ? 1 : 1 - Math.pow(2, -10*p),
  elastic: p => p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -10*p)*Math.sin((p*10 - .75)*(2*Math.PI)/3) + 1 };
function clipWin(){ return EX ? clip : {start: +S.clipStart || 0, len: S.clipLen > 0 ? S.clipLen : Math.max(0, dur() - (+S.clipStart || 0))}; }
function introP(t, delay = 0){ if(!track) return 1; const c = clipWin(); if(t < c.start) return 1; return Math.max(0, Math.min(1, (t - c.start - delay)/Math.max(.1, S.introDur))); }
function textIntro(t, u){
  const p = introP(t, .15), m = S.introText;
  if(m === 'fade') return {a: EASE.out(p)};
  if(m === 'rise') return {a: EASE.out(p), y: (1 - EASE.out(p))*u*.08};
  if(m === 'pop') return {a: Math.min(1, p*3), s: Math.max(.01, EASE.back(p))};
  if(m === 'type') return {chars: p};
  if(m === 'elastic') return {a: Math.min(1, p*4), s: Math.max(.01, EASE.elastic(p))};
  return {};
}
function logoIntro(t){
  const p = introP(t), m = S.introLogo;
  if(m === 'pop') return {s: Math.max(.01, EASE.back(p)), r: 0, a: Math.min(1, p*3)};
  if(m === 'spin') return {s: Math.max(.01, EASE.out(p)), r: (1 - EASE.expo(p))*-Math.PI*2, a: Math.min(1, p*2)};
  if(m === 'fade') return {s: 1, r: 0, a: EASE.out(p)};
  if(m === 'elastic') return {s: Math.max(.01, EASE.elastic(p)), r: 0, a: Math.min(1, p*4)};
  return {s: 1, r: 0, a: 1};
}
function text(x, W, H, u, t){
  if(S.showBar && track){ const w = W*.86, y = H - u*.045; x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect((W - w)/2, y, w, Math.max(1, u*.004));
    x.fillStyle = rgba(C1, 1); x.fillRect((W - w)/2, y, w*Math.min(1, t/dur()), Math.max(1, u*.004)); }
  if(!S.showText || S.style === 'card') return;
  const I = textIntro(t, u); if(I.a === 0) return;
  let T = S.upper ? S.title.toUpperCase() : S.title, A = S.upper ? S.artist.toUpperCase() : S.artist;
  if(I.chars != null){ T = T.slice(0, Math.round(T.length*Math.min(1, I.chars*1.4))); A = I.chars < .7 ? '' : A.slice(0, Math.round(A.length*(I.chars - .7)/.3)); }
  const wgt = fw(S.font), max = W*.86;
  let fs = u*.075; const y = (S.textPos === 'top' ? H*.09 + fs : S.textPos === 'center' ? H*.5 : H*.86) + (I.y || 0);
  x.save(); x.globalAlpha = I.a == null ? 1 : I.a;
  if(I.s){ x.translate(W/2, y - fs*.3); x.scale(I.s, I.s); x.translate(-W/2, -(y - fs*.3)); }
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.shadowBlur = u*.02; x.shadowColor = 'rgba(0,0,0,.6)';
  const ts = {b: S.titleB, i: S.titleI, u: S.titleU};
  x.font = fontStr(S.font, fs, ts); const tw = x.measureText(T).width; if(tw > max){ fs *= max/tw; x.font = fontStr(S.font, fs, ts); }
  const t3 = S.title3d && title3dReady() && T ? renderTitle3d(S.upper ? S.title.toUpperCase() : S.title, S.font, wgt, C1, W, H, y - fs*.35, Math.min(max, x.measureText(T).width*1.05), t, pulse*S.pulseAmt, {s: I.s || 1, a: I.a == null ? 1 : I.a, y: 0}) : null;
  if(t3){ x.shadowBlur = 0; x.drawImage(t3, 0, 0, W, H); } else { x.fillStyle = '#fff'; drawStyled(x, T, W/2, y, fs, ts); }
  const as0 = {b: ts.b, i: ts.i};
  let as = u*.04; x.font = fontStr(S.font, as, as0); const aw = x.measureText(A).width; if(aw > max){ as *= max/aw; x.font = fontStr(S.font, as, as0); }
  x.shadowBlur = u*.02; x.fillStyle = rgba(mix(C2, [255,255,255], .3), .9); drawStyled(x, A, W/2, y + as*1.5 + (t3 ? fs*.15 : 0) + (ts.u ? fs*.12 : 0), as, as0); x.restore();
}
function lottieLayer(x, W, H, u, t){
  if(!lot || S.lotOpacity <= 0) return;
  const a = layerAlpha('lot', t); if(a <= 0) return;
  let lt = layerTime('lot', t);
  if(!S.lotLoop){ const once = lot.frames/lot.fr/Math.max(.01, S.lotSpeed); if(lt >= once) lt = once - .001; }
  const c = lottieFrame(lot, lt, S.lotSpeed), full = S.lotPos === 'full';
  let s = full ? Math.max(W/lot.w, H/lot.h) : u*S.lotScale/Math.max(lot.w, lot.h);
  if(S.lotBeat) s *= 1 + pulse*.12*S.pulseAmt;
  const w = lot.w*s, h = lot.h*s, m = u*.04;
  const X = full || S.lotPos === 'center' ? (W - w)/2 : S.lotPos.endsWith('left') ? m : W - w - m;
  const Y = full || S.lotPos === 'center' ? (H - h)/2 : S.lotPos.startsWith('top') ? m : H - h - m;
  x.save(); x.globalAlpha = S.lotOpacity*a; x.drawImage(c, X + S.lotX*W, Y + S.lotY*H, w, h); x.restore();
}
// 0 = clear, 1 = fully black, from the fade-in/out settings and their lengths.
function fadeAmt(t, c){
  if(t < c.start || t > c.start + c.len) return 0;
  let a = 0;
  if(S.fadeIn) a = Math.max(a, 1 - (t - c.start)/Math.max(.05, +S.fadeInLen || .8));
  if(S.fadeOut) a = Math.max(a, 1 - (c.start + c.len - t)/Math.max(.05, +S.fadeOutLen || .8));
  return Math.min(1, Math.max(0, a));
}
function fades(x, W, H, t){
  if(!track || (!S.fadeIn && !S.fadeOut)) return;
  const a = fadeAmt(t, clipWin());
  if(a > 0){ x.fillStyle = `rgba(0,0,0,${Math.min(1, a)})`; x.fillRect(0, 0, W, H); }
}
function fxParams(){
  const P = {}, boost = Math.min(1.6, .15 + pulse*1.4);
  for(const [k] of FXLIST) P[k] = S.fx[k]*(S.fxb[k] ? boost : 1);
  P.flash = S.fx.flash*Math.exp(-Math.max(0, fxT - flashT)*4);
  return P;
}
// Favourite presets live in this browser, apart from the settings, so templates and resets keep them.
let milkFavs = new Set(store.get('rv-milk-favs', []));
const saveFavs = () => { store.set('rv-milk-favs', [...milkFavs]); pushFavs(); };
// On droplr.fm, signed in: favourites are kept on the account so they follow the person between
// browsers. The account is the source of truth; this browser's own favourites are merged in once,
// the first time this browser syncs, so nothing starred before signing in is lost.
let favSync = false, favTimer = 0;
async function syncFavs(){
  if(!onDroplr || !ENT.signedIn) return;
  try {
    const r = await fetch('/api/visualiser/favourites', {credentials: 'same-origin', cache: 'no-store'}); if(!r.ok) return;
    const acct = (await r.json()).favs || [];
    const merged = store.get('rv-milk-favs-merged', false) ? acct : [...new Set([...acct, ...milkFavs])];
    milkFavs = new Set(merged); store.set('rv-milk-favs', merged); store.set('rv-milk-favs-merged', true);
    favSync = true; $('milkFavNote').textContent = 'Favourites are saved to your droplr account.';
    if(merged.length !== acct.length) pushFavs(true);
    if(milkReady()) drawMilkList();
  } catch(e){}
}
function pushFavs(now){
  if(!favSync) return;
  clearTimeout(favTimer);
  favTimer = setTimeout(() => fetch('/api/visualiser/favourites', {method: 'PUT', credentials: 'same-origin', keepalive: true, headers: {'content-type': 'application/json'}, body: JSON.stringify({favs: [...milkFavs]})}).catch(() => {}), now ? 0 : 600);
}
// The presets shuffle and Previous/Next move through: favourites only when that's switched on
// and there are at least two of them, otherwise everything.
function milkPool(){
  const all = milkNames();
  if(!S.milkFavOnly) return all;
  const f = all.filter(n => milkFavs.has(n));
  return f.length >= 2 ? f : all;
}
function currentMilk(t){
  const names = milkPool(); if(!names.length) return null;
  const k = milkK(t);
  if(manual && manual.k === k) return manual.name;
  return k === 0 ? S.milkPreset : names[hashPick(S.milkSeed, k, names.length)];
}
// Which shuffle segment time t falls in, counted from the clip start so the chosen preset always opens the video.
function milkK(t){
  const m = S.milkCycle, s0 = track ? clipWin().start : 0;
  if(!m || m === '0') return 0;
  if(m === 'drops'){ if(!st) return 0; let k = 0; for(const d of st.drops) if(d > s0 + .05 && t >= d) k++; return k; }
  const len = m[0] === 'b' ? +m.slice(1)*4*(st ? st.beat : .5) : +m;
  return Math.max(0, Math.floor((t - s0)/len + 1e-6));
}
function pickMilk(name){ const tt = track ? cur() : performance.now()/1000, k = milkK(tt); if(k === 0) S.milkPreset = name; manual = {name, k}; persist(); }
function nextMilk(dir, random){
  const names = milkView === 'favs' && milkNames().some(n => milkFavs.has(n)) ? milkNames().filter(n => milkFavs.has(n)) : milkPool(); if(!names.length) return;
  let i = names.indexOf(milkLoaded || S.milkPreset);
  i = random ? Math.floor(Math.random()*names.length) : (i + dir + names.length) % names.length;
  pickMilk(names[i]);
}
function renderAll(t, dt, exporting){
  if(track) an.run(track, t, Math.pow(S.smooth, Math.max(.001, dt)*60)); else an.fake(t);
  const W = comp.width, H = comp.height, u = Math.min(W, H), x = cx2;
  C1 = hex(S.c1); C2 = hex(S.c2);
  const bass = bassLevel(an, S.sens); pulse = Math.max(bass, pulse - dt*2.2);
  const cache = new Map();
  bgT = t;
  const shaped = n => {
    const raw = bands(an, n, S.sens); if(S.sharp <= 0) return raw;
    let avg = bandAvg.get(n); if(!avg){ avg = Float32Array.from(raw); bandAvg.set(n, avg); }
    const k = 1 - Math.exp(-dt/1.2), s = S.sharp, pw = 1 + s*.5, gain = 2.2 + s*3, out = new Float32Array(n);
    for(let i = 0; i < n; i++){
      const hit = Math.max(0, raw[i] - avg[i]*.97)*gain;
      avg[i] += (raw[i] - avg[i])*k;
      out[i] = Math.min(1, Math.pow(Math.min(1, raw[i]*(.85 - s*.55) + hit*s), pw));
    }
    return out;
  };
  updateLogoVideo();
  const logoImg = keyedLogo();
  // The logo sits in the visualiser's centre unless it's been placed somewhere on the video; the album
  // card style always uses it as the artwork.
  const F = {S, C1, C2, an, bass, pulse, dt, dur: dur(), intro: logoIntro(t), logo: S.logoPos === 'inside' ? logoImg : null, art: logoImg, bands: n => { if(!cache.has(n)) cache.set(n, shaped(n)); return cache.get(n); }};
  const cy = !S.showText || S.textPos === 'center' ? H*.5 : S.textPos === 'bottom' ? H*.44 : H*.56;
  background(x, W, H, u);
  if(S.milkOn && milkReady()){
    const want = currentMilk(t);
    if(want && want !== milkLoaded){ setMilkPreset(want, milkLoaded ? S.milkBlendT : 0); milkLoaded = want; markMilk(); }
    const mc = renderMilk(an, dt);
    if(mc){ x.save(); x.globalAlpha = S.milkOpacity; x.globalCompositeOperation = S.milkMix; x.drawImage(mc, 0, 0, W, H); x.restore(); }
  }
  if(S.ovLayer === 'below') overlay(x, W, H, t);
  if(S.lotLayer === 'below') lottieLayer(x, W, H, u, t);
  dust(x, W, H, u, cy, F);
  if(S.style !== 'none'){
    x.save(); if(S.glow > 0){ x.shadowBlur = S.glow*u*.05; x.shadowColor = rgba(C1, .85); }
    if(IS3D(S.style)){ const c3 = ready3d() ? render3d(S.style, W, H, cy, F) : null; if(c3) x.drawImage(c3, 0, 0, W, H); }
    else DRAW2D[S.style](x, W, H, u, cy, F);
    x.restore();
  }
  placedLogo(x, W, H, u, F, logoImg);
  if(S.ovLayer === 'above') overlay(x, W, H, t);
  if(S.lotLayer === 'above') lottieLayer(x, W, H, u, t);
  text(x, W, H, u, t);
  timeLabel(x, W, H, u, t, F);
  drawLyrics(x, W, H, u, t, lyrics, S, F);
  cta(x, W, H, u, t);
  fades(x, W, H, t);
  fxT = t; flashT = st ? lastCutTime('drops', t, st) : -1e9;
  const src = fx.ok ? fx.run(comp, fxParams(), t) : comp;
  ox.drawImage(src, 0, 0);
  // Free always carries the mark; a paid plan can choose to keep it.
  if(!ENT.unlimited || S.keepMark) watermark(ox, W, H, u);
}
// A logo placed on the video itself: a corner, an edge, the centre, or anywhere (Custom).
const LOGO_SPOTS = {center: [.5, .5], tl: [0, 0], tc: [.5, 0], tr: [1, 0], ml: [0, .5], mr: [1, .5], bl: [0, 1], bc: [.5, 1], br: [1, 1]};
function placedLogo(x, W, H, u, F, L){
  if(!L || S.logoPos === 'inside' || S.logoOpacity <= 0) return;
  const lw = L.naturalWidth || L.width, lh = L.naturalHeight || L.height; if(!lw || !lh) return;
  const I = F.intro || {s: 1, r: 0, a: 1}, circle = S.logoMode !== 'free';
  const box = u*S.logoSize*(S.logoBeat ? 1 + pulse*.1*S.pulseAmt : 1);
  // Free shape keeps the logo's proportions inside a square of that size; circle fills it.
  const s = circle ? box/Math.min(lw, lh) : box/Math.max(lw, lh), dw = circle ? box : lw*s, dh = circle ? box : lh*s;
  const m = u*.05, base = u*S.logoSize;
  let cx, cy;
  if(S.logoPos === 'custom'){ cx = S.logoX*W; cy = S.logoY*H; }
  else { const [px, py] = LOGO_SPOTS[S.logoPos] || LOGO_SPOTS.center; cx = m + base/2 + px*(W - 2*m - base); cy = m + base/2 + py*(H - 2*m - base); }
  x.save(); x.globalAlpha = S.logoOpacity*I.a; x.translate(cx, cy); if(I.r) x.rotate(I.r); x.scale(I.s, I.s);
  if(circle){ x.beginPath(); x.arc(0, 0, box/2, 0, Math.PI*2); x.clip(); x.drawImage(L, -lw*s/2, -lh*s/2, lw*s, lh*s); }
  else x.drawImage(L, -dw/2, -dh/2, dw, dh);
  x.restore();
}
function setSize(W, H){
  comp.width = W; comp.height = H; out.width = W; out.height = H; if(fx.ok) fx.resize(W, H); resizeMilk(W, H); fitPreview();
}
function previewSize(){ const [W, H] = dims(), sc = Math.min(2, 900/Math.max(W, H)); return [Math.round(W*sc/2)*2, Math.round(H*sc/2)*2]; }
function fitPreview(){
  const r = $('mon').getBoundingClientRect(), aw = r.width - 32, ah = r.height - 32; if(aw <= 0 || ah <= 0) return;
  const k = Math.min(aw/comp.width, ah/comp.height); out.style.width = Math.floor(comp.width*k) + 'px'; out.style.height = Math.floor(comp.height*k) + 'px';
}
let last = 0, EX = null, scrubbing = false, fxT = 0, clip = {start: 0, len: 0};
function frame(now){
  requestAnimationFrame(frame);
  if(EX) return;
  const dt = Math.min(.1, (now - last)/1000 || .016); last = now;
  const t = track ? cur() : now/1000;
  renderAll(t, dt, false);
  if(track){ $('time').textContent = fmt(t) + ' / ' + fmt(dur()); if(!scrubbing) $('scrub').value = Math.round(t/dur()*1000); }
  if(!EX && lyrics.length){ const li = lineAt(lyrics, t); if(li !== lyOn){ const ed = $('lyEdit'), old = ed.querySelector('.lyrow.on'); if(old) old.classList.remove('on'); const row = ed.querySelector(`[data-i="${li}"]`); if(row){ row.classList.add('on'); if(playing && !ed.contains(document.activeElement)){ const r = row.offsetTop - ed.offsetTop; if(r < ed.scrollTop || r > ed.scrollTop + ed.clientHeight - 40) ed.scrollTop = r - 40; } } lyOn = li; } }
  if(tap.on && tap.i < tap.lines.length){ const s = (tap.down ? 'Showing: ' : 'Hold for: ') + tap.lines[tap.i].slice(0, 40); if($('tapBtn').textContent !== s) $('tapBtn').textContent = s; }
}

/* ---------- lyrics ---------- */
let lyrics = [];
const tap = {on: false, i: 0, lines: [], out: [], down: false};
function applyLyrics(text){
  S.lrc = text; persist();
  lyrics = parseLRC(text);
  $('lyCount').textContent = lyrics.length ? `${lyrics.length} timed lines` : (plainLines(text).length ? 'not synced yet' : 'none');
  renderLyEdit();
}
// Save edited lines back to the LRC text (with word times) and redraw the line list.
function commitLyrics(){
  lyrics.sort((a, b) => a.t - b.t);
  const lrc = toLRC(lyrics); $('lrcText').value = lrc; S.lrc = lrc; persist();
  $('lyCount').textContent = lyrics.length ? `${lyrics.length} timed lines` : 'none';
  renderLyEdit();
}
const escA = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
let lyOn = -1;
function renderLyEdit(){
  lyOn = -1;
  $('lyEdit').innerHTML = lyrics.map((l, i) => `<div class="lyrow" data-i="${i}"><span class="tt"><button class="t" data-a="go" title="Jump here" aria-label="Line ${i + 1} at ${fmtT(l.t)}: jump here">${fmtT(l.t)}</button>${l.end != null ? `<button class="te" data-a="endclr" title="Ends at ${fmtT(l.end)}. Click to keep it up until the next line instead" aria-label="Line ${i + 1} ends at ${fmtT(l.end)}: clear the end">→ ${fmtT(l.end)}</button>` : `<span class="te none" title="Stays up until the next line">→ next</span>`}</span><input type="text" value="${escA(l.text)}" aria-label="Line ${i + 1} text"><span class="ops"><button data-a="here" title="Start this line at the playhead" aria-label="Start line ${i + 1} at the playhead">⤓</button><button data-a="end" title="End this line at the playhead" aria-label="End line ${i + 1} at the playhead">⤒</button><button data-a="dn" title="0.1 s earlier" aria-label="Line ${i + 1} earlier">−</button><button data-a="up" title="0.1 s later" aria-label="Line ${i + 1} later">+</button><button data-a="del" title="Delete line" aria-label="Delete line ${i + 1}">×</button></span></div>`).join('');
}
function shiftLine(l, t){ const d = t - l.t; l.t = Math.max(0, t); if(l.end != null) l.end = Math.max(l.t + .1, l.end + d); if(l.words) l.words.forEach(w => w.t = Math.max(0, w.t + d)); }
$('lyEdit').addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  const i = +b.closest('.lyrow').dataset.i, l = lyrics[i]; if(!l) return;
  const a = b.dataset.a;
  if(a === 'go'){ seek(l.t); return; }
  if(a === 'here') shiftLine(l, cur());
  if(a === 'end'){ const now = cur(); if(now <= l.t + .05){ status('Move the playhead past the start of that line first.'); return; } l.end = now; }
  if(a === 'endclr') delete l.end;
  if(a === 'dn') shiftLine(l, l.t - .1);
  if(a === 'up') shiftLine(l, l.t + .1);
  if(a === 'del') lyrics.splice(i, 1);
  commitLyrics();
});
$('lyEdit').addEventListener('change', e => {
  const inp = e.target.closest('input'); if(!inp) return;
  const l = lyrics[+inp.closest('.lyrow').dataset.i]; if(!l) return;
  const text = inp.value.replace(/\s+/g, ' ').trim(), ws = text.split(' ').filter(Boolean);
  // keep the word timing when the word count still matches (a spelling fix), otherwise spread it again
  l.words = l.words && l.words.length === ws.length ? l.words.map((w, k) => ({t: w.t, w: ws[k]})) : null;
  l.text = text; commitLyrics();
});
$('lyClear').onclick = () => { if(!lyrics.length || !confirm('Clear every timed line? Copy them as LRC first if you want to keep them.')) return; lyrics = []; commitLyrics(); lyStatus('Cleared. Listen and write will now write the words fresh.'); };
document.querySelectorAll('[data-tk]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.tk; S[k] = !S[k]; syncInputs(); persist(); }));
// A look sets the lyric font, animation and layout together, and turns lyrics on; nothing else changes.
$('lyLooks').addEventListener('click', e => {
  const b = e.target.closest('[data-look]'); if(!b) return; const L = LYRIC_LOOKS[+b.dataset.look];
  Object.assign(S, L.s, {lyricsOn: true}); document.fonts.load(`${fw(L.s.lyricFont)} 40px "${L.s.lyricFont}"`).catch(() => {});
  syncInputs(); persist(); status(`Lyric look: ${L.name}.`);
});
$('lyCentre').onclick = () => { S.lyricY = .5; syncInputs(); persist(); };
$('lyAdd').onclick = () => { const t = cur(); lyrics.push({t, text: 'New line', words: null}); commitLyrics(); const i = lyrics.findIndex(l => l.t === t && l.text === 'New line'); const inp = $('lyEdit').querySelector(`[data-i="${i}"] input`); if(inp){ inp.focus(); inp.select(); } };

// Automatic lyrics
let lyBusy = false;
const lyStatus = (t, p) => { $('lyStatus').textContent = t; $('lyBar').classList.toggle('hide', p == null); if(p != null) $('lyProg').style.width = (p*100).toFixed(1) + '%'; };
function lyDone(){ lyBusy = false; $('lyStop').classList.add('hide'); $('lyListen').disabled = false; }
$('lyListen').onclick = async () => {
  if(lyBusy) return;
  if(!track){ lyStatus('Load a track first.'); return; }
  // Lines already in the list (maybe edited) or pasted lyrics get timed to the vocal; with neither, it writes them out.
  const had = lyrics.length > 0, typed = had ? lyrics.map(l => l.text).filter(Boolean) : plainLines($('lrcText').value);
  lyBusy = true; $('lyStop').classList.remove('hide'); $('lyListen').disabled = true;
  try {
    const c = S.lyClipOnly ? clipWin() : {start: 0, len: track.buf.duration};
    lyStatus('Getting the vocal ready…', 0);
    const audio = await voiceAudio(track.buf, c.start, c.start + c.len);
    const raw = await transcribe(audio, {language: S.lyLang, onProgress: p => {
      if(p.phase === 'download') lyStatus(`Loading the listening model (first time only): ${(p.loaded/1048576).toFixed(0)} of ${(p.total/1048576).toFixed(0)} MB`, p.loaded/p.total);
      else lyStatus(p.text, null);
    }});
    const words = cleanWords(raw, c.start);
    if(!words.length){ lyStatus("Couldn't hear any words. Check the language, or paste your lyrics and try again."); return; }
    let lines = null, msg = '';
    if(typed.length){
      const al = alignLyrics(typed, words);
      if(al){ lines = al.lines; msg = `Timed your ${lines.length} lines to the vocal (${Math.round(al.matched*100)}% of words matched). Check the lines below.`; }
      else if(had){ lyStatus("What it heard didn't match your lines, so they're unchanged. Clear the lines first to have it write them fresh."); return; }
      else msg = "Your lyrics didn't line up with what it heard, so here's what it heard instead. ";
    }
    if(!lines){ lines = wordsToLines(words); msg += `Wrote ${lines.length} lines from the vocal. Check each one below: sung words are often misheard.`; }
    if(S.lyClipOnly && lyrics.length){ const end = c.start + c.len; lyrics = lyrics.filter(l => l.t < c.start || l.t >= end).concat(lines); }
    else lyrics = lines;
    S.lyricsOn = true; syncInputs(); commitLyrics(); lyStatus(msg);
  } catch(err){
    lyStatus(/terminated|stopped/i.test(err.message) ? 'Stopped.' : `Listening didn't work here: ${err.message}`);
  } finally { lyDone(); }
};
$('lyStop').onclick = () => { stopTranscribe(); lyStatus('Stopped.'); lyDone(); };

// Hold sync: press and hold (Space, or the Hold button) when a line starts, let go when it should
// leave the screen. The press is the line's start, the release its end.
function holdDown(){
  if(!tap.on || tap.down || tap.i >= tap.lines.length) return;
  tap.down = true; $('tapBtn').classList.add('down');
  tap.out.push({t: cur(), text: tap.lines[tap.i], words: null}); lyrics = tap.out.slice();
}
function holdUp(){
  if(!tap.on || !tap.down) return;
  tap.down = false; $('tapBtn').classList.remove('down');
  const l = tap.out[tap.out.length - 1]; l.end = Math.max(l.t + .1, cur()); tap.i++; lyrics = tap.out.slice();
  if(tap.i >= tap.lines.length) stopTap();
}
function stopTap(){
  if(tap.down) holdUp();
  tap.on = false; $('tapBtn').classList.add('hide'); $('tapStop').classList.add('hide'); $('tapStart').classList.remove('hide');
  if(tap.out.length){
    const left = tap.lines.slice(tap.i), lrc = toLRC(tap.out);
    // Stopped early: keep the unsynced lines as plain text under the timed ones so nothing is lost.
    $('lrcText').value = left.length ? lrc + '\n' + left.join('\n') : lrc; applyLyrics(lrc); S.lrc = $('lrcText').value; persist();
    status(left.length ? `Synced ${tap.out.length} of ${tap.lines.length} lines. The other ${left.length} are kept as plain text in the box below.` : `Synced ${tap.out.length} lines.`);
  }
}

/* ---------- export (WebCodecs via Mediabunny) ---------- */
let exports_ = [], MB = null;
const slugOf = () => (S.title || 'visualiser').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'visualiser';
// Video bitrate for a size. A fixed bitrate (not a quality level, which on some machines encodes at a
// constant quantiser and lets busy visuals like MilkDrop balloon) keeps file sizes predictable:
// about 11.6 Mbps at 1080p, 35 Mbps at 4K.
const vBitrate = (W, H) => Math.round(3e6*Math.pow(W*H/(1920*1080), .95)*(W*H >= 3840*2160 ? 3 : 3.86));
const estBytes = (W, H, len) => (vBitrate(W, H) + 192e3)*len/8*1.05;
// Browsers can't hold one file bigger than 4 GB in memory, and big ones strain the machine. Above
// this size the export is written straight to a file on disk instead (Chrome and Edge on a computer).
const STREAM_OVER = (window.__rvTest && window.__rvTest.streamOver) || 1.5*1024**3, MEM_LIMIT = 3.6*1024**3;
async function exportOne(W, H, fps, start, len, label, dest){
  const frames = Math.max(1, Math.round(len*fps));
  const vcodec = await MB.getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], {width: W, height: H});
  const acodec = await MB.getFirstEncodableAudioCodec(['aac', 'opus'], {numberOfChannels: track.buf.numberOfChannels, sampleRate: track.sr});
  if(!vcodec) throw new Error(`no video encoder for ${W}×${H}`);
  if(!acodec) throw new Error("this browser can't encode the sound into a video. On iPhone or iPad, update to iOS 26 or later, or export from a computer");
  setSize(W, H); an.reset(); bandAvg.clear(); reset2d(); reset3d(); if(fx.ok) fx.clearTrails(); pulse = 0; milkLoaded = null; manual = null;
  const t0 = performance.now();
  const name = `${slugOf()}-${W}x${H}.mp4`;
  // dest: a FileSystemFileHandle (or a folder handle for a batch) to write to as it encodes; none = in memory.
  let fh = null, writable = null;
  if(dest){ fh = dest.kind === 'directory' ? await dest.getFileHandle(name, {create: true}) : dest; writable = await fh.createWritable(); }
  const output = new MB.Output({
    // Written to disk, the index goes at the end (no second pass over a file that may be several GB);
    // players and upload sites handle that fine. In memory it goes at the front, as before.
    format: new MB.Mp4OutputFormat({fastStart: writable ? false : 'in-memory'}),
    target: writable ? new MB.StreamTarget(writable, {chunked: true, chunkSize: 16*1024*1024}) : new MB.BufferTarget()});
  try {
    const vs = new MB.CanvasSource(out, {codec: vcodec, bitrate: vBitrate(W, H), keyFrameInterval: 2});
    output.addVideoTrack(vs, {frameRate: fps});
    let as = null; if(acodec){ as = new MB.AudioBufferSource({codec: acodec, quality: MB.QUALITY_HIGH}); output.addAudioTrack(as); }
    await output.start();
    let sent = 0;
    const feed = async upTo => { while(as && sent < Math.min(len, upTo) - 1e-6){ const c = Math.min(1, len - sent); const b = sliceBuffer(track.buf, start + sent, c);
      if(S.fadeAudio && (S.fadeIn || S.fadeOut)){ const sr = b.sampleRate, win = {start, len};
        for(let ch = 0; ch < b.numberOfChannels; ch++){ const d = b.getChannelData(ch); for(let i = 0; i < d.length; i++) d[i] *= 1 - fadeAmt(start + sent + i/sr, win); } }
      await as.add(b); sent += c; } };
    for(let f = 0; f < frames; f++){
      if(EX.cancel) break;
      const tl = f/fps, t = start + tl; clip = {start, len};
      await feed(tl + 1);
      await seekVideos(t);
      renderAll(t, 1/fps, true);
      await vs.add(tl, 1/fps);
      if(f % 4 === 0){
        const el = (performance.now() - t0)/1000;
        $('prog').style.width = (f/frames*100).toFixed(1) + '%';
        status(`${label}Rendering ${fmt(tl)} of ${fmt(len)} · ${W}×${H} · ${(tl/Math.max(.01, el)).toFixed(1)}× real time`);
        await new Promise(r => setTimeout(r, 0));
      }
    }
    if(EX.cancel){ await output.cancel(); if(writable) try{ await writable.abort(); }catch(_){} return null; }
    await feed(len + 1);
    await output.finalize();
    // On disk the result is a File read lazily from disk, so preview and Download still work without
    // loading it into memory.
    const blob = writable ? await fh.getFile() : new Blob([output.target.buffer], {type: 'video/mp4'});
    return {blob, name, W, H, saved: !!writable, secs: (performance.now() - t0)/1000, codec: vcodec + (acodec ? '+' + acodec : '')};
  } catch(e){ try{ await output.cancel(); }catch(_){} if(writable) try{ await writable.abort(); }catch(_){} throw e; }
}
async function exportVideo(){
  if(EX){ EX.cancel = true; return; }
  if(!track){ status('Load a track first.'); return; }
  if(!window.VideoEncoder){ status("This window can't encode video. Open the app in the Claude desktop app or Chrome."); return; }
  const sizes = [...new Set([S.size, ...S.batch].map(z => capSize(...dims(z)).join('x')))], fps = +S.fps;
  const start = Math.max(0, Math.min(dur() - 1, +S.clipStart || 0)), len = S.clipLen > 0 ? Math.min(S.clipLen, dur() - start) : dur() - start;
  // Big exports go straight to disk. The save dialog has to open first, while the click still counts.
  const est = sizes.map(z => estBytes(...z.split('x').map(Number), len)), big = est.some(b => b > STREAM_OVER);
  const gb = b => (b/1024**3).toFixed(1) + ' GB';
  let dest = null;
  if(big && window.showSaveFilePicker){
    try {
      dest = sizes.length > 1 ? await window.showDirectoryPicker({id: 'rv-export', mode: 'readwrite'})
        : await window.showSaveFilePicker({id: 'rv-export', suggestedName: `${slugOf()}-${sizes[0]}.mp4`, types: [{description: 'MP4 video', accept: {'video/mp4': ['.mp4']}}]});
    } catch(e){ status(e && e.name === 'AbortError' ? 'Export cancelled.' : `Couldn't open a place to save it: ${e && e.message || e}`); return; }
  } else if(est.some(b => b > MEM_LIMIT)){
    status(`This export would be about ${gb(Math.max(...est))}, more than this browser can hold. Export from Chrome or Edge on a computer (it saves straight to disk), or pick a shorter clip or a smaller size.`); return;
  }
  try { MB = MB || await import('../vendor/mediabunny.min.mjs'); } catch(e){ status("Couldn't load the video encoder."); return; }
  try { await wmImg.decode(); } catch(e){}
  try { await Promise.all([S.font, S.lyricFont || S.font].map(f => document.fonts.load(`${fw(f)} 80px "${f}"`))); } catch(e){}
  pause(); EX = {cancel: false}; $('exp').textContent = 'Cancel export'; $('exp').classList.add('cancel'); $('exp').classList.remove('pri'); $('result').style.display = 'none';
  const done = [];
  try {
    for(let i = 0; i < sizes.length && !EX.cancel; i++){
      const [W, H] = sizes[i].split('x').map(Number);
      const r = await exportOne(W, H, fps, start, len, sizes.length > 1 ? `${i + 1} of ${sizes.length} · ` : '', dest);
      if(r) done.push(r);
    }
  } catch(e){ console.error(e); status('Export failed: ' + (e && e.message || e)); }
  const cancelled = EX.cancel;
  EX = null; clip = {start: 0, len: 0}; $('exp').textContent = 'Export MP4'; $('exp').classList.remove('cancel'); $('exp').classList.add('pri'); $('prog').style.width = '0';
  { const [pw, ph] = previewSize(); setSize(pw, ph); } an.reset(); milkLoaded = null;
  if(done.length){
    exports_ = done; drawResults();
    const total = done.reduce((a, r) => a + r.secs, 0);
    status(`${cancelled ? 'Stopped early. ' : ''}${done.length} file${done.length > 1 ? 's' : ''} in ${fmt(total)} · ${done.map(r => r.blob.size > 1024**3 ? gb(r.blob.size) : (r.blob.size/1048576).toFixed(1) + ' MB').join(', ')}${done.some(r => r.saved) ? ' · saved where you chose' : ''}.`);
  } else if(cancelled) status('Export cancelled.');
}
function drawResults(){
  const v = $('rv'); if(v.src) URL.revokeObjectURL(v.src); v.src = URL.createObjectURL(exports_[0].blob);
  $('resList').innerHTML = exports_.map((r, i) => `<div class="resrow"><span>${r.W}×${r.H} · ${(r.blob.size/1048576).toFixed(1)} MB</span><button class="btn" data-play="${i}">Preview</button><button class="btn pri" data-save="${i}">Save</button></div>`).join('');
  $('result').style.display = 'block'; $('hapOpt').classList.toggle('hide', !(desk && desk.fs)); $('hapSoon').classList.toggle('hide', !!(desk && desk.fs));
  $('saveMov').textContent = exports_.length > 1 ? 'Save all to Movies' : 'Save to Movies';
}
async function saveDl(i){
  const r = exports_[i]; if(!r) return;
  if(!dl){ const a = document.createElement('a'), url = URL.createObjectURL(r.blob); a.href = url; a.download = r.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 120000); status('Downloading ' + r.name); return; }
  try { await dl.save({filename: r.name, data: r.blob}); status('Saved ' + r.name); }
  catch(e){ status(e && e.code === 'declined' ? 'Save cancelled.' : "Couldn't save: " + (e && e.message || e)); }
}
async function findFF(){
  const r = await desk.childProcess.exec('for p in /opt/homebrew/bin/ffmpeg /usr/local/bin/ffmpeg "$HOME/.homebrew/bin/ffmpeg" "$(command -v ffmpeg)"; do [ -x "$p" ] && echo "$p" && break; done', {timeout: 10000});
  return r.stdout.trim().split('\n')[0] || null;
}
async function saveMov(){
  if(!exports_.length) return; const btn = $('saveMov'); btn.disabled = true;
  try {
    const home = await desk.os.homedir(), dir = `${home}/Movies/Revolt Visualiser`;
    await desk.fs.mkdir(dir, {recursive: true});
    let ff = null, last = '';
    for(const r of exports_){
      const p = `${dir}/${r.name}`; last = p;
      status(`Writing ${r.name}…`); await desk.fs.writeFile(p, new Uint8Array(await r.blob.arrayBuffer()));
      if($('optHap').checked){
        ff = ff || await findFF();
        if(!ff){ status('Saved. ffmpeg not found, so no HAP file. Install it with: brew install ffmpeg'); continue; }
        status(`Making HAP copy of ${r.name}…`);
        const x = await desk.childProcess.exec(`"${ff}" -y -i "${p}" -c:v hap -format hap -an "${p.replace(/\.mp4$/, '')}-hap.mov"`, {timeout: 1800000});
        if(x.code) throw new Error('HAP conversion failed (your ffmpeg may lack the HAP encoder): ' + x.stderr.slice(-200));
      }
    }
    status(`Saved to Movies › Revolt Visualiser${$('optHap').checked && ff ? ' with HAP copies' : ''}.`);
    desk.shell.showItemInFolder(last).catch(() => {});
  } catch(e){ status("Couldn't save: " + (e && e.message || e)); }
  btn.disabled = false;
}

/* ---------- droplr plan: watermark and 720p on Free ---------- */
const ENT = {unlimited: false, signedIn: false, plan: null, studio: false, ready: false};
const wmImg = new Image(); wmImg.src = 'icons/droplr-wordmark.png';
function watermark(x, W, H, u){
  const h = Math.max(14, u*.038), m = Math.max(8, u*.03), fs = h*.42;
  x.save(); x.font = `600 ${fs}px Inter, system-ui, sans-serif`; x.textBaseline = 'middle';
  const label = 'Powered by', lw = x.measureText(label).width, iw = wmImg.complete && wmImg.naturalWidth ? h*.62*wmImg.naturalWidth/wmImg.naturalHeight : x.measureText('droplr.fm').width;
  const pw = h*.45 + lw + h*.3 + iw + h*.45, X = W - pw - m, Y = H - h - m;
  x.globalAlpha = .9; x.fillStyle = 'rgba(8,7,12,.62)'; x.beginPath(); x.roundRect(X, Y, pw, h, h/2); x.fill();
  x.globalAlpha = 1; x.fillStyle = 'rgba(255,255,255,.82)'; x.fillText(label, X + h*.45, Y + h/2 + fs*.04);
  if(wmImg.complete && wmImg.naturalWidth) x.drawImage(wmImg, X + h*.45 + lw + h*.3, Y + h*.19, iw, h*.62);
  else { x.fillStyle = '#fff'; x.font = `800 ${fs*1.15}px Inter, sans-serif`; x.fillText('droplr.fm', X + h*.45 + lw + h*.3, Y + h/2); }
  x.restore();
}
function capSize(W, H){
  if(ENT.unlimited) return [W, H];
  const k = Math.min(1, 720/Math.min(W, H));
  return [Math.round(W*k/2)*2, Math.round(H*k/2)*2];
}
const onDroplr = /(^|\.)droplr\.fm$/.test(location.hostname) || location.pathname.startsWith('/visualiser');
function planUI(){
  const el = $('planLine'); if(!el) return;
  const top = EMBED ? ' target="_top"' : '';
  if(ENT.studio) el.textContent = 'Your studio copy: no limits.';
  else if(ENT.unlimited) el.textContent = `Unlocked with your droplr ${ENT.plan} plan: up to 4K, no mark unless you keep it.`;
  else el.innerHTML = `Free: exports up to 720p with a small \u201cPowered by droplr.fm\u201d mark. <a${top} href="${ENT.signedIn ? '/admin/settings/billing' : (onDroplr ? '/signup' : 'https://droplr.fm/signup')}">${ENT.signedIn ? 'Upgrade your droplr plan' : 'Get droplr'}</a> to remove it and unlock 1080p and 4K${ENT.signedIn ? '' : `, or <a${top} href="${onDroplr ? '/login' : 'https://droplr.fm/login'}">sign in</a>`}.`;
  $('keepMarkRow').classList.toggle('hide', !ENT.unlimited);
  const [W, H] = dims(), [w2, h2] = capSize(W, H);
  $('sizeNote').textContent = w2 !== W ? `Exports at ${w2} \u00d7 ${h2} on Free.` : S.size === 'custom' && (W !== +S.customW || H !== +S.customH) ? `Exports at ${W} \u00d7 ${H} (even numbers, 4K max).` : '';
}
async function loadEntitlement(){
  if(window.claude && /claude/.test(location.hostname + document.referrer)){ Object.assign(ENT, {unlimited: true, studio: true}); }
  else if(onDroplr){
    try { const r = await fetch('/api/visualiser/entitlement', {credentials: 'same-origin', cache: 'no-store'}); if(r.ok){ const j = await r.json(); Object.assign(ENT, {unlimited: !!j.unlimited, signedIn: !!j.signedIn, plan: j.plan}); } } catch(e){}
  }
  ENT.ready = true; planUI(); syncFavs();
}

/* ---------- call to action (droplr pre-save) ---------- */
let qrCache = {link: '', c: null};
function qrCanvas(link){
  if(qrCache.link === link && qrCache.c) return qrCache.c;
  const url = /^https?:\/\//i.test(link) ? link : 'https://' + link;
  const q = qrcode(0, 'M'); q.addData(url); q.make();
  const n = q.getModuleCount(), px = 8, pad = 3, c = document.createElement('canvas'); c.width = c.height = (n + pad*2)*px;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
  for(let r = 0; r < n; r++) for(let k = 0; k < n; k++) if(q.isDark(r, k)) x.fillRect((k + pad)*px, (r + pad)*px, px, px);
  qrCache = {link, c}; return c;
}
function cta(x, W, H, u, t){
  if(!S.ctaOn) return;
  let alpha = 1;
  if(S.ctaWhen === 'end'){
    const c = EX ? clip : {start: +S.clipStart || 0, len: S.clipLen > 0 ? S.clipLen : dur() - (+S.clipStart || 0)};
    const fromEnd = (c.start + c.len) - t; if(!track || fromEnd > 5) return; alpha = Math.min(1, (5 - fromEnd)/.4);
  }
  const wgt = fw(S.font), fs = u*.05, label = S.ctaText.toUpperCase(), y = S.textPos === 'top' ? H*.8 : H*.08;
  x.save(); x.globalAlpha = alpha; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `${wgt} ${fs}px "${S.font}", sans-serif`;
  const hasQR = S.ctaQR && S.ctaLink.replace(/^https?:\/\//, '').length > 10, maxw = hasQR ? W*.52 : W*.8;
  const tw = Math.min(maxw, x.measureText(label).width), ph = fs*1.6, pw = tw + fs*1.6;
  x.fillStyle = rgba(C1, 1); x.beginPath(); x.roundRect(W/2 - pw/2, y - ph/2, pw, ph, ph/2); x.fill();
  x.fillStyle = '#fff'; x.fillText(label, W/2, y + fs*.04, maxw);
  const sub = [S.ctaDate, S.ctaLink].filter(Boolean).join('  ·  ');
  if(sub){ x.font = `600 ${u*.03}px "Space Grotesk", sans-serif`; x.fillStyle = 'rgba(255,255,255,.9)'; x.shadowBlur = u*.015; x.shadowColor = 'rgba(0,0,0,.7)'; x.fillText(sub, W/2, y + ph*.5 + u*.035, hasQR ? W*.56 : W*.9); }
  if(hasQR){
    const q = qrCanvas(S.ctaLink.trim()), qs = Math.min(u*.17, W*.2), m = u*.035, qy = S.textPos === 'top' ? H - qs - m : m;
    x.shadowBlur = 0; x.drawImage(q, W - qs - m, qy, qs, qs);
  }
  x.restore();
}

/* ---------- track structure UI ---------- */
function showStructure(){
  if(!st){ $('stInfo').textContent = ''; $('drops').innerHTML = ''; return; }
  $('stInfo').textContent = `${st.bpm} BPM · ${st.drops.length ? st.drops.length + ' drop' + (st.drops.length > 1 ? 's' : '') + ' at ' + st.drops.map(fmt).join(', ') : 'no clear drops'}`;
  $('drops').innerHTML = `<button class="chip" data-at="0">Start</button>` + st.drops.map((d, i) => `<button class="chip" data-at="${Math.max(0, d - st.beat*4).toFixed(2)}">Drop ${i + 1} · ${fmt(d)}</button>`).join('');
}

/* ---------- templates ---------- */
const TEMPLATES = [
  {name: 'Halo centre', s: {size: '1920x1080', fps: '30', style: 'halo', haloColors: 'rainbow', haloLayers: 7, bgMirror: 'h', bgDrift: true, bgDim: .35, bgBlur: .1, dust: .55, glow: .25, showText: true, textPos: 'bottom', introLogo: 'pop', introText: 'rise', fadeIn: true, fadeOut: true, clipLen: 0, milkOn: false, ctaOn: false, batch: [], fx: {shake: .35, rgb: .2, vig: .35, flash: .35}}},
  {name: 'Release reel', s: {size: '1080x1920', fps: '30', style: 'halo', haloColors: 'brand', haloLayers: 6, dust: .4, introLogo: 'pop', introText: 'rise', fadeOut: true, c1: '#ff4d2e', c2: '#ffb347', bg: '#08080b', showText: true, textPos: 'bottom', clipLen: 15, milkOn: true, milkCycle: 'drops', milkOpacity: .55, milkMix: 'screen', ctaOn: false, batch: ['1080x1350', '1080x1080'], fx: {rgb: .25, grain: .15, vig: .45, flash: .6, shake: .2}}},
  {name: 'Presave', s: {size: '1080x1920', fps: '30', style: 'particles', showText: true, textPos: 'bottom', clipLen: 15, milkOn: false, ctaOn: true, ctaWhen: 'always', ctaQR: true, batch: [], fx: {vig: .4, grain: .1, flash: .5}}},
  {name: 'LED screen loop', s: {size: 'custom', fps: '30', style: 'tunnel', c1: '#e4242a', c2: '#ffffff', bg: '#000000', showText: false, lyricsOn: false, showBar: false, ctaOn: false, clipLen: 30, milkOn: false, batch: [], fx: {vig: .3, flash: .4}}},
  {name: 'YouTube full track', s: {size: '1920x1080', fps: '30', style: 'hills', showText: true, textPos: 'bottom', showBar: true, clipLen: 0, clipStart: 0, milkOn: true, milkCycle: 'b16', milkOpacity: .8, milkMix: 'source-over', ctaOn: false, batch: [], fx: {vig: .35, grain: .08}}},
  {name: 'Minimal line', s: {size: '1920x1080', fps: '30', style: 'line', showText: true, textPos: 'top', showTime: true, milkOn: false, ctaOn: false, clipLen: 0, batch: [], fx: {vig: .4, grain: .08, rays: .3}}},
  {name: 'Album card', s: {size: '1080x1920', fps: '30', style: 'card', showText: false, milkOn: true, milkCycle: 'b16', milkOpacity: .7, milkMix: 'source-over', bgBlur: .6, dust: .3, ctaOn: false, clipLen: 15, batch: ['1080x1350'], fx: {vig: .3}}},
  {name: 'Lyric video', s: {size: '1080x1920', fps: '30', style: 'wave', showText: true, textPos: 'top', lyricsOn: true, lyricStyle: 'karaoke', lyricY: .5, clipLen: 0, milkOn: true, milkCycle: 'b8', milkOpacity: .5, milkMix: 'screen', ctaOn: false, batch: [], fx: {vig: .5, grain: .1}}}];
let userTpl = store.get('rv-templates', []);
const KEEP = ['title', 'artist', 'lrc', 'milkSeed', 'clipStart', 'ctaLink', 'ctaDate'];
async function applyTemplate(i){
  const T = TEMPLATES.concat(userTpl)[i]; if(!T) return;
  const fxAll = Object.fromEntries(FXLIST.map(f => [f[0], 0]));
  for(const k of ['dust','bgMirror','bgDrift','showTime','title3d','introText','introLogo','fadeIn','fadeOut','fadeInLen','fadeOutLen','haloColors','haloLayers','showBar','lyricsOn','ctaOn','milkOn','glow','bgDim','bgBlur']) S[k] = DEF[k];
  for(const [k, v] of Object.entries(T.s)){ if(KEEP.includes(k)) continue; if(k === 'fx') S.fx = Object.assign(fxAll, v); else if(k === 'fxb') S.fxb = Object.assign({}, S.fxb, v); else S[k] = v; }
  if(S.size !== 'custom' && !SIZES.includes(S.size)){ const [w, hh] = String(S.size).split('x').map(Number); if(w && hh){ S.customW = w; S.customH = hh; } S.size = 'custom'; }
  S.batch = (S.batch || []).filter(z => z === 'custom' || SIZES.includes(z));
  { const [pw, ph] = previewSize(); setSize(pw, ph); }
  reset2d(); if(fx.ok) fx.clearTrails(); milkLoaded = null; manual = null;
  if(IS3D(S.style) && !ready3d()) await load3d();
  if(S.milkOn) startMilk();
  if(S.title3d) await loadTitle3d();
  syncInputs(); persist(); drawTemplates(i); status(`Template: ${T.name}.`);
}
function drawTemplates(active){
  $('tpls').innerHTML = TEMPLATES.concat(userTpl).map((T, i) => `<button class="chip" data-t="${i}" aria-pressed="${i === active}">${esc(T.name)}</button>`).join('');
}
function saveTemplate(){
  const name = $('tplName').value.trim() || `My template ${userTpl.length + 1}`;
  const s = JSON.parse(JSON.stringify(S)); for(const k of KEEP) delete s[k];
  userTpl.push({name, s}); store.set('rv-templates', userTpl); $('tplName').value = ''; drawTemplates(TEMPLATES.length + userTpl.length - 1); status(`Saved template "${name}".`);
}

/* ---------- UI ---------- */
function syncInputs(){
  document.querySelectorAll('[data-k]').forEach(el => {
    const k = el.dataset.k; if(el.type === 'checkbox') el.checked = !!S[k]; else el.value = S[k];
    const o = el.parentElement.querySelector('output'); if(o) o.textContent = (+S[k]).toFixed(k === 'bars' || k === 'haloLayers' ? 0 : 2);
  });
  document.querySelectorAll('[data-fx]').forEach(el => { const k = el.dataset.fx; el.value = S.fx[k]; el.parentElement.querySelector('output').textContent = S.fx[k] ? (+S.fx[k]).toFixed(2) : 'off'; });
  document.querySelectorAll('[data-fxb]').forEach(el => { el.checked = !!S.fxb[el.dataset.fxb]; });
  document.querySelectorAll('#styles button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === S.style));
  document.querySelectorAll('[data-tk]').forEach(b => b.setAttribute('aria-pressed', !!S[b.dataset.tk]));
  document.querySelectorAll('[data-show]').forEach(el => el.classList.toggle('hide', !el.dataset.show.split('|').some(k => S[k])));
  // data-when="key=value" or "key!=value": show only while a setting has (or hasn't) that value
  document.querySelectorAll('[data-when]').forEach(el => { const [, k, neg, v] = el.dataset.when.match(/^(\w+)(!?)=(.*)$/); el.classList.toggle('hide', (String(S[k]) === v) === !!neg); });
  document.querySelectorAll('[data-timing]').forEach(g => { const p = g.dataset.timing, r = S[p + 'Timing'] === 'range';
    g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S[p + 'Timing']));
    document.querySelectorAll(`[data-range="${p}"]`).forEach(el => el.classList.toggle('hide', !r)); });
  { const shuf = S.milkCycle && S.milkCycle !== '0'; if(shuf) S.milkEvery = S.milkCycle;
    document.querySelectorAll('#milkMode button').forEach(b => { const on = (b.dataset.m === 'shuffle') === !!shuf; b.setAttribute('aria-pressed', on); b.setAttribute('aria-checked', on); });
    $('milkEvery').value = S.milkEvery; $('milkEveryRow').classList.toggle('hide', !shuf); $('milkReseedRow').classList.toggle('hide', !shuf); $('milkFavOnlyRow').classList.toggle('hide', !shuf);
    $('milkModeNote').textContent = shuf ? 'Starts on the preset you pick, then shuffles to random presets for the rest of the video. Exports follow the same sequence as the preview.' : 'The preset you pick plays for the whole video.'; }
  document.querySelectorAll('#lens button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.l === +S.clipLen));
  $('customSize').classList.toggle('hide', S.size !== 'custom' && !S.batch.includes('custom'));
  document.querySelectorAll('[data-batch]').forEach(el => { el.checked = S.batch.includes(el.dataset.batch); el.disabled = el.dataset.batch === S.size; });
  const all = LOOKS.concat(looks);
  document.querySelectorAll('#looks button').forEach(b => { const L = all[b.dataset.i]; b.setAttribute('aria-pressed', L.c1 === S.c1 && L.c2 === S.c2 && L.bg === S.bg); });
}
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
function drawLooks(){ $('looks').innerHTML = LOOKS.concat(looks).map((L, i) => `<button class="chip" data-i="${i}"><i style="background:linear-gradient(135deg,${esc(L.c1)},${esc(L.c2)})"></i>${esc(L.name)}</button>`).join(''); syncInputs(); }
$('styles').innerHTML = STYLES.map(([k, n, svg, is3]) => `<button data-s="${k}"><svg viewBox="0 0 28 20">${svg}</svg>${n}${is3 ? '<b>3D</b>' : ''}</button>`).join('');
$('lens').innerHTML = [[15, '15s'], [30, '30s'], [60, '60s'], [0, 'Full']].map(([l, n]) => `<button class="chip" data-l="${l}">${n}</button>`).join('');
$('fxBody').insertAdjacentHTML('beforeend', FXLIST.map(([k, n]) => `<div class="fxrow"><span>${n}</span><span style="display:flex;gap:8px;align-items:center"><input type="range" data-fx="${k}" min="0" max="1" step=".05" aria-label="${n}"><output style="font-size:12px;color:var(--dim);width:30px;text-align:right">off</output></span><label><input type="checkbox" data-fxb="${k}">beat</label></div>`).join(''));

document.querySelectorAll('[data-k]').forEach(el => el.addEventListener('input', () => {
  const k = el.dataset.k;
  S[k] = el.type === 'checkbox' ? el.checked : (el.type === 'range' || el.type === 'number') ? +el.value : el.value;
  if(k === 'size' || k === 'customW' || k === 'customH'){ const [pw, ph] = previewSize(); setSize(pw, ph); planUI(); }
  if(k === 'font' || k === 'lyricFont'){ const f = S[k] || S.font; document.fonts.load(`${fw(f)} 40px "${f}"`).catch(() => {}); }
  if(k === 'milkOn' && S.milkOn) startMilk();
  if(k === 'title3d' && S.title3d) loadTitle3d().then(ok => { if(!ok) status("3D titles need WebGL, which isn't available here."); });
  syncInputs(); persist();
}));
document.querySelectorAll('[data-fx]').forEach(el => el.addEventListener('input', () => { S.fx[el.dataset.fx] = +el.value; if(el.dataset.fx === 'trails' && fx.ok) fx.clearTrails(); syncInputs(); persist(); }));
document.querySelectorAll('[data-fxb]').forEach(el => el.addEventListener('change', () => { S.fxb[el.dataset.fxb] = el.checked; persist(); }));
$('fxReset').onclick = () => { for(const [k] of FXLIST) S.fx[k] = 0; syncInputs(); persist(); };
$('fxRand').onclick = () => { for(const [k] of FXLIST) S.fx[k] = 0; const picks = FXLIST.map(f => f[0]).filter(k => k !== 'mono').sort(() => Math.random() - .5).slice(0, 3); for(const k of picks) S.fx[k] = +(0.2 + Math.random()*.5).toFixed(2); syncInputs(); persist(); };
$('styles').addEventListener('click', async e => {
  const b = e.target.closest('button'); if(!b) return; S.style = b.dataset.s; reset2d(); syncInputs(); persist();
  if(IS3D(S.style) && !ready3d()){ $('s3note').textContent = 'Loading 3D engine…'; const ok = await load3d(); $('s3note').textContent = ok ? '' : "3D styles need WebGL, which isn't available here."; }
});
$('lens').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; S.clipLen = +b.dataset.l; syncInputs(); persist(); });
$('looks').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; const L = LOOKS.concat(looks)[b.dataset.i]; Object.assign(S, {c1: L.c1, c2: L.c2, bg: L.bg}); syncInputs(); persist(); });
$('saveLook').onclick = () => { looks.push({name: 'Look ' + (looks.length + 1), c1: S.c1, c2: S.c2, bg: S.bg}); store.set('rv-looks', looks); drawLooks(); status('Look saved.'); };
$('play').onclick = () => { if(tap.on) return; if(!track){ $('aIn').click(); return; } playing ? pause() : play(); };
$('scrub').addEventListener('input', () => { scrubbing = true; if(track) $('time').textContent = fmt($('scrub').value/1000*dur()) + ' / ' + fmt(dur()); });
$('scrub').addEventListener('change', () => { scrubbing = false; if(track) seek($('scrub').value/1000*dur()); });
// iPhone and iPad: the Files picker greys out anything whose type it can't map from `accept`
// (.lrc, .json, and some audio). There, let any file be picked and check it after choosing.
// Old links and bookmarks end in /index.html; show the folder address instead (same page, no reload).
if(!EMBED && /\/index\.html$/.test(location.pathname)) try { history.replaceState(history.state, '', location.pathname.replace(/index\.html$/, '') + location.search + location.hash); } catch(e){}
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if(IOS) for(const id of ['aIn', 'lotIn', 'lrcIn']) $(id).removeAttribute('accept');
const pick = (btn, input, fn) => { $(btn).onclick = () => $(input).click(); $(input).onchange = e => { const f = e.target.files[0]; if(f) fn(f); e.target.value = ''; }; };
pick('aBtn', 'aIn', loadAudio);
pick('bgBtn', 'bgIn', f => loadMedia(f, 'bg', 'bgName'));
pick('lgBtn', 'lgIn', f => loadMedia(f, 'logo', 'lgName'));
$('lgCentre').onclick = () => { S.logoPos = 'custom'; S.logoX = .5; S.logoY = .5; syncInputs(); persist(); };
pick('ovBtn', 'ovIn', f => loadMedia(f, 'ov', 'ovName'));
pick('lrcBtn', 'lrcIn', async f => { const t = await f.text(); $('lrcText').value = t; applyLyrics(t); });
const clr = (slot, nameEl) => () => { const m = media[slot]; if(m && m.v){ m.v.pause(); m.v.removeAttribute('src'); } media[slot] = null; orig[slot] = null; $(nameEl).textContent = 'None'; };
document.querySelectorAll('[data-here]').forEach(b => b.addEventListener('click', () => {
  const [p, what] = b.dataset.here.split(':'), now = +(track ? cur() : 0).toFixed(2);
  if(what === 'start'){ S[p + 'Start'] = now; if(+S[p + 'Len'] > 0 && now >= +S[p + 'Start'] + +S[p + 'Len']) S[p + 'Len'] = 0; }
  else { const st = +S[p + 'Start'] || 0; S[p + 'Len'] = Math.max(0, +(now - st).toFixed(2)); }
  S[p + 'Timing'] = 'range'; syncInputs(); persist();
}));
document.querySelectorAll('[data-timing]').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; S[g.dataset.timing + 'Timing'] = b.dataset.v; syncInputs(); persist(); }));
$('lotBtn').onclick = () => $('lotIn').click();
$('lotIn').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if(!f) return;
  try { lot = await loadLottie(await f.text()); $('lotName').textContent = f.name; status(`Lottie loaded · ${lot.w}×${lot.h}, ${(lot.frames/lot.fr).toFixed(1)} s loop.`); }
  catch(err){ status(err.message || "Couldn't read that Lottie file."); } };
$('lotClr').onclick = () => { if(lot){ try{ lot.anim.destroy(); }catch(_){} } lot = null; $('lotName').textContent = 'None'; };
$('lgCrop').onclick = () => recrop('logo'); $('bgCrop').onclick = () => recrop('bg'); $('ovCrop').onclick = () => recrop('ov');
$('previewIntro').onclick = () => { if(!track){ status('Load a track first.'); return; } seek(+S.clipStart || 0); if(!playing) play(); };
$('bgClr').onclick = clr('bg', 'bgName'); $('lgClr').onclick = () => { dropLogoVideo(); clr('logo', 'lgName')(); }; $('ovClr').onclick = clr('ov', 'ovName');
$('lrcApply').onclick = () => applyLyrics($('lrcText').value);
$('lrcCopy').onclick = () => { const t = lyrics.length ? toLRC(lyrics) : $('lrcText').value; navigator.clipboard.writeText(t).then(() => status('LRC copied.'), () => status("Couldn't copy.")); };
$('tapStart').onclick = () => {
  if(!track){ status('Load a track first.'); return; }
  // Re-sync the lines already in the list, or the pasted lyrics if there are none yet.
  const loose = $('lrcText').value.split(/\r?\n/).filter(s => s.trim() && !/^\s*\[/.test(s)).map(s => s.replace(WSTAMP, '').trim());
  const lines = lyrics.length ? lyrics.map(l => l.text).filter(Boolean).concat(loose) : plainLines($('lrcText').value);
  if(!lines.length){ status('Paste the lyrics first, one line per row.'); return; }
  Object.assign(tap, {on: true, i: 0, lines, out: []}); lyrics = [];
  $('tapBtn').classList.remove('hide'); $('tapStop').classList.remove('hide'); $('tapStart').classList.add('hide');
  seek(0); play(); status('Hold Space (or the Hold button) while each line is sung. Let go when it should disappear.');
};
$('tapStop').onclick = () => { pause(); stopTap(); };
$('tapBtn').addEventListener('pointerdown', e => { e.preventDefault(); $('tapBtn').setPointerCapture(e.pointerId); holdDown(); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => $('tapBtn').addEventListener(ev, () => holdUp()));
$('tapBtn').addEventListener('contextmenu', e => e.preventDefault());
$('exp').onclick = exportVideo; $('saveMov').onclick = saveMov;
$('resList').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return;
  if(b.dataset.save) saveDl(+b.dataset.save);
  if(b.dataset.play){ const v = $('rv'); URL.revokeObjectURL(v.src); v.src = URL.createObjectURL(exports_[+b.dataset.play].blob); v.play().catch(() => {}); } });
$('creditsBtn').onclick = () => $('credits').showModal(); $('credClose').onclick = () => $('credits').close();
document.addEventListener('keydown', e => {
  if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if(e.code === 'Space' && tap.on){ e.preventDefault(); if(!e.repeat) holdDown(); return; }
  if(e.code === 'Space' && e.target.tagName !== 'BUTTON'){ e.preventDefault(); $('play').click(); }
  if(S.milkOn && milkReady() && (e.code === 'BracketRight' || e.code === 'BracketLeft')) nextMilk(e.code === 'BracketRight' ? 1 : -1);
  if(S.milkOn && milkReady() && e.code === 'KeyF' && !e.metaKey && !e.ctrlKey){ toggleFav(milkLoaded || S.milkPreset); status(milkFavs.has(milkLoaded || S.milkPreset) ? 'Added to favourites.' : 'Removed from favourites.'); }
});
document.addEventListener('keyup', e => { if(e.code === 'Space' && tap.on){ e.preventDefault(); holdUp(); } });
window.addEventListener('blur', () => holdUp());
const mon = $('mon');
['dragenter', 'dragover'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); mon.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); if(ev === 'drop' || !e.relatedTarget) mon.classList.remove('over'); }));
document.addEventListener('drop', async e => {
  const f = e.dataTransfer && e.dataTransfer.files[0]; if(!f) return;
  if(/\.lrc$/i.test(f.name)){ const t = await f.text(); $('lrcText').value = t; applyLyrics(t); }
  else if(f.type.startsWith('audio') || /\.(wav|mp3|aiff?|m4a|flac|ogg)$/i.test(f.name)) loadAudio(f);
  else if(f.type.startsWith('video')) loadMedia(f, 'bg', 'bgName');
  else if(f.type.startsWith('image')) loadMedia(f, media.logo ? 'bg' : 'logo', media.logo ? 'bgName' : 'lgName');
});


$('tpls').addEventListener('click', e => { const b = e.target.closest('button'); if(b) applyTemplate(+b.dataset.t); });
$('tplSave').onclick = saveTemplate;
$('drops').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; S.clipStart = +b.dataset.at; syncInputs(); persist(); seek(S.clipStart); });
document.querySelectorAll('[data-batch]').forEach(el => el.addEventListener('change', () => { const z = el.dataset.batch; S.batch = S.batch.filter(x => x !== z); if(el.checked) S.batch.push(z); syncInputs(); persist(); }));
$('milkMode').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; S.milkCycle = b.dataset.m === 'shuffle' ? (S.milkEvery || 'b8') : '0'; manual = null; milkLoaded = null; syncInputs(); persist(); });
$('milkEvery').addEventListener('change', e => { S.milkEvery = e.target.value; S.milkCycle = S.milkEvery; manual = null; syncInputs(); persist(); });
$('milkReseed').onclick = () => { S.milkSeed = Math.floor(Math.random()*1e9); manual = null; persist(); status('New preset sequence.'); };

/* ---------- MilkDrop UI ---------- */
let milkView = 'all';
function markMilk(){
  const cur = milkLoaded || S.milkPreset;
  document.querySelectorAll('#milkList .prow').forEach(r => r.querySelector('.pn').setAttribute('aria-current', r.dataset.n === cur));
  const on = milkFavs.has(cur), b = $('milkFavCur');
  b.textContent = on ? '★ Favourited' : '☆ Favourite this'; b.setAttribute('aria-pressed', on);
}
function drawMilkList(){
  const q = $('milkSearch').value.trim().toLowerCase();
  const names = milkNames().filter(n => (!q || n.toLowerCase().includes(q)) && (milkView !== 'favs' || milkFavs.has(n)));
  const nFav = milkNames().filter(n => milkFavs.has(n)).length;
  $('milkFavCount').textContent = nFav ? `(${nFav})` : '';
  document.querySelectorAll('#milkView button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === milkView));
  const empty = milkView === 'favs' && !q ? 'No favourites yet. Tap the star next to a preset to keep it here.' : 'No presets match.';
  $('milkList').innerHTML = names.slice(0, 600).map(n => { const f = milkFavs.has(n);
    return `<div class="prow" data-n="${esc(n)}"><button class="pn" role="option" title="${esc(n)}">${esc(n)}</button><button class="pf${f ? ' on' : ''}" aria-pressed="${f}" aria-label="${f ? 'Remove from' : 'Add to'} favourites: ${esc(n)}" title="${f ? 'Remove from favourites' : 'Add to favourites'}">${f ? '★' : '☆'}</button></div>`; }).join('') || `<p class="note" style="padding:8px 10px">${empty}</p>`;
  markMilk();
}
function toggleFav(n){
  if(!n) return;
  if(milkFavs.has(n)) milkFavs.delete(n); else milkFavs.add(n);
  saveFavs(); manual = null;
  const top = $('milkList').scrollTop; drawMilkList(); $('milkList').scrollTop = top;
}
async function startMilk(){
  if(milkReady()) return;
  $('milkNote').textContent = 'Loading MilkDrop presets…';
  try {
    const [W, H] = [comp.width, comp.height];
    const names = await loadMilk(ensureCtx(), W, H);
    $('milkNote').textContent = `${names.length} presets. Use [ and ] to step through them, and F to favourite the one playing.`;
    $('milkCount').textContent = `${names.length} presets`; $('milkUI').classList.remove('hide');
    if(!names.includes(S.milkPreset)) S.milkPreset = names[Math.floor(Math.random()*names.length)];
    drawMilkList(); persist();
  } catch(e){ console.error(e); $('milkNote').textContent = "MilkDrop couldn't start here: " + (e && e.message || e); }
}
$('milkSearch').addEventListener('input', drawMilkList);
$('milkList').addEventListener('click', e => {
  const b = e.target.closest('button'), r = e.target.closest('.prow'); if(!b || !r) return;
  if(b.classList.contains('pf')) toggleFav(r.dataset.n); else pickMilk(r.dataset.n);
});
$('milkView').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; milkView = b.dataset.v; drawMilkList(); });
$('milkFavCur').onclick = () => toggleFav(milkLoaded || S.milkPreset);
$('milkPrev').onclick = () => nextMilk(-1); $('milkNext').onclick = () => nextMilk(1); $('milkRand').onclick = () => nextMilk(0, true);

/* ---------- Claude app: install, Dock icon, saving ---------- */
let desk = null, dl = null;
function drawIcon(){
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#0d0c13'; x.beginPath(); x.roundRect(8, 8, 240, 240, 54); x.fill(); x.lineCap = 'round'; x.lineWidth = 9;
  for(let k = 0; k < 28; k++){ const a = k/28*Math.PI*2 - Math.PI/2, len = 22 + 34*Math.abs(Math.sin(k*1.7)), t = Math.abs(k - 14)/14;
    x.strokeStyle = rgba(mix([30,215,96], [165,242,48], t), 1); x.beginPath(); x.moveTo(128 + Math.cos(a)*62, 128 + Math.sin(a)*62); x.lineTo(128 + Math.cos(a)*(62 + len), 128 + Math.sin(a)*(62 + len)); x.stroke(); }
  x.fillStyle = '#1ed760'; x.beginPath(); x.arc(128, 128, 46, 0, Math.PI*2); x.fill();
  x.fillStyle = '#03140a'; x.beginPath(); x.moveTo(116, 108); x.lineTo(146, 128); x.lineTo(116, 148); x.closePath(); x.fill();
  return c.toDataURL('image/png');
}
(async () => {
  const c = window.claude; if(!c || !c.use) return;
  [dl, desk] = await Promise.all([c.use('downloads').catch(() => null), c.use('desktop').catch(() => null)]);
  if(desk && desk.fs){
    $('hdr').classList.add('mac'); $('saveMov').classList.remove('hide');
    desk.app.dock.setIcon(drawIcon()).catch(() => {});
    desk.window.setOptions({titleBarStyle: 'hiddenInset', dragHeight: 48, minWidth: 960, minHeight: 640, backgroundColor: '#08070c'}).catch(() => {});
  } else if(desk && desk.install){
    const btn = $('install');
    const offer = st => { if(st === 'opened' || st === 'cancelled') return; const open = st === 'installed' && desk.install.open;
      if(open || st === 'available'){ btn.textContent = open ? 'Open Mac app' : 'Install as Mac app'; btn.classList.remove('hide'); btn.onclick = () => desk.install[open ? 'open' : 'request']().then(offer, () => {}); }
      else btn.classList.add('hide'); };
    offer(await desk.install.state().catch(() => 'unavailable'));
  }
})();

/* ---------- web: install prompt, offline cache, browser check ---------- */
let pwaPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pwaPrompt = e; const b = $('install'); b.textContent = 'Install app'; b.classList.remove('hide'); b.onclick = async () => { pwaPrompt.prompt(); await pwaPrompt.userChoice.catch(() => {}); pwaPrompt = null; b.classList.add('hide'); }; });
if('serviceWorker' in navigator && location.protocol === 'https:' && !onDroplr && !/claude\.ai|claudeusercontent/.test(location.host)) navigator.serviceWorker.register('sw.js').catch(() => {});
{
  const ua = navigator.userAgent, safari = /^((?!chrome|chromium|android|crios|edg).)*safari/i.test(ua), small = Math.min(screen.width, screen.height) < 700;
  let gl2 = false; try { gl2 = !!document.createElement('canvas').getContext('webgl2'); } catch(e){}
  const msg = !window.VideoEncoder || !gl2 ? "This browser can't run everything here. Use Chrome or Edge on a computer for MilkDrop, effects and export."
    : safari ? 'Safari may struggle with MilkDrop and export. Chrome or Edge on a computer works best.'
    : small ? 'Revolt Visualiser is built for a computer screen. It works on phones, but a laptop is much nicer.' : '';
  if(msg){ $('notice').textContent = msg; $('notice').classList.remove('hide'); }
}

/* ---------- start ---------- */
loadEntitlement();
initHelp();
$('tourBtn').onclick = startTour; $('tourBtn2').onclick = startTour;
if(!toured()) setTimeout(() => { if(!EX && !document.querySelector('dialog[open]')) startTour(); }, 1200);
new ResizeObserver(fitPreview).observe(mon);
{ const [pw, ph] = previewSize(); setSize(pw, ph); }
$('lrcText').value = S.lrc; applyLyrics(S.lrc);
drawLooks(); drawTemplates(-1); showStructure();
if(IS3D(S.style)) load3d();
if(S.title3d) loadTitle3d();
if(S.milkOn) startMilk();
document.fonts.load(`${fw(S.font)} 40px "${S.font}"`).catch(() => {});
if(!fx.ok) $('fxBody').insertAdjacentHTML('afterbegin', '<p class="note">Effects need WebGL2, which isn\'t available here.</p>');
requestAnimationFrame(frame);
window.__rv = {S, renderAll, exportVideo, syncInputs, applyTemplate: n => applyTemplate(n), get exports(){ return exports_; }, get st(){ return st; }, get milk(){ return milkLoaded; }, persist};
