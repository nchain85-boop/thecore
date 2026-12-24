import { mountSlides, phone, poll } from '../js/slides-kit.js';
const still = (d, p = 'home') => `../?still&lang=zh&p=${p}&d=${encodeURIComponent(JSON.stringify(d))}`;
mountSlides({ name: '地心馆', colour: '#12a594', slides: [
  { zh: ['这座场馆', '能一层层揭开'], en: 'An arena website you can take apart.', sub: '示例：虚构的场馆「The Core 地心馆」', body: phone(still({ depth: 0 }), { x: 215, y: 508, w: 470, title: 'The Core' }) },
  { zh: ['像地球一样', '从地壳到地心'], en: 'Seven layers, from the crust to the centre.', sub: '屋顶、上层、包厢、下层、餐饮、场地、后台', body: '<img src="../img/apart.webp" alt="" style="position:absolute;left:0;top:512px;width:900px;height:672px;object-fit:contain">' },
  { zh: ['买票之前', '先坐下看看'], en: 'Sit in the seat before you buy it.', sub: '左边是第一层，右边是最高一层', body: phone(still({ seat: '114' }), { x: 38, y: 512, w: 402, h: 656, title: '114 区' }) + phone(still({ seat: '417' }), { x: 460, y: 512, w: 402, h: 656, title: '417 区' }) },
  { zh: ['给你一张票', '你坐哪一层？'], en: 'One free ticket. Which layer do you take?', sub: '评论区打数字告诉我', body: poll([['最前排', 'Front row'], ['包厢', 'A suite'], ['最高一排', 'The very top'], ['后台', 'Backstage']]) },
  { zh: ['从出门到回家', '一晚都排好了'], en: 'The whole night, from your door and back.', sub: '几点出发、哪个门、赶不赶得上末班车', body: phone(still({ hold: ['lions', '417', 2, 'kings'] }, 'night'), { x: 215, y: 508, w: 470, title: '我的行程' }) },
] });
