// The building, what is on, and how to get there and home. Everything the model draws and the planner uses comes from here.
import { pick, clamp, addDays, iso } from './kit.js';
// ---------- shape: an oval, measured by how far round (f, 0 to 1 clockwise from north) and how far out from the floor's edge (d, metres) ----------
const RX = 36, RZ = 22, POW = 2 / 2.5, TAU = Math.PI * 2;
const raw = (a, d) => { const c = Math.cos(a), s = Math.sin(a); return [(RX + d) * Math.sign(c) * Math.abs(c) ** POW, (RZ + d) * Math.sign(s) * Math.abs(s) ** POW]; };
const N = 1440, ARC = (() => { const out = [0]; let p = raw(-Math.PI / 2, 14); for (let i = 1; i <= N; i++) { const q = raw(-Math.PI / 2 + TAU * i / N, 14); out.push(out[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; } return out; })();
export const angle = (f) => { f = ((f % 1) + 1) % 1; const t = f * ARC[N]; let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ARC[m] <= t) lo = m; else hi = m; } return -Math.PI / 2 + TAU * (lo + (t - ARC[lo]) / (ARC[hi] - ARC[lo])) / N; };
export const at = (f, d) => raw(angle(f), d);
export const LAP = Array.from({ length: 200 }, (_, i) => { const a = at(i / 200, 25), b = at((i + 1) / 200, 25); return Math.hypot(a[0] - b[0], a[1] - b[1]); }).reduce((x, y) => x + y, 0);
export const between = (a, b) => { const d = (((b - a) % 1) + 1.5) % 1 - 0.5; return d; }; // shortest way round, signed

// ---------- layers, from the surface down ----------
export const LAYERS = [
  { id: 'crust', en: 'Roof', zh: '屋顶', big: ['Crust', '地壳'], colour: '#f4f6fb', depth: '+42 m', te: 'A ribbed shell with no pillars inside, so no seat is behind one. Rain from it flushes the toilets.', tz: '带肋的外壳，里面没有一根柱子，所以没有座位会被挡住。屋顶的雨水用来冲厕所。' },
  { id: 'upper', en: 'Upper seats', zh: '上层看台', big: ['Upper mantle', '上地幔'], colour: '#ff5a4e', depth: '+15 m', te: 'Blocks 401 to 432. The steepest rake in the building, so you see over the person in front.', tz: '401 到 432 区。全馆坡度最大，前排的人挡不住你。' },
  { id: 'club', en: 'Suites', zh: '包厢', big: ['Transition', '过渡层'], colour: '#ffb32e', depth: '+10 m', te: 'Thirty-two suites, each with its own bar, behind five rows of wide seats. This is also the quietest floor.', tz: '32 个包厢，每个都有自己的吧台，前面是五排宽座位，也是最安静的一层。' },
  { id: 'lower', en: 'Lower seats', zh: '下层看台', big: ['Lower mantle', '下地幔'], colour: '#e8327c', depth: '+1 m', te: 'Blocks 101 to 124, wrapped round the floor. Row A is two metres from the action.', tz: '101 到 124 区，围着场地一圈。A 排离场地只有两米。' },
  { id: 'ring', en: 'Food and toilets', zh: '餐饮和洗手间', big: ['Outer core', '外核'], colour: '#12a594', depth: '0 m', te: 'One street all the way round. You are never more than three minutes from a toilet.', tz: '绕场一圈的一条街。走到最近的洗手间不超过三分钟。' },
  { id: 'floor', en: 'The floor', zh: '场地', big: ['Inner core', '内核'], colour: '#2f5bea', depth: '0 m', te: 'Stage, court or ice. It can change from one to another overnight.', tz: '舞台、球场或冰面，一个晚上就能换好。' },
  { id: 'under', en: 'Backstage', zh: '后台', big: ['The centre', '地心'], colour: '#5b2a86', depth: '-12 m', te: 'Dressing rooms, kitchens and a lorry park. You cannot go here, but you can look.', tz: '化妆间、厨房和货车停车场。您进不来，但可以看看。' },
];
// ---------- seats ----------
const tier = (n, first, layer, rows, d0, step, y0, rise) => Array.from({ length: n }, (_, i) => ({ id: String(first + i), layer, i, n, f0: i / n, f1: (i + 1) / n, f: (i + 0.5) / n, rows, d0, step, y0, rise }));
export const BLOCKS = [...tier(24, 101, 'lower', 16, 2, 0.92, 1.1, 0.5), ...tier(16, 201, 'club', 5, 19.4, 0.95, 10, 0.55), ...tier(32, 401, 'upper', 18, 27.5, 0.9, 14.6, 0.74)];
export const block = (id) => BLOCKS.find((b) => b.id === id);
export const seatAt = (b, row = Math.floor(b.rows / 2), f = b.f) => { const d = b.d0 + row * b.step, [x, z] = at(f, d); return [x, b.y0 + row * b.rise, z]; };
export const STAGE = { end: [-24, 1.8, 0], round: [0, 1.5, 0], court: [0, 0.5, 0], ice: [0, 0.3, 0] };
export const closed = (b, set) => set === 'end' && Math.abs(between(b.f, 0.75)) < 0.115; // behind the stage
export const tight = (b, set) => set === 'end' && b.layer === 'lower' && !closed(b, set) && Math.abs(between(b.f, 0.75)) < 0.16; // beside the speakers, so part of the stage is hidden
export const metres = (b, set) => { const s = seatAt(b), t = STAGE[set]; return Math.round(Math.hypot(s[0] - t[0], s[1] - t[1], s[2] - t[2])); };

