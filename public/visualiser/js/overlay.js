// Lottie overlays (lottie-web light canvas build), rendered frame by frame so exports are exact.
let loading = null;
function lib(){
  if(window.lottie) return Promise.resolve(window.lottie);
  if(!loading) loading = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/lottie_light_canvas.min.js'; s.onload = () => res(window.lottie); s.onerror = () => { loading = null; rej(new Error('Could not load Lottie')); }; document.head.appendChild(s); });
  return loading;
}
export async function loadLottie(text){
  const json = JSON.parse(text);
  if(!json || !json.layers || !json.w || !json.h) throw new Error("That file isn't a Lottie animation (.json from LottieFiles or After Effects + Bodymovin)");
  const L = await lib(), c = document.createElement('canvas'); c.width = json.w; c.height = json.h;
  const anim = L.loadAnimation({renderer: 'canvas', loop: true, autoplay: false, animationData: json, rendererSettings: {context: c.getContext('2d'), clearCanvas: true}});
  await new Promise(r => { if(anim.isLoaded) r(); else { anim.addEventListener('DOMLoaded', r); setTimeout(r, 1500); } });
  return {anim, c, w: json.w, h: json.h, fr: json.fr || 30, frames: Math.max(1, (json.op || 60) - (json.ip || 0))};
}
export function lottieFrame(L, t, speed){
  const f = ((t*L.fr*speed) % L.frames + L.frames) % L.frames;
  L.anim.goToAndStop(f, true);
  return L.c;
}
