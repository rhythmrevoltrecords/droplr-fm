// Timed lyrics: LRC parse/write, tap-to-sync, and drawing.
import { fw } from './fonts.js';
import { fontStr, drawStyled } from './textstyle.js';
import { LYRIC_ANIMS, scrambleChar } from './lyricfx.js';
// Enhanced-LRC word stamps, e.g. <01:02.34>. Only these are removed from lyric text: anything else
// in angle brackets is the user's own words and is kept (text only ever reaches the canvas or
// escaped attributes, never innerHTML).
export const WSTAMP = /<\d+:\d+(?:[.:]\d+)?>/g;
export function parseLRC(text){
  const out = []; let offset = 0;
  for(const raw of String(text).split(/\r?\n/)){
    const off = raw.match(/^\[offset:\s*([+-]?\d+)\]/i); if(off){ offset = +off[1]/1000; continue; }
    const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
    if(!stamps.length) continue;
    const body = raw.replace(/\[[^\]]*\]/g, '');
    const wt = [...body.matchAll(/<(\d+):(\d+(?:\.\d+)?)>\s*([^<]*)/g)].map(w => ({t: +w[1]*60 + parseFloat(w[2]) - offset, w: w[3].trim()})).filter(w => w.w);
    const words = body.replace(WSTAMP, '').replace(/\s+/g, ' ').trim();
    for(const s of stamps) out.push({t: +s[1]*60 + parseFloat(s[2].replace(':', '.')) - offset, text: words, words: wt.length ? wt : null});
  }
  out.sort((a, b) => a.t - b.t);
  // A timed line with no words is the usual LRC way to clear the screen: read it as the end of the
  // line before it, rather than as a line of its own.
  const lines = [];
  for(const l of out){
    if(l.text){ lines.push(l); continue; }
    const prev = lines[lines.length - 1];
    if(prev && prev.end == null && l.t > prev.t) prev.end = l.t;
  }
  return lines;
}
export const plainLines = text => String(text).split(/\r?\n/).map(s => s.replace(/\[[^\]]*\]/g, '').replace(WSTAMP, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
const stamp = t => { t = Math.max(0, t); const m = Math.floor(t/60), s = t - m*60; return `[${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}]`; };
const wstamp = t => stamp(t).replace('[', '<').replace(']', '>');
// Word times are kept as enhanced LRC (<mm:ss.xx> word) so karaoke timing survives a save and reload.
// A line's end is written as an empty timed line after it (skipped when the next line starts right away).
export const toLRC = lines => lines.map((l, i) => {
  const body = stamp(l.t) + (l.words && l.words.length ? l.words.map(w => `${wstamp(w.t)} ${w.w}`).join(' ') : l.text);
  const next = lines[i + 1];
  return l.end != null && l.end > l.t && (!next || next.t - l.end > .04) ? body + '\n' + stamp(l.end) : body;
}).join('\n');
export const fmtT = t => { t = Math.max(0, t); const m = Math.floor(t/60), s = t - m*60; return `${m}:${s.toFixed(2).padStart(5, '0')}`; };
export function lineAt(lines, t){ let i = -1; for(let k = 0; k < lines.length; k++){ if(lines[k].t <= t) i = k; else break; } return i; }

function wrap(x, text, max){
  const words = text.split(/\s+/), rows = []; let cur = '';
  for(const w of words){ const tryS = cur ? cur + ' ' + w : w; if(x.measureText(tryS).width > max && cur){ rows.push(cur); cur = w; } else cur = tryS; }
  if(cur) rows.push(cur); return rows;
}

// When a line stops being "on": its held end, else when the next line starts, else 6 s after it began.
function endOf(lines, i){
  const L = lines[i], next = lines[i + 1];
  return L.end != null && L.end > L.t ? L.end : next ? next.t : L.t + 6;
}
let canBlur = null;
const lyricCase = (S, s) => { const c = S.lyricCase || 'follow'; return c === 'upper' || (c === 'follow' && S.upper) ? s.toUpperCase() : c === 'lower' ? s.toLowerCase() : s; };

export function drawLyrics(x, W, H, u, t, lines, S, F){
  if(!S.lyricsOn || !lines.length) return;
  const A = LYRIC_ANIMS[S.lyricAnim] || LYRIC_ANIMS.fade, sp = Math.max(.25, +S.lyricAnimSpeed || 1);
  const outDur = S.lyricExit === 'none' ? 0 : (S.lyricExit === 'fade' ? .3 : A.outDur)/sp;
  const i = lineAt(lines, t); if(i < 0) return;
  if(canBlur === null){ try { x.save(); x.filter = 'blur(1px)'; canBlur = x.filter === 'blur(1px)'; x.restore(); } catch(e){ canBlur = false; } }
  // The line on now, plus the one before it while it's still on its way out.
  const show = [];
  if(i >= 1){ const e = endOf(lines, i - 1); if(t >= e && t < e + outDur) show.push(i - 1); }
  { const e = endOf(lines, i); if(lines[i].text && t < e + outDur) show.push(i); }
  for(const k of show) drawLine(x, W, H, u, t, lines, k, S, F, A, sp, outDur);
}

function drawLine(x, W, H, u, t, lines, li, S, F, A, sp, outDur){
  const L = lines[li], next = lines[li + 1], end = endOf(lines, li), leaving = t >= end;
  const font = S.lyricFont || S.font, fs = u*.06*S.lyricSize, max = W*.84, lh = fs*1.15;
  const st = {b: S.lyricB, i: S.lyricI, u: S.lyricU}, kara = S.lyricStyle === 'karaoke';
  x.save();
  x.font = fontStr(font, fs, st); x.textBaseline = 'middle'; x.textAlign = 'center';
  const txt = lyricCase(S, L.text), rows = wrap(x, txt, max);
  const preview = S.lyricStyle === 'line' && next && next.text && !leaving;
  const lyH = (rows.length + (preview ? .7 : 0))*lh, yc = Math.max(lyH/2 + u*.03, Math.min(H - lyH/2 - u*.03, H*(S.lyricY == null ? .5 : +S.lyricY)));
  const y0 = yc - (rows.length - 1)*lh/2;
  // Word timings: from the lyrics (Listen and write, or enhanced LRC), else spread by word length.
  const words = txt.split(/\s+/).filter(Boolean), span = Math.max(.3, end - L.t);
  let times = L.words && L.words.length === words.length ? L.words.map(w => w.t) : null;
  if(!times){ const tot = words.reduce((a, w) => a + w.length + 1, 0); let acc = 0; times = words.map(w => { const tt = L.t + acc/tot*span*.92; acc += w.length + 1; return tt; }); }
  const wordEnd = k => k + 1 < times.length ? times[k + 1] : L.t + span;
  // Lay out the units: rows, words or letters, each with its centre.
  const unit = A.unit, units = [], space = x.measureText(' ').width;
  let wi = 0;
  rows.forEach((r, ri) => {
    const y = y0 + ri*lh, rw = r.split(' '), total = x.measureText(r).width, left = W/2 - total/2;
    if(unit === 'line'){ units.push({text: r, cx: W/2, cy: y, w: total, word: wi, nw: rw.length, row: ri, left}); wi += rw.length; return; }
    let px = left;
    for(const w of rw){
      const ww = x.measureText(w).width;
      if(unit === 'char'){
        for(let c = 0; c < w.length; c++){
          const a = x.measureText(w.slice(0, c)).width, b = x.measureText(w.slice(0, c + 1)).width;
          units.push({text: w[c], cx: px + (a + b)/2, cy: y, w: b - a, word: wi, ci: c, wl: w.length, row: ri, rowc: W/2});
        }
      } else units.push({text: w, cx: px + ww/2, cy: y, w: ww, word: wi, row: ri});
      px += ww + space; wi++;
    }
  });
  const n = units.length, c = {fs, W, H, n, pulse: F.pulse || 0};
  const inDur = Math.max(.01, A.inDur/sp);
  let stg = A.stagger/sp; if(n > 1) stg = Math.min(stg, span*.7/(n - 1));
  const so = n > 1 ? Math.min(stg*.5, outDur*.4/(n - 1)) : 0, od = Math.max(.05, outDur - so*(n - 1));
  const exitFn = S.lyricExit === 'fade' ? (q => ({dx: 0, dy: 0, s: 1, sx: 1, sy: 1, r: 0, a: q, blur: 0, sk: 0})) : (A.exit || A.enter);
  x.shadowBlur = u*.02; x.shadowColor = 'rgba(0,0,0,.7)';
  const C1 = `rgb(${F.C1})`, rowAlpha = new Array(rows.length).fill(0), rowN = new Array(rows.length).fill(0), rowRight = new Array(rows.length).fill(-1e9);
  let lastVisible = null, typing = false;
  units.forEach((U, k) => {
    const start = A.sung && unit === 'word' ? times[U.word] : L.t + k*stg;
    const p = Math.max(0, Math.min(1, (t - start)/inDur));
    if(p <= 0 && !leaving){ typing = true; return; }
    let tr;
    if(leaving){
      if(outDur <= 0) return;
      const q = Math.max(0, Math.min(1, 1 - (t - end - (n - 1 - k)*so)/od));
      if(q <= 0) return;
      tr = exitFn(q, k, c);
    } else {
      tr = A.enter(p, k, c);
      if(p >= 1 && A.hold){ const hd = A.hold(t - start - inDur, k, c); tr = {...tr, dx: tr.dx + hd.dx, dy: tr.dy + hd.dy, r: tr.r + hd.r}; }
    }
    let {dx = 0, dy = 0, s = 1, sx = 1, sy = 1, r = 0, a = 1, blur = 0, sk = 0} = tr;
    if(A.spread && U.rowc != null && !leaving){ const e = 1 - Math.pow(1 - p, 3); dx += (U.cx - U.rowc)*(1 - e)*.8; }
    if(S.lyricBeat) s *= 1 + c.pulse*.09*(S.pulseAmt ?? 1);
    if(a <= .003) return;
    rowAlpha[U.row] += a; rowN[U.row]++; rowRight[U.row] = Math.max(rowRight[U.row], U.cx + dx + U.w/2);
    lastVisible = U;
    // What to draw: the letter, or a random one while it's decoding.
    let text = U.text;
    if(A.render === 'scramble' && p < 1 && !leaving) text = scrambleChar(U.text, k, t);
    x.save();
    x.translate(U.cx + dx, U.cy + dy); if(r) x.rotate(r); if(sk) x.transform(1, 0, sk, 1, 0, 0); x.scale(s*sx, s*sy);
    x.globalAlpha *= a;
    if(blur > .3 && canBlur) x.filter = `blur(${(blur*fs/60).toFixed(1)}px)`;
    if(A.render === 'wipe' && tr.wipe != null){
      const wv = tr.wipe, w0 = U.w + fs*.4;
      x.beginPath(); if(wv >= 0) x.rect(-w0/2, -lh, w0*wv, lh*2); else x.rect(-w0/2 + w0*(-wv), -lh, w0*(1 + wv), lh*2); x.clip();
    }
    if(A.render === 'neon'){ x.shadowColor = C1; x.shadowBlur = fs*.6; }
    const g = A.render === 'glitch' ? Math.max(tr.glitch || 0, c.pulse > .72 ? (c.pulse - .72)*2.5 : 0) : 0;
    const sty = {b: st.b, i: st.i, u: unit === 'line' ? st.u : false};
    // Sung progress of this unit's word, for karaoke colouring.
    const ws = times[U.word], pw = Math.max(0, Math.min(1, (t - ws)/Math.max(.05, Math.min(.6, wordEnd(U.word) - ws))));
    const charDone = U.ci != null ? pw >= (U.ci + 1)/U.wl : pw >= 1;
    if(g > .02){
      const off = fs*.09*g; x.save(); x.shadowBlur = 0; x.globalCompositeOperation = 'lighter';
      x.fillStyle = 'rgba(255,0,80,.85)'; drawStyled(x, text, -off, 0, fs, sty);
      x.fillStyle = 'rgba(0,220,255,.85)'; drawStyled(x, text, off, 0, fs, sty); x.restore();
    }
    if(kara && unit === 'line'){
      // Karaoke inside a whole-line animation: the sweep runs word by word across the row.
      x.fillStyle = 'rgba(255,255,255,.4)'; drawStyled(x, text, 0, 0, fs, sty);
      x.save(); x.textAlign = 'left'; x.fillStyle = C1; let px = -U.w/2;
      text.split(' ').forEach((w, j) => {
        const wk = U.word + j, ww = x.measureText(w).width, s0 = times[wk];
        const q = s0 == null ? 0 : Math.max(0, Math.min(1, (t - s0)/Math.max(.05, Math.min(.6, wordEnd(wk) - s0))));
        if(q > 0){ x.save(); x.beginPath(); x.rect(px - 2, -lh, (ww + 4)*q, lh*2); x.clip(); drawStyled(x, w, px, 0, fs, {b: sty.b, i: sty.i}); x.restore(); }
        px += ww + space;
      });
      x.restore();
    } else if(kara && unit === 'word'){
      x.fillStyle = 'rgba(255,255,255,.4)'; drawStyled(x, text, 0, 0, fs, sty);
      if(pw > 0){ x.save(); x.beginPath(); x.rect(-U.w/2 - 2, -lh, (U.w + 4)*pw, lh*2); x.clip(); x.fillStyle = C1; drawStyled(x, text, 0, 0, fs, sty); x.restore(); }
    } else {
      x.fillStyle = kara ? (charDone ? C1 : 'rgba(255,255,255,.45)') : A.render === 'neon' ? '#fff' : '#fff';
      drawStyled(x, text, 0, 0, fs, sty);
      if(A.render === 'neon'){ x.globalAlpha *= .9; drawStyled(x, text, 0, 0, fs, sty); }
    }
    x.restore();
  });
  // Typewriter cursor after the last letter typed, blinking once the line is done.
  if(A.render === 'typewriter' && lastVisible && !leaving && (typing || Math.floor((t - L.t)*2.2) % 2 === 0)){
    x.save(); x.fillStyle = C1; x.shadowBlur = 0; x.fillRect(lastVisible.cx + lastVisible.w/2 + fs*.06, lastVisible.cy - fs*.42, Math.max(2, fs*.07), fs*.84); x.restore();
  }
  // One underline per row (not broken up per word or letter), as visible as the row is.
  if(st.u && unit !== 'line') rows.forEach((r, ri) => {
    if(!rowN[ri]) return; const total = x.measureText(r).width, left = W/2 - total/2;
    // Runs as far as the letters that have arrived, so it grows with them.
    const w = Math.max(0, Math.min(total, rowRight[ri] - left));
    x.save(); x.globalAlpha *= rowAlpha[ri]/rowN[ri]; x.fillStyle = 'rgba(255,255,255,.85)'; x.shadowBlur = 0;
    x.fillRect(left, y0 + ri*lh + fs*.46, w, Math.max(1, fs*.06)); x.restore();
  });
  if(preview){
    const vis = Math.min(1, (t - L.t)/.3);
    x.globalAlpha = .45*vis; x.font = fontStr(font, fs*.55, st); x.textAlign = 'center';
    const nt = lyricCase(S, next.text);
    x.fillStyle = '#fff'; drawStyled(x, nt.length > 60 ? nt.slice(0, 58) + '…' : nt, W/2, y0 + rows.length*lh + fs*.15, fs*.55, st, max);
  }
  x.restore();
}
