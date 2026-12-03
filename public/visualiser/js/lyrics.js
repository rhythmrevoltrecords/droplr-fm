// Timed lyrics: LRC parse/write, tap-to-sync, and drawing.
import { fw } from './fonts.js';
import { fontStr, drawStyled } from './textstyle.js';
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

export function drawLyrics(x, W, H, u, t, lines, S, F){
  if(!S.lyricsOn || !lines.length) return;
  const i = lineAt(lines, t); if(i < 0) return;
  const L = lines[i]; if(!L.text) return;
  const next = lines[i + 1], held = L.end != null && L.end > L.t, age = t - L.t;
  // With an end time the line leaves when it was let go; without one it stays until the next line.
  const end = held ? L.end : next ? next.t : L.t + 5;
  if(held && t >= L.end + .18) return;
  if(!held && !next && age > 6) return;
  const out = held ? Math.max(0, Math.min(1, (L.end + .18 - t)/.18)) : 1;
  const font = S.lyricFont || S.font;
  const fs = u*.06*S.lyricSize, max = W*.84;
  x.save();
  const st = {b: S.lyricB, i: S.lyricI, u: S.lyricU};
  x.font = fontStr(font, fs, st); x.textAlign = 'center'; x.textBaseline = 'middle';
  const txt = S.upper ? L.text.toUpperCase() : L.text, rows = wrap(x, txt, max);
  // lyricY: 0 = top edge, 0.5 = centre, 1 = bottom edge; kept far enough in that the text fits.
  const lyH = (rows.length + (S.lyricStyle !== 'single' ? .7 : 0))*fs*1.15, yc = Math.max(lyH/2 + u*.03, Math.min(H - lyH/2 - u*.03, H*(S.lyricY == null ? .5 : +S.lyricY)));
  const intro = Math.min(1, age/.25), ease = 1 - Math.pow(1 - intro, 3);
  x.globalAlpha = ease*out; x.shadowBlur = u*.02; x.shadowColor = 'rgba(0,0,0,.7)';
  const lh = fs*1.15, y0 = yc - (rows.length - 1)*lh/2 + (1 - ease)*u*.03;
  if(S.lyricStyle === 'karaoke'){
    // word timings: from enhanced LRC, else spread across the line by word length
    const ws = txt.split(/\s+/), span = Math.max(.3, end - L.t)*(held ? 1 : .92);
    let times = L.words && L.words.length === ws.length ? L.words.map(w => w.t) : null;
    if(!times){ const tot = ws.reduce((a, w) => a + w.length + 1, 0); let acc = 0; times = ws.map(w => { const tt = L.t + acc/tot*span; acc += w.length + 1; return tt; }); }
    const space = x.measureText(' ').width; let wi = 0;
    rows.forEach((r, k) => {
      const y = y0 + k*lh, rw = r.split(' '), total = x.measureText(r).width; let px = W/2 - total/2;
      x.textAlign = 'left';
      for(const w of rw){
        const ww = x.measureText(w).width, ts = times[wi], te = wi + 1 < times.length ? times[wi + 1] : L.t + span;
        const p = Math.max(0, Math.min(1, (t - ts)/Math.max(.05, Math.min(.6, te - ts))));
        const wst = {b: st.b, i: st.i};
        x.fillStyle = 'rgba(255,255,255,.35)'; drawStyled(x, w, px, y, fs, wst);
        if(p > 0){ x.save(); x.beginPath(); x.rect(px - 2, y - lh, (ww + 4)*p, lh*2); x.clip(); x.fillStyle = `rgb(${F.C1})`; drawStyled(x, w, px, y, fs, wst); x.restore(); }
        px += ww + space; wi++;
      }
      x.textAlign = 'center';
      // one underline under the whole row, not a broken one per word
      if(st.u){ x.save(); x.fillStyle = 'rgba(255,255,255,.85)'; x.shadowBlur = 0; x.fillRect(W/2 - total/2, y + fs*.46, total, Math.max(1, fs*.06)); x.restore(); }
    });
  } else rows.forEach((r, k) => { x.fillStyle = '#fff'; drawStyled(x, r, W/2, y0 + k*lh, fs, st); });
  if(next && next.text && S.lyricStyle !== 'single'){
    x.globalAlpha = .45*ease*out; x.font = fontStr(font, fs*.55, st);
    const n = S.upper ? next.text.toUpperCase() : next.text;
    x.fillStyle = '#fff'; drawStyled(x, n.length > 60 ? n.slice(0, 58) + '…' : n, W/2, y0 + rows.length*lh + fs*.15, fs*.55, st, max);
  }
  x.restore();
}
