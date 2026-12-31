'use strict';
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const paths = {
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16M15 5v16',
  train:
    'M5 15V6Q5 3 9 3H15Q19 3 19 6V15Q19 18 16 18H8Q5 18 5 15ZM5 11H19M8 15h1m6 0h1M8 18l-3 3m11-3 3 3M12 3v8',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.3',
  full: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5',
  exit: 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  search: 'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0M16 16l5 5',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  live: 'M3 11a9 9 0 1 1 3 8M3 4v7h7m2-4v5l3 2',
  in: 'M7 12h10M12 7v10',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
  fit: 'M9 4H5Q4 4 4 5V9M15 4h4q1 0 1 1v4M4 15v4q0 1 1 1h4m6 0h4q1 0 1-1v-4M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  x: 'M6 6l12 12M6 18 18 6',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  down: 'M6 9l6 6 6-6',
  arrow: 'M3 12h17m-5-5 5 5-5 5',
  check: 'M4 12l5 5L20 6',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  route:
    'M6 9a3 3 0 1 0 0-6 3 3 0 1 0 0 6m0 0v6q0 3 3 3h6m3-3a3 3 0 1 0 0 6 3 3 0 1 0 0-6m0 0V9q0-3-3-3h-2',
  sliders: 'M3 7h9m4 0h5M3 17h4m4 0h10M16 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  play: 'M6 4L20 12 6 20Z',
  pause: 'M5 5h4v14H5zM15 5h4v14h-4z',
};
function icon(k) {
  return (
    '<i><svg width="18" height="18" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" stroke-width="' +
    (['play', 'pause'].includes(k) ? 0 : 1.85) +
    '" fill="' +
    (['play', 'pause'].includes(k) ? 'currentColor' : 'none') +
    '"><path d="' +
    paths[k] +
    '"/></svg></i>'
  );
}
$$('[data-i]').forEach((i) => (i.outerHTML = icon(i.dataset.i)));
const db = JSON.parse($('#data').textContent),
  { names, lines, legs } = db;
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[c],
  );
const pad = (n) => String(Math.floor(n)).padStart(2, 0),
  mod = (x, n = 1440) => ((x % n) + n) % n;
const fmt = (m, sec = false) => {
  const total = mod(Math.floor(m * 60 + 1e-5), 86400);
  return pad(total / 3600) + ':' + pad((total / 60) % 60) + (sec ? ':' + pad(total % 60) : '');
};
const absTime = (m) => fmt(m) + (m >= 1440 ? '<sup>+' + Math.floor(m / 1440) + '</sup>' : '');
const dur = (m) => (m >= 60 ? Math.floor(m / 60) + '小时' : '') + (m % 60 ? Math.floor(m % 60) + '分' : '');
const bjt = () => mod(Date.now() / 60000 + 480);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const num = (n) => n.toLocaleString('en-US');
const stationMap = names.map(() => []),
  byCode = new Map(),
  arrow = icon('arrow'),
  more = icon('right');
const first = (l) => names[l.stops[0][0]],
  last = (l) => names[l.stops.at(-1)[0]];
const flag = (l) => '<span class="flag" style="--c:' + l.color + '"></span>';
const isTHSR = (code) => /^\d{4}$/.test(code);
const eligible = (code) => isTHSR(code) || 'GTKCDVSZN'.includes(code[0]);
const matchesKind = (t) => !kind || t.family === kind || t.direction === kind;
const traditional = {
  臺: '台',
  灣: '湾',
  鐵: '铁',
  橋: '桥',
  園: '园',
  雲: '云',
  義: '义',
  營: '营',
  縣: '县',
  車: '车',
  號: '号',
};
function normalizeQuery(value) {
  let term = value
    .toUpperCase()
    .replace(/[臺灣鐵橋園雲義營縣車號]/g, (c) => traditional[c])
    .replace('高速铁路', '高铁')
    .replace('城际铁路', '城际')
    .replace(/宁安城际|南京至安庆(?:高铁)?/, '宁安高铁')
    .replace(/^THSR/, '台湾高铁');
  if (/^(?:台湾高铁|高铁|车次)\d{1,4}(?:次|号)?$/.test(term)) return term.match(/\d+/)[0].padStart(4, '0');
  if (/^\d{3,4}(?:次|号)$/.test(term)) return term.slice(0, -1).padStart(4, '0');
  return term.replace(/^(?:台湾高铁|高铁)(?=.+站$)/, '').replace(/车站$/, '站');
}
lines.forEach((l, id) => {
  l.id = id;
  l.runs = [];
  l.major = ['横向', '纵向'].includes(l.area);
  l.group = (l.slow ? '普速' : '高速') + (l.major ? '骨干' : '区域');
  if (l.slow) l.color = ['#a05c32', '#667481', '#397877', '#885c82', '#927139'][id % 5];
});
const all = db.runs.map(([code, model, bureau, s, g], id) => {
  const ids = new Set();
  let length = 0;
  g.forEach((j) => {
    length += legs[j][0];
    for (const seg of legs[j][1]) ids.add(seg[0]);
  });
  let t = {
    code,
    family: isTHSR(code) ? 'TW' : code[0],
    direction: isTHSR(code) ? (s[0][0] < s.at(-1)[0] ? '南下' : '北上') : '',
    model,
    bureau,
    id,
    s,
    g,
    lines: [...ids],
    length,
    st: names[s[0][0]],
    en: names[s.at(-1)[0]],
    a: s[0][2],
    b: s.at(-1)[1],
  };
  byCode.set(code, t);
  const stations = new Set(s.map((row) => row[0]));
  stations.forEach((n) => stationMap[n].push(t));
  if (eligible(code)) ids.forEach((i) => lines[i].runs.push(t));
  return t;
});
const national = all.filter(
  (t) => eligible(t.code) && (t.lines.length || t.g.some((j) => db.extra.links[j])),
);
const ranks = (t) =>
  (t.family === 'TW' ? 1 : 'GTCKDVSZN'.indexOf(t.family) + 1) * 1e5 +
  (((t.id * 2654435761) >>> 0) % 100000);
national.forEach((t) => (t.rank = ranks(t)));
national.sort((a, b) => a.rank - b.rank);
// City names combine 12306 groupings and the THSR station locations. Station IDs point
// back to the exact same records as the main departure board and train search.
const atlas = db.atlas;
const places = atlas.places.map(([id, u, v, li, k, du, dv, fast]) => ({
  id,
  u,
  v,
  li,
  k,
  du,
  dv,
  fast,
  name: names[id],
  count: stationMap[id].length,
}));
const placeIndex = new Map(places.map((p) => [p.id, p]));
const cityIndex = new Map(Object.entries(atlas.groups));
const areaById = new Map();
const cityList = [...cityIndex].map(([name, ids], id) => {
  ids.forEach((i) => areaById.set(i, name));
  // Prefer a mainline stop bearing the city name when the local and
  // intercity stations differ, e.g. 新乡 and 新乡东.
  const primary = ids.find((i) => placeIndex.get(i).li >= 0 && names[i].startsWith(name)) ?? ids[0];
  return { name, ids, id, primary, weight: ids.reduce((n, i) => n + stationMap[i].length, 0) };
});
const pointByStation = new Map();
const HOT_ZOOM = 1.18,
  FINE_ZOOM = 3.75,
  FULL_ZOOM = 5.8;
function camera() {
  return { z, dx, dy };
}
function restoreCamera(c) {
  if (!c) return;
  ({ z, dx, dy } = c);
  redraw = true;
  tip.hidden = true;
  hot = null;
}
function toPlace(n, target) {
  if (!n) return;
  const scale = target;
  const f = scale / z;
  dx = (dx + W / 2 - n.x) * f;
  dy = (dy + Hmap / 2 - n.y) * f + 12;
  z = scale;
  redraw = true;
  tip.hidden = true;
  hot = null;
}
function centerStation() {
  if (!station || train || line) return;
  const zoomTo = station.isCity ? 3.4 : 9.5;
  const anchor = (station.isCity && hubPositions.get(station.name)) || pointByStation.get(station.ids[0]);
  toPlace(anchor, zoomTo);
  toggleSide(false);
  tick(true);
}
const hubPositions = new Map();
function updateLevel() {
  const detail = schematic();
  main.classList.toggle('zoomed', !detail && z >= HOT_ZOOM);
  if (detail) return;
  const tier = z < HOT_ZOOM ? 0 : z < FINE_ZOOM ? 1 : 2;
  for (const [i, b] of $$('#level button').entries()) b.setAttribute('aria-pressed', String(i === tier));
  $('#zoomValue').textContent = Number(z.toFixed(1)) + '×';
  $('#legend').innerHTML =
    '<span><i class="node hub"></i>枢纽城市</span><span><i class="node"></i>' +
    (tier === 2 ? '车站' : '途经城市') +
    '</span><span><i class="miniTrain"></i>行进方向</span>' +
    (!line && cat === '全部' && W > 850 ? '<span style="color:#99603c">┄ 普速</span>' : '') +
    (extraVisible() && W > 850
      ? '<span><i class="auxKey" style="background:#b7cad9"></i>补充轨迹</span>'
      : '') +
    (tier && opts.branches && !line && cat === '全部'
      ? '<span><i class="auxKey"></i>其他停站联系</span>'
      : '');
}
// Main-line stops use the exact path and interpolator used to move trains.
// Thin auxiliary links are simplified scheduled connections, not named railways.
function placeNetwork(lookup, project) {
  hubPositions.clear();
  pointByStation.clear();
  const inFrame = (p) => p.x >= -35 && p.x < W + 35 && p.y >= -38 && p.y < Hmap + 40;
  const fine = z >= FINE_ZOOM,
    showCities = z >= HOT_ZOOM;
  const selected = station && !line && !train ? station : null;
  const highlight = new Set(selected?.ids || []);
  const points = [];
  for (const p of places) pointByStation.set(p.id, project(...db.rail.coords[p.id]));
  const scope =
    !line && cat !== '全部' ? new Set(lines.filter(groupOK).flatMap((l) => l.stops.flat())) : null;
  if (showCities && !scope && !line && opts.branches) {
    const primary = new Path2D(),
      local = new Path2D();
    const outside = (a, b) =>
      Math.max(a.x, b.x) < -12 ||
      Math.min(a.x, b.x) > W + 12 ||
      Math.max(a.y, b.y) < -12 ||
      Math.min(a.y, b.y) > Hmap + 35;
    for (let [from, to, fast] of atlas.links) {
      const a = pointByStation.get(from),
        b = pointByStation.get(to);
      if (outside(a, b)) continue;
      let path = fast ? primary : local;
      path.moveTo(a.x, a.y);
      path.lineTo(b.x, b.y);
    }
    ctx.lineWidth = clamp(z * 0.39, 0.9, 2.6);
    ctx.strokeStyle = z < 1.65 ? '#e1e7ef' : z < 3 ? '#d9e1eb' : '#c5d1e0';
    ctx.stroke(local);
    ctx.lineWidth = clamp(z * 0.58, 1.25, 3.7);
    ctx.strokeStyle = z < 1.65 ? '#cedae8' : z < 3 ? '#b4c6dd' : '#95acc8';
    ctx.stroke(primary);
  }
  let cityPins = new Set(),
    seen = new Set();
  for (const [name, p] of lookup) {
    const ids = cityIndex.get(name) || [lines[p.li].stops[p.k][0]];
    const pin = {
      ...p,
      ids,
      isCity: cityIndex.has(name),
      weight: p.big ? 100000 : 20000,
      chosen: !!(selected?.isCity && selected.name === name),
    };
    hubPositions.set(name, pin);
    if (scope && !ids.some((i) => scope.has(i)) && !pin.chosen) continue;
    seen.add(name);
    if (!fine || pin.chosen) points.push(pin);
    if (!fine) {
      cityPins.add(ids[0]);
      cityPins.add(lines[p.li].stops[p.k][0]);
    }
  }
  if (showCities || selected?.isCity) {
    for (const city of cityList) {
      if (seen.has(city.name)) continue;
      const p = db.base.centers[city.name]
        ? project(...db.base.centers[city.name])
        : pointByStation.get(city.primary);
      const pin = {
        ...p,
        name: city.name,
        ids: city.ids,
        isCity: true,
        minor: true,
        weight: 5000 + city.weight,
        chosen: !!(selected?.isCity && selected.name === city.name),
      };
      hubPositions.set(city.name, pin);
      if (scope && !city.ids.some((i) => scope.has(i)) && !pin.chosen) continue;
      if (inFrame(pin) && ((showCities && !fine) || pin.chosen)) {
        points.push(pin);
        cityPins.add(city.primary);
      }
    }
  }
  if (z >= 2.85 || (selected && showCities)) {
    for (const p of places) {
      const pt = pointByStation.get(p.id);
      if (!inFrame(pt)) continue;
      let focus = highlight.has(p.id);
      if (scope && !scope.has(p.id) && !focus) continue;
      if (
        !focus &&
        (cityPins.has(p.id) ||
          z <
            (p.li >= 0
              ? p.fast >= 110
                ? 1.85
                : p.fast >= 40
                  ? 2.7
                  : 3.35
              : p.fast >= 55
                ? 2.85
                : p.fast
                  ? 3.75
                  : p.count > 20
                    ? 4.75
                    : FULL_ZOOM))
      )
        continue;
      const zone = areaById.get(p.id);
      const hub = fine && zone && lookup.get(zone);
      const bold = !!(hub && hub.big && dist(hub, pt) < 2);
      points.push({
        ...pt,
        name: p.name,
        ids: [p.id],
        big: bold,
        minor: !bold,
        stop: true,
        extra: p.li < 0,
        li: p.li,
        k: p.k,
        chosen: !!(focus && !selected.isCity),
        highlight: focus,
        weight: (bold ? 1e5 : p.li >= 0 ? 1000 : 0) + Math.min(900, p.count) + p.fast * 0.05,
      });
    }
  }
  if (line) {
    const active = new Set(line.stops.flat());
    for (const p of points) {
      p.muted = !p.ids.some((i) => active.has(i));
      if (!p.muted) p.weight += 200000;
    }
  }
  for (const p of points) {
    if (p.isCity && z >= 1.78 && Math.abs(p.x - W / 2) < 32 && Math.abs(p.y - Hmap / 2) < 32)
      p.weight += 500000 - 1000 * Math.hypot(p.x - W / 2, p.y - Hmap / 2);
  }
  const priority = (p) => (p.chosen ? 1e7 : p.highlight ? 1e6 : p.weight);
  points.sort((a, b) => priority(b) - priority(a));
  // A spatial grid caps the marker density at each scale. Re-evaluate it on
  // every zoom so previously suppressed labels become independently selectable.
  const boxes = new Map(),
    accepted = [];
  for (const p of points) {
    if (!inFrame(p) || p.muted) continue;
    let gx = Math.floor(p.x / 50),
      gy = Math.floor(p.y / 50);
    let collision = false;
    const limit = p.chosen
      ? 0
      : p.highlight
        ? 10
        : p.stop
          ? z >= 10
            ? 10
            : z >= 5
              ? 14
              : z >= 3
                ? 20
                : 34
          : p.minor
            ? z < 1.75
              ? 35
              : 24
            : 11;
    for (let i = gx - 1; i <= gx + 1 && !collision; i++)
      for (let j = gy - 1; j <= gy + 1 && !collision; j++)
        for (let q of boxes.get(i + ',' + j) || []) {
          let d = dist(p, q);
          if (d < limit || (q.name === p.name && d < 46)) {
            collision = true;
            break;
          }
        }
    // Keep nearby pins selectable without stacking their circles.
    if (p.isCity && z >= 1.78) collision = accepted.some((q) => dist(p, q) < (q.big ? 21 : 10));
    if (collision) continue;
    let key = gx + ',' + gy;
    if (!boxes.has(key)) boxes.set(key, []);
    boxes.get(key).push(p);
    accepted.push(p);
  }
  for (const p of accepted) p.terminal = p.li >= 0 && (p.k === 0 || p.k === lines[p.li].stops.length - 1);
  nodes = accepted.filter((p) =>
    line
      ? !p.muted
      : z >= HOT_ZOOM ||
        p.big ||
        p.terminal ||
        [
          '台中',
          '海口',
          '三亚',
          '大连',
          '桂林',
          '南通',
          '温州',
          '香港',
          '拉萨',
          '大同',
          '宁波',
          '包头',
          '烟台',
          '西双版纳',
          '泉州',
          '齐齐哈尔',
          '丹东',
          '延吉',
          '湛江',
          '襄阳',
          '洛阳',
        ].includes(p.name),
  );
}

