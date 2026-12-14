import { fw } from './fonts.js';
import { fontStr, drawStyled } from './textstyle.js';
// 2D audio-reactive styles. Every size is relative to u = min(W,H) so previews and exports match.
export const mix = (a, b, t) => [a[0] + (b[0] - a[0])*t, a[1] + (b[1] - a[1])*t, a[2] + (b[2] - a[2])*t].map(Math.round);
export const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

const P = [], D = [], HIST = []; let tz = 0, spin = 0;
export function reset2d(){ P.length = 0; D.length = 0; HIST.length = 0; tz = 0; spin = 0; }
const hsl = (h, s, l) => { s /= 100; l /= 100; const k = n => (n + h/30) % 12, a = s*Math.min(l, 1 - l), f = n => l - a*Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [255*f(0), 255*f(8), 255*f(4)].map(Math.round); };
function smooth(b, passes){ let a = Float32Array.from(b); for(let p = 0; p < passes; p++){ const c = new Float32Array(a.length); for(let i = 0; i < a.length; i++){ const l = a[Math.max(0, i - 1)], r = a[Math.min(a.length - 1, i + 1)]; c[i] = (l + 2*a[i] + r)/4; } a = c; } return a; }
function closedCurve(x, pts){
  const n = pts.length; x.beginPath();
  const m0 = [(pts[n - 1][0] + pts[0][0])/2, (pts[n - 1][1] + pts[0][1])/2]; x.moveTo(m0[0], m0[1]);
  for(let i = 0; i < n; i++){ const p = pts[i], q = pts[(i + 1) % n]; x.quadraticCurveTo(p[0], p[1], (p[0] + q[0])/2, (p[1] + q[1])/2); }
  x.closePath();
}
const floor = (v, f = .3, p = 1.5) => Math.pow(Math.max(0, (v - f)/(1 - f)), p);
function roundRect(x, X, Y, w, h, r){ x.beginPath(); x.roundRect(X, Y, w, h, r); }
// Floating dust: drifts outward from the centre, speeds up on the kick. Drawn under the main visual.
export function dust(x, W, H, u, cy, F){
  const amt = F.S.dust; if(amt <= 0) return;
  const want = Math.round(60 + amt*240), dt = F.dt;
  while(D.length < want) D.push({x: Math.random()*W, y: Math.random()*H, z: .3 + Math.random()*.7, a: Math.random()*6.283, life: Math.random()});
  if(D.length > want) D.length = want;
  const cx = W/2, sp = (.25 + F.bass*2.2)*u*.0025*dt*60;
  x.save(); x.globalCompositeOperation = 'lighter';
  for(const p of D){
    const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) || 1;
    p.x += dx/d*sp*p.z + Math.cos(p.a)*u*.0004*dt*60; p.y += dy/d*sp*p.z + Math.sin(p.a)*u*.0004*dt*60; p.a += .02*dt*60;
    if(p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20){ const r = Math.random()*u*.15, an = Math.random()*6.283; p.x = cx + Math.cos(an)*r; p.y = cy + Math.sin(an)*r; }
    const s = u*.0035*p.z*(1 + F.pulse*.6), g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, s*3);
    g.addColorStop(0, rgba(mix(F.C2, [255,255,255], .5), .55*p.z)); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(p.x - s*3, p.y - s*3, s*6, s*6);
  }
  x.restore();
}
export function timeLabel(x, W, H, u, t, F){
  if(!F.S.showTime) return;
  const fmt = s => { s = Math.max(0, s|0); return (s/60|0) + ':' + String(s%60).padStart(2, '0'); };
  x.save(); x.font = `600 ${u*.032}px "Space Grotesk", sans-serif`; x.textAlign = 'right'; x.textBaseline = 'top'; x.fillStyle = 'rgba(255,255,255,.85)';
  x.fillText(F.dur ? `${fmt(t)} / ${fmt(F.dur)}` : fmt(t), W - u*.05, u*.05); x.restore();
}