// ---------- gates, stairs and places ----------
export const GATES = [['A', 0.5, 'Main square, tube', '主广场，地铁'], ['B', 0.36, 'Buses', '公交'], ['C', 0.2, 'Car park', '停车场'], ['D', 0, 'River pier', '河边码头'], ['E', 0.82, 'Taxis', '出租车'], ['F', 0.64, 'Bikes', '自行车']].map(([id, f, en, zh]) => ({ id, f, en, zh }));
const P = (type, level, f, en, zh) => ({ id: `${type}${level}-${Math.round(f * 1000)}`, type, level, f, en, zh });
export const PLACES = [
  ...[0.07, 0.17, 0.3, 0.43, 0.57, 0.7, 0.93].map((f) => P('toilet', 1, f, 'Toilets', '洗手间')), ...[0.1, 0.35, 0.6, 0.86].map((f) => P('toilet', 4, f, 'Toilets', '洗手间')), ...[0.19, 0.55, 0.91].map((f) => P('access', 1, f, 'Accessible toilet and changing place', '无障碍洗手间')), P('access', 4, 0.37, 'Accessible toilet', '无障碍洗手间'),
  P('food', 1, 0.03, 'Magma, wood-fired pizza', 'Magma 炉火披萨'), P('food', 1, 0.14, 'Steam Vent, bao and dumplings', '蒸汽口 包子和饺子'), P('food', 1, 0.27, 'Bedrock Burger', '基岩汉堡'), P('food', 1, 0.4, 'Fault Line Fries', '断层薯条'), P('food', 1, 0.53, 'Seam, vegan bowls', '矿脉 素食碗'), P('food', 1, 0.67, 'Tectonic Tacos', '板块塔可'), P('food', 1, 0.88, 'Sediment, cakes and coffee', '沉积岩 蛋糕咖啡'), P('food', 4, 0.05, 'Summit Pies', '山顶派'), P('food', 4, 0.3, 'Bedrock Burger, upper', '基岩汉堡 上层店'), P('food', 4, 0.55, 'Steam Vent, upper', '蒸汽口 上层店'), P('food', 4, 0.8, 'Crust, pizza slices', '地壳 切片披萨'),
  P('bar', 1, 0.1, 'North Bar', '北吧'), P('bar', 1, 0.34, 'East Bar', '东吧'), P('bar', 1, 0.6, 'South Bar', '南吧'), P('bar', 4, 0.2, 'Upper Bar', '上层吧'), P('bar', 4, 0.7, 'Sky Bar', '天空吧'),
  ...[0.12, 0.46, 0.8].map((f) => P('water', 1, f, 'Free water', '免费饮水')), ...[0.25, 0.75].map((f) => P('water', 4, f, 'Free water', '免费饮水')), P('shop', 1, 0.49, 'The shop', '纪念品店'), P('shop', 1, 0.23, 'Tour merchandise', '巡演周边'), P('aid', 1, 0.38, 'First aid', '急救站'), P('aid', 1, 0.85, 'First aid', '急救站'), P('quiet', 1, 0.63, 'Quiet room', '安静室'),
];
export const TYPES = { toilet: ['Toilets', '洗手间', '#2f5bea'], access: ['Accessible toilets', '无障碍洗手间', '#5b2a86'], food: ['Food', '吃的', '#e0482f'], bar: ['Bars', '酒吧', '#b3266a'], water: ['Free water', '免费饮水', '#0b7fab'], shop: ['Shops', '商店', '#8a5a00'], aid: ['First aid', '急救', '#0d7a4f'], quiet: ['Quiet room', '安静室', '#4a4f63'] };
export const STAIRS = [0.05, 0.16, 0.29, 0.45, 0.56, 0.69, 0.83, 0.96], LIFTS = [0.125, 0.375, 0.61, 0.89];
/** Minutes in the queue, steady for each place on each night. The operations side can change it. */
export const wait = (p, night, waits = {}) => waits[p.id] ?? ({ toilet: 1, access: 0, food: 4, bar: 5, water: 0, shop: 6, aid: 0, quiet: 0 }[p.type] + Math.floor(pick(`${night}${p.id}`) * { toilet: 5, access: 2, food: 9, bar: 8, water: 2, shop: 9, aid: 1, quiet: 1 }[p.type]));

