// Offline audio analysis that mirrors the Web Audio AnalyserNode, so preview and export match frame for frame.
const clampByte = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;

export function prepTrack(buf){
  const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const mono = new Float32Array(L.length);
  for(let i = 0; i < L.length; i++) mono[i] = (L[i] + R[i]) * .5;
  return {buf, mono, L, R, sr: buf.sampleRate, dur: buf.duration};
}

export class Analyzer {
  constructor(n = 2048){
    this.n = n;
    this.win = new Float32Array(n);
    for(let i = 0; i < n; i++) this.win[i] = .42 - .5*Math.cos(2*Math.PI*i/n) + .08*Math.cos(4*Math.PI*i/n);
    this.re = new Float32Array(n); this.im = new Float32Array(n);
    this.sm = new Float32Array(n/2);
    this.freq = new Uint8Array(n/2); this.time = new Uint8Array(n);
    this.timeM = new Uint8Array(1024); this.timeL = new Uint8Array(1024); this.timeR = new Uint8Array(1024);
    this.sr = 48000;
    this.rev = new Uint32Array(n);
    const bits = Math.log2(n);
    for(let i = 0; i < n; i++){ let r = 0, x = i; for(let b = 0; b < bits; b++){ r = (r << 1) | (x & 1); x >>= 1; } this.rev[i] = r; }
    this.cs = new Float32Array(n/2); this.sn = new Float32Array(n/2);
    for(let k = 0; k < n/2; k++){ this.cs[k] = Math.cos(2*Math.PI*k/n); this.sn[k] = -Math.sin(2*Math.PI*k/n); }
  }
  reset(){ this.sm.fill(0); }
  run(tr, t, smoothing){
    const n = this.n, sr = tr.sr, end = Math.floor(t*sr), st = end - n, m = tr.mono, len = m.length;
    const {re, im, rev, win} = this;
    for(let i = 0; i < n; i++){
      const j = st + i, x = j >= 0 && j < len ? m[j] : 0;
      re[rev[i]] = x*win[i]; im[rev[i]] = 0; this.time[i] = clampByte(128 + x*128);
    }
    for(let i = 0; i < 1024; i++){
      const j = end - 1024 + i, ok = j >= 0 && j < len;
      this.timeM[i] = clampByte(128 + (ok ? m[j] : 0)*128);
      this.timeL[i] = clampByte(128 + (ok ? tr.L[j] : 0)*128);
      this.timeR[i] = clampByte(128 + (ok ? tr.R[j] : 0)*128);
    }
    for(let size = 2; size <= n; size <<= 1){
      const half = size >> 1, step = n/size;
      for(let i = 0; i < n; i += size) for(let j = 0; j < half; j++){
        const k = j*step, wr = this.cs[k], wi = this.sn[k], a = i + j, b = a + half;
        const tr2 = re[b]*wr - im[b]*wi, ti = re[b]*wi + im[b]*wr;
        re[b] = re[a] - tr2; im[b] = im[a] - ti; re[a] += tr2; im[a] += ti;
      }
    }
    const s = smoothing;
    for(let k = 0; k < n/2; k++){
      const mag = Math.hypot(re[k], im[k])/n;
      this.sm[k] = s*this.sm[k] + (1 - s)*mag;
      const db = 20*Math.log10(this.sm[k] + 1e-12);
      this.freq[k] = clampByte(255*(db + 100)/70);
    }
    this.sr = sr;
  }
  fake(t){
    const beat = Math.exp(-((t*128/60) % 1)*7);
    for(let b = 0; b < 1024; b++){
      const fall = Math.exp(-b/220);
      const v = 150*fall + 60*Math.sin(t*1.7 + b*.05)*fall + 40*Math.sin(t*3.1 + b*.013) + (b < 14 ? 110*beat : b < 60 ? 40*beat : 0);
      this.freq[b] = clampByte(v + 25*Math.sin(b*.7 + t*9));
    }
    for(let j = 0; j < 2048; j++) this.time[j] = clampByte(128 + 60*(Math.sin(j*.012 + t*2)*.6 + Math.sin(j*.05 + t*5)*.3*beat + Math.sin(j*.2)*.1));
    for(let j = 0; j < 1024; j++){ const v = this.time[j + 1024]; this.timeM[j] = v; this.timeL[j] = v; this.timeR[j] = v; }
    this.sr = 48000;
  }
}

export function bands(an, n, sens){
  const out = new Float32Array(n), nyq = an.sr/2, bins = an.freq.length, lo = Math.log(35), hi = Math.log(14000);
  for(let i = 0; i < n; i++){
    const f0 = Math.exp(lo + (hi - lo)*i/n), f1 = Math.exp(lo + (hi - lo)*(i + 1)/n);
    const b0 = Math.floor(f0/nyq*bins), b1 = Math.max(b0 + 1, Math.ceil(f1/nyq*bins));
    let s = 0; for(let b = b0; b < b1 && b < bins; b++) if(an.freq[b] > s) s = an.freq[b];
    out[i] = Math.min(1, Math.pow(s/255, 1.6)*sens*1.15*(1 + i/n*.7));
  }
  return out;
}

export function bassLevel(an, sens){
  const top = Math.max(2, Math.round(150/(an.sr/2)*an.freq.length));
  let s = 0; for(let b = 1; b <= top; b++) s += an.freq[b];
  return Math.min(1, Math.pow(s/top/255, 2.2)*sens*1.3);
}

export function sliceBuffer(buf, from, len){
  const sr = buf.sampleRate, s0 = Math.max(0, Math.floor(from*sr)), s1 = Math.min(buf.length, s0 + Math.max(1, Math.round(len*sr)));
  const out = new AudioBuffer({numberOfChannels: buf.numberOfChannels, length: Math.max(1, s1 - s0), sampleRate: sr});
  for(let c = 0; c < buf.numberOfChannels; c++) out.copyToChannel(buf.getChannelData(c).subarray(s0, s1), c);
  return out;
}