export function core(x, cx, cy, r, u, F){
  // logoInSize scales a logo in the visualiser's centre (1 = fills the space the style leaves for it).
  const {S, C1, C2, logo, pulse} = F, rr = r*(logo ? +S.logoInSize || 1 : 1)*(1 + pulse*.12*S.pulseAmt), I = F.intro || {s: 1, r: 0, a: 1};
  if(I.a <= 0) return;
  x.save(); x.shadowBlur = 0;
  x.globalAlpha *= I.a*(logo && S.logoOpacity != null ? S.logoOpacity : 1); x.translate(cx, cy); x.rotate(I.r); x.scale(I.s, I.s); x.translate(-cx, -cy);
  if(logo && S.logoMode === 'free'){
    const s = Math.min(2*rr/logo.width, 2*rr/logo.height);
    x.drawImage(logo, cx - logo.width*s/2, cy - logo.height*s/2, logo.width*s, logo.height*s); x.restore(); return;
  }
  x.save(); x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI*2);
  if(logo){ x.clip(); const s = Math.max(2*rr/logo.width, 2*rr/logo.height);
    x.drawImage(logo, cx - logo.width*s/2, cy - logo.height*s/2, logo.width*s, logo.height*s); }
  else { const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, rgba(C1, .4)); g.addColorStop(1, rgba(C2, .04)); x.fillStyle = g; x.fill(); }
  x.restore();
  x.lineWidth = u*.006; x.strokeStyle = S.style === 'halo' ? 'rgba(255,255,255,.95)' : rgba(C1, .95); x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI*2); x.stroke();
  x.restore();
}

const col = (F, i, n) => rgba(mix(F.C1, F.C2, n > 1 ? i/(n - 1) : 0), 1);

