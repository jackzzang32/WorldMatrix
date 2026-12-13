import { axes } from './parameters.js';
export function draw(svg, vals, g) {
  let cx = 220,
    cy = 150,
    R = 104;
  let p = (i, r) => [
    cx + Math.cos(-Math.PI / 2 + (i * Math.PI) / 4) * R * r,
    cy + Math.sin(-Math.PI / 2 + (i * Math.PI) / 4) * R * r,
  ];
  let points = (vs) => vs.map((v, i) => p(i, v).join(',')).join(' ');
  svg.replaceChildren();
  const ns = 'http://www.w3.org/2000/svg';
  function add(t, attrs, txt) {
    let n = document.createElementNS(ns, t);
    for (let [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (txt !== undefined) n.textContent = txt;
    svg.append(n);
    return n;
  }
  for (let r of [0.2, 0.4, 0.6, 0.8, 1]) {
    add('polygon', {
      points: points(Array(8).fill(r)),
      fill: 'none',
      stroke: '#394353',
      'stroke-width': 1,
    });
    add(
      'text',
      { x: cx + 5, y: cy - R * r + 10, fill: '#7e8a9c', 'font-size': 9 },
      String(r * 100),
    );
  }
  axes.forEach((a, i) => {
    let [x, y] = p(i, 1),
      [lx, ly] = p(i, 1.27);
    add('line', { x1: cx, y1: cy, x2: x, y2: y, stroke: '#394353' });
    add(
      'text',
      { x: lx, y: ly + 4, fill: '#c4cddb', 'font-size': 12, 'text-anchor': 'middle' },
      a.kr,
    );
  });
  add('polygon', {
    points: points(g.p.map((v) => v / 100)),
    fill: '#74d4c5',
    'fill-opacity': 0.05,
    stroke: '#74d4c5',
    'stroke-width': 1.6,
    'stroke-dasharray': '5 4',
  });
  add('polygon', {
    points: points(vals.map((v) => v / 100)),
    fill: '#a9a0f5',
    'fill-opacity': 0.18,
    stroke: '#a9a0f5',
    'stroke-width': 2.5,
    'stroke-linejoin': 'round',
  });
  vals.forEach((v, i) => {
    let [x, y] = p(i, v / 100);
    add('circle', { cx: x, cy: y, r: 3.5, fill: '#d1caff' });
  });
}
