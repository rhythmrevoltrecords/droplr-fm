// Track structure: tempo, beat phase and drops, computed once when a track loads.
export function analyseStructure(tr){
  const sr = tr.sr, m = tr.mono, hop = 512, n = Math.floor(m.length/hop), fr = sr/hop;
  // low-band energy via one-pole low-pass (~150 Hz) and full-band energy per hop
  const a = Math.exp(-2*Math.PI*150/sr);
  const low = new Float32Array(n), full = new Float32Array(n);
  let lp = 0;
  for(let f = 0; f < n; f++){
    let sl = 0, sf = 0;
    for(let i = f*hop, e = i + hop; i < e; i++){ const x = m[i]; lp = a*lp + (1 - a)*x; sl += lp*lp; sf += x*x; }
    low[f] = Math.log(1e-9 + sl/hop); full[f] = Math.sqrt(sf/hop);
  }
  // onset envelope: positive change in low-band log energy
  const on = new Float32Array(n);
  for(let f = 1; f < n; f++) on[f] = Math.max(0, low[f] - low[f - 1]);
  let mean = 0; for(let f = 0; f < n; f++) mean += on[f]; mean /= n || 1;
  for(let f = 0; f < n; f++) on[f] = Math.max(0, on[f] - mean);
  // tempo: autocorrelation over 70–180 BPM with a mild preference for 115–160
  let best = 0, bestLag = Math.round(fr*60/128);
  for(let lag = Math.floor(fr*60/180); lag <= Math.ceil(fr*60/70); lag++){
    let s = 0; for(let f = lag; f < n; f++) s += on[f]*on[f - lag];
    const bpm = 60*fr/lag, w = bpm >= 115 && bpm <= 160 ? 1.12 : 1;
    s *= w; if(s > best){ best = s; bestLag = lag; }
  }
  // refine lag to sub-frame precision with a parabolic fit
  const ac = lag => { let s = 0; for(let f = lag; f < n; f++) s += on[f]*on[f - lag]; return s; };
  const y0 = ac(bestLag - 1), y1 = ac(bestLag), y2 = ac(bestLag + 1), den = y0 - 2*y1 + y2;
  const lagF = bestLag + (den ? .5*(y0 - y2)/den : 0);
  let beat = lagF/fr;
  while(60/beat < 95) beat /= 2;
  while(60/beat > 190) beat *= 2;
  const bpm = 60/beat;
  // phase: offset that lines the grid up with the most onset energy
  let bestP = 0, bestPS = -1; const steps = 48;
  for(let k = 0; k < steps; k++){
    const off = k/steps*beat; let s = 0;
    for(let t = off; t < tr.dur; t += beat){ const f = Math.round(t*fr); if(f < n) s += on[f]; }
    if(s > bestPS){ bestPS = s; bestP = off; }
  }
  // drops: loudness (0.5 s windows) jumping up after a quieter stretch
  const win = Math.round(fr*.5), W = Math.floor(n/win), rms = new Float32Array(W);
  for(let w = 0; w < W; w++){ let s = 0; for(let f = w*win; f < (w + 1)*win; f++) s += full[f]*full[f]; rms[w] = Math.sqrt(s/win); }
  const sorted = Array.from(rms).sort((x, y) => x - y), med = sorted[Math.floor(sorted.length*.5)] || 0;
  const avg = (s, e) => { s = Math.max(0, s); e = Math.min(W, e); let t = 0; for(let i = s; i < e; i++) t += rms[i]; return e > s ? t/(e - s) : 0; };
  const score = new Float32Array(W);
  for(let w = 6; w < W - 4; w++){ const after = avg(w, w + 4), before = avg(w - 6, w); score[w] = after > med*1.05 ? after/Math.max(1e-6, before) : 0; }
  const cands = [];
  for(let w = 6; w < W - 4; w++) if(score[w] > 1.35 && score[w] >= score[w - 1] && score[w] >= score[w + 1]) cands.push(w);
  cands.sort((x, y) => score[y] - score[x]);
  const picked = [];
  for(const w of cands){ if(picked.every(p => Math.abs(p - w) > 24)) picked.push(w); }
  picked.sort((x, y) => x - y);
  const drops = picked.map(w => {
    // refine within the window to the biggest frame-level jump in loudness, then snap to the nearest beat
    let bf = w*win, bj = -1;
    for(let f = Math.max(8, (w - 1)*win); f < Math.min(n - 8, (w + 1)*win); f++){
      let a0 = 0, a1 = 0; for(let k = 1; k <= 8; k++){ a0 += full[f - k]; a1 += full[f + k - 1]; }
      if(a1 - a0 > bj){ bj = a1 - a0; bf = f; }
    }
    const t = bf/fr; return +Math.max(0, bestP + Math.round((t - bestP)/beat)*beat).toFixed(3);
  });
  return {bpm: +bpm.toFixed(1), beat, phase: bestP, drops};
}

// Deterministic cut index at time t for a cycle mode: '0' off, seconds ('8'), bars ('b8'), or 'drops'.
export function cutIndex(mode, t, st){
  if(!mode || mode === '0') return 0;
  if(mode === 'drops'){ if(!st) return 0; let k = 0; for(const d of st.drops) if(t >= d) k++; return k; }
  if(mode[0] === 'b'){ if(!st) return Math.floor(t/(+mode.slice(1)*2)); const len = +mode.slice(1)*4*st.beat; return Math.max(0, Math.floor((t - st.phase)/len) + 1); }
  return Math.floor(t/+mode);
}
export function lastCutTime(mode, t, st){
  if(!mode || mode === '0' || !st) return -1e9;
  if(mode === 'drops'){ let l = -1e9; for(const d of st.drops) if(t >= d) l = d; return l; }
  if(mode[0] === 'b'){ const len = +mode.slice(1)*4*st.beat, k = Math.floor((t - st.phase)/len); return st.phase + k*len; }
  return Math.floor(t/+mode)*+mode;
}
export const hashPick = (seed, k, n) => { let h = (seed ^ (k*2654435761)) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) % n; };
