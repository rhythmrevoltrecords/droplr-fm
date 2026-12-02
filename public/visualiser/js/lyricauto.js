// Automatic lyrics: look them up on LRCLIB, or listen with Whisper on this device,
// then turn the heard words into timed lines, or time lyrics the user pasted.

// 16 kHz mono, band-limited to the voice range so drums and sub bass confuse the model less.
export async function voiceAudio(buf, from = 0, to = buf.duration){
  const sr = 16000, len = Math.max(1, Math.ceil((to - from)*sr));
  const ctx = new OfflineAudioContext(1, len, sr);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 140; hp.Q.value = .7;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000; lp.Q.value = .7;
  src.connect(hp).connect(lp).connect(ctx.destination);
  src.start(0, from, to - from);
  const out = await ctx.startRendering();
  return out.getChannelData(0);
}

let worker = null;
function runOnce(audio, opts, device){
  worker = new Worker(new URL('./whisper-worker.js', import.meta.url), {type: 'module'});
  const w = worker;
  return new Promise((resolve, reject) => {
    const end = () => { w.onmessage = w.onerror = null; };
    w.onmessage = e => {
      const m = e.data;
      if(m.type === 'download') opts.onProgress({phase: 'download', loaded: m.loaded, total: m.total});
      else if(m.type === 'status') opts.onProgress({phase: 'status', text: m.text});
      else if(m.type === 'done'){ end(); resolve(m.words); }
      else if(m.type === 'error'){ end(); reject(new Error(m.text)); }
    };
    w.onerror = e => { end(); reject(new Error(e.message || 'The listening step stopped.')); };
    w.__reject = reject;
    const a = new Float32Array(audio); w.postMessage({audio: a, model: opts.model, language: opts.language, device}, [a.buffer]);
  }).finally(() => { w.terminate(); if(worker === w) worker = null; });
}
// GPU first where the browser has one (much faster), then the CPU in a fresh worker if that fails.
export async function transcribe(audio, {model = 'quick', language = 'auto', onProgress = () => {}} = {}){
  const opts = {model, language, onProgress};
  let gpu = false;
  try { gpu = !!(navigator.gpu && await navigator.gpu.requestAdapter()); } catch(e){}
  if(gpu){
    try { return await runOnce(audio, opts, 'webgpu'); }
    catch(err){ if(/stopped by you/.test(err.message)) throw err; onProgress({phase: 'status', text: 'Trying again on the CPU (slower)…'}); }
  }
  return runOnce(audio, opts, 'wasm');
}
export function stopTranscribe(){ if(worker){ const w = worker; worker = null; w.terminate(); if(w.__reject) w.__reject(new Error('stopped by you')); } }

// Things Whisper writes over instrumentals rather than real sung words.
const NOISE = /^[\s♪♫*.\-–—…,!?]*$|^\[.*\]$|^\(.*\)$/;
export function cleanWords(words, offset = 0){
  const out = [];
  for(const w of words){
    if(!w.w || NOISE.test(w.w) || w.s == null) continue;
    const s = w.s + offset, e = (w.e != null ? w.e : w.s + .3) + offset;
    const prev = out[out.length - 1];
    // drop runaway repeats (the same word over and over is a known Whisper failure)
    if(out.length >= 3 && out.slice(-3).every(p => norm(p.w) === norm(w.w))) continue;
    if(prev && s < prev.s) continue;
    out.push({w: w.w, s, e});
  }
  return out;
}

// Group heard words into lyric lines: break on pauses, sentence ends, or long lines.
export function wordsToLines(words){
  const lines = []; let cur = [];
  const flush = () => { if(cur.length){ lines.push({t: cur[0].s, text: cur.map(w => w.w).join(' ').replace(/\s+([,.!?])/g, '$1'), words: cur.map(w => ({t: w.s, w: w.w}))}); cur = []; } };
  for(const w of words){
    const prev = cur[cur.length - 1];
    if(prev && (w.s - prev.e > .7 || cur.length >= 9 || (/[.!?]$/.test(prev.w) && cur.length >= 3))) flush();
    cur.push(w);
  }
  flush();
  return lines;
}

