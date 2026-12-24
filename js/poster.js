// Every poster is a cross-section: rings round a centre, each show with its own way of bending them.
import { pick, esc } from './kit.js';
const mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; };
const BEND = {
  jag: (a, i, s) => 1 + 0.16 * (pick(`${s}${i}${Math.floor((a + 7) * 5)}`) - 0.5) * 2, even: () => 1, wave: (a, i) => 1 + 0.09 * Math.sin(a * 7 + i * 0.9), soft: (a, i) => 1 + 0.17 * Math.sin(a * 2 + i * 0.35) + 0.06 * Math.sin(a * 3 - i * 0.5),
  wob: (a, i) => 1 + 0.07 * Math.sin(a * 5 + i * 2.1) + 0.05 * Math.sin(a * 3 + i), spike: (a, i) => 1 + (i % 2 ? 0.2 : 0.08) * Math.abs(((a * 9 / Math.PI) % 1 + 1) % 1 - 0.5) * 2, step: (a) => 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) * 0.86,
};
const HEART = { jag: [150, 118], even: [150, 128], wave: [92, 150], soft: [205, 96], wob: [150, 132], spike: [150, 130], step: [168, 120] };
export function art(e, cls = '') {
  const [cx, cy] = HEART[e.art], f = BEND[e.art], n = 10, P = []; for (let i = 0; i < n; i++) { const R = 262 - i * 26, N = e.art === 'jag' ? 80 : 120; let d = ''; for (let j = 0; j < N; j++) { const a = j / N * Math.PI * 2 - Math.PI, r = R * f(a, i, e.id); d += `${j ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`; } P.push(`<path d="${d}Z" fill="${i % 2 ? mix(e.a, e.b, 0.1 + i * 0.03) : mix(e.b, e.a, i * 0.035)}"/>`); }
  return `<svg class="art ${cls}" viewBox="0 0 300 400" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect width="300" height="400" fill="${e.b}"/>${P.join('')}<circle cx="${cx}" cy="${cy}" r="9" fill="${e.b}"/></svg>`;
}
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const inkOn = (h) => ((lum(h) + 0.05) / (lum('#14122a') + 0.05) > 1.05 / (lum(h) + 0.05) ? '#14122a' : '#ffffff');
export function poster(e, foot) { const w = e.en.split(/\s+/), long = Math.max(...w.map((x) => x.length)), size = Math.min(16.5, 86 / (long * 0.84)); return `<span class="poster" style="--b:${e.b};--t:${inkOn(e.b)}">${art(e)}<span class="bill"><b style="font-size:${size.toFixed(1)}cqw">${esc(e.en)}</b><small>${foot}</small></span></span>`; }
