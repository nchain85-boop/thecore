// Tidewright 3:4 cards, 900 x 1200, with live apps inside the phones.
import { $, $$, Q } from './kit.js';
const LOGO = '<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="22" fill="#ff5a36"/><path fill="#fff" d="M20 20H80V37H59V55H42V37H20ZM52 60H69V82H52Z"/></svg>';
const ease = (x) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
// Height of the water at each point along the five cards. It dips under the poll so the choices stay on white.
const LEVEL = [[0, 800], [900, 750], [1800, 790], [2250, 800], [2690, 1060], [3450, 1060], [3800, 830], [4500, 700]];
/** One long waterline that runs on from card to card. */
function water(i, x) { const X = i * 900 + x, w = 22 * Math.sin(X / 900 * 5.84 + 0.6) + 10 * Math.sin(X / 900 * 13.2 + 1); const j = LEVEL.findIndex((l) => l[0] >= X), b = LEVEL[Math.max(1, j < 0 ? LEVEL.length - 1 : j)], a = LEVEL[LEVEL.indexOf(b) - 1]; return a[1] + (b[1] - a[1]) * ease((X - a[0]) / (b[0] - a[0])) + w; }
/** A phone running a real page. Sizes are in card pixels; the page inside is always 390 wide. */
export const phone = (src, { x, y, w, h = w * 2.16, title }) => { const p = w * 0.028, k = (w - p * 2) / 390; return `<div class="ph" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${w * 0.125}px;padding:${p}px"><div style="border-radius:${w * 0.1}px"><iframe src="${src}" title="${title}" style="width:390px;height:${(h - p * 2) / k}px;transform:scale(${k})"></iframe></div></div>`; };
export const grid = (cells) => `<ol class="four">${cells.map((c, i) => `<li><div class="pic" style="background:${c.bg ?? '#fff'}">${c.html}</div><p><b>${i + 1}</b>${c.zh}<small>${c.en}</small></p></li>`).join('')}</ol>`;
export const poll = (items) => `<ol class="poll">${items.map(([zh, en], i) => `<li><b>${i + 1}</b><span>${zh}</span><small>${en}</small></li>`).join('')}</ol>`;

export function mountSlides({ name, colour, slides }) {
  const n = slides.length, wave = (i) => { let d = 'M-10 1210'; for (let x = -10; x <= 910; x += 10) d += `L${x} ${water(i, x).toFixed(1)}`; return d + 'L910 1210Z'; };
  document.body.innerHTML = `<div class="bar"><a href="../">返回${name}</a><p>左右键翻页，按 Esc 退出干净截图</p></div><main class="deck">${slides.map((s, i) => `<section class="slot" aria-label="${i + 1} / ${n}"><article class="card ${s.cls ?? ''}" id="s${i + 1}"><svg class="water" viewBox="0 0 900 1200" aria-hidden="true"><path fill="${colour}" d="${wave(i)}"/></svg>${s.body}<header>${LOGO}<b>Tidewright</b><i>概念作品</i></header><h1>${s.zh[0]}<br>${s.zh[1]}</h1><p class="en">${s.en}</p><p class="sub">${s.sub}</p></article></section>`).join('')}</main><button type="button" class="clean" aria-pressed="false">干净截图<small>Clean Screenshot Mode</small></button>`;
  let at = Math.min(n, Math.max(1, Number(Q.get('slide')) || 1)) - 1, clean = false;
  const fit = () => { const W = clean ? innerWidth : Math.min(innerWidth - 32, 560), k = clean ? Math.min(innerWidth / 900, innerHeight / 1200) : W / 900; document.documentElement.style.setProperty('--k', k); };
  const show = () => { $$('.slot').forEach((e, i) => e.classList.toggle('on', i === at)); if (!clean) $$('.slot')[at].scrollIntoView({ block: 'center' }); };
  const set = (v) => { clean = v; document.documentElement.classList.toggle('is-clean', v); $('.clean').setAttribute('aria-pressed', v); fit(); show(); };
  const go = (d) => { at = Math.min(n - 1, Math.max(0, at + d)); show(); };
  $('.clean').addEventListener('click', () => set(true));
  addEventListener('resize', fit);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); go(1); } if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(-1); } });
  // On a phone there are no keys: swipe the card to turn the page, tap the empty space around it to leave.
  let sx = null; const deck = $('.deck');
  deck.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  deck.addEventListener('pointerup', (e) => { if (!clean || sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); else if (!e.target.closest('.card')) set(false); });
  $$('.slot').forEach((e, i) => e.addEventListener('pointerenter', () => { if (!clean) at = i; }));
  fit(); set(Q.has('clean')); if (!Q.has('slide')) scrollTo(0, 0);
}
