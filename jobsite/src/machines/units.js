// The machines work in metres, kilograms and km/h. With the region set to United States the driver reads feet, pounds and mph.
const F = { 'km/h': [.621371, 'mph'], 'm/min': [3.28084, 'ft/min'], 'm/s': [3.28084, 'ft/s'], 'square metres': [10.7639, 'square feet'], 'square metre': [10.7639, 'square feet'], 'cubic metres': [1.30795, 'cubic yards'], 'cubic metre': [1.30795, 'cubic yards'], m3: [1.30795, 'yd3'], 'm³': [1.30795, 'yd³'], m2: [10.7639, 'sq ft'], 'm²': [10.7639, 'sq ft'], m: [3.28084, 'ft'], metres: [3.28084, 'ft'], metre: [3.28084, 'ft'], cm: [.393701, 'in'], mm: [.0393701, 'in'], kg: [2.20462, 'lb'], tonnes: [2204.62, 'lb'], tonne: [2204.62, 'lb'], t: [2204.62, 'lb'], litres: [.264172, 'gal'], litre: [.264172, 'gal'], kilos: [2.20462, 'lb'], kPa: [20.8854, 'psf'], MPa: [145.038, 'psi'], kN: [224.809, 'lbf'] };
const UNIT = 'square metres|square metre|cubic metres|cubic metre|km\\/h|m\\/min|m\\/s|m3|m³|m2|m²|metres|metre|cm|mm|kg|kilos|kPa|MPa|kN|tonnes|tonne|litres|litre|m|t', NUM = '\\d(?:[\\d,]*\\d)?(?:\\.\\d+)?';
const RUN = new RegExp(`((?:${NUM})(?:(?: x | by | to | or | and )(?:${NUM}))*)([ -]?)(${UNIT})(?![\\w³²])`, 'g'), ONE = new RegExp(NUM, 'g');
const WORDS = [[/\bcubic metre(s?)\b/g, 'cubic yard$1'], [/\ba metre or two\b/g, 'a yard or two'], [/\bhalf a metre\b/g, 'a foot and a half'], [/\ba metre and a half\b/g, '5 ft'], [/\b(a|one) metre\b/g, '3 ft'], [/\bper metre\b/g, 'per 3 ft'], [/\bevery metre\b/g, 'every 3 ft'], [/\ba tonne\b/g, '2,200 lb'], [/\bMetres\b/g, 'Feet'], [/\bmetres\b/g, 'feet']];
const SPELT = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60 }, SAY = new RegExp(`\\b(${Object.keys(SPELT).join('|')}) (?=(?:cubic |square )?(?:metres?|tonnes?|litres?|kilos)\\b)`, 'gi'), EIGHTH = ['', '1/8', '1/4', '3/8', '1/2', '5/8', '3/4', '7/8'];
const inches = (v) => { const e = Math.round(v * 8), w = Math.floor(e / 8), f = EIGHTH[e % 8]; return [w || (f ? '' : '0'), f].filter(Boolean).join(' '); };
const comma = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
// a number in the driver's unit, rounded the way a gauge or a person would. src is the number as it was written, so 7 t does not become 15,432 lb
export function show(v, unit, src = String(v)) {
  const [f, to] = F[unit], n = v * f, a = Math.abs(n), dec = src.split('.')[1]?.length || 0, dig = Math.max(2, src.replace(/\D/g, '').length); if (to === 'lb' || to === 'lbf') { const p = a < 100 ? 1 : a < 10000 && dig > 2 ? 10 : 10 ** Math.max(1, Math.floor(Math.log10(a || 1)) - dig + 1); return comma(Math.round(n / p) * p); }
  if (to === 'psi') return comma(Math.round(n / 500) * 500); if (to === 'psf') return comma(Math.round(n / 10) * 10);
  if (to === 'in') return unit === 'mm' && n >= 0 && a < 12 ? inches(n) : n.toFixed(a < 10 ? 1 : 0); return n.toFixed(to === 'mph' || to === 'psf' || to === 'gal' || a >= 20 || (!dec && a > 3) ? 0 : 1).replace(/^(-?\d+)\.0$/, dec ? '$&' : '$1');
}
export const isUS = (sim) => sim.state.get('settings.region') === 'us';
export function toUS(s) { if (typeof s !== 'string' || !s) return s; let out = s.replace(SAY, (w, n) => SPELT[n.toLowerCase()] + ' ').replace(/(-?\d+(?:\.\d+)?) ?°C\b/g, (_, c) => Math.round(+c * 1.8 + 32) + ' °F').replace(RUN, (_, run, gap, u) => run.replace(ONE, (n) => show(+n.replace(/,/g, ''), u, n)) + (gap || ' ') + F[u][1]); for (const [a, b] of WORDS) out = out.replace(a, b); return out; }
export function local(sim, x) { // same for the body of a card: a string, a list of them, or built elements
  if (!isUS(sim) || !x) return x; if (typeof x === 'string') return toUS(x); if (Array.isArray(x)) return x.map((y) => local(sim, y)); if (x.nodeType === 3) x.data = toUS(x.data); else if (x.childNodes) for (const n of x.childNodes) local(sim, n); return x;
}
export function cellUS(t) { // one gauge: the value goes with the last word of its unit
  const u = String(t.unit || ''), k = u.split(' ').pop(); if (u === '°C') return { ...t, value: Math.round(+t.value * 1.8 + 32), unit: '°F' }; if (!F[k]) return u ? { ...t, unit: toUS(u) } : { ...t, value: toUS(t.value) }; const v = +t.value; return { ...t, value: Number.isFinite(v) && t.value !== '' ? show(v, k, String(t.value)) : toUS(t.value), unit: u === k ? F[k][1] : toUS(u) };
}
