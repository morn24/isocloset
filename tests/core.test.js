import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLabel, compositionText, materialFrom } from '../src/core/label-text.js';
import { sizeToCm } from '../src/core/size.js';
import { colorName, harmony, palette } from '../src/core/color.js';
import { recommend, conflicts, alternatives, isOutgrown } from '../src/core/recommend.js';
import { slotOf } from '../src/core/taxonomy.js';

test('라벨: 한글 사이즈와 혼용률', () => {
  const r = parseLabel('품명: 유아복\n사이즈 : 90\n겉감 면 95% 폴리우레탄 5%\n30°C 물세탁');
  assert.equal(r.size, '90');
  assert.equal(compositionText(r.composition), '면 95%, 폴리우레탄 5%');
});
test('라벨: 영어와 개월 수', () => {
  const r = parseLabel('12-18 MONTHS\n100% COTTON\nMADE IN KOREA');
  assert.equal(r.size, '12-18M');
  assert.equal(compositionText(r.composition), '면 100%');
});
test('라벨: 100%를 사이즈로 읽지 않는다', () => {
  assert.equal(parseLabel('100% COTTON').size, null);
  assert.equal(parseLabel('면 100 %\n').size, null);
});
test('라벨: 숫자만 있는 사이즈 라벨, 관련 없는 글자', () => {
  assert.equal(parseLabel('\n 80 \n').size, '80');
  assert.equal(parseLabel('80 (12M)').size, '12M');
  assert.deepEqual(parseLabel('BORN TO PLAY 23'), { size: null, composition: [] });
});
test('성분이 면이어도 데님·골지 판단은 유지', () => {
  assert.equal(materialFrom([{ name: '면', pct: 100 }], 'denim'), 'denim');
  assert.equal(materialFrom([{ name: '면', pct: 100 }], 'fleece'), 'cotton');
});
test('사이즈를 같은 기준으로 비교', () => {
  assert.equal(sizeToCm('80'), 80);
  assert.equal(sizeToCm('6-12M'), 80);
  assert.equal(sizeToCm('12개월'), 80);
  assert.equal(sizeToCm('3T'), 100);
  assert.equal(sizeToCm(''), null);
});
test('색 이름', () => {
  assert.equal(colorName('#ffffff'), '흰색');
  assert.equal(colorName('#101012'), '검정');
  assert.equal(colorName('#223055'), '남색');
  assert.equal(colorName('#f0b0c0'), '분홍');
});
test('투명한 곳은 대표색에서 빠진다', () => {
  const d = new Uint8ClampedArray(4 * 100);
  for (let i = 0; i < 100; i++) d.set(i < 50 ? [200, 40, 55, 255] : [0, 0, 255, 0], i * 4);
  const p = palette(d);
  assert.equal(p.length, 1);
  assert.equal(p[0].name, '빨강');
});
test('무채색 조합이 강한 반대색 조합보다 점수가 높다', () => {
  const c = (hex) => [{ hex, w: 1 }];
  assert.ok(harmony(c('#ececec'), c('#223055')).score > harmony(c('#d02030'), c('#20a040')).score);
});

let n = 0;
const mk = (type, hex, o = {}) => ({ id: String(++n), type, colors: [{ hex, w: 1 }], pattern: 'solid', material: 'cotton', mood: 'casual', size: '80', ...o });
const closet = () => [
  mk('longsleeve', '#ececec'), mk('longsleeve', '#c9293a', { pattern: 'check' }), mk('sweatshirt', '#25304f'), mk('tshirt', '#f3d14f'),
  mk('pants', '#5f7f9f', { material: 'denim' }), mk('pants', '#3c8a4b', { pattern: 'dot' }), mk('shorts', '#d9c3a0'),
  mk('romper', '#f2b0c2'), mk('dress', '#ececec', { mood: 'dressy' }), mk('overalls', '#5f7f9f', { material: 'denim' }),
  mk('padding', '#25304f'), mk('cardigan', '#d9c3a0'), mk('beanie', '#d9c3a0'), mk('hat', '#ececec'), mk('socks', '#ececec'), mk('shoes', '#ececec'), mk('sandals', '#7a5236'),
];
const check = (outfits) => { for (const o of outfits) for (const a of o.items) for (const b of o.items) if (a !== b) assert.ok(!conflicts(a, b), `${a.type}+${b.type}`); };

test('추천에는 고른 옷이 항상 들어가고 자리가 겹치지 않는다', () => {
  const items = closet();
  for (const weatherId of ['hot', 'warm', 'cool', 'cold']) for (const p of items) {
    const { outfits } = recommend({ items, picked: [p], weatherId });
    assert.ok(outfits.length, `${p.type} ${weatherId}`);
    check(outfits);
    for (const o of outfits) {
      assert.ok(o.items.includes(p));
      const s = o.items.map(slotOf);
      assert.ok(s.includes('onepiece') || (s.includes('top') && s.includes('bottom')), s.join());
    }
  }
});
test('여러 벌을 골라도 모두 지킨다', () => {
  const items = closet(), picked = [items[1], items[10], items[14]];
  const { outfits } = recommend({ items, picked, weatherId: 'cold' });
  assert.ok(outfits.length); check(outfits);
  for (const o of outfits) for (const p of picked) assert.ok(o.items.includes(p));
});
test('더운 날에는 패딩·비니를, 추운 날에는 샌들을 권하지 않는다', () => {
  const items = closet();
  const types = (w) => new Set(recommend({ items, weatherId: w }).outfits.flatMap((o) => o.items.map((i) => i.type)));
  const hot = types('hot'), cold = types('cold');
  assert.ok(!hot.has('padding') && !hot.has('beanie'));
  assert.ok(!cold.has('sandals') && cold.has('padding'));
});
test('무늬끼리 겹친 조합은 첫 추천이 아니다', () => {
  const items = closet();
  assert.notEqual(recommend({ items, picked: [items[1]], weatherId: 'cool' }).outfits[0].items.find((i) => slotOf(i) === 'bottom')?.pattern, 'dot');
});
test('작아진 옷은 빼고, 직접 고른 옷은 작아도 지킨다', () => {
  const small = mk('pants', '#25304f', { size: '70' }), ok = mk('pants', '#25304f', { size: '90' }), t = mk('longsleeve', '#ececec', { size: '70' });
  assert.ok(isOutgrown(small, '80'));
  const { outfits } = recommend({ items: [small, ok, t], picked: [t], weatherId: 'cool', babySize: '80' });
  assert.deepEqual(outfits.map((o) => o.items.map((i) => i.id)), [[t.id, ok.id]]);
});
test('채울 옷이 없으면 무엇이 없는지 알려 준다', () => {
  const t = mk('longsleeve', '#ececec');
  const r = recommend({ items: [t], picked: [t], weatherId: 'cool' });
  assert.deepEqual(r, { outfits: [], missing: ['하의'] });
  assert.equal(recommend({ items: [], weatherId: 'cool' }).outfits.length, 0);
});
test('한 벌만 바꾸는 후보는 같은 자리에서 나온다', () => {
  const items = closet(), outfit = [items[0], items[4]];
  const alt = alternatives({ items, outfit, target: items[4], weatherId: 'cool' });
  assert.ok(alt.length === 2 && alt.every((i) => slotOf(i) === 'bottom'));
});
test('옷이 200벌이어도 빠르게 계산한다', () => {
  const items = Array.from({ length: 12 }, closet).flat(), t = performance.now();
  recommend({ items, weatherId: 'cold' });
  assert.ok(performance.now() - t < 1500, `${performance.now() - t}ms`);
});
