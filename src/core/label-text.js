// 옷 라벨에서 읽은 글자에서 사이즈와 성분을 찾는다.
const FIBERS = [
  ['면', /cott?on|면|純綿|綿/i], ['폴리에스터', /poly?ester|폴리\s*에스[터테]르?/i], ['폴리우레탄', /poly?urethane|elasta?n|spandex|lycra|폴리\s*우레탄|스판/i],
  ['나일론', /nylon|polyamide|나일론/i], ['아크릴', /acrylic|아크릴/i], ['레이온', /rayon|viscose|레이온|비스코스/i], ['모달', /modal|모달/i],
  ['리넨', /linen|flax|린넨|리넨|아마/i], ['대나무', /bamboo|대나무|뱀부/i], ['텐셀', /tencel|lyocell|텐셀|리오셀/i],
  ['캐시미어', /cashmere|캐시미어/i], ['울', /wool|울|양모/i], ['오리털', /duck|오리/i], ['거위털', /goose|거위/i],
];
const SIZES = '50|60|66|70|73|75|80|85|90|95|100|105|110|120|130';

export function parseLabel(raw) {
  const text = raw.replace(/[|]/g, ' ').replace(/[％]/g, '%').replace(/[–—]/g, '-');
  return { size: findSize(text), composition: findComposition(text) };
}

function findSize(text) {
  const t = text.toUpperCase();
  let m;
  if ((m = t.match(/(\d{1,2})\s*[-~]\s*(\d{1,2})\s*(?:M(?:ONTHS?|OS)?\b|개월)/)) && +m[1] < +m[2]) return `${+m[1]}-${+m[2]}M`;
  // '사이즈/SIZE/호칭' 바로 뒤의 숫자를 가장 믿는다.
  if ((m = t.match(new RegExp(`(?:SIZE|사이즈|호칭|치수)[^0-9%]{0,8}(${SIZES})(?!\\s*%|\\d)`)))) return m[1];
  if ((m = t.match(/\b(\d{1,2})\s*(?:M(?:ONTHS?|OS)?\b|개월)/)) && +m[1] <= 48) return `${+m[1]}M`;
  if ((m = t.match(/\b([2-7])\s?T\b/))) return `${m[1]}T`;
  if ((m = t.match(new RegExp(`(?:^|[^\\d.])(${SIZES})\\s*(?:CM\\b)`)))) return m[1];
  // 줄 전체가 숫자 하나뿐이면 사이즈 라벨로 본다. 세탁 온도(30°, 40°)와 % 는 뺀다.
  if ((m = t.match(new RegExp(`^\\s*(${SIZES})(?:\\s*\\([^)]*\\))?\\s*$`, 'm')))) return m[1];
  return null;
}

function findComposition(text) {
  const out = [];
  for (const line of text.split(/\n|\//)) {
    const words = FIBERS.map(([name, re]) => ({ name, at: line.search(re) })).filter((w) => w.at >= 0).sort((a, b) => a.at - b.at);
    const pcts = [...line.matchAll(/(\d{1,3})\s*%/g)].filter((x) => +x[1] >= 1 && +x[1] <= 100);
    if (!pcts.length) continue;
    words.forEach((w, i) => {
      if (out.some((o) => o.name === w.name)) return;
      // 성분과 숫자의 개수가 같으면 나온 순서대로, 아니면 가장 가까운 숫자와 짝짓는다.
      const m = words.length === pcts.length ? pcts[i] : pcts.reduce((a, b) => (Math.abs(b.index - w.at) < Math.abs(a.index - w.at) ? b : a));
      out.push({ name: w.name, pct: +m[1] });
    });
  }
  return out.sort((a, b) => b.pct - a.pct);
}

export const compositionText = (c) => c.map((x) => `${x.name} ${x.pct}%`).join(', ');

// 성분만으로 알 수 있는 옷감. 면은 골지·데님·거즈일 수도 있어 사진 판단이 그런 종류면 그대로 둔다.
export function materialFrom(composition, guess) {
  const top = composition[0]?.name;
  if (!top) return null;
  if (composition.some((c) => /오리털|거위털/.test(c.name))) return 'down';
  if (top === '리넨') return 'linen';
  if (top === '울' || top === '캐시미어' || top === '아크릴') return 'knit';
  if (top === '나일론') return ['down', 'fleece'].includes(guess) ? guess : 'nylon';
  if (top === '폴리에스터') return ['fleece', 'down', 'tulle', 'terry', 'knit'].includes(guess) ? guess : 'nylon';
  return ['rib', 'terry', 'denim', 'corduroy', 'gauze', 'knit', 'tulle'].includes(guess) ? guess : 'cotton';
}
