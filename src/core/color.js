// 옷 영역의 대표색을 뽑고, 색 이름과 색끼리의 어울림을 계산한다.
const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
export function rgbToLab(r, g, b) {
  r = lin(r); g = lin(g); b = lin(b);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (rgb) => '#' + rgb.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

export const COLORS = [
  ['흰색', '#ececec'], ['아이보리', '#f3ead6'], ['베이지', '#d9c3a0'], ['갈색', '#7a5236'], ['카멜', '#b98549'],
  ['회색', '#9a9a9a'], ['진회색', '#5c5c5e'], ['검정', '#1f1f21'], ['남색', '#25304f'], ['파랑', '#2f62b5'],
  ['하늘색', '#a5cbe6'], ['청색', '#5f7f9f'], ['민트', '#a2dccb'], ['청록', '#23a0ae'], ['초록', '#3c8a4b'], ['진초록', '#2a4a3c'], ['카키', '#74714c'],
  ['연두', '#b3cf6b'], ['노랑', '#f3d14f'], ['주황', '#ec8a3a'], ['살구', '#f6bfa2'], ['산호', '#ea7466'],
  ['빨강', '#c9293a'], ['자주', '#7b2442'], ['분홍', '#f2b0c2'], ['진분홍', '#d94389'], ['연보라', '#c3aede'], ['보라', '#7750a0'],
].map(([name, hex]) => ({ name, hex, lab: rgbToLab(...hexToRgb(hex)) }));

export function colorName(hex) {
  const lab = rgbToLab(...hexToRgb(hex));
  // 밝기는 조명 때문에 흔들리므로 색감보다 덜 따진다.
  const d = (c) => 0.45 * (c.lab[0] - lab[0]) ** 2 + (c.lab[1] - lab[1]) ** 2 + (c.lab[2] - lab[2]) ** 2;
  return COLORS.reduce((a, c) => (d(c) < d(a) ? c : a)).name;
}

// 어둡게 찍힌 사진은 가장 밝은 부분을 기준으로 밝기를 올린다 (최대 1.4배).
export function exposureGain(data, ch = 4) {
  const hist = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < data.length; i += ch * 7) { hist[Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])]++; n++; }
  let acc = 0, v = 255;
  for (; v > 0 && acc < n * 0.03; v--) acc += hist[v];
  return Math.min(1.4, Math.max(1, 238 / (v || 1)));
}

// data: RGBA 픽셀. alpha가 128보다 큰 곳만 옷으로 본다.
export function palette(data, { k = 5, max = 3, gain = 1 } = {}) {
  const px = [];
  const n = data.length / 4;
  const step = Math.max(1, Math.floor(n / 6000));
  for (let i = 0; i < n; i += step) if (data[i * 4 + 3] > 128) {
    const raw = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]], hi = Math.max(...raw);
    // 흰옷은 밝게 되돌리고, 색이 진한 옷은 원래 색을 덜 건드린다.
    const g = 1 + (gain - 1) * (hi ? Math.min(...raw) / hi : 0);
    const rgb = raw.map((v) => Math.min(255, v * g));
    px.push({ rgb, lab: rgbToLab(...rgb) });
  }
  if (!px.length) return [];
  // 결과가 매번 같도록 난수 대신 가장 먼 점을 차례로 고른다.
  const byL = [...px].sort((a, b) => a.lab[0] - b.lab[0]);
  let cs = [byL[byL.length >> 1].lab];
  while (cs.length < k) {
    let best = null, bd = 0;
    for (const p of px) { const d = Math.min(...cs.map((c) => d2(c, p.lab))); if (d > bd) { bd = d; best = p.lab; } }
    if (bd < 60) break;
    cs.push(best);
  }
  let groups;
  for (let it = 0; it < 10; it++) {
    groups = cs.map(() => []);
    for (const p of px) { let b = 0, bd = Infinity; cs.forEach((c, i) => { const d = d2(c, p.lab); if (d < bd) { bd = d; b = i; } }); groups[b].push(p); }
    cs = groups.map((g, i) => (g.length ? [0, 1, 2].map((j) => g.reduce((s, p) => s + p.lab[j], 0) / g.length) : cs[i]));
  }
  // 이름이 같은 색은 하나로 합친다. 그늘 때문에 갈라진 색을 모으는 효과가 있다.
  const merged = new Map();
  groups.forEach((g) => {
    if (!g.length) return;
    const hex = toHex([0, 1, 2].map((j) => g.reduce((s, p) => s + p.rgb[j], 0) / g.length));
    const name = colorName(hex);
    const m = merged.get(name);
    if (!m) merged.set(name, { hex, name, w: g.length / px.length, top: g.length });
    else { m.w += g.length / px.length; if (g.length > m.top) { m.hex = hex; m.top = g.length; } }
  });
  const all = [...merged.values()].sort((a, b) => b.w - a.w);
  return all.filter((c, i) => i === 0 || c.w >= 0.12).slice(0, max).map(({ hex, name, w }) => ({ hex, name, w: +w.toFixed(2) }));
}

export function lch(hex) {
  const [L, a, b] = rgbToLab(...hexToRgb(hex));
  return { L, C: Math.hypot(a, b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 };
}
const isNeutral = (c) => c.C < 14 || (c.L < 28 && c.C < 24);

// 두 옷의 색 어울림 0~1과 이유
export function harmony(colsA, colsB) {
  if (!colsA?.length || !colsB?.length) return { score: 0.6, why: '' };
  const A = lch(colsA[0].hex), B = lch(colsB[0].hex);
  const nA = isNeutral(A), nB = isNeutral(B);
  const dL = Math.abs(A.L - B.L);
  // 한쪽 무늬 속 색이 다른 쪽 바탕색과 닮으면 '색을 맞춰 입은' 느낌이 난다.
  const echo = (xs, main) => xs.slice(1).some((c) => { const l = lch(c.hex); return l.C > 16 && main.C > 16 && Math.abs(((l.h - main.h + 540) % 360) - 180) < 22 && Math.abs(l.L - main.L) < 28; });
  if (echo(colsA, B) || echo(colsB, A)) return { score: 0.95, why: '무늬 속 색과 맞음' };
  if (nA && nB) return dL < 10 ? { score: 0.72, why: '비슷한 톤으로 차분함' } : { score: 0.84, why: '무채색끼리 깔끔함' };
  if (nA || nB) return { score: 0.88, why: '무채색이 받쳐 줌' };
  const dh = Math.abs(((A.h - B.h + 540) % 360) - 180);
  const soft = A.C < 38 && B.C < 38;
  if (dh < 25) return dL > 12 ? { score: 0.87, why: '같은 계열 톤온톤' } : { score: 0.74, why: '같은 계열 색' };
  if (soft) return { score: 0.8, why: '부드러운 색끼리 어울림' };
  if (dh < 60) return { score: 0.7, why: '이웃한 색' };
  if (dh > 140) return A.C > 45 && B.C > 45 ? { score: 0.42, why: '강한 색끼리 부딪힘' } : { score: 0.66, why: '포인트가 되는 반대색' };
  return { score: A.C > 45 && B.C > 45 ? 0.35 : 0.52, why: '' };
}
