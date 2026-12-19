// three.js styles: Sphere, Terrain, Coin, Highway. Loaded on first use.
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
export function reset3d(){ rot = 0; acc = 0; if(obj.heights) obj.heights.fill(0); hw = hwState(); if(obj.hh) fillHighway(); }

// ---- Highway: a road through the hills, a car that changes lanes on the beat ----
const HS = 20, HROWS = 60, HROW = .34, LANES = [-.9, 0, .9], ROAD = 1.4;
const hwState = () => ({dist: 0, row: 0, lane: 1, from: 0, to: 0, since: 9, n: 0, prevBass: 0, quiet: 0, sunKey: ''});
let hw = hwState();
const hhash = n => { const s = Math.sin(n*127.1 + 311.7)*43758.5453; return s - Math.floor(s); };
// Rolling hills that are there even when the track is quiet, so it always reads as land.
const hillBase = (row, k) => { const f = k/(HS - 1); return f*f*(.9 + .7*Math.sin(row*.21 + k*.5) + .5*Math.sin(row*.067 - k*.9)); };
function fillHighway(){ for(let r = 0; r < HROWS; r++) for(let s = 0; s < 2; s++) for(let k = 0; k < HS; k++) obj.hh[(r*2 + s)*HS + k] = hillBase(-r + (s ? 500 : 0), k); }
function sunTexture(C1, C2){
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, `rgb(${C2})`); g.addColorStop(1, `rgb(${C1})`);
  x.fillStyle = g; x.beginPath(); x.arc(128, 128, 124, 0, Math.PI*2); x.fill();
  // The synthwave stripes: gaps that get wider towards the bottom of the sun.
  x.globalCompositeOperation = 'destination-out';
  for(let i = 0; i < 6; i++){ const y = 92 + i*15, hgt = 2 + i*1.8; x.fillRect(0, y, 256, hgt); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
// The bundled three.js has no EdgesGeometry: the 12 edges of a box, by hand.
function boxEdges(w, hh, d){
  const x = w/2, y = hh/2, z = d/2, c = [[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]];
  const e = [0,1,1,2,2,3,3,0,4,5,5,6,6,7,7,4,0,4,1,5,2,6,3,7], g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(e.flatMap(i => c[i])), 3)); return g;
}
// A low coupe from a side profile (length z, height y), extruded by hand and narrowed at the roof.
const PROFILE = [[-.66,.07],[-.66,.15],[-.22,.21],[-.1,.22],[.08,.35],[.3,.35],[.5,.24],[.66,.23],[.66,.07]];
function coupe(){
  const half = y => y > .25 ? .25 : .35, n = PROFILE.length, pos = [], edge = [];
  const P = (k, side) => { const [z, y] = PROFILE[k]; return [side*half(y), y, z]; };
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  const cz = 0, cy = .18;
  for(const side of [-1, 1]) for(let k = 0; k < n; k++){ const a = P(k, side), b = P((k + 1) % n, side); tri([side*.35, cy, cz], a, b); edge.push(...a, ...b); }
  for(let k = 0; k < n; k++){
    const l0 = P(k, -1), r0 = P(k, 1), l1 = P((k + 1) % n, -1), r1 = P((k + 1) % n, 1);
    tri(l0, r0, r1); tri(l0, r1, l1); edge.push(...l0, ...r0);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
  const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(new Float32Array(edge), 3));
  return [g, ge];
}
function buildCar(){
  const car = new T.Group(), dark = new T.MeshBasicMaterial({color: 0x101017, side: T.DoubleSide});
  const lines = new T.LineBasicMaterial({color: 0xffffff}), lightM = new T.MeshBasicMaterial({color: 0xffffff});
  const [g, ge] = coupe(); car.add(new T.Mesh(g, dark)); car.add(new T.LineSegments(ge, lines));
  const add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); car.add(o); return o; };
  // Twin taillights joined by a thin bar, and a rear wing.
  for(const x of [-.22, .22]) add(new T.BoxGeometry(.2, .045, .02), lightM, x, .175, .67);
  add(new T.BoxGeometry(.24, .012, .015), lightM, 0, .175, .67);
  add(new T.BoxGeometry(.7, .02, .1), dark, 0, .31, .6);
  const wing = new T.LineSegments(boxEdges(.7, .02, .1), lines); wing.position.set(0, .31, .6); car.add(wing);
  for(const x of [-.26, .26]) add(new T.BoxGeometry(.02, .08, .03), dark, x, .27, .6);
  const wheels = [], wg = new T.CylinderGeometry(.11, .11, .1, 18); wg.rotateZ(Math.PI/2);
  const tyre = new T.MeshBasicMaterial({color: 0x050507});
  for(const [x, z] of [[-.34, -.4], [.34, -.4], [-.34, .42], [.34, .42]]) wheels.push(add(wg, tyre, x, .11, z));
  const shadow = new T.Mesh(new T.PlaneGeometry(.9, 1.5), new T.MeshBasicMaterial({color: 0x000000, transparent: true, opacity: .6, depthWrite: false}));
  shadow.rotation.x = -Math.PI/2; shadow.position.y = .005; car.add(shadow);
  return {car, lines, tail: lightM, wheels};
}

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
  } else if(style === 'highway'){
    const n = HROWS*2*HS, geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n*3), 3));
    geo.setAttribute('color', new T.BufferAttribute(new Float32Array(n*3), 3));
    const idx = [];
    for(let r = 0; r < HROWS; r++) for(let s = 0; s < 2; s++) for(let k = 0; k < HS; k++){
      const i = (r*2 + s)*HS + k;
      if(k < HS - 1) idx.push(i, i + 1);
      if(r < HROWS - 1) idx.push(i, i + 2*HS);
    }
    geo.setIndex(idx);
    obj.hh = new Float32Array(n); fillHighway();
    obj.hills = new T.LineSegments(geo, new T.LineBasicMaterial({vertexColors: true, transparent: true, opacity: .95}));
    obj.road = new T.Mesh(new T.PlaneGeometry(ROAD*2, 26), new T.MeshBasicMaterial({color: 0x0c0c12}));
    obj.road.rotation.x = -Math.PI/2; obj.road.position.set(0, 0, -10);
    obj.edges = new T.InstancedMesh(new T.PlaneGeometry(.06, 26), new T.MeshBasicMaterial({color: 0xffffff}), 2);
    obj.dummy = new T.Object3D();
    [-ROAD + .08, ROAD - .08].forEach((x, i) => { obj.dummy.position.set(x, .004, -10); obj.dummy.rotation.set(-Math.PI/2, 0, 0); obj.dummy.updateMatrix(); obj.edges.setMatrixAt(i, obj.dummy.matrix); });
    obj.NDASH = 2*22;
    obj.dashes = new T.InstancedMesh(new T.PlaneGeometry(.05, .5), new T.MeshBasicMaterial({color: 0xffffff}), obj.NDASH);
    obj.NPOLE = 2*6;
    obj.poles = new T.InstancedMesh(new T.BoxGeometry(.04, 1, .04), new T.MeshBasicMaterial({color: 0x24242e}), obj.NPOLE);
    obj.lamps = new T.InstancedMesh(new T.BoxGeometry(.32, .04, .1), new T.MeshBasicMaterial({color: 0xffffff}), obj.NPOLE);
    obj.sun = new T.Mesh(new T.PlaneGeometry(7, 7), new T.MeshBasicMaterial({transparent: true, fog: false, depthWrite: false}));
    obj.sun.position.set(0, 1.6, -22); obj.sun.renderOrder = -1;
    Object.assign(obj, buildCar());
    [obj.sun, obj.hills, obj.road, obj.edges, obj.dashes, obj.poles, obj.lamps, obj.car].forEach(o => scene.add(o));
    hw.sunKey = '';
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
  cam.aspect = W/H; cam.fov = 50; const tanH = Math.tan(cam.fov*Math.PI/360);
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
  } else if(style === 'highway'){
    const dt = Math.min(F.dt, .1), b = F.bands(HS), H2 = obj.hh;
    // Speed follows the energy of the track.
    const speed = 6 + bass*9 + pulse*3*S.pulseAmt;
    hw.dist += dt*speed;
    const rowsNow = Math.floor(hw.dist/HROW);
    while(hw.row < rowsNow){
      hw.row++;
      H2.copyWithin(2*HS, 0, H2.length - 2*HS);
      for(let s = 0; s < 2; s++) for(let k = 0; k < HS; k++){
        const f = k/(HS - 1);
        H2[s*HS + k] = hillBase(hw.row + (s ? 500 : 0), k) + b[k]*(.3 + f*1.9);
      }
    }
    const frac = hw.dist/HROW - rowsNow;
    // Lane change on a kick that jumps out of the mix, at most every 1.4 s; on a quiet stretch, one every 6 s anyway.
    hw.since += dt; hw.quiet += dt;
    const kick = bass > .55 && bass - hw.prevBass > .18;
    hw.prevBass += (bass - hw.prevBass)*Math.min(1, dt*8);
    if((kick && hw.since > 1.4) || hw.quiet > 6){
      hw.n++; const opts = [0, 1, 2].filter(l => l !== hw.lane), next = opts[Math.floor(hhash(hw.n)*opts.length)];
      hw.from = hw.to; hw.to = LANES[next]; hw.lane = next; hw.since = 0; hw.quiet = 0;
    }
    if(hw.n === 0){ hw.from = hw.to = LANES[1]; }
    const q = Math.min(1, hw.since/.65), e = q*q*(3 - 2*q), carX = hw.from + (hw.to - hw.from)*e;
    const vel = (hw.to - hw.from)*6*q*(1 - q); // derivative of the ease: steer into the change
    const pos = obj.hills.geometry.attributes.position, colA = obj.hills.geometry.attributes.color, tmp = new T.Color();
    for(let r = 0; r < HROWS; r++) for(let s = 0; s < 2; s++) for(let k = 0; k < HS; k++){
      const i = (r*2 + s)*HS + k, v = H2[i], f = k/(HS - 1), z = 1.5 - (r - frac)*HROW;
      pos.array[i*3] = (s ? 1 : -1)*(ROAD + .25 + f*f*6.5 + f*.6); pos.array[i*3 + 1] = v*(.2 + f*.8); pos.array[i*3 + 2] = z;
      const lit = v*.5;
      tmp.copy(c1).lerp(c2, Math.min(1, lit)); tmp.multiplyScalar((1 - r/HROWS)*(.3 + Math.min(1, v*.45)));
      colA.array[i*3] = tmp.r; colA.array[i*3 + 1] = tmp.g; colA.array[i*3 + 2] = tmp.b;
    }
    pos.needsUpdate = true; colA.needsUpdate = true;
    const bright = .55 + pulse*.6*S.pulseAmt;
    obj.edges.material.color.copy(c1).multiplyScalar(Math.min(1.3, bright + .2));
    obj.dashes.material.color.copy(c2).multiplyScalar(.75);
    const dz = hw.dist % 1.2;
    for(let i = 0; i < obj.NDASH; i++){
      const lane = i % 2, j = i >> 1;
      obj.dummy.position.set(lane ? .45 : -.45, .004, 1.5 - j*1.2 + dz); obj.dummy.rotation.set(-Math.PI/2, 0, 0); obj.dummy.scale.set(1, 1, 1);
      obj.dummy.updateMatrix(); obj.dashes.setMatrixAt(i, obj.dummy.matrix);
    }
    obj.dashes.instanceMatrix.needsUpdate = true;
    const pz = hw.dist % 3;
    obj.lamps.material.color.copy(c2).multiplyScalar(Math.min(1.4, bright + .3));
    for(let i = 0; i < obj.NPOLE; i++){
      const side = i % 2 ? 1 : -1, j = i >> 1, z = 1.5 - j*3 + pz, x = side*(ROAD + .2);
      obj.dummy.rotation.set(0, 0, 0); obj.dummy.scale.set(1, 1, 1);
      obj.dummy.position.set(x, .5, z); obj.dummy.updateMatrix(); obj.poles.setMatrixAt(i, obj.dummy.matrix);
      obj.dummy.position.set(x - side*.13, 1, z); obj.dummy.updateMatrix(); obj.lamps.setMatrixAt(i, obj.dummy.matrix);
    }
    obj.poles.instanceMatrix.needsUpdate = true; obj.lamps.instanceMatrix.needsUpdate = true;
    const sk = C1.join() + C2.join();
    if(hw.sunKey !== sk){ hw.sunKey = sk; if(obj.sun.material.map) obj.sun.material.map.dispose(); obj.sun.material.map = sunTexture(C1, C2); obj.sun.material.needsUpdate = true; }
    obj.sun.scale.setScalar(1 + pulse*.04*S.pulseAmt);
    obj.road.material.color.copy(new T.Color(S.bg)).lerp(new T.Color(0x1a1a24), .6);
    // The car: steer into the lane change, lean out of it, bob with the bass.
    obj.car.position.set(carX, Math.abs(Math.sin(hw.dist*9))*.006 + bass*.012, 0);
    obj.car.rotation.set(0, -vel*.14, vel*.05);
    obj.lines.color.copy(c1); obj.tail.color.copy(c2).multiplyScalar(Math.min(1.5, .8 + pulse*.7));
    obj.wheels.forEach(w => { w.rotation.x = -hw.dist/.095; });
    const port = W < H;
    cam.aspect = W/H; cam.fov = port ? 72 : 48; cam.updateProjectionMatrix();
    cam.position.set(carX*.55, (port ? 1.05 : 1) + pulse*.04*S.pulseAmt, port ? 2.6 : 3);
    cam.lookAt(carX*.75, .3 - shiftY, -4);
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
  if(style === 'highway'){ scene.fog = new T.Fog(new T.Color(S.bg), 5, 18); }
  R.render(scene, cam);
  return canvas;
}
