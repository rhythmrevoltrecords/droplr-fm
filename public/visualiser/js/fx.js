// WebGL2 post-processing rack and a chroma keyer. Original shader code written for this app.
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;

const FS = `#version 300 es
precision highp float;
uniform sampler2D src, prev; uniform vec2 res; uniform float t, shake, zoom, fish, glitch, rgb, vhs, grain, sharp, trails, vig, dblur, mono, flash, rays, liquify, hipass, ghost;
in vec2 uv; out vec4 o;
float h(float n){ return fract(sin(n)*43758.5453); }
float h2(vec2 q){ return fract(sin(dot(q, vec2(12.9898,78.233)))*43758.5453); }
vec3 tap(vec2 q, float ca){ return vec3(texture(src, q+vec2(ca,0.)).r, texture(src, q).g, texture(src, q-vec2(ca,0.)).b); }
void main(){
  vec2 q = uv;
  float ft = floor(t*30.);
  q += shake*.025*vec2(h(ft)-.5, h(ft+7.3)-.5);
  if(liquify > 0.){
    float lt = t*.6;
    q += liquify*.035*vec2(sin(q.y*9.+lt*2.+sin(q.x*6.-lt)*1.5), cos(q.x*8.-lt*1.7+cos(q.y*7.+lt)*1.5));
  }
  if(fish > 0.){ vec2 c = q-.5; float r = dot(c,c), k = fish*.9; q = .5 + c*(1.-k*.5+2.*k*r); }
  if(vhs > 0.){
    q.x += vhs*.004*sin(q.y*40.+t*8.);
    float line = step(.985, h(floor(q.y*120.)+floor(t*20.)));
    q.x += vhs*.03*line*(h(floor(t*20.))-.5);
  }
  if(glitch > 0.){
    float gt = floor(t*12.); vec2 blk = floor(q*vec2(8.,24.));
    if(h2(blk+gt) < glitch*.3) q.x += (h2(blk.yx+gt)-.5)*.25*glitch;
  }
  float ca = rgb*.01 + glitch*.006*step(.6, h(floor(t*12.))) + vhs*.003;
  vec3 col;
  if(zoom > 0. || dblur > 0.){
    col = vec3(0.);
    for(int i = 0; i < 14; i++){
      float f = float(i)/13.;
      vec2 s = .5 + (q-.5)*(1.-zoom*.12*f) + vec2(0., dblur*.04*(f-.5));
      col += tap(s, ca);
    }
    col /= 14.;
  } else col = tap(q, ca);
  if(sharp > 0.){
    vec2 px = 1./res;
    vec3 n = texture(src, q+vec2(0.,px.y)).rgb + texture(src, q-vec2(0.,px.y)).rgb + texture(src, q+vec2(px.x,0.)).rgb + texture(src, q-vec2(px.x,0.)).rgb;
    col += sharp*.6*(col*4.-n);
  }
  if(hipass > 0.){
    vec2 px = 3./res; vec3 bl = (texture(src, q+vec2(px.x,0.)).rgb + texture(src, q-vec2(px.x,0.)).rgb + texture(src, q+vec2(0.,px.y)).rgb + texture(src, q-vec2(0.,px.y)).rgb)*.25;
    float hp = dot(col - bl, vec3(.299,.587,.114));
    col = mix(col, vec3(.5 + hp*5.), hipass);
  }
  if(rays > 0.){
    vec3 acc = vec3(0.); float dec = 1.;
    for(int i = 0; i < 24; i++){
      vec2 s = mix(q, vec2(.5), float(i)/24.*.55);
      acc += max(texture(src, s).rgb - .55, 0.)*dec; dec *= .93;
    }
    col += acc*rays*.22;
  }
  if(q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) col = vec3(0.);
  if(vhs > 0.){
    float l = dot(col, vec3(.299,.587,.114));
    col = mix(col, vec3(l)*vec3(1.05,1.,.92), vhs*.25);
    col *= 1. - vhs*.18*(.5+.5*sin(uv.y*res.y*3.14159));
    col += vhs*.08*step(.995, h2(vec2(floor(uv.y*res.y*.5), floor(t*24.))));
  }
  if(mono > 0.) col = mix(col, vec3(dot(col, vec3(.299,.587,.114))), mono);
  if(ghost > 0.){
    vec3 g = texture(prev, .5 + (uv-.5)*.985 + vec2(.004*sin(t*3.), .003*cos(t*2.3))).rgb;
    col = max(col, g*vec3(.75, .85, 1.)*(.55 + .35*ghost));
  }
  if(trails > 0.) col = max(col, texture(prev, uv).rgb*(.8+.18*trails));
  if(grain > 0.) col += (h2(uv*res+fract(t*7.)*100.)-.5)*grain*.18;
  if(flash > 0.) col = mix(col, vec3(1.), clamp(flash, 0., 1.)*.75);
  if(vig > 0.) col *= 1. - vig*smoothstep(.25, .85, length((uv-.5)*vec2(1.,1.))*1.25);
  o = vec4(clamp(col, 0., 1.), 1.);
}`;