// ---------- routes ----------
const Y = { 1: 0, 4: 13 }, ringPath = (a, b, d, y) => { const g = between(a, b), n = Math.max(2, Math.ceil(Math.abs(g) * 60)); return Array.from({ length: n + 1 }, (_, i) => { const [x, z] = at(a + g * i / n, d); return [x, y + 0.6, z]; }); }, walk = (g) => Math.abs(g) * LAP * 1.18 / 68;
/** From a gate, a place or a block to anywhere else. Uses the nearest stairs, or a lift when step-free. */
export function route(from, to, free = false) {
  const lv = (x) => (x.layer ? (x.layer === 'lower' ? 1 : 4) : x.level ?? 1), a = lv(from), b = lv(to), pts = [], steps = []; let mins = 0, f = from.f;
  if (from.layer) { const s = seatAt(from, from.layer === 'lower' ? from.rows - 1 : 0); pts.push(seatAt(from).map((v, i) => (i === 1 ? v + 1 : v)), [s[0], s[1] + 1, s[2]]); mins += 0.7; } else if (from.gate !== false && !from.type) { const [x, z] = at(from.f, 52); pts.push([x, 0.6, z]); mins += 0.5; steps.push({ k: 'gate', id: from.id }); }
  const dOf = (l) => (l === 1 ? 25 : 38);
  if (a !== b) { const L = free ? LIFTS : STAIRS, via = L.reduce((p, q) => (Math.abs(between(f, q)) + Math.abs(between(q, to.f)) < Math.abs(between(f, p)) + Math.abs(between(p, to.f)) - 1e-9 ? q : p)); pts.push(...ringPath(f, via, dOf(a), Y[a])); if (Math.abs(between(f, via)) > 0.012) steps.push({ k: 'round', dir: between(f, via) > 0 ? 'right' : 'left', m: Math.round(Math.abs(between(f, via)) * LAP * 1.18) }); mins += walk(between(f, via)) + (free ? 1.6 : 1.1); steps.push({ k: free ? 'lift' : 'stairs', up: b > a }); const [x, z] = at(via, 44); pts.push([x, Y[a] + 0.6, z], [x, Y[b] + 0.6, z]); f = via; }
  pts.push(...ringPath(f, to.f, dOf(b), Y[b])); const g = between(f, to.f); if (Math.abs(g) > 0.012) steps.push({ k: 'round', dir: g > 0 ? 'right' : 'left', m: Math.round(Math.abs(g) * LAP * 1.18) }); mins += walk(g);
  if (to.layer) { const s = seatAt(to, to.layer === 'lower' ? to.rows - 1 : 0); pts.push([s[0], s[1] + 1, s[2]], seatAt(to).map((v, i) => (i === 1 ? v + 1 : v))); mins += 0.7; steps.push({ k: 'block', id: to.id }); } else if (to.type) { const [x, z] = at(to.f, dOf(b) + 6); pts.push([x, Y[b] + 0.6, z]); steps.push({ k: 'place', id: to.id }); } else { const [x, z] = at(to.f, 52); pts.push([x, 0.6, z]); steps.push({ k: 'out', id: to.id }); }
  return { pts, steps, mins: Math.max(1, Math.round(mins)) };
}
export const nearest = (from, type, free = false, night = '', waits = {}) => PLACES.filter((p) => p.type === type).map((p) => ({ p, r: route(from, p, free) })).sort((a, b) => a.r.mins + wait(a.p, night, waits) - b.r.mins - wait(b.p, night, waits))[0];
export const bestGate = (b, shut = []) => GATES.filter((g) => !shut.includes(g.id)).reduce((p, g) => (route(g, b).mins < route(p, b).mins ? g : p));