const norm = s => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9']/g, '').replace(/'/g, '');
function close(a, b){
  if(a === b) return 0;
  if(!a || !b) return 1;
  // edit distance ratio, cheap enough for single words
  const m = a.length, n = b.length; let prev = Array.from({length: n + 1}, (_, j) => j);
  for(let i = 1; i <= m; i++){ const row = [i]; for(let j = 1; j <= n; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = row; }
  const r = prev[n]/Math.max(m, n);
  return r <= .34 ? .35 : 1;
}

// Time lyrics the user typed or pasted against the words Whisper heard.
// Global alignment; words it could not match take times between their matched neighbours.
export function alignLyrics(plain, heard){
  const L = []; plain.forEach((line, li) => line.split(/\s+/).filter(Boolean).forEach(w => L.push({w, li})));
  const n = L.length, m = heard.length;
  if(!n || !m) return null;
  const a = L.map(x => norm(x.w)), b = heard.map(x => norm(x.w));
  const GAP = .8, W = m + 1;
  const D = new Float32Array((n + 1)*W), P = new Uint8Array((n + 1)*W);
  for(let i = 1; i <= n; i++){ D[i*W] = i*GAP; P[i*W] = 1; }
  for(let j = 1; j <= m; j++){ D[j] = j*GAP*.5; P[j] = 2; } // extra heard words (ad-libs) are cheaper to skip
  for(let i = 1; i <= n; i++) for(let j = 1; j <= m; j++){
    const d = D[(i - 1)*W + j - 1] + close(a[i - 1], b[j - 1]), u = D[(i - 1)*W + j] + GAP, l = D[i*W + j - 1] + GAP*.5;
    if(d <= u && d <= l){ D[i*W + j] = d; P[i*W + j] = 0; } else if(u <= l){ D[i*W + j] = u; P[i*W + j] = 1; } else { D[i*W + j] = l; P[i*W + j] = 2; }
  }
  const t = new Array(n).fill(null); let i = n, j = m, hits = 0;
  while(i > 0 && j > 0){
    const p = P[i*W + j];
    if(p === 0){ if(close(a[i - 1], b[j - 1]) < 1){ t[i - 1] = heard[j - 1].s; hits++; } i--; j--; }
    else if(p === 1) i--; else j--;
  }
  if(hits < Math.max(2, n*.15)) return null;
  // fill the gaps by spreading between known times
  let k = 0;
  while(k < n){
    if(t[k] != null){ k++; continue; }
    let e = k; while(e < n && t[e] == null) e++;
    const t0 = k > 0 ? t[k - 1] : (e < n ? Math.max(0, t[e] - (e - k)*.35) : 0), t1 = e < n ? t[e] : t0 + (e - k + 1)*.35;
    for(let q = k; q < e; q++) t[q] = t0 + (t1 - t0)*(q - k + 1)/(e - k + 1);
    k = e;
  }
  for(let q = 1; q < n; q++) if(t[q] < t[q - 1]) t[q] = t[q - 1];
  const lines = plain.map(text => ({t: 0, text, words: []}));
  L.forEach((x, q) => lines[x.li].words.push({t: t[q], w: x.w}));
  for(const l of lines) l.t = l.words.length ? l.words[0].t : 0;
  return {lines: lines.filter(l => l.words.length), matched: hits/n};
}

// LRCLIB: a free, open lyrics database. Sends only the title, artist and length.
export async function findOnline({title, artist, duration}){
  const base = 'https://lrclib.net/api';
  const q = new URLSearchParams({track_name: title, artist_name: artist});
  if(duration) q.set('duration', Math.round(duration));
  let r = await fetch(`${base}/get?${q}`);
  if(r.ok){ const j = await r.json(); if(j.syncedLyrics || j.plainLyrics) return pick(j); }
  r = await fetch(`${base}/search?${new URLSearchParams({track_name: title, artist_name: artist})}`);
  if(!r.ok) throw new Error(`LRCLIB answered ${r.status}`);
  const list = (await r.json()).filter(j => j.syncedLyrics || j.plainLyrics);
  if(!list.length) return null;
  list.sort((x, y) => (!!y.syncedLyrics - !!x.syncedLyrics) || (duration ? Math.abs(x.duration - duration) - Math.abs(y.duration - duration) : 0));
  return pick(list[0]);
}
const pick = j => ({synced: j.syncedLyrics || '', plain: j.plainLyrics || '', name: `${j.artistName} – ${j.trackName}`, duration: j.duration});
