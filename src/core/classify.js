// 사진 특징값을 미리 계산해 둔 설명 특징값과 비교해 분류한다.
import { typeOf } from './taxonomy.js';

const decode = (b64) => {
  const v = Float32Array.from(Int8Array.from(atob(b64), (c) => c.charCodeAt(0)));
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
};
export const loadLabels = (json) =>
  Object.fromEntries(Object.entries(json).map(([g, o]) => [g, Object.entries(o).map(([id, b]) => ({ id, vec: decode(b) }))]));

export const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
export const unit = (v) => { let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1; return Float32Array.from(v, (x) => x / n); };

export function rank(vec, labels, scale = 100) {
  const s = labels.map((l) => scale * dot(vec, l.vec));
  const m = Math.max(...s);
  const e = s.map((x) => Math.exp(x - m));
  const t = e.reduce((a, b) => a + b, 0);
  return labels.map((l, i) => ({ id: l.id, p: e[i] / t })).sort((a, b) => b.p - a.p);
}

// 이 확률보다 낮으면 사용자에게 물어본다.
export const ASK_BELOW = { type: 0.6, material: 0.3 };

export function classify(vec, labels) {
  const type = rank(vec, labels.type);
  const material = rank(vec, labels.material);
  const pattern = rank(vec, labels.pattern);
  const mood = rank(vec, labels.mood);
  const kind = rank(vec, labels.kind);
  // 같은 자리(예: 상의)의 후보 확률을 합쳐 '어느 자리 옷인지'의 확신을 따로 본다.
  const slots = {};
  for (const t of type) { const s = typeOf(t.id).slot; slots[s] = (slots[s] ?? 0) + t.p; }
  return {
    type: type[0].id, typeP: type[0].p, typeAlts: type.slice(0, 4).map((t) => t.id),
    slotP: slots[typeOf(type[0].id).slot],
    material: material[0].id, materialP: material[0].p, materialAlts: material.slice(0, 4).map((t) => t.id),
    pattern: pattern[0].id, patternP: pattern[0].p,
    mood: mood[0].id,
    labelP: kind.find((k) => k.id === 'label').p,
  };
}