// ---------- what is on ----------
const E = (id, n, en, zh, kind, set, doors, start, end, age, from, a, b, art, te, tz) => ({ id, n, en, zh, kind, set, doors, start, end, age, from, a, b, art, te, tz });
const EV = [
  E('lions', 2, 'Paper Lions', '纸狮子', 'music', 'end', '18:00', '19:30', '22:45', 8, 48, '#ff5a4e', '#1b1030', 'jag', 'Four people, two drum kits and a lot of confetti. The last night of a long tour.', '四个人，两套鼓，很多纸屑。一场很长的巡演，最后一晚。'), E('herons', 4, 'London Herons v Bergen Foxes', '伦敦苍鹭 对 卑尔根狐狸', 'sport', 'court', '17:30', '19:00', '21:20', 0, 26, '#2f5bea', '#ffffff', 'even', 'Basketball. Both teams have lost once this season, and it was to each other.', '篮球。两队本赛季都只输过一场，都是输给对方。'),
  E('atlas', 6, 'The Frozen Atlas', '冰上地图集', 'family', 'ice', '13:00', '14:00', '16:10', 0, 24, '#7fd4ee', '#10305a', 'wave', 'An ice show about a girl who skates to every country in one night.', '一个女孩一夜滑遍所有国家的冰上演出。'), E('nova', 9, 'Nova Adeyemi: Slow Light', 'Nova Adeyemi 慢光巡演', 'music', 'end', '18:30', '20:00', '22:50', 8, 62, '#ffb32e', '#5b2a86', 'soft', 'Two hours, no support act and one very long note.', '两个小时，没有暖场，有一个特别长的音。'),
  E('kettle', 11, 'Kettle Club Live', '水壶俱乐部 现场', 'comedy', 'round', '18:30', '20:00', '22:15', 16, 32, '#12a594', '#fff0c2', 'wob', 'Five comedians on a stage with nowhere to hide.', '五位喜剧演员，站在一个没地方躲的圆台上。'), E('tunnel', 13, 'Tunnel 9: All Night Below', '九号隧道 地下整夜', 'music', 'round', '21:00', '22:00', '01:30', 18, 45, '#e8327c', '#14122a', 'spike', 'Electronic music from ten until half past one. Bring earplugs or take ours, they are free.', '电子乐，从十点到凌晨一点半。可以自带耳塞，也可以拿我们的，免费。'),
  E('low', 16, 'Low Tide Orchestra: Night Sea', '退潮管弦乐团 夜海', 'music', 'end', '18:30', '19:30', '21:40', 6, 28, '#0b3b6e', '#ffd9a0', 'wave', 'Ninety musicians in the dark, and nobody using a screen.', '九十位乐手在黑暗里演奏，没有一块屏幕。'), E('grid', 19, 'Grid Cup Final', 'Grid 杯总决赛', 'sport', 'round', '11:00', '12:00', '19:00', 12, 22, '#8ae04a', '#1b1030', 'step', 'Eight teams, one long Saturday. Come and go as you like.', '八支队伍，打满一整天，可以随时进出。'),
  E('thunder', 21, 'Little Thunder', '小雷声', 'family', 'end', '10:00', '11:00', '12:15', 0, 18, '#ffd23f', '#d6402c', 'wob', 'A first concert for under-sevens. It is loud for exactly ten seconds.', '给七岁以下孩子的第一场音乐会。只有十秒钟很吵。'), E('mira', 24, 'Mira Sol', 'Mira Sol', 'music', 'round', '18:30', '20:00', '22:30', 8, 55, '#ff8fb8', '#7a1230', 'soft', 'In the round, with one microphone and a piano that turns.', '圆形舞台，一支麦克风，一架会转的钢琴。'),
];
export const EVENTS = EV.map((e) => ({ ...e, date: iso(addDays(e.n)) })), event = (id) => EVENTS.find((e) => e.id === id);
export const KINDS = { all: ['Everything', '全部'], music: ['Music', '音乐'], sport: ['Sport', '比赛'], family: ['Family', '亲子'], comedy: ['Comedy', '喜剧'] };
export const cost = (e, b) => { const near = clamp(1 - (metres(b, e.set) - 12) / 75, 0, 1); return Math.round((e.from * (1 + near * 1.6) * (b.layer === 'club' ? 1.9 : 1) * (tight(b, e.set) ? 0.6 : 1)) / 2) * 2; };
export const left = (e, b, mine = []) => (closed(b, e.set) ? 0 : Math.max(0, Math.floor(pick(`${e.id}${b.id}`) * 46) - 7 - mine.filter((t) => t.event === e.id && t.block === b.id).reduce((n, t) => n + t.qty, 0)));