const COPY = `#version 300 es
precision highp float; uniform sampler2D src; in vec2 uv; out vec4 o; void main(){ o = texture(src, uv); }`;

const KEY = `#version 300 es
precision highp float; uniform sampler2D src; uniform vec3 key; uniform float thr, soft, keyOn;
in vec2 uv; out vec4 o;
vec2 cbcr(vec3 c){ return vec2(-.168736*c.r-.331264*c.g+.5*c.b, .5*c.r-.418688*c.g-.081312*c.b); }
void main(){
  vec3 c = texture(src, uv).rgb; float a = 1.;
  // keyOn: 1 = remove a colour, 2 = remove black, 3 = remove white.
  if(keyOn > 2.5){
    // White: darker means more solid. Colour is un-mixed from the white so edges don't go grey.
    a = smoothstep(thr*.5, thr*.5 + soft*.5 + .001, 1. - min(min(c.r, c.g), c.b));
    c = clamp((c - (1. - a))/max(a, .001), 0., 1.);
  } else if(keyOn > 1.5){
    // Black: brighter means more solid, so glows fade out smoothly instead of ending in a hard edge.
    a = smoothstep(thr*.5, thr*.5 + soft*.5 + .001, max(max(c.r, c.g), c.b));
    c = clamp(c/max(a, .001), 0., 1.);
  } else if(keyOn > .5){
    float d = distance(cbcr(c), cbcr(key));
    a = smoothstep(thr*.5, thr*.5 + soft*.5 + .001, d);
    float kmax = max(max(key.r, key.g), key.b);
    if(key.g == kmax) c.g = min(c.g, max(c.r, c.b)*1.02);
    else if(key.b == kmax) c.b = min(c.b, max(c.r, c.g)*1.02);
    else c.r = min(c.r, max(c.g, c.b)*1.02);
  }
  o = vec4(c*a, a);
}`;

function program(gl, fs){
  const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if(!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  if(!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for(let i = 0; i < n; i++){ const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
  return {p, u};
}
function setup(gl){
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
function tex(gl){
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

export class FX {
  constructor(){
    this.c = document.createElement('canvas');
    const gl = this.gl = this.c.getContext('webgl2', {preserveDrawingBuffer: true, alpha: false, antialias: false});
    this.ok = false; if(!gl) return;
    try { this.main = program(gl, FS); this.copy = program(gl, COPY); } catch(e){ console.error(e); return; }
    setup(gl);
    this.src = tex(gl); this.ping = [0, 1].map(() => ({t: tex(gl), f: gl.createFramebuffer()}));
    this.cur = 0; this.ok = true; this.resize(16, 16);
  }
  resize(W, H){
    if(!this.ok || (this.c.width === W && this.c.height === H)) return;
    const gl = this.gl; this.c.width = W; this.c.height = H;
    for(const pp of this.ping){
      gl.bindTexture(gl.TEXTURE_2D, pp.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pp.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pp.t, 0);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  clearTrails(){ if(!this.ok) return; const gl = this.gl; for(const pp of this.ping){ gl.bindFramebuffer(gl.FRAMEBUFFER, pp.f); gl.clear(gl.COLOR_BUFFER_BIT); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  run(source, P, t){
    const gl = this.gl, W = this.c.width, H = this.c.height;
    gl.bindTexture(gl.TEXTURE_2D, this.src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    const a = this.ping[this.cur], b = this.ping[1 - this.cur];
    gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.viewport(0, 0, W, H);
    const m = this.main; gl.useProgram(m.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.src); gl.uniform1i(m.u.src, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.t); gl.uniform1i(m.u.prev, 1);
    gl.uniform2f(m.u.res, W, H); gl.uniform1f(m.u.t, t);
    for(const k of ['shake','zoom','fish','glitch','rgb','vhs','grain','sharp','trails','vig','dblur','mono','flash','rays','liquify','hipass','ghost']) gl.uniform1f(m.u[k] ?? null, P[k] || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.useProgram(this.copy.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(this.copy.u.src, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.cur = 1 - this.cur;
    return this.c;
  }
}

export class Keyer {
  constructor(){
    this.c = document.createElement('canvas');
    const gl = this.gl = this.c.getContext('webgl2', {preserveDrawingBuffer: true, premultipliedAlpha: true, alpha: true});
    this.ok = false; if(!gl) return;
    try { this.k = program(gl, KEY); } catch(e){ console.error(e); return; }
    setup(gl); this.t = tex(gl); this.ok = true;
  }
  run(source, sw, sh, key, thr, soft, on){
    const gl = this.gl;
    if(this.c.width !== sw || this.c.height !== sh){ this.c.width = sw; this.c.height = sh; }
    gl.viewport(0, 0, sw, sh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, this.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.useProgram(this.k.p); gl.uniform1i(this.k.u.src, 0);
    gl.uniform3f(this.k.u.key, key[0]/255, key[1]/255, key[2]/255); gl.uniform1f(this.k.u.thr, thr); gl.uniform1f(this.k.u.soft, soft); gl.uniform1f(this.k.u.keyOn, on === true ? 1 : +on || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this.c;
  }
}