export const DRAW2D = {
  halo(x, W, H, u, cy, F){
    const n = 64, raw = F.bands(n), b = smooth(raw, Math.max(1, Math.round(4 - (F.S.sharp || 0)*3))), L = Math.max(2, Math.min(10, F.S.haloLayers|0 || 7));
    HIST.unshift(b); if(HIST.length > L + 2) HIST.length = L + 2;
    const cx = W/2, R = u*.17*(1 + F.pulse*.08*F.S.pulseAmt), amp = u*.17, mode = F.S.haloColors;
    const colOf = l => { if(l === 0) return [255, 255, 255]; const k = (l - 1)/Math.max(1, L - 2);
      if(mode === 'rainbow') return hsl(k*300 + spin*25, 100, 56);
      if(mode === 'mono') return mix([200,200,210], [60,60,70], k);
      return mix(F.C1, F.C2, k); };
    spin += F.dt*.12;
    for(let l = L - 1; l >= 0; l--){
      const arr = HIST[Math.min(HIST.length - 1, l)], sc = 1 + l*.05, rot = (l - (L - 1)/2)*.018, pts = [];
      for(let k = 0; k < n*2; k++){
        const i = k < n ? k : n*2 - 1 - k, a = -Math.PI/2 + rot + (k + .5)/(n*2)*Math.PI*2;
        const fl = .32*(1 - Math.min(1, (F.S.sharp || 0)*1.4)) + .04, v0 = Math.max(0, (arr[i] - fl)/(1 - fl)), v = Math.pow(v0, 1.9 - (F.S.sharp || 0)*.6)*(1.3 - i/n*.55), r = R + u*.005*l + v*amp*sc;
        pts.push([cx + Math.cos(a)*r, cy + Math.sin(a)*r]);
      }
      closedCurve(x, pts); x.fillStyle = rgba(colOf(l), 1); x.fill();
    }
    x.save(); x.shadowBlur = 0; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI*2); x.fillStyle = F.S.bg; x.fill(); x.restore();
    core(x, cx, cy, R*.97, u, F);
  },
  arc(x, W, H, u, cy, F){
    const m = Math.round(F.S.bars/3), b = F.bands(m), n = m*2, cx = W/2, R = u*.24*(1 + F.pulse*.05*F.S.pulseAmt);
    spin += F.dt*(.08 + F.bass*.6);
    x.lineCap = 'butt';
    for(let k = 0; k < n; k++){
      const i = k < m ? k : n - 1 - k, v = b[i], a0 = -Math.PI/2 + spin + k/n*Math.PI*2, span = Math.PI*2/n*.72;
      x.strokeStyle = rgba(mix(F.C1, F.C2, i/(m - 1 || 1)), .35 + v*.65);
      x.lineWidth = u*(.012 + v*.05); x.beginPath(); x.arc(cx, cy, R + v*u*.03, a0, a0 + span); x.stroke();
    }
    x.lineWidth = u*.004; x.strokeStyle = rgba(F.C2, .5);
    for(let k = 0; k < 4; k++){ const a0 = -spin*1.7 + k*Math.PI/2; x.beginPath(); x.arc(cx, cy, R*1.32, a0, a0 + Math.PI/3); x.stroke(); }
    x.beginPath(); x.arc(cx, cy, R*.78, 0, Math.PI*2); x.lineWidth = u*.003; x.strokeStyle = rgba(F.C1, .6); x.stroke();
    if(F.logo) core(x, cx, cy, R*.7, u, F);
  },
  line(x, W, H, u, cy, F){
    const m = 64, b = F.bands(m), n = m*2, w = W*.86, x0 = (W - w)/2, step = w/n, mh = u*.16;
    const g = x.createRadialGradient(W/2, cy, 0, W/2, cy, u*.22*(1 + F.pulse*.3));
    g.addColorStop(0, rgba(mix(F.C2, [255,255,255], .4), .55)); g.addColorStop(.35, rgba(F.C1, .25)); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.save(); x.shadowBlur = 0; x.fillStyle = g; x.fillRect(0, cy - u*.3, W, u*.6); x.restore();
    x.lineCap = 'round'; x.lineWidth = Math.max(1, step*.42);
    for(let k = 0; k < n; k++){
      const i = k < m ? m - 1 - k : k - m, v = floor(b[i]), h = Math.max(u*.004, v*mh), px = x0 + (k + .5)*step;
      x.strokeStyle = rgba([255,255,255], .5 + v*.5); x.beginPath(); x.moveTo(px, cy - h); x.lineTo(px, cy + h); x.stroke();
    }
    const bw = F.bands(48), by = H, bh = u*.08; x.beginPath(); x.moveTo(0, by);
    for(let k = 0; k <= 96; k++){ const i = k < 48 ? 47 - k : Math.min(47, k - 48); x.lineTo(k/96*W, by - u*.006 - floor(bw[i], .35, 1.8)*bh); }
    x.lineTo(W, by); x.closePath(); x.fillStyle = 'rgba(255,255,255,.8)'; x.fill();
  },
  edges(x, W, H, u, cy, F){
    const m = 28, b = F.bands(m), n = m*2, h = H*.7, y0 = cy - h/2, bh = h/n, mw = W*.38;
    for(const side of [0, 1]) for(let k = 0; k < n; k++){
      const i = k < m ? m - 1 - k : k - m, len = Math.max(u*.008, floor(b[i], .3, 1.6)*mw), y = y0 + k*bh + bh*.18;
      x.fillStyle = rgba(mix(F.C1, F.C2, i/(m - 1)), .9);
      x.fillRect(side ? W - len : 0, y, len, bh*.64);
    }
  },
  card(x, W, H, u, cy, F){
    const S = F.S, land = W > H*1.1, cw = land ? W*.62 : W*.8, ch = land ? H*.42 : H*.56, X = (W - cw)/2, Y = cy - ch/2, r = u*.035;
    x.save(); x.shadowBlur = u*.06*(1 + F.pulse); x.shadowColor = rgba(F.C1, .55);
    roundRect(x, X, Y, cw, ch, r); x.fillStyle = 'rgba(255,255,255,.07)'; x.fill();
    x.shadowBlur = 0; x.lineWidth = u*.004; x.strokeStyle = rgba(mix(F.C1, [255,255,255], .5), .7); x.stroke(); x.restore();
    const pad = u*.04, art = land ? ch - pad*2 : cw - pad*2, ax = X + pad, ay = Y + pad;
    x.save(); roundRect(x, ax, ay, art, art, r*.6); x.clip();
    const A = F.art; if(A && A.width){ const s = Math.max(art/A.width, art/A.height); x.drawImage(A, ax + art/2 - A.width*s/2, ay + art/2 - A.height*s/2, A.width*s, A.height*s); }
    else { const g = x.createLinearGradient(ax, ay, ax + art, ay + art); g.addColorStop(0, rgba(F.C1, 1)); g.addColorStop(1, rgba(F.C2, 1)); x.fillStyle = g; x.fillRect(ax, ay, art, art); }
    x.restore();
    const tx = land ? ax + art + pad : ax, tw = land ? cw - art - pad*3 : cw - pad*2, ty = land ? ay + u*.06 : ay + art + u*.06;
    const wgt = fw(S.font);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
    const ts = {b: S.titleB, i: S.titleI, u: S.titleU};
    x.font = fontStr(S.font, u*.055, ts); drawStyled(x, S.upper ? S.title.toUpperCase() : S.title, tx, ty, u*.055, ts, tw);
    x.fillStyle = 'rgba(255,255,255,.7)'; x.font = `600 ${u*.032}px "Space Grotesk", sans-serif`; x.fillText(S.artist, tx, ty + u*.05, tw);
    const m = 40, b = F.bands(m), bx0 = tx, bwid = tw, base = land ? Y + ch - pad : Y + ch - pad, bwk = bwid/m, mh = land ? ch*.38 : (Y + ch - pad) - (ty + u*.09);
    x.fillStyle = '#fff';
    for(let i = 0; i < m; i++){ const hh = Math.max(u*.004, b[i]*mh); x.fillRect(bx0 + i*bwk + bwk*.2, base - hh, bwk*.55, hh); }
  },
  ring(x, W, H, u, cy, F){
    const m = Math.round(F.S.bars/2), b = F.bands(m), n = m*2, cx = W/2, r = u*.2*(1 + F.pulse*.06*F.S.pulseAmt);
    x.lineCap = 'round'; x.lineWidth = Math.max(1, 2*Math.PI*r/n*.55);
    for(let k = 0; k < n; k++){
      const i = k < m ? k : n - 1 - k, a = -Math.PI/2 + k/n*Math.PI*2, len = u*.012 + b[i]*u*.24, ca = Math.cos(a), sa = Math.sin(a), r0 = r + u*.015;
      x.strokeStyle = col(F, i, m); x.beginPath(); x.moveTo(cx + ca*r0, cy + sa*r0); x.lineTo(cx + ca*(r0 + len), cy + sa*(r0 + len)); x.stroke();
    }
    core(x, cx, cy, r*.92, u, F);
  },
  bars(x, W, H, u, cy, F){
    const m = Math.round(F.S.bars/2), b = F.bands(m), n = m*2, w = W*.9, bw = w/n, x0 = (W - w)/2, base = cy + u*.14, mh = u*.42;
    for(let k = 0; k < n; k++){
      const i = k < m ? m - 1 - k : k - m, h = Math.max(u*.006, b[i]*mh), bx = x0 + k*bw + bw*.15;
      x.fillStyle = col(F, i, m); x.fillRect(bx, base - h, bw*.7, h);
      x.globalAlpha = .2; x.fillRect(bx, base + u*.012, bw*.7, h*.45); x.globalAlpha = 1;
    }
  },
  hills(x, W, H, u, cy, F){
    const m = 40, b = F.bands(m), w = W*.94, x0 = (W - w)/2, amp = u*.32, pts = [];
    for(let k = 0; k < m*2; k++){ const i = k < m ? m - 1 - k : k - m; pts.push([x0 + (k + .5)/(m*2)*w, b[i]]); }
    for(const dir of [-1, 1]){
      const f = dir < 0 ? 1 : .55, al = dir < 0 ? .95 : .3;
      x.beginPath(); x.moveTo(x0, cy);
      for(let k = 0; k < pts.length; k++){
        const [px, v] = pts[k], py = cy + dir*v*amp*f;
        if(!k) x.lineTo(px, py); else { const [qx, qv] = pts[k - 1], qy = cy + dir*qv*amp*f; x.quadraticCurveTo(qx, qy, (px + qx)/2, (py + qy)/2); }
      }
      x.lineTo(x0 + w, cy); x.closePath();
      const g = x.createLinearGradient(x0, 0, x0 + w, 0);
      g.addColorStop(0, rgba(F.C1, al)); g.addColorStop(.5, rgba(F.C2, al)); g.addColorStop(1, rgba(F.C1, al));
      x.fillStyle = g; x.fill();
    }
  },
  wave(x, W, H, u, cy, F){
    const d = F.an.time, N = d.length, w = W*.92, x0 = (W - w)/2, amp = u*.3*F.S.sens;
    x.lineJoin = 'round';
    for(let L = 2; L >= 0; L--){
      x.beginPath();
      for(let j = 0; j < N; j += 4){ const v = (d[j] - 128)/128, px = x0 + j/(N - 1)*w, py = cy + v*amp*(1 + L*.08); j ? x.lineTo(px, py) : x.moveTo(px, py); }
      x.strokeStyle = L ? rgba(L === 1 ? F.C2 : F.C1, .3) : rgba(F.C1, 1); x.lineWidth = u*(L ? .012 + L*.008 : .006); x.stroke();
    }
  },
  particles(x, W, H, u, cy, F){
    const cx = W/2, dt = F.dt, bass = F.bass, spawn = Math.floor(bass*bass*16*F.S.sens*(dt*60) + .4);
    for(let s = 0; s < spawn && P.length < 500; s++) P.push({a: Math.random()*Math.PI*2, d: u*.13, v: u*(.002 + Math.random()*.009), life: 1, s: u*(.003 + Math.random()*.006), c: Math.random()});
    for(let i = P.length - 1; i >= 0; i--){
      const p = P[i]; p.d += p.v*(1 + bass*2.5)*dt*60; p.life -= .006*dt*60;
      if(p.life <= 0 || p.d > u*1.3){ P.splice(i, 1); continue; }
      x.fillStyle = rgba(mix(F.C1, F.C2, p.c), p.life); x.beginPath();
      x.arc(cx + Math.cos(p.a)*p.d, cy + Math.sin(p.a)*p.d, p.s*(.5 + p.life), 0, Math.PI*2); x.fill();
    }
    core(x, cx, cy, u*.13, u, F);
  },
  tunnel(x, W, H, u, cy, F){
    tz = (tz + (.08 + F.bass*.9*F.S.sens)*F.dt) % 1;
    const R = 14, b = F.bands(24), cx = W/2, pts = 64;
    for(let k = R - 1; k >= 0; k--){
      const p = (k + tz)/R, rad = u*.03 + p*p*u*.95; x.beginPath();
      for(let j = 0; j <= pts; j++){
        const a = j/pts*Math.PI*2 - Math.PI/2, idx = Math.round((1 - Math.abs(j/pts*2 - 1))*(b.length - 1)), rr = rad*(1 + b[idx]*.25*p);
        const px = cx + Math.cos(a)*rr, py = cy + Math.sin(a)*rr; j ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.strokeStyle = rgba(mix(F.C1, F.C2, p), Math.min(1, p*1.3)); x.lineWidth = u*.004*(.5 + p*2); x.stroke();
    }
  }
};