// ---------- getting here and staying ----------
export const mins = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
export const clock = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export const endOf = (e) => mins(e.end) + (mins(e.end) < mins(e.start) ? 1440 : 0);
/** by: how you arrive. last: the last way home, in minutes after midnight on show day. */
const O = (id, en, zh, m, by, viaE, viaZ, last) => ({ id, en, zh, m, by, viaE, viaZ, last });
export const FROM = [O('waterloo', 'Waterloo', '滑铁卢', 16, 'tube', 'Tube to Core Quay, 12 min', '地铁到 Core Quay，12 分钟', 1475), O('kings', "King's Cross", '国王十字', 27, 'tube', 'Tube, one change, 23 min', '地铁换乘一次，23 分钟', 1470), O('stratford', 'Stratford', '斯特拉特福', 14, 'tube', 'Tube to Core Quay, 10 min', '地铁到 Core Quay，10 分钟', 1480), O('westminster', 'Westminster Pier', '威斯敏斯特码头', 38, 'boat', 'River boat to Core Pier, 34 min', '水上巴士到 Core 码头，34 分钟', 1410), O('heathrow', 'Heathrow Airport', '希思罗机场', 62, 'tube', 'Train and tube, 58 min', '火车转地铁，58 分钟', 1430), O('drive', 'Driving, from the M25', '开车，从 M25 出发', 50, 'car', 'Book a space. Allow 50 min', '需要预订车位，留出 50 分钟', 1800), O('brighton', 'Brighton', '布莱顿', 95, 'train', 'Train to London, then tube', '火车到伦敦，再转地铁', 1395), O('birmingham', 'Birmingham', '伯明翰', 130, 'train', 'Train to London, then tube', '火车到伦敦，再转地铁', 1360), O('manchester', 'Manchester', '曼彻斯特', 175, 'train', 'Train to London, then tube', '火车到伦敦，再转地铁', 1275), O('edinburgh', 'Edinburgh', '爱丁堡', 305, 'train', 'Train to London, then tube', '火车到伦敦，再转地铁', 1080)];
export const GATE_FOR = { tube: 'A', train: 'A', boat: 'D', car: 'C' };
export const HOTELS = [['mantle', 'The Mantle', '地幔酒店', 3, 189, 24, 0.55, 95, 'Across the square. You can hear the soundcheck.', '就在广场对面，能听见彩排。'], ['strata', 'Strata Rooms', '层理客栈', 6, 124, 24, 0.44, 112, 'Small rooms, big beds, breakfast until noon.', '房间小，床大，早餐供应到中午。'], ['pumice', 'Pumice Hostel', '浮石青旅', 9, 38, 24, 0.62, 120, 'Bunks from £38, and free lockers for your bag.', '床位 £38 起，行李柜免费。'], ['harbour', 'Harbour Lamp', '港灯旅馆', 12, 96, 23.5, 0.93, 118, 'By the river. The front desk closes at 23:30.', '在河边，前台 23:30 下班。'], ['basalt', 'Basalt Suites', '玄武岩公寓', 8, 162, 24, 0.3, 108, 'Kitchens and family rooms for up to six.', '带厨房，家庭房最多住六人。'], ['fernbank', 'Fernbank House', '蕨岸小屋', 18, 78, 25, 0.12, 135, 'A quiet bed and breakfast with four rooms.', '安静的民宿，只有四间房。']].map(([id, en, zh, walk, price, desk, f, d, te, tz]) => ({ id, en, zh, walk, price, desk, f, d, te, tz }));
/** The whole night, worked out backwards from the doors and forwards from the last song. */
export function plan(e, o, b, early = 45) {
  const seat = mins(e.start) - 15, arrive = Math.max(mins(e.doors), seat - early), leave = arrive - o.m - 15, end = endOf(e), atStation = end + 18, spare = o.last - atStation, home = spare >= 0, back = atStation + o.m;
  return { leave, arrive, seat, start: mins(e.start), end, atStation, home, spare, back, stay: !home || back > 1440 + 75 || o.m > 100, gate: b ? bestGate(b).id : GATE_FOR[o.by] };
}
/** Hotels whose front desk will still be open, best fit first. */
export function hotels(e, budget = 400) { const t = (endOf(e) + 12) / 60; return HOTELS.map((h) => ({ ...h, open: h.desk >= 24 || t + h.walk / 60 <= h.desk, ok: h.price <= budget })).sort((a, b) => (b.open && b.ok) - (a.open && a.ok) || a.walk - b.walk); }
// ---------- operations ----------
export const flow = (night, shut = [], sent = null) => { const open = GATES.filter((g) => !shut.includes(g.id)), w = open.map((g) => (0.6 + pick(`${night}${g.id}`)) * (g.id === 'A' ? 1.9 : 1) * (sent === g.id ? 1.5 : sent ? 0.86 : 1)), t = w.reduce((a, b) => a + b, 0) || 1; return GATES.map((g) => { const i = open.indexOf(g); return { ...g, share: i < 0 ? 0 : w[i] / t, queue: i < 0 ? 0 : Math.round(w[i] / t * 46) }; }); };