const opts = { trains: true, tags: true, cities: true, branches: false };
const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
let replay = null;
let minute = bjt(),
  speed = 1,
  playing = true,
  live = true,
  baseTime = performance.now(),
  baseMin = minute;
let network = true,
  picking = false;
const selectedRoutes = (l = line) => l?.members || (l ? [l] : []);
const includesRoute = (id, l = line) => !!l && (l.members ? l.ids.has(id) : id === l.id);
const tones = ['#e1eeff', '#f9e9d9', '#dff2e8', '#eee6fa'];
const zonesFor = (l) =>
  [...new Set(selectedRoutes(l).flatMap((r) => db.zones.crossings[r.id]))].sort((a, b) => a - b);
function combine(routes) {
  if (routes.length < 2) return routes[0] || null;
  const stops = new Set(),
    pool = new Set(),
    stationColors = new Map();
  for (const r of routes) {
    r.stops.flat().forEach((i) => {
      stops.add(i);
      stationColors.set(i, stationColors.has(i) ? '#364760' : r.color);
    });
    r.runs.forEach((t) => pool.add(t));
  }
  return {
    name: '已选 ' + routes.length + ' 条线路',
    color: '#2a66dd',
    members: routes,
    stationColors,
    ids: new Set(routes.map((r) => r.id)),
    runs: [...pool],
    stops: [...stops].map((i) => [i]),
  };
}
function selectionChips() {
  return (
    '<div class="lineChips">' +
    selectedRoutes()
      .map(
        (r) =>
          '<button data-drop="' +
          r.id +
          '" aria-label="移除' +
          r.name +
          '"><i style="background:' +
          r.color +
          '"></i>' +
          esc(r.name) +
          ' <span>×</span></button>',
      )
      .join('') +
    '</div>'
  );
}
function provinceKey() {
  const areas = zonesFor(line);
  return (
    '<div class="provinceKey" aria-label="沿途省级行政区">' +
    areas
      .map((i) => {
        const a = db.zones.regions[i];
        return '<span style="background:' + tones[a.tone] + '">' + a.name + '</span>';
      })
      .join('') +
    '</div>'
  );
}
const schematic = () => !!train || (!!line && !network);
let line = null,
  train = null,
  station = null,
  page = 'home',
  cat = '全部',
  area = '',
  kind = '',
  only = false,
  query = '',
  limit = 55,
  focus = -1,
  historyStack = [];
const panel = $('#panel'),
  search = $('#search'),
  main = $('main'),
  layout = $('#layout');
const mobile = () => matchMedia('(max-width:850px)').matches;
const toggleSide = (on) => layout.classList.toggle('open', on);
const stateNow = (t, m = minute) =>
  replay?.id === t.id && m === minute ? replay.at : m < t.a && m + 1440 <= t.b ? m + 1440 : m;
const enroute = (t) => {
  let x = stateNow(t);
  return x >= t.a && x < t.b;
};
// A smoothed trapezoidal speed profile. Ramp time is limited on short hops.
function ratio(p, mins) {
  const a = Math.min(0.24, 2.4 / Math.max(0.1, mins));
  return p < a
    ? (p * p) / (2 * a * (1 - a))
    : p > 1 - a
      ? 1 - ((1 - p) * (1 - p)) / (2 * a * (1 - a))
      : (p - a / 2) / (1 - a);
}
function position(t, m = minute) {
  const x = stateNow(t, m),
    s = t.s;
  if (x < t.a) return { state: '未发车', i: 0, frac: 0, x };
  if (x >= t.b) return { state: '已到达', i: s.length - 1, frac: 0, x };
  let i = 0;
  while (i < s.length - 2 && s[i + 1][1] <= x) i++;
  const stop = x < s[i][2],
    span = s[i + 1][1] - s[i][2],
    p = stop ? 0 : ratio(clamp((x - s[i][2]) / (span || 1), 0, 1), span);
  const leg = legs[t.g[i]],
    u = p * 10000;
  let seg = leg[1].find((r) => r[1] <= u && u <= r[2]);
  if (stop && !seg && i > 0) {
    let prev = legs[t.g[i - 1]][1].at(-1);
    if (prev && prev[2] === 10000) seg = [prev[0], 0, 1, prev[4], prev[4]];
  }
  const pos = seg ? seg[3] + ((seg[4] - seg[3]) * (u - seg[1])) / (seg[2] - seg[1] || 1) : null;
  return {
    state: stop ? '停靠中' : '运行中',
    i,
    frac: p,
    x,
    li: seg?.[0],
    extra: seg ? 0 : db.extra.links[t.g[i]] || 0,
    pos,
    dir: seg && seg[4] < seg[3] ? -1 : 1,
  };
}
let showExtra = false;
const groupOK = (l) => cat === '全部' || (l.group.startsWith(cat) && (!area || area === l.area));
const extraVisible = () => !line && cat === '全部' && showExtra;
const hasMapPosition = (p) => (p.li != null ? groupOK(lines[p.li]) : extraVisible() && !!p.extra);
function refreshGroup() {
  selectedLine = -1;
  redraw = true;
  renderPanel();
  buildChart();
  tick(true);
}
function groupControls() {
  const cats = ['高速骨干', '高速区域', '普速骨干', '普速区域'];
  return (
    '<div class="scopeTabs" role="group" aria-label="路网总览">' +
    ['全部', '高速', '普速']
      .map(
        (c) =>
          '<button data-cat="' +
          c +
          '" aria-pressed="' +
          (cat === c) +
          '">' +
          (c === '全部' ? '全部路网' : c + '线路') +
          '</button>',
      )
      .join('') +
    '</div>' +
    '<div class="railGroups">' +
    cats
      .map(
        (c) =>
          '<button data-cat="' +
          c +
          '" aria-pressed="' +
          (cat === c) +
          '">' +
          c +
          '<small>' +
          lines.filter((l) => l.group === c).length +
          '</small></button>',
      )
      .join('') +
    '</div>' +
    (cat === '全部'
      ? '<label class="extraSwitch"><input id="extraSwitch" type="checkbox" ' +
        (showExtra ? 'checked' : '') +
        '>显示未完整归类的轨迹</label>'
      : cat.length === 2
        ? ''
        : '<div class="selectRow"><button class="resetGroup" data-cat="全部">全部线路</button>' +
          select(
            'area',
            [
              ['', cat.endsWith('区域') ? '全部地区' : '全部方向'],
              ...[...new Set(lines.filter((l) => l.group === cat).map((l) => l.area))].map((a) => [a, a]),
            ],
            area,
          ) +
          '</div>')
  );
}
function onLine(t, l = line) {
  return enroute(t) && (!l || includesRoute(position(t).li, l));
}
function routeLabel(t) {
  return esc(t.st) + arrow + esc(t.en);
}
function record(t) {
  let p = position(t),
    cls = enroute(t) ? 'run' : '';
  return (
    '<button class="item record" data-train="' +
    t.id +
    '"><span><b>' +
    esc(t.code) +
    '</b><small>' +
    routeLabel(t) +
    '</small></span><span class="state ' +
    cls +
    '">' +
    p.state +
    '</span></button>'
  );
}
function railItem(l) {
  const checked = picking && includesRoute(l.id);
  if (picking)
    return (
      '<button class="item rail chooseRail ' +
      (checked ? 'sel' : '') +
      '" data-line="' +
      l.id +
      '" aria-pressed="' +
      checked +
      '"><span class="tickBox">' +
      (checked ? icon('check') : '') +
      '</span>' +
      flag(l) +
      '<span><b>' +
      esc(l.name) +
      '</b><small>' +
      l.group +
      ' · ' +
      first(l) +
      arrow +
      last(l) +
      '</small></span></button>'
    );
  return (
    '<button class="item rail" data-line="' +
    l.id +
    '">' +
    flag(l) +
    '<span><b>' +
    esc(l.name) +
    '</b><small>' +
    l.group +
    ' · ' +
    first(l) +
    arrow +
    last(l) +
    '</small></span><span class="next">' +
    more +
    '</span></button>'
  );
}
const select = (id, list, value) =>
  '<select id="' +
  id +
  '" aria-label="' +
  list[0][1] +
  '">' +
  list
    .map(([v, n]) => '<option value="' + v + '"' + (v === value ? ' selected' : '') + '>' + n + '</option>')
    .join('') +
  '</select>';
