// 고른 옷을 고정하고 나머지 자리를 채워 코디를 만든다. 모두 폰 안에서 계산한다.
import { typeOf, slotOf, MATERIALS, PATTERNS } from './taxonomy.js';
import { harmony, rgbToLab, hexToRgb } from './color.js';
import { sizeToCm } from './size.js';

export const WEATHER = [
  { id: 'hot', name: '더움', hint: '25° 이상', base: 0.6, outer: null },
  { id: 'warm', name: '따뜻', hint: '18~24°', base: 1.6, outer: null },
  { id: 'cool', name: '선선', hint: '10~17°', base: 2.3, outer: 2.6 },
  { id: 'cold', name: '추움', hint: '10° 미만', base: 3, outer: 3.8 },
];
export const weatherForMonth = (m) => (m >= 6 && m <= 8 ? 'hot' : m === 5 || m === 9 ? 'warm' : m === 4 || m === 10 ? 'cool' : 'cold');

const BODY = ['onepiece', 'top', 'bottom', 'outer'];
const EXTRAS = ['outer', 'feet', 'shoes', 'head', 'acc'];

export function warmthOf(item) {
  const w = typeOf(item.type).warmth + (MATERIALS.find((m) => m.id === item.material)?.warmth ?? 0);
  return Math.max(0, Math.min(4, w));
}

function weatherFit(item, weather) {
  const w = warmthOf(item), slot = slotOf(item);
  if (slot === 'outer') return weather.outer == null ? 0 : 1 - Math.abs(w - weather.outer) / 2.5;
  if (slot === 'head') return { hot: item.type === 'hat' ? 1 : 0, warm: item.type === 'beanie' ? 0.1 : 0.8, cool: 0.7, cold: item.type === 'beanie' ? 1 : 0.3 }[weather.id];
  if (slot === 'shoes') return { sandals: { hot: 1, warm: 0.7, cool: 0.1, cold: 0 }, boots: { hot: 0, warm: 0.1, cool: 0.6, cold: 1 } }[item.type]?.[weather.id] ?? 0.85;
  if (item.type === 'mittens' || item.type === 'scarf') return { hot: 0, warm: 0, cool: 0.5, cold: 1 }[weather.id];
  if (item.type === 'bib') return 0.8;
  if (item.type === 'tights') return { hot: 0, warm: 0.2, cool: 0.8, cold: 1 }[weather.id];
  if (slot === 'feet') return weather.id === 'hot' ? 0.5 : 0.85;
  return 1 - Math.abs(w - weather.base) / 2.5;
}

const isBody = (i) => BODY.includes(slotOf(i));
const loud = (i) => PATTERNS.find((p) => p.id === i.pattern)?.loud ?? 0;

export function pairScore(a, b) {
  const h = harmony(a.colors, b.colors);
  let score = h.score, why = h.why;
  const ca = a.colors?.[0], cb = b.colors?.[0];
  if (a.pattern === b.pattern && loud(a) === 1 && ca && cb) {
    const [p, q] = [rgbToLab(...hexToRgb(ca.hex)), rgbToLab(...hexToRgb(cb.hex))];
    if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 14) return { score: 0.97, why: '세트처럼 어울림' };
  }
  if (loud(a) + loud(b) >= 1.7) { score -= 0.28; why = ''; }
  else if (loud(a) + loud(b) >= 0.7 && score >= 0.7 && isBody(a) && isBody(b)) { score += 0.05; why ||= '무늬 하나로 포인트'; }
  if ((a.mood === 'dressy' && b.mood === 'sporty') || (a.mood === 'sporty' && b.mood === 'dressy')) score -= 0.2;
  else if (a.mood === b.mood) score += 0.03;
  if (isBody(a) && isBody(b)) {
    const sa = sizeToCm(a.size), sb = sizeToCm(b.size);
    if (sa && sb && Math.abs(sa - sb) > 10) score -= 0.2;
  }
  return { score: Math.max(0, Math.min(1, score)), why };
}

const weightOf = (a, b) => (isBody(a) && isBody(b) ? 1 : isBody(a) || isBody(b) ? 0.45 : 0.2);

export function scoreOutfit(items, weather) {
  let s = 0, w = 0;
  const reasons = [];
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const p = pairScore(items[i], items[j]), k = weightOf(items[i], items[j]);
    s += p.score * k; w += k;
    if (p.why && k === 1) reasons.push([p.score, p.why]);
  }
  const color = w ? s / w : 0.75;
  let f = 0, fw = 0;
  for (const i of items) { const k = isBody(i) ? 1 : 0.4; f += Math.max(0, weatherFit(i, weather)) * k; fw += k; }
  const fit = fw ? f / fw : 0.5;
  const why = [...new Set(reasons.sort((a, b) => b[0] - a[0]).filter((r) => r[0] >= 0.65).map((r) => r[1]))].slice(0, 2);
  if (fit >= 0.78) why.push(`${weather.name === '따뜻' ? '따뜻한' : { 더움: '더운', 선선: '선선한', 추움: '추운' }[weather.name]} 날에 알맞음`);
  return { score: color * 0.62 + fit * 0.38, reasons: why };
}