// ---------- ways in, on the model ----------
export const WAYS = [['tube', 'A', 0.5, 90, 'Tube', '地铁', 'Core Quay station, 3 minutes on foot', 'Core Quay 站，步行 3 分钟', 'Step-free from the platform to your seat. Trains run every four minutes until the last one.', '从站台到座位全程无台阶。末班车之前每四分钟一班。'], ['boat', 'D', 0, 72, 'River boat', '水上巴士', 'Core Pier, 2 minutes on foot', 'Core 码头，步行 2 分钟', 'Sit on the left for the view. The last boat leaves at 23:30.', '坐左边风景最好。末班船 23:30 开。'], ['bus', 'B', 0.365, 72, 'Bus', '公交', 'Stops R and S, 1 minute on foot', 'R 站和 S 站，步行 1 分钟', 'Night buses leave from here until four in the morning.', '夜班车从这里发车，一直到凌晨四点。'], ['car', 'C', 0.2, 100, 'Car', '开车', 'Car park, 4 minutes on foot', '停车场，步行 4 分钟', '900 spaces at £28, booked ahead. 60 have chargers and 70 are blue badge.', '900 个车位，£28，需提前预订。60 个带充电桩，70 个残障车位。'], ['taxi', 'E', 0.82, 64, 'Taxi', '出租车', 'Drop off right by gate E', '停在 E 门旁边', 'After the show, walk two streets away first. It is quicker and cheaper.', '散场后先走过两条街再打车，更快也更便宜。'], ['bike', 'F', 0.64, 62, 'Bike', '自行车', '320 covered stands by gate F', 'F 门旁边 320 个有顶车位', 'Somebody watches them until an hour after the show.', '有人看管，直到散场后一小时。']].map(([id, gate, f, d, en, zh, we, wz, te, tz]) => ({ id, gate, f, d, en, zh, we, wz, te, tz }));
export const outside = (f, d, gate) => { const g = GATES.find((x) => x.id === gate), n = 24, a = between(f, g.f); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, k = Math.min(1, t * 1.6), [x, z] = at(f + a * k, d + (56 - d) * t); return [x, 1, z]; }).concat([[...at(g.f, 47)].flatMap((v, i) => (i ? [1, v] : [v]))]); };
/** Way-out tunnels break into the rows at every other aisle. */
export const TUNNELS = { lower: { every: 2, r0: 8, r1: 11, w: 1.7 }, upper: { every: 2, r0: 4, r1: 7, w: 1.7 } };
/** Every single seat: which block, which row, and where. */
export const seatList = () => { const out = []; for (const b of BLOCKS) { const tn = TUNNELS[b.layer]; for (let r = 0; r < b.rows; r++) { const d = b.d0 + r * b.step, a = at(b.f0, d), z = at(b.f1, d), len = Math.hypot(a[0] - z[0], a[1] - z[1]), n = Math.floor((len - 1.3) / 0.55); for (let i = 0; i < n; i++) { const u = 0.65 + (i + 0.5) * (len - 1.3) / n; if (tn && r >= tn.r0 && r <= tn.r1 && ((b.i % tn.every === 0 && u < tn.w) || (b.i % tn.every === tn.every - 1 && len - u < tn.w))) continue; out.push([b, r, b.f0 + (b.f1 - b.f0) * u / len, d]); } } } return out; };
export const SEATS = seatList().length;
