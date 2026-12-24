// Small shared helpers: language, saved state, dates. No page markup lives here.
export const Q = new URLSearchParams(location.search);
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window: keep going without saving */ } };

if (Q.has('ns') || Q.has('still')) document.documentElement.classList?.add('in-card'); // inside a slide's phone: no desktop scrollbars

let lang = ['zh', 'en'].includes(Q.get('lang')) ? Q.get('lang') : ['zh', 'en'].includes(read('tw-lang')) ? read('tw-lang') : document.documentElement.dataset?.default === 'en' ? 'en' : 'zh';
export const getLang = () => lang;
export const t = (zh, en) => (lang === 'zh' ? zh : en);
export function setLang(v) { lang = v; if (!Q.has('lang')) write('tw-lang', v); document.documentElement.lang = v === 'zh' ? 'zh-CN' : 'en-GB'; }
document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en-GB';
export const langSwitch = () => `<div class="lang" role="group" aria-label="语言 Language"><button type="button" data-lang="zh" aria-pressed="${lang === 'zh'}">简体中文</button><button type="button" data-lang="en" aria-pressed="${lang === 'en'}">English</button></div>`;

/** Saved state shared by every open page of the same app. ?ns= keeps the slides apart from the real demo; ?still keeps nothing. */
export function createStore(app, seed) {
  const key = `${app}:${Q.get('ns') || 'main'}`, still = Q.has('still'), subs = new Set();
  const raw = seed; seed = () => ({ ...raw(), v: 1, day: iso(now()) }); // a new day starts a fresh demo, so no date is ever in the past
  const load = () => { if (still) return seed(); try { const v = JSON.parse(read(key)); return v?.v === 1 && v.day === iso(now()) ? v : seed(); } catch { return seed(); } };
  let S = load();
  const tell = () => subs.forEach((f) => f(S));
  const save = () => { if (!still) write(key, JSON.stringify(S)); };
  if (!still && !read(key)) save();
  addEventListener('storage', (e) => { if (!still && e.key === key) { S = load(); tell(); } });
  return { get: () => S, set(fn) { fn(S); save(); tell(); }, on: (f) => subs.add(f), reset() { S = seed(); save(); tell(); } };
}

export const now = () => (Q.has('now') ? new Date(Q.get('now')) : new Date());
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (n, from = now()) => { const d = new Date(from); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
export const parse = (s) => new Date(`${s}T12:00:00`);
const WZ = '日一二三四五六', WE = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ME = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const weekday = (d) => t(`周${WZ[d.getDay()]}`, WE[d.getDay()]);
export const dayMonth = (d) => t(`${d.getMonth() + 1}月${d.getDate()}日`, `${d.getDate()} ${ME[d.getMonth()]}`);
export const dateLabel = (s) => { const d = parse(s); return t(`${dayMonth(d)} ${weekday(d)}`, `${weekday(d)} ${dayMonth(d)}`); };
export const yuan = (n) => `¥${Math.round(n).toLocaleString('en-US')}`;
/** Same input, same number from 0 to 1. Keeps the invented diary steady between visits. */
export const pick = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

let timer;
export function toast(msg) { let el = $('#toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); } el.textContent = msg; el.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => el.classList.remove('on'), 2600); }

/** Redraw a region but keep the keyboard focus and sideways scroll where they were. */
export function paint(el, html) {
  const a = document.activeElement, k = el.contains(a) ? a.dataset?.k : null, sc = Object.fromEntries($$('[data-scroll]', el).map((e) => [e.dataset.scroll, [e.scrollLeft, e.scrollTop]]));
  el.innerHTML = html;
  for (const e of $$('[data-scroll]', el)) if (sc[e.dataset.scroll]) [e.scrollLeft, e.scrollTop] = sc[e.dataset.scroll];
  if (k) $(`[data-k="${CSS.escape(k)}"]`, el)?.focus({ preventScroll: true });
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) { setLang(b.dataset.lang); dispatchEvent(new Event('lang')); } });
