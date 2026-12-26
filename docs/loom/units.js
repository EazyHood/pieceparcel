// One tick is half a micrometre. 1/16 inch, 1/4 inch and 0.01 cm are all exact.
// At the size and count bounds, even the sum of every area is a safe integer.
export const INCH = 50_800, CM = 20_000, SEAM = INCH / 4, STEP = INCH / 16;
export const MIN_CUT = 1.5 * INCH, MAX_CUT = 10 * INCH, MAX_EDGE = 160 * INCH;
export const MAX_GOAL = 24, MAX_STOCK = 96;
export const unitSize = u => u === 'in' ? INCH : u === 'cm' ? CM : fail('unit');
const glyphs = { '⅛':'1/8', '¼':'1/4', '⅜':'3/8', '½':'1/2', '⅝':'5/8', '¾':'3/4', '⅞':'7/8' };
const compact = Object.fromEntries(Object.entries(glyphs).map(([f,n]) => [n,f]));
export function fail(code, detail='') {
  const error = new Error(code+(detail ? ' '+detail : ''));
  error.code = code;
  error.detail = detail;
  throw error;
}
export function integer(n, lo=1, hi=Number.MAX_SAFE_INTEGER, code='number') {
  if (!Number.isSafeInteger(n) || n < lo || n > hi) fail(code);
  return n;
}
export function measure(raw, unit='in') {
  const base = unitSize(unit);
  let s = String(raw).trim().toLowerCase();
  if (!s || s.length > 26 || (unit === 'in' && /cm$/.test(s)) || (unit === 'cm' && /(?:in|["″])$/.test(s))) fail('measure');
  s = s.replace(/(?:in|cm|["″])$/, '').replace(/[⅛¼⅜½⅝¾⅞]/g, g=>' '+glyphs[g]).trim().replace(',', '.');
  const fraction = /^(?:(\d{1,3})\s+)?(\d{1,2})\/(\d{1,2})$/.exec(s);
  let numerator, denominator;
  if (fraction && unit === 'in') {
    const [,whole='0',top,bottom] = fraction;
    if (![2,4,8,16].includes(Number(bottom)) || +top>=+bottom || +top<1) fail('measure');
    denominator = +bottom;
    numerator = +whole*denominator + +top;
  } else {
    if (!/^(?:\d{1,3}(?:\.\d{1,5})?|\.\d{1,5})$/.test(s)) fail('measure');
    denominator = 10 ** (s.split('.')[1]?.length || 0);
    numerator = Number(s.replace('.',''));
  }
  const ticks = numerator*base/denominator;
  if (!Number.isSafeInteger(ticks)) fail('precision');
  return integer(ticks,1,MAX_EDGE,'edge');
}
const decimal = (value, digits=5) => String(+value.toFixed(digits));
export function valueOfLength(n, unit, short=false) {
  integer(n,0);
  if (unit === 'cm') return decimal(n / CM);
  if (unit !== 'in') fail('unit');
  const rem = n % INCH;
  if (!rem) return String(n / INCH);
  if (n % STEP === 0) {
    let f=rem/STEP,d=16;
    while (f%2===0) { f/=2; d/=2; }
    const w=Math.floor(n/INCH), frac=f+'/'+d;
    if (short && compact[frac]) return (w||'')+compact[frac];
    return (w ? w+' ' : '')+frac;
  }
  // A metric edge may be a repeating decimal in inches. Never round stock up.
  if ((n * 10000) % INCH === 0) return decimal(n / INCH,4);
  return '≈'+decimal(Math.floor(n*10000/INCH)/10000,4);
}
export const dim = (n,u='in') => valueOfLength(n,u,true)+(u==='in'?'″':' cm');
export const dims = (w,h,u='in') => valueOfLength(w,u,true)+' × '+dim(h,u);
export function exact(n,u='in') {
  const v = dim(n,u);
  return v.startsWith('≈') ? dim(n,'cm')+' ('+v+')' : v;
}
// Preserve measurements across unit toggles, even when a metric value has no
// terminating representation in inches. Never parse an approximate display.
export function editable(n,u) {
  const v = valueOfLength(n,u);
  return v.startsWith('≈') ? valueOfLength(n,'cm')+' cm' : v;
}
export function readLength(s,u) {
  if (/cm\s*$/i.test(s)) return measure(s,'cm');
  if (/(?:in|["″])\s*$/i.test(s)) return measure(s,'in');
  return measure(s,u);
}
export function cutValue(n) { return integer(n, MIN_CUT, MAX_CUT, 'size'); }
export function finishedSide(n, cut) { return n * (cutValue(cut) - 2 * SEAM); }