function listHTML(arr, empty = '当前没有符合条件的车次') {
  return (
    arr.slice(0, limit).map(record).join('') +
    (arr.length > limit
      ? '<button class="more" data-act="more">加载更多 · 剩余 ' + num(arr.length - limit) + ' 列</button>'
      : arr.length
        ? ''
        : '<div class="empty">' + icon('train') + empty + '</div>')
  );
}
function section(title, n = '') {
  return '<div class="section"><h2>' + title + '</h2><small>' + n + '</small></div>';
}
function back(text = '返回') {
  return '<button class="back" data-act="back">' + icon('left') + text + '</button>';
}
function scroll(content) {
  return '<div class="scroll">' + content + '</div>';
}
function filters() {
  const thsrOnly =
    line?.id === db.thsr.line ||
    (station && station.list.length && station.list.every((t) => t.family === 'TW'));
  const choices = thsrOnly
    ? [
        ['', '全部方向'],
        ['南下', '南下'],
        ['北上', '北上'],
      ]
    : [
        ['', '全部车次'],
        ...['G', 'T', 'K', 'C', 'D', 'S', 'Z', 'N', 'V']
          .filter((c) => !line || eligible(c))
          .map((c) => [c, c + ' 字头']),
        ...((!line && !station) || line?.ids?.has(db.thsr.line) ? [['TW', '台湾高铁']] : []),
      ];
  return (
    '<div class="selectRow">' +
    select('kind', choices, kind) +
    select(
      'only',
      [
        ['', '全部状态'],
        ['1', line && !line.members ? '本线在途' : '仅在途'],
      ],
      only ? '1' : '',
    ) +
    '</div>'
  );
}
function trainDetail(t) {
  let p = position(t),
    i = p.i,
    a = t.s[i],
    b = t.s[i + 1],
    progress = clamp((p.x - t.a) / (t.b - t.a), 0, 1);
  let active = enroute(t),
    note = active
      ? p.state === '停靠中'
        ? '停靠 ' + names[a[0]] + ' · ' + fmt(a[2]) + ' 开'
        : '下一站 ' + names[b[0]] + ' · ' + fmt(b[1]) + ' 到'
      : p.x < t.a
        ? '预计 ' + fmt(t.a) + ' 从' + t.st + '发车'
        : '已到达 ' + t.en;
  return (
    '<div class="detailTop">' +
    back() +
    '<small>车次详情</small></div>' +
    scroll(
      '<div class="detail"><h2>' +
        esc(t.code) +
        ' <span class="state ' +
        (active ? 'run' : '') +
        '">' +
        p.state +
        '</span></h2><div class="terminals"><div>' +
        absTime(t.a) +
        '<b>' +
        esc(t.st) +
        '</b></div><span>' +
        dur(t.b - t.a) +
        arrow +
        '</span><div>' +
        absTime(t.b) +
        '<b>' +
        esc(t.en) +
        '</b></div></div>' +
        '<div class="progress"><i style="width:' +
        progress * 100 +
        '%"></i></div><p class="note">' +
        note +
        '</p>' +
        '<div class="sub">' +
        [esc(t.model), esc(t.bureau), t.direction].filter(Boolean).join(' · ') +
        '</div>' +
        '<button class="demo" data-act="demo">' +
        icon('play') +
        '回放全程</button></div>' +
        '<h3 class="subhead">停站时刻 <small>' +
        t.s.length +
        ' 站</small></h3><div class="tt head"><span>车站</span><span>到达</span><span>发车</span></div>' +
        t.s
          .map(
            ([st, arr, dep], k) =>
              '<button class="tt ' +
              (k === i ? 'current' : k < i ? 'past' : '') +
              '" data-when="' +
              (k === t.s.length - 1 ? arr : dep) +
              '"><span>' +
              names[st] +
              '</span><span>' +
              (k ? absTime(arr) : '—') +
              '</span><span>' +
              (k === t.s.length - 1 ? '—' : absTime(dep)) +
              '</span></button>',
          )
          .join('') +
        (t.lines.length && eligible(t.code)
          ? '<h3 class="subhead">途经线路</h3>' + t.lines.map((i) => railItem(lines[i])).join('')
          : ''),
    )
  );
}
function renderPanel(keep = false) {
  let old = keep ? $('.scroll')?.scrollTop || 0 : 0;
  let h = '',
    q = normalizeQuery(query);
  $('#clear').hidden = !q;
  $('#key').hidden = !!q;
  $('#home').classList.toggle('active', page === 'home');
  $('#trains').classList.toggle('active', page === 'trains');
  search.placeholder = picking ? '搜索线路或起讫站' : '搜索城市、车站、车次或线路';
  if (q && !picking) {
    const cityTerm = /[市县]$/.test(q) && q.length > 2 ? q.slice(0, -1) : q;
    const cityHits = cityList
      .filter((c) => c.name === cityTerm || (q.length >= 2 && c.name.includes(q)))
      .sort((a, b) => b.weight - a.weight);
    const cityPicks = cityHits
      .map(
        (c) =>
          '<button class="item station cityPick" data-city="' +
          c.id +
          '">' +
          icon('map') +
          '<span><b>' +
          esc(c.name) +
          '</b></span><small>全城 · ' +
          c.ids.length +
          ' 站</small></button>',
      )
      .join('');
    const stopTerm = q.endsWith('站') && q.length > 1 ? q.slice(0, -1) : q;
    const ls = lines.filter((l) => l.name.includes(q)),
      ss = names
        .map((n, i) => (n.includes(stopTerm) && stationMap[i].length ? i : -1))
        .filter((i) => i >= 0)
        .sort((a, b) => names[a].length - names[b].length || stationMap[b].length - stationMap[a].length);
    const exact = /^\d{3}$/.test(q) ? q.padStart(4, '0') : q;
    const tt = all
      .filter((t) => t.code.includes(q))
      .sort(
        (a, b) => (b.code === exact) - (a.code === exact) || b.code.startsWith(q) - a.code.startsWith(q),
      );
    const places = ss
      .slice(0, limit)
      .map(
        (i) =>
          '<button class="item station" data-station="' +
          i +
          '">' +
          icon('pin') +
          '<span>' +
          names[i] +
          '</span><small>' +
          stationMap[i].length +
          ' 列</small></button>',
      )
      .join('');
    h =
      section('搜索结果', tt.length + ls.length + ss.length + cityHits.length + ' 项') +
      scroll(
        cityPicks +
          ls.map(railItem).join('') +
          places +
          (ss.length > limit ? '<button class="more" data-act="more">更多车站</button>' : '') +
          (tt.length
            ? listHTML(tt)
            : ss.length + ls.length + cityHits.length
              ? ''
              : '<div class="empty">' +
                icon('search') +
                '没有找到匹配项<br>试试 扬州、北京南、京沪 或 G1</div>'),
      );
  } else if (train) h = trainDetail(train);
  else if (station) {
    let list = station.list.filter((t) => matchesKind(t) && (!only || onLine(t)));
    const td = (t) => t.s.find((r) => station.ids.includes(r[0]));
    list.sort((a, b) => mod(td(a)[2] - minute) - mod(td(b)[2] - minute));
    h =
      '<div class="detailTop">' +
      back() +
      '<small>' +
      (station.isCity ? '同城到发 · ' + station.ids.length + ' 站' : '车站时刻') +
      '</small></div><div class="stationName">' +
      icon('pin') +
      esc(station.name) +
      '<small>' +
      num(list.length) +
      ' 列</small></div>' +
      (station.isCity
        ? '<div class="cityStations">' +
          station.ids
            .map((i) => '<button data-station="' + i + '">' + esc(names[i]) + '</button>')
            .join('') +
          '</div>'
        : '') +
      (!line
        ? '<button class="locateStop" data-act="locateStop">' +
          icon('fit') +
          (station.isCity ? '定位到城市' : '定位到车站') +
          '</button>'
        : '') +
      filters() +
      scroll(
        '<div class="tiny board">按到发先后排列 · ' +
          (line ? line.name : '全部线路') +
          '</div>' +
          list
            .slice(0, limit)
            .map((t) => {
              let r = td(t),
                end = t.s.at(-1) === r;
              return (
                '<button class="item record" data-train="' +
                t.id +
                '"><span><b>' +
                t.code +
                '</b><small>' +
                routeLabel(t) +
                '</small></span><span class="boardTime">' +
                fmt(r[end ? 1 : 2]) +
                '<small>' +
                names[r[0]] +
                (end ? ' 到' : ' 开') +
                '</small></span></button>'
              );
            })
            .join('') +
          (list.length > limit
            ? '<button class="more" data-act="more">查看更多</button>'
            : !list.length
              ? '<div class="empty">当前没有符合条件的列车</div>'
              : ''),
      );
  } else if (!picking && (line || page === 'trains')) {
    const list = (line ? line.runs : all).filter((t) => matchesKind(t) && (!only || onLine(t)));
    let set = new Set(list.filter((t) => onLine(t)));
    list.sort((a, b) => Number(set.has(b)) - Number(set.has(a)) || a.id - b.id);
    h =
      (line
        ? '<div class="detailTop">' +
          back('全部线路') +
          '<button class="pickAction" data-act="pick">' +
          (line.members ? '调整线路' : '多选线路') +
          '</button></div><div class="stationName">' +
          flag(line) +
          line.name +
          '</div>' +
          (line.members ? selectionChips() : '') +
          (network ? provinceKey() : '')
        : section('车次查询', num(all.length) + ' 列车')) +
      filters() +
      '<div class="tiny board">' +
      (line?.members ? '合计' : line ? '途经本线' : '匹配车次') +
      ' ' +
      num(list.length) +
      ' 列 · ' +
      (line && !line.members ? '本线' : '') +
      '在途 ' +
      num(set.size) +
      ' 列</div>' +
      scroll(listHTML(list));
  } else {
    const matched = lines.filter((l) =>
      q
        ? [l.name, first(l), last(l)].some((v) => v.includes(q)) ||
          l.stops.some((ids) => ids.some((i) => names[i].includes(q)))
        : groupOK(l),
    );
    const taiwan = matched.findIndex((l) => l.id === db.thsr.line);
    if (taiwan > 0) matched.splice(cat === '全部' ? 3 : 0, 0, matched.splice(taiwan, 1)[0]);
    h =
      section(
        picking ? '已选 ' + selectedRoutes().length + ' 条' : '线路筛选',
        (picking
          ? '<button class="emptyChoice" data-act="emptyPick" ' +
            (line ? '' : 'disabled') +
            '>清空</button>'
          : matched.length + ' 条') +
          '<button class="pickAction" data-act="' +
          (picking ? 'finishPick' : 'pick') +
          '">' +
          (picking ? '完成' : '多选') +
          '</button>',
      ) +
      (picking ? selectionChips() : '') +
      (q ? '' : groupControls()) +
      scroll(
        (picking
          ? ''
          : '<button class="item all ' +
            (cat === '全部' ? 'sel' : '') +
            '" data-act="home">' +
            icon('layers') +
            '全国路网' +
            (cat === '全部' ? icon('check') : '') +
            '</button>') +
          (matched.length ? matched.map(railItem).join('') : '<div class="empty">没有匹配的线路</div>') +
          '<div class="scrollFoot">已展示全部 ' +
          matched.length +
          ' 条线路</div>',
      );
  }
  panel.innerHTML = h;
  if ($('.scroll')) $('.scroll').scrollTop = old;
  focus = -1;
}
function remember() {
  historyStack.push({
    train,
    picking,
    network,
    line,
    station,
    page,
    cat,
    area,
    only,
    kind,
    query,
    limit,
    camera: camera(),
    scroll: $('.scroll')?.scrollTop || 0,
  });
  if (historyStack.length > 12) historyStack.shift();
}
function clearSearch() {
  search.value = query = '';
  limit = 55;
  only = false;
  kind = '';
}
function changeView(keepSide = false, cam = null) {
  if (!train || train.id !== replay?.id) replay = null;
  main.classList.toggle('isDetail', schematic());
  if (!mobile() && (line || train || station || page === 'trains')) layout.classList.remove('collapsed');
  $('#mobileMenu button').innerHTML =
    icon(train ? 'train' : station ? 'pin' : 'sliders') +
    (train
      ? '车次详情'
      : station
        ? '到发时刻'
        : picking
          ? '多选线路'
          : line?.members
            ? '已选车次'
            : line
              ? '本线车次'
              : '线路筛选');
  selectedLine = -1;
  lastShown.clear();
  lastLabels.clear();
  renderPanel();
  buildChart();
  fit();
  restoreCamera(cam);
  tick(true);
  if (mobile()) toggleSide(keepSide);
}
function home(pageName = 'home') {
  picking = false;
  line = train = station = null;
  cat = '全部';
  area = '';
  page = pageName;
  clearSearch();
  historyStack = [];
  changeView(pageName === 'trains');
  if (page === 'trains') search.focus();
}
function showLine(id, solo = false) {
  picking = false;
  historyStack = [
    {
      train: null,
      network: true,
      line: null,
      station: null,
      page: 'home',
      cat,
      area,
      only: false,
      kind: '',
      query: '',
      limit: 55,
      camera: line || train ? null : camera(),
      scroll: query ? 0 : $('.scroll')?.scrollTop || 0,
    },
  ];
  network = !solo;
  line = lines[id];
  station = train = null;
  page = 'home';
  clearSearch();
  changeView();
  if (network) {
    const pts = tracks[id].path;
    const x = pts.map((p) => p.x),
      y = pts.map((p) => p.y);
    const spanX = Math.max(...x) - Math.min(...x),
      spanY = Math.max(...y) - Math.min(...y);
    if (mobile() || W < 850 || Math.max(spanX, spanY) < 118) {
      z = clamp(Math.min((W - 110) / Math.max(1, spanX), (Hmap - 210) / Math.max(1, spanY)), 1, 13);
      dx = (W / 2 - (Math.min(...x) + Math.max(...x)) / 2) * z;
      dy = (Hmap / 2 - (Math.min(...y) + Math.max(...y)) / 2) * z + 18;
      redraw = true;
      tick(true);
    }
  }
}
function beginPick() {
  picking = true;
  network = true;
  train = station = null;
  page = 'home';
  historyStack = [];
  clearSearch();
  changeView(true);
}
function setPicked(routes, fromMap = false) {
  const offset = $('.scroll')?.scrollTop || 0;
  const viewport = camera();
  line = combine(routes);
  kind = '';
  only = false;
  changeView(!fromMap, viewport);
  $('.scroll').scrollTop = offset;
}
function toggleRoute(id, fromMap = false) {
  const routes = selectedRoutes();
  setPicked(includesRoute(id) ? routes.filter((r) => r.id !== id) : [...routes, lines[id]], fromMap);
}
function finishPick() {
  picking = false;
  clearSearch();
  if (!line) {
    home();
    if (mobile()) toggleSide(true);
    return;
  }
  if (!line.members) {
    showLine(line.id);
    return;
  }
  const view = camera();
  changeView(false, view);
  if (mobile()) {
    fit();
    renderMap();
    const pts = selectedRoutes().flatMap((l) => tracks[l.id].path);
    const xs = pts.map((p) => p.x),
      ys = pts.map((p) => p.y);
    const x = Math.min(...xs),
      y = Math.min(...ys),
      w = Math.max(...xs) - x,
      h = Math.max(...ys) - y;
    z = clamp(Math.min((W - 72) / Math.max(w, 1), (Hmap - 230) / Math.max(h, 1)), 0.45, 5);
    dx = (W / 2 - x - w / 2) * z;
    dy = (Hmap / 2 - y - h / 2) * z + 32;
    redraw = true;
    tick(true);
  }
}
function showTrain(id) {
  remember();
  picking = false;
  train = all[id];
  station = null;
  clearSearch();
  changeView(mobile());
}
function showStation(label, ids, isCity = false, fromMap = false) {
  const pool = new Set(ids.flatMap((i) => stationMap[i]));
  if (!pool.size) return;
  const hasDetail = !!(train || line);
  const cam = fromMap || !hasDetail ? camera() : null;
  remember();
  picking = false;
  if (!fromMap) {
    line = null;
    opts.cities = true;
    layers.querySelector('[data-option=cities]').checked = true;
  }
  train = null;
  const subset = line ? line.runs.filter((t) => pool.has(t)) : [...pool];
  station = { name: label, ids, list: subset, isCity };
  clearSearch();
  changeView(true, cam);
  if (!fromMap && !line) {
    centerStation();
  }
}
function goBack() {
  let prev = historyStack.pop();
  if (!prev) {
    home();
    if (mobile()) toggleSide(true);
    return;
  }
  ({ train, picking = false, network, line, station, page, cat, area, only, kind, query, limit } = prev);
  search.value = query;
  changeView(true, prev.camera);
  $('.scroll').scrollTop = prev.scroll;
}
// A diagram in its own coordinate system. Intermediate points round the 45 degree bends.
const canvas = $('#base'),
  ctx = canvas.getContext('2d'),
  moving = $('#moving'),
  ink = moving.getContext('2d'),
  map = $('#map');