// 같은 자리에는 하나만 입힌다. 한벌옷과 하의도 함께 입지 않는다.
export function conflicts(a, b) {
  const x = slotOf(a), y = slotOf(b);
  if (x === y) return true;
  if ((x === 'onepiece' && y === 'bottom') || (x === 'bottom' && y === 'onepiece')) return true;
  const one = x === 'onepiece' ? a : y === 'onepiece' ? b : null, other = one === a ? b : a;
  return !!one && one.type === 'romper' && slotOf(other) === 'top' && other.type !== 'bodysuit';
}

// 아기에게 작아진 옷인지. 사이즈를 모르면 작다고 보지 않는다.
export function isOutgrown(item, babySize) {
  if (['shoes', 'feet', 'head', 'acc'].includes(slotOf(item))) return false;
  const a = sizeToCm(item.size), b = sizeToCm(babySize);
  return !!(a && b && a < b);
}

export function recommend({ items, picked = [], weatherId, babySize, count = 6 }) {
  const weather = WEATHER.find((w) => w.id === weatherId) ?? WEATHER[1];
  const pool = items.filter((i) => typeOf(i.type) && !picked.some((p) => p.id === i.id || conflicts(p, i)) && !isOutgrown(i, babySize));
  const by = (slot) => pool.filter((i) => slotOf(i) === slot);
  const has = (slot) => picked.find((p) => slotOf(p) === slot);

  const one = has('onepiece'), top = has('top'), bottom = has('bottom');
  const missing = [];
  let bases = [];
  if (one) bases = one.type === 'overalls' && !top ? by('top').map((t) => [t]) : [[]];
  else if (top && bottom) bases = [[]];
  else if (top) bases = [...by('bottom'), ...by('onepiece').filter((o) => o.type === 'overalls')].map((b) => [b]);
  else if (bottom) bases = by('top').map((t) => [t]);
  else {
    const tops = by('top');
    bases = [
      ...tops.flatMap((t) => by('bottom').map((b) => [t, b])),
      ...by('onepiece').flatMap((o) => (o.type === 'overalls' && tops.length ? tops.map((t) => [t, o]) : [[o]])),
    ];
  }
  if (!bases.length) {
    missing.push(top ? '하의' : bottom || one ? '상의' : '상의·하의나 한벌옷');
    bases = [[]];
  }

  const full = bases
    .map((b) => [...picked, ...b])
    .map((o) => ({ items: o, score: scoreOutfit(o, weather).score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 60)
    .map(({ items: base }) => {
      const variants = [base];
      for (const slot of EXTRAS) {
        if (has(slot)) continue;
        const best = by(slot)
          .filter((x) => weatherFit(x, weather) >= 0.45)
          .map((x) => ({ x, s: avgPair(x, variants[0]) * 0.6 + weatherFit(x, weather) * 0.4 }))
          .sort((a, b) => b.s - a.s)[0];
        if (best && best.s >= 0.6) variants[0] = [...variants[0], best.x];
      }
      return { items: variants[0], ...scoreOutfit(variants[0], weather) };
    });

  return { outfits: diversify(full.filter((o) => o.items.length > picked.length || !missing.length), picked, count), missing };
}

const avgPair = (x, others) => {
  if (!others.length) return 0.7;
  let s = 0, w = 0;
  for (const o of others) { const k = weightOf(x, o); s += pairScore(x, o).score * k; w += k; }
  return s / w;
};

// 점수가 높으면서 서로 다른 옷이 보이도록 고른다.
function diversify(list, picked, count) {
  const left = [...list], out = [], seen = new Map();
  const free = (o) => o.items.filter((i) => !picked.includes(i));
  while (out.length < count && left.length) {
    let bi = 0, bs = -Infinity;
    left.forEach((o, i) => {
      const s = o.score - free(o).reduce((a, x) => a + (seen.get(x.id) ?? 0) * (isBody(x) ? 0.07 : 0.015), 0);
      if (s > bs) { bs = s; bi = i; }
    });
    const [o] = left.splice(bi, 1);
    free(o).forEach((x) => seen.set(x.id, (seen.get(x.id) ?? 0) + 1));
    out.push(o);
  }
  return out;
}

// 코디 속 한 벌만 바꾸고 싶을 때, 나머지와 어울리는 순서로 후보를 준다.
export function alternatives({ items, outfit, target, weatherId, babySize }) {
  const weather = WEATHER.find((w) => w.id === weatherId) ?? WEATHER[1];
  const rest = outfit.filter((i) => i.id !== target.id);
  return items
    .filter((i) => slotOf(i) === slotOf(target) && i.id !== target.id && !isOutgrown(i, babySize) && !rest.some((r) => conflicts(r, i)))
    .map((i) => ({ item: i, score: scoreOutfit([...rest, i], weather).score }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);
}
