// 3D title: the title drawn as stacked, tinted layers in a three.js scene so it reads as extruded type.
let T = null, R = null, canvas = null, scene = null, cam = null, group = null, key = '', layers = [];
const DEPTH = 14;

export async function loadTitle3d(){
  if(T) return true;
  try { T = await import('../vendor/three.min.js'); } catch(e){ return false; }
  canvas = document.createElement('canvas');
  try { R = new T.WebGLRenderer({canvas, alpha: true, antialias: true, preserveDrawingBuffer: true}); } catch(e){ T = null; return false; }
  R.setPixelRatio(1); R.setClearColor(0x000000, 0);
  scene = new T.Scene(); cam = new T.PerspectiveCamera(35, 1, .1, 50); cam.position.set(0, 0, 6);
  group = new T.Group(); scene.add(group);
  return true;
}
export const title3dReady = () => !!T;

function build(text, font, weight, c1){
  for(const m of layers){ group.remove(m); m.geometry.dispose(); m.material.dispose(); }
  layers = [];
  const c = document.createElement('canvas'), x = c.getContext('2d'), fs = 220;
  x.font = `${weight} ${fs}px "${font}", sans-serif`;
  const w = Math.min(4096, Math.ceil(x.measureText(text).width + fs*.4)), h = Math.ceil(fs*1.4);
  c.width = w; c.height = h;
  x.font = `${weight} ${fs}px "${font}", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(text, w/2, h/2);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  const aspect = w/h, geo = new T.PlaneGeometry(aspect, 1);
  for(let i = DEPTH; i >= 0; i--){
    const k = i/DEPTH, col = i === 0 ? new T.Color(1, 1, 1) : new T.Color(c1[0]/255, c1[1]/255, c1[2]/255).multiplyScalar(.35 + (1 - k)*.5);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({map: tex, transparent: true, color: col, depthWrite: false}));
    m.position.z = -i*.022; m.renderOrder = DEPTH - i; group.add(m); layers.push(m);
  }
  group.userData.aspect = aspect;
}

// Draws into its own canvas at W×H and returns it, with the title centred at (cx, cy) and about `width` px wide.
export function renderTitle3d(text, font, weight, c1, W, H, cy, width, t, pulse, intro){
  if(!T || !text) return null;
  const k = text + font + weight + c1.join(',');
  if(k !== key){ build(text, font, weight, c1); key = k; }
  if(canvas.width !== W || canvas.height !== H) R.setSize(W, H, false);
  cam.aspect = W/H; cam.updateProjectionMatrix();
  const visH = 2*Math.tan(cam.fov*Math.PI/360)*cam.position.z, pxPerUnit = H/visH, aspect = group.userData.aspect || 4;
  const s = (width/pxPerUnit)/aspect*(1 + pulse*.06)*(intro.s || 1);
  group.scale.set(s, s, s*1.4);
  group.position.set(0, (H/2 - cy)/pxPerUnit + (intro.y || 0)/pxPerUnit, 0);
  group.rotation.set(Math.sin(t*.8)*.18 + .22, Math.sin(t*.55)*.45 + (intro.r || 0), 0);
  for(const m of layers) m.material.opacity = intro.a == null ? 1 : intro.a;
  R.render(scene, cam);
  return canvas;
}
