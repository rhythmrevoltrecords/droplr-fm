// Bold, italic and underline for the title and lyrics, for any font.
// Each font is loaded in one weight, so bold is drawn as a matching outline around the letters
// (works even on fonts that are already their heaviest), italic asks the browser for a slanted
// version (it synthesises one when the font has none), and underline is drawn by hand because
// canvas text has no underline.
import { fw } from './fonts.js';

export const fontStr = (name, size, st = {}) => `${st.i ? 'italic ' : ''}${fw(name)} ${size}px "${name}", sans-serif`;

// Draw txt with the context's current fillStyle, alignment and baseline.
export function drawStyled(x, txt, X, Y, size, st = {}, maxW){
  const args = maxW ? [txt, X, Y, maxW] : [txt, X, Y];
  x.fillText(...args);
  if(st.b){
    x.save(); x.shadowBlur = 0; x.shadowColor = 'transparent';
    x.strokeStyle = x.fillStyle; x.lineWidth = size*.055; x.lineJoin = 'round'; x.miterLimit = 2;
    x.strokeText(...args); x.restore();
  }
  if(st.u){
    let w = x.measureText(txt).width; if(maxW) w = Math.min(w, maxW);
    const a = x.textAlign, left = a === 'center' ? X - w/2 : a === 'right' || a === 'end' ? X - w : X;
    const b = x.textBaseline, base = b === 'middle' ? Y + size*.36 : b === 'top' || b === 'hanging' ? Y + size*.95 : b === 'bottom' ? Y : Y + size*.02;
    const th = Math.max(1, size*.06);
    x.save(); x.shadowBlur = 0; x.fillRect(left, base + size*.1, w, th); x.restore();
  }
}
