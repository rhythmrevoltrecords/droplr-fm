// three.js styles: Sphere, Terrain, Coin. Loaded on first use.
let T = null, R = null, canvas = null, scene = null, cam = null, active = '', obj = {}, logoRef = null, logoTex = null, rot = 0, acc = 0;
const COLS = 64, ROWS = 56;

export async function load3d(){
  if(T) return true;
  try { T = await import('../vendor/three.min.js'); } catch(e){ console.error(e); return false; }
  canvas = document.createElement('canvas');
  try { R = new T.WebGLRenderer({canvas, alpha: true, antialias: true, preserveDrawingBuffer: true}); }
  catch(e){ console.error(e); T = null; return false; }
  R.setPixelRatio(1); R.setClearColor(0x000000, 0);
  scene = new T.Scene(); cam = new T.PerspectiveCamera(50, 1, .05, 100);
  return true;
}
export const ready3d = () => !!T;
export function reset3d(){ rot = 0; acc = 0; if(obj.heights) obj.heights.fill(0); }

const tc = (c) => new T.Color(c[0]/255, c[1]/255, c[2]/255);

function clear(){
  for(const k in obj){ const o = obj[k]; if(o && o.isObject3D){ scene.remove(o); o.traverse(n => { n.geometry && n.geometry.dispose(); n.material && [].concat(n.material).forEach(m => { m.map && m.map !== logoTex && m.map.dispose(); m.dispose(); }); }); } }
  obj = {}; scene.fog = null;
}

function build(style){
  clear(); active = style;
  if(style === 'sphere'){
    const g = new T.IcosahedronGeometry(1, 28), pos = g.attributes.position, n = pos.count;
    const geo = new T.BufferGeometry();
    obj.base = new Float32Array(pos.array);
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pos.array), 3));
    geo.setAttribute('color', new T.BufferAttribute(new Float32Array(n*3), 3));
    obj.lat = new Float32Array(n);
    for(let i = 0; i < n; i++){ const y = obj.base[i*3 + 1], az = Math.atan2(obj.base[i*3 + 2], obj.base[i*3]); obj.lat[i] = (Math.abs(y)*.55 + (Math.sin(az*3 + y*5)*.5 + .5)*.45); }
    g.dispose();
    obj.pts = new T.Points(geo, new T.PointsMaterial({size: .022, vertexColors: true, transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false}));
    obj.wire = new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(.62, 2)), new T.LineBasicMaterial({transparent: true, opacity: .5}));
    scene.add(obj.pts); scene.add(obj.wire);
  } else if(style === 'terrain'){
    const n = COLS*ROWS, geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n*3), 3));
    geo.setAttribute('color', new T.BufferAttribute(new Float32Array(n*3), 3));
    const idx = [];
    for(let r = 0; r < ROWS; r++) for(let c = 0; c < COLS; c++){
      const i = r*COLS + c;
      if(c < COLS - 1) idx.push(i, i + 1);
      if(r < ROWS - 1) idx.push(i, i + COLS);
    }
    geo.setIndex(idx);
    obj.heights = new Float32Array(n);
    obj.lines = new T.LineSegments(geo, new T.LineBasicMaterial({vertexColors: true, transparent: true, opacity: .95}));
    scene.add(obj.lines);
  } else if(style === 'coin'){
    obj.group = new T.Group();
    const side = new T.MeshBasicMaterial({color: 0xffffff});
    obj.faceMat = new T.MeshBasicMaterial({color: 0xffffff});
    obj.coin = new T.Mesh(new T.CylinderGeometry(1, 1, .14, 96), [side, obj.faceMat, obj.faceMat]);
    obj.coin.rotation.x = Math.PI/2;
    obj.group.add(obj.coin);
    const N = 72; obj.N = N;
    obj.bars = new T.InstancedMesh(new T.BoxGeometry(.05, 1, .05), new T.MeshBasicMaterial({color: 0xffffff}), N);
    obj.dummy = new T.Object3D();
    scene.add(obj.group); scene.add(obj.bars);
    logoRef = null;
  }
}

