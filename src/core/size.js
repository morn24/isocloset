// 사이즈 표기(80, 6-12M, 12개월, 3T, 130mm)를 서로 비교할 수 있게 키(cm)로 바꾼다.
const BY_MONTH = [[3, 60], [6, 70], [12, 80], [18, 85], [24, 90], [36, 100], [48, 110], [60, 120]];
const monthToCm = (m) => (BY_MONTH.find(([max]) => m <= max) ?? [0, 130])[1];

export const CLOTHES_SIZES = ['60', '70', '75', '80', '85', '90', '95', '100', '110', '120'];
export const SHOE_SIZES = ['110', '120', '130', '140', '150', '160', '170'];

export function sizeToCm(size) {
  if (!size) return null;
  const s = String(size).toUpperCase().replace(/\s/g, '');
  let m;
  if ((m = s.match(/^(\d{1,2})[-~](\d{1,2})(M|개월)/))) return monthToCm(+m[2]);
  if ((m = s.match(/^(\d{1,2})(M|개월)/))) return monthToCm(+m[1]);
  if ((m = s.match(/^(\d)(T|Y|세)/))) return 80 + +m[1] * 5 + 5;
  if ((m = s.match(/^(\d{2,3})/))) { const n = +m[1]; return n >= 50 && n <= 150 ? n : null; }
  return null;
}
