// Butterchurn (MilkDrop) layer, loaded on first use from the app's own vendor files.
let viz = null, canvas = null, presets = {}, names = [], loading = null;
const PACKS = ['butterchurnPresets', 'butterchurnPresetsExtra', 'butterchurnPresetsExtra2', 'butterchurnPresetsMD1'];

function script(src){
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });
}
export function loadMilk(actx, W, H){
  if(loading) return loading;
  loading = (async () => {
    await script('vendor/butterchurn.min.js');
    await Promise.all([...PACKS, 'butterchurnExtraImages'].map(n => script(`vendor/${n}.min.js`)));
    for(const n of PACKS){ const m = window[n]; if(!m) continue; const P = (m.default || m).getPresets(); Object.assign(presets, P); }
    names = Object.keys(presets).sort((a, b) => a.localeCompare(b, undefined, {numeric: true}));
    canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const B = window.butterchurn.default || window.butterchurn;
    viz = B.createVisualizer(actx, canvas, {width: W, height: H, pixelRatio: 1, textureRatio: 1});
    const EI = window.butterchurnExtraImages; if(EI) viz.loadExtraImages((EI.default || EI).getImages());
    return names;
  })();
  loading.catch(() => { loading = null; });
  return loading;
}
export const milkReady = () => !!viz;
export const milkNames = () => names;
export function setMilkPreset(name, blend){ if(viz && presets[name]) viz.loadPreset(presets[name], blend); }
export function resizeMilk(W, H){ if(!viz || (canvas.width === W && canvas.height === H)) return; canvas.width = W; canvas.height = H; viz.setRendererSize(W, H, {}); }
export function renderMilk(an, dt){
  if(!viz) return null;
  viz.render({audioLevels: {timeByteArray: an.timeM, timeByteArrayL: an.timeL, timeByteArrayR: an.timeR}, elapsedTime: dt});
  return canvas;
}
