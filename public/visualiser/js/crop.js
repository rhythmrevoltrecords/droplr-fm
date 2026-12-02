// Crop dialog: pan and zoom an image inside a frame of a chosen aspect, returns a canvas.
const $ = id => document.getElementById(id);
export function cropImage(img, aspects){
  return new Promise(resolve => {
    const dlg = $('cropDlg'), cv = $('cropCv'), x = cv.getContext('2d');
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    let asp = aspects[0].v || iw/ih, zoom = 1, cx = iw/2, cy = ih/2, drag = null;
    $('cropAsp').innerHTML = aspects.map((a, i) => `<button class="chip" data-i="${i}" aria-pressed="${i === 0}">${a.label}</button>`).join('');
    const rect = () => { const base = Math.min(iw, ih*asp); const w = base/zoom, h = w/asp; return {w, h, x: Math.max(0, Math.min(iw - w, cx - w/2)), y: Math.max(0, Math.min(ih - h, cy - h/2))}; };
    const draw = () => {
      const V = cv.width, s = Math.min(V/iw, V/ih), ox = (V - iw*s)/2, oy = (V - ih*s)/2, r = rect();
      x.fillStyle = '#0f0f14'; x.fillRect(0, 0, V, V); x.drawImage(img, ox, oy, iw*s, ih*s);
      x.fillStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.rect(0, 0, V, V); x.rect(ox + r.x*s, oy + r.y*s, r.w*s, r.h*s); x.fill('evenodd');
      x.strokeStyle = '#1ed760'; x.lineWidth = 2; x.strokeRect(ox + r.x*s, oy + r.y*s, r.w*s, r.h*s);
      return s;
    };
    $('cropZoom').value = 1;
    $('cropZoom').oninput = e => { zoom = +e.target.value; draw(); };
    $('cropAsp').onclick = e => { const b = e.target.closest('button'); if(!b) return; const a = aspects[+b.dataset.i]; asp = a.v || iw/ih; zoom = 1; $('cropZoom').value = 1;
      $('cropAsp').querySelectorAll('button').forEach(k => k.setAttribute('aria-pressed', k === b)); draw(); };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); const r = rect(); drag = {x: e.clientX, y: e.clientY, cx: r.x + r.w/2, cy: r.y + r.h/2}; };
    cv.onpointermove = e => { if(!drag) return; const s = draw(), k = cv.width/cv.getBoundingClientRect().width; cx = drag.cx + (e.clientX - drag.x)*k/s; cy = drag.cy + (e.clientY - drag.y)*k/s; const r = rect(); cx = r.x + r.w/2; cy = r.y + r.h/2; draw(); };
    cv.onpointerup = () => { drag = null; };
    const finish = ok => {
      dlg.close();
      if(!ok){ resolve(null); return; }
      const r = rect(), sc = Math.min(1, 2048/Math.max(r.w, r.h)), out = document.createElement('canvas');
      out.width = Math.round(r.w*sc); out.height = Math.round(r.h*sc);
      out.getContext('2d').drawImage(img, r.x, r.y, r.w, r.h, 0, 0, out.width, out.height);
      resolve(out);
    };
    $('cropOk').onclick = () => finish(true); $('cropSkip').onclick = () => finish(false);
    dlg.oncancel = e => { e.preventDefault(); finish(false); };
    dlg.showModal(); draw();
  });
}