let W = 0,
  H = 0,
  Hmap = 0,
  dpr = 1,
  z = 1,
  dx = 0,
  dy = 0,
  nodes = [],
  tracks = [],
  occupied = [],
  markers = [],
  hot = null,
  redraw = true,
  graph = null,
  selectedLine = -1;
const hubSet = new Set(
  '北京 天津 沈阳 长春 哈尔滨 石家庄 济南 郑州 武汉 长沙 广州 深圳 南京 上海 杭州 南昌 合肥 西安 太原 兰州 成都 重庆 昆明 南宁 贵阳 福州 乌鲁木齐 西宁 银川 呼和浩特 徐州 青岛 厦门 台北 高雄'.split(
    ' ',
  ),
);
const fontFamily = '-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';
function setup(c, w, h) {
  const k = c.getContext('2d');
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  k.setTransform(dpr, 0, 0, dpr, 0, 0);
  k.lineJoin = 'round';
  k.lineCap = 'round';
  k.textBaseline = 'middle';
  k.textAlign = 'center';
}
function resize() {
  W = map.clientWidth;
  H = map.clientHeight;
  dpr = Math.min(3, Math.max(1.5, window.devicePixelRatio || 1));
  Hmap = H - parseInt(getComputedStyle(main).getPropertyValue('--bottom'));
  setup(canvas, W, H);
  setup(moving, W, H);
  resizeChart();
  redraw = true;
}
function fit() {
  z = 1;
  dx = dy = 0;
  hot = null;
  tip.hidden = true;
  redraw = true;
}
for (const canvasEl of [canvas, moving, $('#chart')]) {
  canvasEl.addEventListener('contextrestored', () => {
    resize();
    redraw = true;
  });
}
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const interpolate = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => ({ x: interpolate(a.x, b.x, t), y: interpolate(a.y, b.y, t) });
function rounded(points, r = 13) {
  let path = [{ ...points[0], d: 0 }];
  const add = (p) => {
    let a = path.at(-1),
      d = dist(a, p);
    if (d > 0.001) path.push({ ...p, d: a.d + d });
  };
  for (let i = 1; i < points.length - 1; i++) {
    let a = points[i - 1],
      b = points[i],
      c = points[i + 1],
      ab = dist(a, b),
      bc = dist(b, c);
    let k = b.name ? 0 : Math.min(r, ab * 0.45, bc * 0.45);
    if (!k) {
      add(b);
      continue;
    }
    const start = mix(b, a, k / ab),
      end = mix(b, c, k / bc);
    add(start);
    for (let j = 1; j <= 8; j++) add(mix(mix(start, b, j / 8), mix(b, end, j / 8), j / 8));
  }
  add(points.at(-1));
  return path;
}
function trackOf(points, ds, color, li) {
  let path;
  if (li < 0) path = rounded(points, 32 * z);
  else {
    let length = 0;
    path = points.map((p, i) => {
      if (i) length += dist(points[i - 1], p);
      return { ...p, d: length };
    });
  }
  let offsets = [];
  let prev = null;
  for (let p of path) {
    if (p.k === null || p.k === undefined) continue;
    if (prev) {
      for (let k = prev.k; k <= p.k; k++)
        offsets[k] = interpolate(prev.d, p.d, (ds[k] - ds[prev.k]) / (ds[p.k] - ds[prev.k] || 1));
    } else offsets[p.k] = p.d;
    prev = p;
  }
  const stroke = new Path2D();
  path.forEach((p, k) => (k ? stroke.lineTo(p.x, p.y) : stroke.moveTo(p.x, p.y)));
  return { path, stroke, offsets, color, li };
}
function pointAt(track, pos) {
  const { offsets, path } = track;
  let i = clamp(Math.floor(pos), 0, offsets.length - 1);
  let target = interpolate(offsets[i], offsets[i + 1] ?? offsets[i], pos - i);
  let lo = 0,
    hi = path.length - 1;
  while (hi - lo > 1) {
    let mid = (lo + hi) >> 1;
    if (path[mid].d <= target) lo = mid;
    else hi = mid;
  }
  const a = path[lo],
    b = path[hi];
  return { ...mix(a, b, (target - a.d) / (b.d - a.d || 1)), angle: Math.atan2(b.y - a.y, b.x - a.x) };
}
const rect = (x, y, w, h) => ({ x: x - w / 2, y: y - h / 2, w, h });
const hit = (a, b, m = 0) =>
  a.x <= b.x + b.w + m && a.x + a.w + m >= b.x && a.y <= b.y + b.h + m && a.y + a.h + m >= b.y;
const inside = (p, b, m = 0) =>
  p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m;