let faceSize = null;
function paintFace(c, F){
  const x = c.getContext('2d');
  x.fillStyle = F.S.bg; x.fillRect(0, 0, 512, 512);
  if(F.logo){ const L = F.logo, s = Math.max(512/L.width, 512/L.height)*(+F.S.logoInSize || 1); x.drawImage(L, 256 - L.width*s/2, 256 - L.height*s/2, L.width*s, L.height*s); }
  else { x.fillStyle = `rgb(${F.C1})`; x.font = `800 120px "${F.S.font}", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((F.S.artist || '♪').slice(0, 8).toUpperCase(), 256, 256, 460); }
}
function faceTexture(F){
  const c = document.createElement('canvas'); c.width = c.height = 512; paintFace(c, F);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.center.set(.5, .5); t.rotation = Math.PI/2; return t;
}

function fit(W, H, radius){
  cam.aspect = W/H; const tanH = Math.tan(cam.fov*Math.PI/360);
  cam.position.set(0, 0, radius/(tanH*Math.min(1, cam.aspect))); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
}

export function render3d(style, W, H, cy, F){
  if(!T) return null;
  if(active !== style) build(style);
  if(canvas.width !== W || canvas.height !== H) R.setSize(W, H, false);
  const {C1, C2, dt, bass, pulse, S} = F, c1 = tc(C1), c2 = tc(C2), shiftY = (.5 - cy/H);
  rot += dt*(.25 + bass*1.2);
  if(style === 'sphere'){
    fit(W, H, 2.1);
    const b = F.bands(48), pos = obj.pts.geometry.attributes.position, colA = obj.pts.geometry.attributes.color, base = obj.base, n = pos.count, tmp = new T.Color();
    for(let i = 0; i < n; i++){
      const lat = obj.lat[i], bi = Math.min(47, Math.floor(lat*47)), v = b[bi], r = 1 + v*.38 + pulse*.08*S.pulseAmt;
      pos.array[i*3] = base[i*3]*r; pos.array[i*3 + 1] = base[i*3 + 1]*r; pos.array[i*3 + 2] = base[i*3 + 2]*r;
      tmp.copy(c1).lerp(c2, lat); tmp.multiplyScalar(.45 + v*.9);
      colA.array[i*3] = tmp.r; colA.array[i*3 + 1] = tmp.g; colA.array[i*3 + 2] = tmp.b;
    }
    pos.needsUpdate = true; colA.needsUpdate = true;
    obj.pts.material.size = .018 + bass*.012;
    obj.pts.rotation.set(.35, rot, 0); obj.wire.rotation.set(-rot*.6, -rot*.8, 0);
    obj.wire.scale.setScalar(1 + pulse*.25*S.pulseAmt); obj.wire.material.color.copy(c2);
    obj.pts.position.y = obj.wire.position.y = shiftY*2.2;
  } else if(style === 'terrain'){
    const b = F.bands(COLS/2), h = obj.heights;
    acc += dt;
    while(acc > 1/40){
      acc -= 1/40;
      h.copyWithin(COLS, 0, h.length - COLS);
      for(let c = 0; c < COLS; c++){ const k = c < COLS/2 ? COLS/2 - 1 - c : c - COLS/2; h[c] = b[k]; }
    }
    const pos = obj.lines.geometry.attributes.position, colA = obj.lines.geometry.attributes.color, tmp = new T.Color();
    for(let r = 0; r < ROWS; r++) for(let c = 0; c < COLS; c++){
      const i = r*COLS + c, v = h[i], xw = (c/(COLS - 1) - .5)*8, z = -r*.32 + 1.5 - (acc*40)*.32, edge = Math.abs(c/(COLS - 1) - .5)*2;
      pos.array[i*3] = xw; pos.array[i*3 + 1] = v*1.4*(.35 + edge*.9); pos.array[i*3 + 2] = z;
      tmp.copy(c1).lerp(c2, Math.min(1, v*1.4)); tmp.multiplyScalar((1 - r/ROWS)*(.35 + v));
      colA.array[i*3] = tmp.r; colA.array[i*3 + 1] = tmp.g; colA.array[i*3 + 2] = tmp.b;
    }
    pos.needsUpdate = true; colA.needsUpdate = true;
    cam.aspect = W/H; cam.fov = W < H ? 75 : 55; cam.updateProjectionMatrix();
    cam.position.set(Math.sin(rot*.3)*.4, 1.3 + pulse*.1*S.pulseAmt, 3); cam.lookAt(0, .2 - shiftY, -4);
  } else if(style === 'coin'){
    fit(W, H, 1.9);
    const key = F.logo || F.S.artist + F.S.font + F.S.c1 + F.S.bg;
    if(logoRef !== key || faceSize !== F.S.logoInSize){
      logoRef = key; faceSize = F.S.logoInSize;
      if(logoTex) logoTex.dispose(); logoTex = faceTexture(F); obj.faceMat.map = logoTex; obj.faceMat.needsUpdate = true;
    } else if(F.logo && F.logo.tagName === 'CANVAS'){
      // A video logo, or one with its background removed, changes every frame: repaint the face.
      paintFace(logoTex.image, F); logoTex.needsUpdate = true;
    }
    obj.coin.material[0].color.copy(c1);
    const s = .62*(1 + pulse*.12*S.pulseAmt); obj.group.scale.setScalar(s);
    obj.group.rotation.set(Math.sin(rot*.7)*.25, rot, 0); obj.group.position.y = shiftY*2;
    const b = F.bands(obj.N/2), tmp = new T.Color();
    for(let k = 0; k < obj.N; k++){
      const i = k < obj.N/2 ? k : obj.N - 1 - k, a = k/obj.N*Math.PI*2 + rot*.2, v = b[i], len = .05 + v*.9;
      obj.dummy.position.set(Math.cos(a)*1.05, Math.sin(a)*1.05 + shiftY*2, 0);
      obj.dummy.rotation.set(0, 0, a - Math.PI/2);
      obj.dummy.scale.set(1, len, 1);
      obj.dummy.translateY(len/2);
      obj.dummy.updateMatrix(); obj.bars.setMatrixAt(k, obj.dummy.matrix);
      tmp.copy(c1).lerp(c2, i/(obj.N/2)); obj.bars.setColorAt(k, tmp);
    }
    obj.bars.instanceMatrix.needsUpdate = true; if(obj.bars.instanceColor) obj.bars.instanceColor.needsUpdate = true;
  }
  if(style === 'terrain'){ scene.fog = new T.Fog(new T.Color(S.bg), 4, 17); }
  R.render(scene, cam);
  return canvas;
}