const screen = (x, y) => ({
  x: (x - W * 0.5) * z + W * 0.5 + dx,
  y: (y - Hmap * 0.5) * z + Hmap * 0.5 + dy,
});
// All positions are Albers equal-area coordinates in kilometres, north up.
// Transform the geographic geometry, pins and paths with the same camera.
function vectorPath(features, close) {
  const path = new Path2D();
  for (const f of features) {
    path.moveTo(f[0], f[1]);
    for (let i = 2; i < f.length; i += 2) path.lineTo(f[i], f[i + 1]);
    if (close) path.closePath();
  }
  return path;
}
const geographicPaths = Object.fromEntries(
  ['land', 'lakes', 'provinces', 'rivers_lake_centerlines'].map((k) => [
    k,
    vectorPath(db.base[k], k !== 'rivers_lake_centerlines'),
  ]),
);
const zonePaths = db.zones.regions.map((a) => vectorPath(db.base.provinces.slice(a.start, a.end), true));
const extraInk = vectorPath(db.extra.paths, false);
let geoProject;
const extraTracks = new Map();
function getExtra(id) {
  const idx = Math.abs(id) - 1;
  if (!extraTracks.has(idx)) {
    const f = db.extra.paths[idx],
      path = [];
    let d = 0;
    for (let i = 0; i < f.length; i += 2) {
      if (i) d += Math.hypot(f[i] - f[i - 2], f[i + 1] - f[i - 1]);
      path.push({ x: f[i], y: -f[i + 1], d });
    }
    extraTracks.set(idx, { path, offsets: [0, d], extra: true, color: '#668ba8' });
  }
  return extraTracks.get(idx);
}
function nationalGraph() {
  const narrow = W < 660;
  const usable = Hmap - (narrow ? 125 : 68);
  const scale = Math.min((W - 60) / (narrow ? 3150 : 5150), usable / 4070);
  const origin = screen(
    W / 2 + (narrow ? -690 : 190) * scale,
    Hmap / 2 + 245 * scale + (narrow ? 20 : -10),
  );
  const unit = scale * z;
  const project = (x, y) => ({ x: origin.x + unit * x, y: origin.y - unit * y });
  ctx.save();
  ctx.fillStyle = '#dbeefa';
  ctx.fillRect(0, 0, W, H);
  ctx.translate(origin.x, origin.y);
  ctx.scale(unit, -unit);
  ctx.fillStyle = '#e9edec';
  ctx.fill(geographicPaths.land);
  ctx.lineWidth = 0.75 / unit;
  ctx.strokeStyle = '#aec9d6';
  ctx.stroke(geographicPaths.land);
  ctx.fillStyle = '#f8f9f4';
  ctx.fill(geographicPaths.provinces);
  if (line)
    for (const i of zonesFor(line)) {
      ctx.fillStyle = tones[db.zones.regions[i].tone];
      ctx.fill(zonePaths[i]);
    }
  ctx.strokeStyle = '#c3ccc9';
  ctx.lineWidth = 0.85 / unit;
  ctx.stroke(geographicPaths.provinces);
  ctx.fillStyle = '#bbdff4';
  ctx.fill(geographicPaths.lakes);
  ctx.strokeStyle = '#b4d9ef';
  ctx.lineWidth = clamp(0.62 * Math.sqrt(z), 0.55, 2.4) / unit;
  ctx.stroke(geographicPaths.rivers_lake_centerlines);
  geoProject = project;
  if (extraVisible()) {
    ctx.lineWidth = clamp(0.9 * Math.sqrt(z), 0.9, 2.25) / unit;
    ctx.strokeStyle = z < 1.5 ? '#cfdae3' : '#b7cad9';
    ctx.stroke(extraInk);
  }
  ctx.restore();
  const lookup = new Map();
  for (const l of lines) {
    const pts = [];
    const labels = new Map(l.points.filter((p) => p[2]).map((p) => [p[3], p[2]]));
    for (const [k, ids] of l.stops.entries()) {
      const pos = project(...db.rail.coords[ids[0]]);
      const name =
        labels.get(k) ||
        (line && includesRoute(l.id) && (k === 0 || k === l.stops.length - 1)
          ? areaById.get(ids[0]) || names[ids[0]]
          : null);
      if (name && !lookup.has(name)) {
        const location = db.base.centers[name] ? project(...db.base.centers[name]) : pos;
        lookup.set(name, { ...location, name, k, big: hubSet.has(name), li: l.id });
      }
      pts.push({ ...pos, k });
      const segment = db.rail.shapes[l.id][k] || [];
      let prev = pos;
      for (let j = 0; j < segment.length; j += 2) {
        const pt = project(segment[j], segment[j + 1]);
        if (dist(prev, pt) >= 0.8) {
          pts.push(pt);
          prev = pt;
        }
      }
    }
    tracks.push(trackOf(pts, l.dist, l.color, l.id));
  }
  placeNetwork(lookup, project);
}
function detailGraph() {
  let stops = train ? train.s.map((s) => [s[0]]) : line.stops;
  const n = stops.length,
    wide = W >= 740;
  const usable = Math.max(230, W - (wide ? 218 : 116));
  const targetRows = Math.max(2, Math.floor((Hmap - 183) / (train ? 95 : 76)) + 1);
  const maxCols = Math.max(
    3,
    Math.floor(usable / (train ? 130 : 100)) + 1,
    Math.min(Math.ceil(n / targetRows), Math.floor(usable / (train ? 77 : 64)) + 1),
  );
  const rows = Math.max(1, Math.ceil(n / maxCols)),
    cols = Math.ceil(n / rows);
  const useCard = !!train && Hmap >= 450 && (rows <= 2 || (rows <= 3 && Hmap > 670));
  const top = useCard ? (W > 730 ? 283 : 239) : wide ? 129 : 119,
    bottom = Hmap - (wide ? 69 : 64);
  if (useCard) {
    $('#journey').hidden = false;
    $('#journey').style.top = (W > 730 ? 94 : 87) + 'px';
  }
  const gap = Math.max(train ? 76 : 55, Math.min(195, (bottom - top) / Math.max(1, rows - 1)));
  const y0 = Math.max(top, (top + bottom - (rows - 1) * gap) * 0.5);
  const w = Math.min(usable, (cols - 1) * (train ? 360 : 240));
  const reduction = Math.min(1, Math.max(0.35, (bottom - top) / Math.max(1, (rows - 1) * gap)));
  const place = (x, y) => screen(x, y0 + (y - y0) * reduction);
  let pts = [],
    i = 0,
    ds = [];
  for (let row = 0; row < rows; row++) {
    const count = Math.ceil((n - i) / (rows - row)),
      right = !(row % 2);
    const at = (j) => W / 2 + (right ? 1 : -1) * (j / Math.max(1, count - 1) - 0.5) * w;
    let y = y0 + row * gap;
    if (row) {
      let x = at(0) + (right ? -1 : 1) * Math.min(44, gap * 0.31);
      pts.push(place(x, y - gap), place(x, y));
    }
    for (let j = 0; j < count; j++, i++) {
      let p = {
        ...place(at(j), y),
        name: names[stops[i][0]],
        k: i,
        ids: stops[i],
        big: i === 0 || i === n - 1,
      };
      pts.push(p);
      nodes.push(p);
      ds.push(i);
    }
  }
  graph = trackOf(
    pts,
    ds,
    train ? (train.family === 'TW' ? lines[db.thsr.line].color : '#235fe6') : line.color,
    -1,
  );
  tracks.push(graph);
}
function drawLine(k, track, width, color) {
  k.beginPath();
  k.lineWidth = width;
  k.strokeStyle = color;
  k.stroke(track.stroke);
}
function dot(k, p, r, color, stroke, width) {
  k.beginPath();
  k.arc(p.x, p.y, r, 0, Math.PI * 2);
  k.fillStyle = color;
  k.fill();
  if (stroke) {
    k.strokeStyle = stroke;
    k.lineWidth = width;
    k.stroke();
  }
}
function label(k, str, x, y, size, bold, color, outline = 4) {
  k.font = (bold ? 670 : 500) + ' ' + size + 'px ' + fontFamily;
  if (outline) {
    k.lineWidth = outline;
    k.strokeStyle = '#f8fafd';
    k.strokeText(str, x, y);
  }
  k.fillStyle = color;
  k.fillText(str, x, y);
}
function renderMap() {
  $('#journey').hidden = true;
  redraw = false;
  ctx.clearRect(0, 0, W, H);
  graph = null;
  updateLevel();
  nodes = [];
  tracks = [];
  occupied = [];
  const zoom = clamp(Math.sqrt(z), 0.92, 1.5);
  if (schematic()) detailGraph();
  else nationalGraph();
  let lw = (graph ? 6.5 : W < 1050 ? 1.9 : 2.45) * (graph ? zoom : Math.min(1.28, zoom));
  if (line && !graph) {
    for (const t of tracks) drawLine(ctx, t, lw * 0.93, '#c9d1d8');
    const active = selectedRoutes();
    for (const r of active) drawLine(ctx, tracks[r.id], lw + 5, '#ffffff');
    for (const r of active) drawLine(ctx, tracks[r.id], lw + (active.length > 3 ? 0.85 : 1.75), r.color);
    if (includesRoute(selectedLine))
      drawLine(ctx, tracks[selectedLine], lw + 2.4, lines[selectedLine].color);
  } else {
    const visible = graph
      ? tracks
      : tracks
          .filter((t) => groupOK(lines[t.li]))
          .sort((a, b) => Number(lines[b.li].slow) - Number(lines[a.li].slow));
    for (let t of visible) drawLine(ctx, t, lw + 1.45, '#fff');
    for (let t of visible) {
      const emph = selectedLine === t.li && t.li >= 0;
      const regional = !graph && !lines[t.li].major;
      ctx.globalAlpha = regional && !emph ? (z < 1.5 ? 0.56 : 0.74) : 1;
      const slow = !graph && lines[t.li].slow;
      if (slow && cat === '全部' && !emph) {
        ctx.setLineDash([5, 3]);
        ctx.globalAlpha = regional ? 0.52 : 0.72;
      }
      drawLine(
        ctx,
        t,
        emph ? lw + 2.6 : slow && cat === '全部' ? lw * 0.68 : regional ? lw * 0.87 : lw,
        t.color,
      );
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    if (selectedLine >= 0 && !graph)
      drawLine(ctx, tracks[selectedLine], lw + 2.4, tracks[selectedLine].color);
  }
  const samples = [];
  for (let { path } of line && !graph ? selectedRoutes().map((r) => tracks[r.id]) : tracks)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      if (
        Math.max(a.x, b.x) < -10 ||
        Math.min(a.x, b.x) > W + 10 ||
        Math.max(a.y, b.y) < -10 ||
        Math.min(a.y, b.y) > H + 10
      )
        continue;
      for (let j = 0, d = b.d - a.d; j < d; j += 5) {
        const last = samples.at(-1);
        const pt = mix(a, b, j / d);
        if (!last || dist(last, pt) > 3.7) samples.push(pt);
      }
    }
  const blockers = [
    ...['#mapTitle', '#mapTools', '#legend', '#level', ...($('#journey').hidden ? [] : ['#journey'])].map(
      (sel) => {
        let a = $(sel).getBoundingClientRect(),
          b = main.getBoundingClientRect();
        return { x: a.x - b.x - 3, y: a.y - b.y - 2, w: a.width + 6, h: a.height + 4 };
      },
    ),
  ];
  occupied.push(...blockers);
  // Reserve a compact label slot beside hubs before drawing minor pins.
  if (!graph && z >= HOT_ZOOM && z < FINE_ZOOM && !line) {
    const protectedPins = nodes.filter((p) => p.big || p.chosen || p.highlight);
    const slots = [];
    for (const hub of protectedPins) {
      const w = hub.name.length * 15 + 4;
      const alternatives = [
        [0, 21],
        [0, -21],
        [w / 2 + 13, 0],
        [-w / 2 - 13, 0],
      ]
        .map(([x, y]) => rect(hub.x + x, hub.y + y, w, 18))
        .filter(
          (b) =>
            b.x > 3 &&
            b.y > 3 &&
            b.x + b.w < W - 3 &&
            b.y + b.h < Hmap &&
            !blockers.some((a) => hit(a, b, 3)) &&
            !slots.some((a) => hit(a, b, 3)) &&
            !protectedPins.some((q) => q !== hub && inside(q, b, 11)),
        );
      const cost = (b) => nodes.reduce((v, q) => v + Number(inside(q, b, 8)), 0);
      if (alternatives.length) slots.push(alternatives.sort((a, b) => cost(a) - cost(b))[0]);
    }
    nodes = nodes.filter((p) => p.big || p.chosen || p.highlight || !slots.some((b) => inside(p, b, 8)));
  }
  const visible = nodes.filter((p) => p.x > -18 && p.x < W + 18 && p.y > -18 && p.y < Hmap + 25);
  for (let p of visible) {
    const scale = graph
      ? zoom
      : Math.min(1.1, zoom * 0.81) *
        (p.big || p.chosen || p.highlight || line ? 1 : z < FINE_ZOOM ? 0.77 : 0.89);
    const r =
        (graph
          ? p.big
            ? 8
            : 5.5
          : p.chosen
            ? 6
            : p.big
              ? 6
              : p.highlight
                ? 4.6
                : p.stop
                  ? p.extra
                    ? 2.65
                    : 3.15
                  : p.minor
                    ? 3.3
                    : 3.65) * scale,
      w = (p.big ? 2.2 : p.stop ? 1.4 : 1.65) * scale;
    p.box = rect(p.x, p.y, (r + 2) * 2, (r + 2) * 2);
    p.box.pin = true;
    occupied.push(p.box);
    let color =
      line && !graph
        ? line.members
          ? p.ids.map((i) => line.stationColors.get(i)).find(Boolean) || line.color
          : line.color
        : graph
          ? graph.color
          : p.highlight || p.chosen
            ? '#1b65ea'
            : p.big
              ? '#1d2a40'
              : p.stop
                ? p.extra
                  ? '#8598af'
                  : lines[p.li].color
                : '#49576a';
    if (p.highlight || p.chosen) dot(ctx, p, p.chosen ? 17 : 11, '#236bff2e', '#2875ee60', 1.2);
    dot(ctx, p, r + w * 0.5 + 1.2, '#fff');
    dot(ctx, p, r, 'white', color, w);
    if (p.big || p.chosen) dot(ctx, p, r * 0.43, color);
  }
  const pref = {
    北京: 0,
    天津: 0,
    广州: 3,
    长沙: 2,
    西安: 0,
    武汉: 2,
    成都: 3,
    重庆: 3,
    上海: 0,
    哈尔滨: 1,
    郑州: 0,
    深圳: 2,
    台北: 2,
    台中: 3,
    高雄: 3,
  };
  const labelled = [];
  for (let p of visible) {
    const ordinary = z >= HOT_ZOOM && !graph && !p.chosen && !p.highlight && !p.big;
    if (ordinary && !line) {
      if (z >= HOT_ZOOM && z < 2.65 && p.minor) continue;
      const spacing = z < 2.65 ? 76 : z < FINE_ZOOM ? 57 : z < 6 ? 45 : z < 10 ? 32 : 20;
      if (labelled.some((q) => dist(p, q) < spacing)) continue;
    }
    if (!opts.cities && !graph && !p.chosen) continue;
    if (
      !line &&
      !train &&
      z < HOT_ZOOM &&
      p.terminal &&
      !p.big &&
      ![
        '大连',
        '香港',
        '拉萨',
        '海口',
        '三亚',
        '包头',
        '齐齐哈尔',
        '湛江',
        '烟台',
        '林芝',
        '大理',
        '牡丹江',
        '延安',
        '宜昌',
        '丹东',
      ].includes(p.name)
    )
      continue;
    const fs =
      (graph
        ? p.big
          ? 15
          : 13
        : p.chosen
          ? 14
          : p.big
            ? W < 1030
              ? 13
              : 14
            : p.stop
              ? 11.5
              : p.minor
                ? 12
                : W < 1030
                  ? 11
                  : 12) * Math.min(graph ? 1.19 : 1.06, zoom);
    const w = p.name.length * fs,
      h = fs + 1.4;
    if (graph) {
      const rowHeight = Math.abs(nodes.find((a) => a.y !== nodes[0].y)?.y - nodes[0].y) || 200;
      const off = Math.min((train ? 29 : 21) * zoom, rowHeight * 0.37);
      p.lbl = rect(p.x, p.y - off, w, h);
      occupied.push(p.lbl);
      label(ctx, p.name, p.x, p.y - off, fs, p.big, '#21324a');
      if (train && rowHeight > 63) {
        let time = train.s[p.k],
          value = fmt(p.k === nodes.length - 1 ? time[1] : time[2]);
        label(ctx, value, p.x, p.y + off, 13.2, true, '#526787');
        occupied.push(rect(p.x, p.y + off, 42, 16));
      }
      continue;
    }
    let gap = (p.chosen ? 14 : p.big ? 10 : p.highlight ? 9 : p.stop ? 7 : 7.5) * Math.min(zoom, 1.25);
    let cand = [
      [0, -1],
      [0, 1],
      [1, 0],
      [-1, 0],
      [1, -1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ];
    let best = null,
      score = Infinity;
    for (let i = 0; i < cand.length; i++) {
      let [a, b] = cand[i],
        g = a * b ? gap * 0.69 : gap;
      let x = p.x + a * (w * 0.5 + g),
        y = p.y + b * (h * 0.5 + g);
      let box = rect(x, y, w, h);
      const bounds = p.chosen ? rect(x, y, w + 11, h + 9) : box;
      if (
        box.x < 2 ||
        box.y < 1 ||
        box.x + w > W - 1 ||
        box.y + h > Hmap + 8 ||
        occupied.some((r) => r !== p.box && hit(r, bounds, ordinary ? (r.pin ? 2 : 5) : 1.3))
      )
        continue;
      let s = i * 0.22 + (pref[p.name] === i ? -1.5 : 0);
      for (let pt of samples) {
        if (inside(pt, box, 2.2)) s += 1.2;
        if (s > score) break;
      }
      if (s < score) {
        best = { box, x, y };
        score = s;
      }
    }
    if (
      best &&
      (p.big || p.chosen || p.highlight || score < (z < HOT_ZOOM ? 4.4 : line || z >= 6 ? 5 : 2.5))
    ) {
      labelled.push(p);
      p.lbl = best.box;
      occupied.push(p.chosen ? rect(best.x, best.y, w + 11, h + 9) : best.box);
      if (p.chosen) {
        ctx.fillStyle = '#1c61d7';
        ctx.beginPath();
        ctx.roundRect(best.box.x - 5, best.box.y - 4, best.box.w + 10, best.box.h + 8, 6);
        ctx.fill();
        label(ctx, p.name, best.x, best.y, fs, true, 'white', 0);
      } else
        label(
          ctx,
          p.name,
          best.x,
          best.y,
          fs,
          p.big || p.highlight,
          p.highlight ? '#1456c4' : p.big ? '#182943' : p.stop && p.extra ? '#566981' : '#364760',
          4.2,
        );
    }
  }
}
// Side profile in local track coordinates. Mirror the roof on westbound runs.
const trainBody = new Path2D('M-11.8 -3.6 Q-11.8 -5.6 -9.6 -5.6 H1.2 C5.7 -5.6 7.3 -2.3 10.6 -.3 Q14.5 2 12.4 3.6 Q11.1 4.7 6 4.7 H-10 Q-11.8 4.7 -11.8 3 Z');
const windscreen = new Path2D('M2 -4.65 C5.2 -4.65 7 -1.8 9.5 -.2 L5.4 -.55 Q4.2 -.65 3.65 -1.6 Z');
const trainStripe = new Path2D('M-11.8 .9 H3.5 Q8.5 .9 12.7 2.55 Q10 4.7 4 4.7 H-11.8 Z');
function trainGlyph(k, x, y, angle, color, size = 1) {
  k.save();
  k.translate(x, y);
  k.rotate(angle);
  k.scale(size, Math.cos(angle)<0 ? -size : size);
  k.lineJoin='round';
  k.strokeStyle='#fff';
  k.lineWidth=4.2;
  k.shadowColor='#102b5259';
  k.shadowBlur=3;
  k.shadowOffsetY=1;
  k.stroke(trainBody);
  k.shadowColor='transparent';
  k.fillStyle='#203653';
  for(const offset of [-7.5,5.5]){
    k.beginPath();
    k.roundRect(offset-2.2,3.2,4.4,3,1.4);
    k.fill();
  }
  k.fillStyle='#fff';
  k.fill(trainBody);
  k.save();
  k.clip(trainBody);
  k.fillStyle=color;
  k.fill(trainStripe);
  k.fillRect(-12,-5.7,15,1.4);
  k.restore();
  k.strokeStyle=color;
  k.lineWidth=1.65;
  k.stroke(trainBody);
  k.fillStyle='#162f50';
  k.fill(windscreen);
  for(const left of [-9.7,-5.8,-1.9]){
    k.beginPath();
    k.roundRect(left,-3.15,2.85,2.55,.65);
    k.fill();
  }
  k.restore();
}
function trainTag(k, m, r, big) {
  k.save();
  k.beginPath();
  k.moveTo(m.x, m.y);
  k.lineTo(r.x + r.w / 2, r.y + r.h / 2);
  k.lineWidth = 1.2;
  k.strokeStyle = m.color;
  k.stroke();
  k.beginPath();
  k.roundRect(r.x, r.y, r.w, r.h, big ? 7 : 5);
  k.shadowColor = '#213a6428';
  k.shadowBlur = 5;
  k.shadowOffsetY = 1;
  k.fillStyle = big ? m.color : 'white';
  k.fill();
  k.shadowColor = 'transparent';
  k.strokeStyle = m.color;
  k.lineWidth = 1.15;
  k.stroke();
  label(k, m.t.code, r.x + r.w / 2, r.y + r.h / 2 + 0.5, big ? 14 : 11, true, big ? 'white' : m.color, 0);
  k.restore();
}
let running = 0,
  lastShown = new Set(),
  lastLabels = new Set();
function renderMoving() {
  ink.clearRect(0, 0, W, H);
  markers = [];
  running = 0;
  let busy = occupied.slice(),
    labels = [],
    candidates = [];
  let step = graph ? 40 : line ? 38 : clamp(50 / z, 27, 50);
  const add = (t, p, tr, point, direction = 1) => {
    running++;
    const coord = pointAt(tr, point);
    if (tr.extra) Object.assign(coord, geoProject(coord.x, -coord.y));
    let { x, y, angle } = coord;
    if (!opts.trains || !Number.isFinite(x + y) || x < 0 || y < 0 || x > W || y > Hmap + 4) return;
    const pri = (lastShown.has(t.id) ? -1e6 : 0) + (t.rank || 0);
    candidates.push({ x, y, angle: angle + (direction < 0 ? Math.PI : 0), t, color: tr.color, p, pri });
  };
  if (train) {
    const p = position(train);
    if (enroute(train)) add(train, p, graph, p.i + p.frac);
  } else
    for (const t of line ? line.runs : national) {
      if (!enroute(t) || (line && !matchesKind(t))) continue;
      const p = position(t);
      if (!line && !hasMapPosition(p)) continue;
      if (!line && p.extra) {
        add(t, p, getExtra(p.extra), p.extra < 0 ? 1 - p.frac : p.frac, p.extra < 0 ? -1 : 1);
        continue;
      }
      if (p.li == null || (line && !includesRoute(p.li))) continue;
      add(t, p, graph || tracks[p.li], p.pos, p.dir);
    }
  let cap = graph ? 60 : Math.max(20, Math.round((W * Hmap) / 21200)),
    tagCap = graph ? 36 : Math.max(5, Math.round((W * Hmap) / 72000));
  candidates.sort((a, b) => a.pri - b.pri);
  for (let m of candidates) {
    const { x, y, angle } = m,
      v = Math.abs(Math.cos(angle)),
      size = train
        ? 1.75
        : graph
          ? 1.15
          : line
            ? clamp(0.5 * Math.sqrt(z), 0.72, 1)
            : clamp(0.72 * Math.sqrt(z), 0.72, 1);
    const r = rect(x, y, (14 + v * 7) * size, (20 - v * 7) * size);
    if (
      !train &&
      (busy.some((a) => hit(r, a, graph ? 1 : line && a.pin ? -5 : -1)) ||
        markers.some((a) => (a.x - x) ** 2 + (a.y - y) ** 2 < step ** 2))
    )
      continue;
    busy.push(r);
    markers.push(m);
    if (markers.length >= cap) break;
  }
  if (opts.tags) {
    let pref = markers
      .slice()
      .sort((a, b) => Number(lastLabels.has(b.t.id)) - Number(lastLabels.has(a.t.id)));
    for (let m of pref) {
      let w = (train ? 13 : 7) * m.t.code.length + (train ? 16 : 12),
        h = train ? 28 : 19;
      let vertical = Math.abs(Math.cos(m.angle)) < 0.55;
      let attempts =
        graph && !train && !vertical
          ? [
              [0, 1],
              [0, -1],
              [1, 0],
              [-1, 0],
            ]
          : vertical
            ? [
                [1, 0],
                [-1, 0],
                [0, -1],
                [0, 1],
              ]
            : [
                [0, -1],
                [0, 1],
                [1, 0],
                [-1, 0],
              ];
      for (let [a, b] of attempts) {
        let r = rect(m.x + a * (w / 2 + (train ? 24 : 13)), m.y + b * (h / 2 + (train ? 33 : 12)), w, h);
        if (
          r.x < 3 ||
          r.y < 0 ||
          r.x + r.w > W - 3 ||
          r.y + h > Hmap + 9 ||
          busy.some((box) => hit(box, r, 3))
        )
          continue;
        if (!train && graph && labels.some((l) => Math.hypot(l.x - m.x, l.y - m.y) < 90)) continue;
        if (!graph && labels.some((l) => Math.hypot(l.x - m.x, l.y - m.y) < 135)) continue;
        m.lbl = r;
        labels.push(m);
        busy.push(r);
        break;
      }
      if (labels.length >= tagCap) break;
    }
  }
  lastShown = new Set(markers.map((m) => m.t.id));
  lastLabels = new Set(labels.map((m) => m.t.id));
  for (let m of labels) trainTag(ink, m, m.lbl, !!train);
  for (let m of markers) {
    if (train || hot?.train === m.t) dot(ink, m, 21, m.color + '20');
    else if (m.lbl && playing && !line && !prefersReduced.matches) {
      const wave = (performance.now() / 2300 + m.t.id * 0.177) % 1;
      dot(
        ink,
        m,
        7 + wave * 11,
        m.color +
          Math.round(48 * (1 - wave))
            .toString(16)
            .padStart(2, '0'),
      );
    }
    trainGlyph(
      ink,
      m.x,
      m.y,
      m.angle,
      m.color,
      train
        ? 1.8
        : graph
          ? 1.16
          : line
            ? clamp(0.5 * Math.sqrt(z), 0.72, 1)
            : clamp(0.72 * Math.sqrt(z), 0.72, 1),
    );
  }
}
const chart = $('#chart'),
  slider = $('#slider'),
  ck = chart.getContext('2d'),
  tip = $('#tip');
let counts = [],
  peak = 1,
  chartW = 0,
  chartH = 0;
$('#ticks').innerHTML = Array.from(
  { length: 9 },
  (_, i) => '<span style="left:' + 12.5 * i + '%">' + pad(i * 3) + ':00</span>',
).join('');
function buildChart() {
  const byKind = line && !train && kind;
  let cache = byKind
    ? ((line.histByKind ??= {})[kind] ??= {})
    : train || line || ((db.histGroups ??= {})[[cat, area, showExtra]] ??= {});
  if (cache.hist) {
    counts = cache.hist;
    peak = Math.max(...counts, 1);
    return;
  }
  counts = Array(144).fill(0);
  for (let t of train ? [train] : line ? line.runs : national) {
    if (byKind && !matchesKind(t)) continue;
    for (let slot = 0; slot < 144; slot++) {
      const m = slot * 10 + 5,
        x = stateNow(t, m);
      if (
        x >= t.a &&
        x < t.b &&
        (train || (line ? includesRoute(position(t, m).li) : hasMapPosition(position(t, m))))
      )
        counts[slot]++;
    }
  }
  peak = Math.max(...counts, 1);
  cache.hist = counts;
}
function resizeChart() {
  chartW = chart.clientWidth;
  chartH = chart.clientHeight;
  setup(chart, chartW, chartH);
  paintChart();
}
function paintChart() {
  const w = chartW,
    h = chartH,
    here = (w * minute) / 1440,
    base = h - 6;
  ck.clearRect(0, 0, w, h);
  const bars = clamp(Math.round(w / 4), 20, 144);
  for (let i = 0; i < bars; i++) {
    let x = (i * w) / bars,
      val = counts[Math.floor((i * 144) / bars)] / peak,
      hg = Math.max(1, val * (base - 5));
    ck.fillStyle = x <= here ? '#8bb5ff' : '#d7dfeb';
    ck.beginPath();
    ck.roundRect(x, base - hg - 3, Math.max(1.6, w / bars - 1.55), hg, 1.4);
    ck.fill();
  }
  ck.fillStyle = '#d5deec';
  ck.fillRect(0, base - 1, w, 2.3);
  ck.fillStyle = '#2568ed';
  ck.fillRect(0, base - 1, here, 2.3);
  dot(ck, { x: clamp(here, 5, w - 5), y: base }, 4.8, '#2064ec', 'white', 1.6);
}
let lastSecond = -1,
  lastPanel = -1,
  lastDraw = -1,
  lastLive = -1;
function tick(force = false) {
  const now = performance.now(),
    real = bjt();
  minute = live ? real : mod(baseMin + (playing ? ((now - baseTime) * speed) / 60000 : 0));
  let second = Math.floor(minute * 60);
  if (lastLive !== Math.floor(real * 60)) {
    $('#now').textContent = fmt(real, true);
    lastLive = Math.floor(real * 60);
  }
  if (replay && train) {
    const at = baseMin + (playing ? ((now - baseTime) * speed) / 60000 : 0);
    replay.at = Math.min(replay.end, at);
    if (at >= replay.end && playing) {
      playing = false;
      minute = mod(replay.end);
      baseMin = replay.end;
      force = true;
    }
  }
  second = Math.floor(minute * 60);
  const changed = force || second !== lastSecond;
  if (changed) {
    if (!tip.hidden && hot?.train) tip.innerHTML = trainStatus(hot.train);
    $('#time').textContent = fmt(minute, true);
    $('#mode').textContent = live ? '实时推演' : playing ? '模拟推演' : '已暂停';
    slider.value = Math.floor(minute * 60);
    slider.setAttribute('aria-valuetext', fmt(minute, true));
    paintChart();
    lastSecond = second;
    if (force) {
      $('#speed').innerHTML = speed + '×' + icon('down');
      $('#play').innerHTML = icon(playing ? 'pause' : 'play');
      $('#play').title = playing ? '暂停' : '播放';
      $('#play').setAttribute('aria-label', $('#play').title);
      $('#live').classList.toggle('off', !live);
      $('#mapTitle').innerHTML =
        '<h1>' +
        (train
          ? esc(train.code) + ' 次列车'
          : line
            ? flag(line) + line.name
            : cat === '全部'
              ? '全国铁路运行图'
              : cat + '线路' + (area ? ' · ' + area : '')) +
        (train || line ? back(train ? '返回' : '全国路网') : '') +
        '</h1><div class="stats" id="stats"></div>' +
        (line && !train && !picking && line.members
          ? '<button class="switchView" data-act="pick">调整线路</button>'
          : line && !train && !picking
            ? '<button class="switchView" data-act="switchView">' +
              (network ? '查看单线图' : '在全国图中查看') +
              '</button>'
            : '');
      if (train || line)
        $('#legend').innerHTML = train
          ? '<span>按停站时刻推算 · 非实测定位</span>'
          : '<span><i class="node hub"></i>' +
            (line ? '起讫站' : '枢纽城市') +
            '</span><span><i class="node"></i>' +
            (line ? '沿途车站' : '途经城市') +
            '</span><span><i class="miniTrain"></i>行进方向</span>';
    }
  }
  if (force || redraw || changed || (playing && now - lastDraw > (speed > 10 ? 42 : 160))) {
    if (redraw) renderMap();
    renderMoving();
    lastDraw = now;
    if (changed) {
      if (train) {
        const p = position(train);
        const s = train.s,
          a = s[p.i],
          b = s[p.i + 1],
          on = enroute(train);
        const desc = on
          ? p.state === '停靠中'
            ? names[a[0]] + ' 停靠中'
            : names[a[0]] + arrow + names[b[0]]
          : routeLabel(train);
        let note = on
          ? p.state === '停靠中'
            ? fmt(a[2]) + ' 发车 · 下一站 ' + names[b[0]]
            : fmt(b[1]) + ' 到达 ' + names[b[0]] + ' · 还需 ' + dur(Math.max(1, Math.ceil(b[1] - p.x)))
          : p.x < train.a
            ? fmt(train.a) + ' 发车 · 全程 ' + dur(train.b - train.a)
            : fmt(train.b) + ' 终到 · 全程 ' + dur(train.b - train.a);
        const rail = eligible(train.code) && p.li != null ? lines[p.li].name : '';
        $('.journeyWords').innerHTML =
          '<small>' +
          [train.code, rail || train.model, p.state].filter(Boolean).join(' · ') +
          '</small><strong>' +
          desc +
          '</strong><span>' +
          note +
          '</span>';
        $('#stats').innerHTML = routeLabel(train) + '<em></em><b>' + p.state + '</b>';
      } else
        $('#stats').innerHTML =
          '<b>' +
          num(running) +
          '</b> 列在途<em></em>' +
          (line && network
            ? '<b>' + zonesFor(line).length + '</b> 个省级行政区'
            : line
              ? '<b>' + line.stops.length + '</b> 个站点'
              : '<b>' + lines.filter(groupOK).length + '</b> 条线路') +
          '<em></em>按时刻表推算';
    }
  }
  if (
    (force || Math.floor(minute) !== lastPanel) &&
    (train || station || line || page === 'trains' || query) &&
    (!panel.contains(document.activeElement) || !document.activeElement.matches('select')) &&
    focus < 0
  ) {
    renderPanel(true);
    lastPanel = Math.floor(minute);
  }
}
function loop() {
  tick();
  requestAnimationFrame(loop);
}
function seek(m, run = playing, rate = speed, real = false) {
  replay = null;
  baseMin = mod(m);
  baseTime = performance.now();
  playing = run;
  live = real;
  speed = rate;
  tick(true);
}
function zoom(factor, x = W / 2, y = Hmap / 2) {
  const n = clamp(z * factor, 0.45, schematic() ? 9 : 42),
    f = n / z;
  dx = x - W / 2 + (dx - x + W / 2) * f;
  dy = y - Hmap / 2 + (dy - y + Hmap / 2) * f;
  z = n;
  redraw = true;
  tip.hidden = true;
}
function locate(p) {
  for (let m of markers) if (dist(m, p) < 12 || (m.lbl && inside(p, m.lbl))) return { train: m.t, m };
  for (let n of nodes)
    if (dist(n, p) < (n.minor ? 7 : 10) || (n.lbl && inside(p, n.lbl, 2))) return { node: n };
  if (!graph && line)
    for (const r of selectedRoutes())
      if (ctx.isPointInStroke(tracks[r.id].stroke, p.x * dpr, p.y * dpr)) return { rail: r };
  if (!graph)
    for (let i = tracks.length - 1; i >= 0; i--) {
      let t = tracks[i];
      if (!line && !groupOK(lines[i])) continue;
      if (ctx.isPointInStroke(t.stroke, p.x * dpr, p.y * dpr)) return { rail: lines[i] };
    }
  return null;
}
function trainStatus(t) {
  const { state, i, x, li } = position(t);
  const at = t.s[i],
    next = t.s[i + 1];
  const current =
    state === '未发车'
      ? t.st + ' · ' + fmt(t.a) + ' 发车'
      : state === '已到达'
        ? t.en + ' · ' + fmt(t.b) + ' 终到'
        : state === '停靠中'
          ? names[at[0]] + '停靠 · ' + fmt(at[2]) + ' 开'
          : names[at[0]] + ' → ' + names[next[0]] + ' · 约 ' + Math.ceil(next[1] - x) + ' 分钟';
  const pct = clamp(Math.round(((x - t.a) * 100) / (t.b - t.a || 1)), 0, 100);
  return (
    '<b>' +
    esc(t.code) +
    '　' +
    state +
    '</b><small>' +
    routeLabel(t) +
    '</small><small>' +
    current +
    '</small>' +
    (next && x >= t.a && x < t.b
      ? '<small>下一站 ' + names[next[0]] + ' · ' + fmt(next[1]) + ' 到</small>'
      : '') +
    '<div class="tipBar"><i style="width:' +
    pct +
    '%"></i></div><small>' +
    (li != null ? lines[li].name + ' · ' : '') +
    '时刻表推算 ' +
    pct +
    '%</small>'
  );
}
function showTip(p) {
  ctx.lineWidth = 13;
  hot = locate(p);
  map.style.cursor = hot ? 'pointer' : 'grab';
  if (!hot) {
    tip.hidden = true;
    return;
  }
  let { train: t, node, rail } = hot;
  let html = '';
  if (t) {
    html = trainStatus(t);
  } else if (node) {
    const zone = node.stop && areaById.get(node.ids[0]);
    html =
      '<b>' +
      esc(node.name) +
      (zone && zone !== node.name ? ' · ' + esc(zone) : '') +
      '</b><small>' +
      (train
        ? '点击跳转到该站时刻'
        : node.isCity
          ? '查看同城 ' + node.ids.length + ' 站到发车次'
          : '查看到发车次') +
      '</small>';
  } else html = '<b>' + rail.name + '</b><small>' + first(rail) + arrow + last(rail) + '</small>';
  tip.innerHTML = html;
  tip.hidden = false;
  tip.style.left = clamp(p.x + 15, 8, W - tip.offsetWidth - 8) + 'px';
  tip.style.top = clamp(p.y - tip.offsetHeight - 15, 4, H - tip.offsetHeight - 6) + 'px';
}
let pointers = new Map(),
  start = null,
  moved = false;
function getP(e) {
  const r = map.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
map.addEventListener('pointerdown', (e) => {
  let p = getP(e);
  map.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, p);
  start = p;
  moved = pointers.size > 1;
  tip.hidden = true;
  map.style.cursor = 'grabbing';
});
map.addEventListener('pointermove', (e) => {
  const p = getP(e);
  if (!pointers.has(e.pointerId)) {
    if (e.pointerType === 'mouse') showTip(p);
    return;
  }
  let prev = pointers.get(e.pointerId);
  if (pointers.size > 1) {
    let other = [...pointers].find(([i]) => i !== e.pointerId)[1];
    zoom(dist(p, other) / Math.max(1, dist(prev, other)), other.x, other.y);
    moved = true;
  } else if (moved || dist(p, start) > 3) {
    dx += p.x - prev.x;
    dy += p.y - prev.y;
    redraw = true;
    moved = true;
  }
  pointers.set(e.pointerId, p);
});
map.addEventListener('pointerup', (e) => {
  pointers.delete(e.pointerId);
  map.style.cursor = 'grab';
  if (moved || !start) return;
  let p = getP(e);
  ctx.lineWidth = 13;
  let target = locate(p);
  if (!target) return;
  let { train: t, node: n, rail: r } = target;
  if (t) {
    if (train === t) {
      if (mobile()) toggleSide(true);
      else layout.classList.remove('collapsed');
    } else showTrain(t.id);
  } else if (n) {
    if (train) seek(train.s[n.k][n.k === nodes.length - 1 ? 1 : 2], false);
    else showStation(n.name, n.ids, !!n.isCity, true);
  } else if (picking) toggleRoute(r.id, true);
  else if (line === r) handleAct('switchView');
  else showLine(r.id);
});
map.addEventListener('dblclick', (e) => {
  if (!schematic()) {
    const p = getP(e);
    zoom(1.8, p.x, p.y);
  }
});
map.addEventListener('pointercancel', (e) => {
  pointers.delete(e.pointerId);
  moved = true;
});
map.addEventListener('pointerleave', () => {
  tip.hidden = true;
  hot = null;
});
map.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const p = getP(e);
    zoom(Math.exp(clamp(-e.deltaY * 0.0025, -0.4, 0.4)), p.x, p.y);
  },
  { passive: false },
);
slider.oninput = () => seek(+slider.value / 60, false);
slider.onpointermove = (e) => {
  let r = slider.getBoundingClientRect(),
    x = clamp(e.clientX - r.x, 0, r.width),
    m = (x / r.width) * 1440;
  let b = $('#hoverTime');
  b.hidden = false;
  b.style.left = x + 'px';
  b.textContent = fmt(Math.min(1439, m)) + ' · ' + counts[Math.min(143, Math.floor(m / 10))] + ' 列';
};
slider.onpointerleave = () => ($('#hoverTime').hidden = true);
const layers = $('#layerBox'),
  speeds = $('#speeds');
layers.innerHTML =
  '<h3>图层设置</h3>' +
  [
    ['trains', '显示列车'],
    ['tags', '车次标注'],
    ['cities', '城市与站名'],
    ['branches', '其他停站联系'],
  ]
    .map(([k, s]) => '<label>' + s + '<input type="checkbox" checked data-option="' + k + '"></label>')
    .join('');
layers.querySelector('[data-option=branches]').checked = opts.branches;
layers.onchange = (e) => {
  opts[e.target.dataset.option] = e.target.checked;
  redraw = true;
};
function closePops() {
  layers.hidden = speeds.hidden = true;
}
function handleAct(a) {
  switch (a) {
    case 'pick':
      beginPick();
      break;
    case 'emptyPick':
      setPicked([]);
      break;
    case 'finishPick':
      finishPick();
      break;
    case 'switchView':
      if (line?.members || picking) break;
      network = !network;
      changeView();
      break;
    case 'home':
      home();
      break;
    case 'trains':
      home('trains');
      break;
    case 'back':
      goBack();
      break;
    case 'info':
      $('#about').showModal();
      break;
    case 'dismiss':
      $('#about').close();
      break;
    case 'full':
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen)
        document.documentElement.requestFullscreen().catch(() => layout.classList.toggle('collapsed'));
      else layout.classList.toggle('collapsed');
      break;
    case 'fold':
      layout.classList.toggle('collapsed');
      break;
    case 'open':
      toggleSide(true);
      break;
    case 'close':
      toggleSide(false);
      break;
    case 'locateStop':
      centerStation();
      break;
    case 'fit':
      fit();
      break;
    case 'in':
      zoom(1.35);
      break;
    case 'out':
      zoom(1 / 1.35);
      break;
    case 'clear':
      search.value = query = '';
      renderPanel();
      search.focus();
      break;
    case 'more':
      limit += 80;
      renderPanel(true);
      break;
    case 'play':
      if (replay && replay.at < replay.end) {
        baseMin = replay.at;
        baseTime = performance.now();
        playing = !playing;
        tick(true);
      } else seek(minute, !playing);
      break;
    case 'demo':
      if (train) {
        seek(train.a, true, 300);
        replay = { id: train.id, at: train.a, end: train.b };
        toggleSide(false);
      }
      break;
    case 'live':
      seek(bjt(), true, 1, true);
      break;
    case 'layers':
      for (const opt of ['cities', 'branches'])
        layers.querySelector('[data-option=' + opt + ']').closest('label').hidden = !!(train || line);
      layers.hidden = !layers.hidden;
      speeds.hidden = true;
      break;
    case 'speed':
      speeds.hidden = !speeds.hidden;
      layers.hidden = true;
      speeds.innerHTML = [1, 10, 30, 60, 120, 300, 600]
        .map(
          (n) =>
            '<button data-rate="' +
            n +
            '" class="' +
            (n === speed ? 'active' : '') +
            '">' +
            n +
            '×' +
            (n === speed ? icon('check') : '') +
            '</button>',
        )
        .join('');
      break;
  }
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button,[data-act]');
  const a = btn?.dataset.act;
  if (!['layers', 'speed'].includes(a) && !e.target.closest('#layerBox')) closePops();
  if (e.target === $('#about')) $('#about').close();
  if (!btn) return;
  let d = btn.dataset;
  if (d.level != null) {
    const oldZoom = z,
      next = +d.level;
    if (next === 1) fit();
    else if (!station && z === 1 && dx === 0 && dy === 0) {
      const anchor = line
        ? pointAt(tracks[selectedRoutes()[0].id], (selectedRoutes()[0].stops.length - 1) / 2)
        : hubPositions.get('郑州');
      toPlace(anchor, next);
    } else {
      zoom(next / z);
      if (station && !line && !train) {
        const anchor =
          (station.isCity && hubPositions.get(station.name)) || pointByStation.get(station.ids[0]);
        if (anchor) {
          const f = next / oldZoom;
          dx -= (anchor.x - W / 2) * f;
          dy -= (anchor.y - Hmap / 2) * f;
        }
      }
    }
    tick(true);
  } else if (d.city != null) {
    const c = cityList[+d.city];
    showStation(c.name, c.ids, true);
  } else if (d.drop != null) {
    if (!picking) beginPick();
    toggleRoute(+d.drop);
  } else if (d.line != null) picking ? toggleRoute(+d.line) : showLine(+d.line);
  else if (d.train != null) showTrain(+d.train);
  else if (d.station != null) showStation(names[+d.station], [+d.station]);
  else if (d.when != null) {
    seek(+d.when, false);
    if (train) {
      baseMin = +d.when;
      replay = { id: train.id, at: baseMin, end: train.b };
      tick(true);
    }
    toggleSide(false);
  } else if (d.cat) {
    cat = cat === d.cat && cat.length > 2 ? cat.slice(0, 2) : d.cat;
    area = '';
    refreshGroup();
  } else if (d.rate) {
    if (replay && replay.at < replay.end) {
      baseMin = replay.at;
      baseTime = performance.now();
      speed = +d.rate;
      playing = true;
      tick(true);
    } else seek(minute, true, +d.rate);
  } else if (a) handleAct(a);
});
document.addEventListener('fullscreenchange', () => {
  $('#full').innerHTML = icon(document.fullscreenElement ? 'exit' : 'full');
});
panel.addEventListener('change', (e) => {
  const k = e.target.id,
    v = e.target.value;
  if (k === 'kind') kind = v;
  if (k === 'area') {
    area = v;
    return refreshGroup();
  }
  if (k === 'extraSwitch') {
    showExtra = e.target.checked;
    return refreshGroup();
  }
  if (k === 'only') only = !!v;
  limit = 55;
  renderPanel();
  if (line && k === 'kind') {
    buildChart();
    tick(true);
  }
});
let hoveredRow = null;
function hideRowTip() {
  if (hoveredRow) {
    tip.hidden = true;
    hoveredRow = null;
    hot = null;
  }
}
panel.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const btn = e.target.closest('[data-train]');
  if (!btn) {
    hideRowTip();
    return;
  }
  const t = all[+btn.dataset.train];
  hoveredRow = t;
  hot = { train: t };
  tip.innerHTML = trainStatus(t);
  tip.hidden = false;
  tip.style.left = '12px';
  tip.style.top =
    clamp(
      e.clientY - main.getBoundingClientRect().top - tip.offsetHeight / 2,
      6,
      Hmap - tip.offsetHeight - 10,
    ) + 'px';
});
panel.addEventListener('pointerleave', hideRowTip);
panel.addEventListener('scroll', hideRowTip, true);
panel.addEventListener('click', hideRowTip, true);
panel.onmouseover = (e) => {
  const v = e.target.closest('[data-line]')?.dataset.line;
  if ((v != null ? +v : -1) !== selectedLine) {
    selectedLine = v != null ? +v : -1;
    redraw = true;
  }
};
panel.onmouseleave = () => {
  if (selectedLine !== -1) {
    selectedLine = -1;
    redraw = true;
  }
};
search.oninput = () => {
  query = search.value.normalize('NFKC').replace(/\s+/g, '');
  limit = 55;
  renderPanel();
};
search.onkeydown = (e) => {
  if (e.isComposing) return;
  const items = $$('#panel .item');
  if (['ArrowDown', 'ArrowUp'].includes(e.key) && items.length) {
    e.preventDefault();
    focus = clamp(focus + (e.key === 'ArrowDown' ? 1 : -1), 0, items.length - 1);
    items.forEach((n, k) => n.classList.toggle('focus', k === focus));
    items[focus].scrollIntoView({ block: 'nearest' });
  }
  if (e.key === 'Enter' && items.length) {
    e.preventDefault();
    search.blur();
    items[Math.max(focus, 0)].click();
  }
};
document.addEventListener('keydown', (e) => {
  if ($('#about').open) return;
  if (e.key === 'Escape') {
    if (!speeds.hidden || !layers.hidden) closePops();
    else if (query) handleAct('clear');
    else if (layout.classList.contains('open')) toggleSide(false);
    else if (train || station || line) goBack();
    else home();
    return;
  }
  if (e.target.matches('input,select,textarea')) return;
  if (e.key === '/') {
    e.preventDefault();
    layout.classList.remove('collapsed');
    toggleSide(true);
    search.focus();
  }
  if (e.key === ' ' && !e.target.closest('button')) {
    e.preventDefault();
    handleAct('play');
  }
  if (e.key === '+' || e.key === '=') zoom(1.3);
  if (e.key === '-') zoom(1 / 1.3);
  if (e.key === '0') fit();
});
$('#copy').innerHTML =
  '<p class="notice"><b>位置由时刻表推算</b><br>没有接入列车定位或晚点、停运信息。出行请以铁路部门公告为准。</p>' +
  '<h3>数据和范围</h3><p>基于 <a href="https://trainvisual.top/global_map" target="_blank" rel="noopener">列车视界 TrainVision</a> 与 <a href="https://www.thsrc.com.tw/ArticleContent/9b2cc108-9a1a-49ca-9efb-947c622f0ed6" target="_blank" rel="noopener">台湾高铁各站时刻表</a> 的 2026 年 12 月 30 日快照，共含 ' +
  num(all.length) +
  ' 条车次记录、' +
  num(names.length) +
  ' 条车站记录。查询覆盖全部记录。全国图展示匹配到 ' +
  lines.length +
  ' 条线路或补充轨迹的 G、T、K、C、D、V、S、Z、N 字头车次及台湾高铁列车。<a href="https://www.12306.cn/mormhweb/zxdt/202611/t20261105_46591.html?tab=t2" target="_blank" rel="noopener">车次编码说明</a></p>' +
  '<h3>台湾高铁</h3><p>南港至左营共 12 站，按当天南下、北上共 ' +
  db.thsr.count +
  ' 班列车的到发时刻推演。可搜索「台湾高铁」「左营」或车次「0129」。南港、台北两站归入台北，板桥归入新北，左营归入高雄。每日重复这份时刻表，未计入其他日期的班次调整。</p>' +
  '<h3>城市与车站</h3><p>全国图先显示主要枢纽。放大后依次显示城市、沿线站点和支线车站。可搜索 ' +
  cityList.length +
  ' 个城市及地区分组或 ' +
  num(places.length) +
  ' 个去重站名。同城分组参考 <a href="https://kyfw.12306.cn/otn/resources/js/framework/station_name.js" target="_blank" rel="noopener">铁路 12306 站名表</a>，未匹配到分组的车站按原名显示。灰线是按列车停站顺序简化的联系，不能用来判断实际轨道或高铁覆盖。</p>' +
  '<h3>如何阅读这张图</h3><p>全国图采用阿尔伯斯等积投影，海岸线和水系来自 <a href="https://www.naturalearthdata.com/downloads/10m-physical-vectors/" target="_blank" rel="noopener">Natural Earth</a>，省界和城市中心参考 <a href="https://datav.aliyun.com/portal/school/atlas/area_selector" target="_blank" rel="noopener">DataV</a>。缺少中心坐标的分组使用当地代表站。车站坐标来自列车视界及<a href="https://github.com/repeat/taiwan-high-speed-rail-stations" target="_blank" rel="noopener">台湾高铁站资料</a>。总览中普速用虚线，高速用实线。高速组含城际、快速铁路及配套联络线，分类为展示口径，并非官方速度等级。线路轨迹综合停站区间、邻近轨迹拼接与 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 贡献者（ODbL）</a> 数据推算。缺乏细节的短区间使用站间示意，平行线路可能误配。流线型车头指向行进方向，不代表官方上下行编号。蓝灰细线表示尚未完整归入具名线路的列车轨迹，仅在未筛选的全国图中显示。数据可能存在局部偏移，仅供运行图展示。单线图与车次详情按站序示意。线路参考 <a href="https://www.china-emu.cn/RailRoads/Mainlines/" target="_blank" rel="noopener">骨干线路</a> 和 <a href="https://www.china-emu.cn/RailRoads/Area/" target="_blank" rel="noopener">区域线路</a>，按轨迹和停站推断归属。共线、平行线路与跨线车可能有误，部分站点及区段已简化。</p>' +
  '<p>在途数包含按当前时刻推算处于图示线路上的列车。密集处只展示部分图标和车次标签。单线列表包括途经该线的全程车次。车次图按实际停站顺序排列。</p>' +
  '<h3>时间与交互</h3><p>实时推演采用北京时间，每日重复这份时刻表。午夜后兼顾前一天出发的跨日列车。下方柱图按 10 分钟采样。拖动时间轴切换为模拟，点「实时」恢复。点「多选」可同时勾选多条线路。沿途省份用浅色区分，按地图上的线路轨迹与省界相交计算。跨线车在合计和在途统计中只计一次。选中线路后，其他线路置灰。点击「查看单线图」展开所有沿途站。鼠标悬停在列车图标、车次标签或列表车次上可查看推算状态，滚轮或双指缩放。</p>';
new ResizeObserver(() => {
  resize();
  redraw = true;
}).observe(main);
renderPanel();
buildChart();
resize();
tick(true);
if (new URLSearchParams(location.search).get('line') === 'thsr') showLine(db.thsr.line, true);
if (new URLSearchParams(location.search).get('line') === 'ningan')
  showLine(lines.find((l) => l.name === '宁安高铁').id);
requestAnimationFrame(loop);
