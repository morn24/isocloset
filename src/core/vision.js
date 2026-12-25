// 사진 한 장 → 배경 제거, 대표색, AI 특징값. 폰(워커)과 개발용 스크립트가 같이 쓴다.
import { palette, exposureGain } from './color.js';
import { unit } from './classify.js';

const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225], N = 320;

export async function analyzePixels(img, { processor, vision, cutout, RawImage, Tensor }) {
  const { mask, coverage } = await makeMask(img, { cutout, RawImage, Tensor });
  const { width: w, height: h, data: src } = img;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = src[i * 3]; rgba[i * 4 + 1] = src[i * 3 + 1]; rgba[i * 4 + 2] = src[i * 3 + 2]; rgba[i * 4 + 3] = mask[i];
  }
  const colors = palette(rgba, { gain: exposureGain(src, 3) });
  // 배경까지 넣은 원본으로 분류한다. 배경을 지운 사진을 더해도 정확도는 비슷하고 시간만 두 배였다.
  const vec = await embed(img, processor, vision);
  const cut = await new RawImage(rgba, w, h, 4).crop(bounds(mask, w, h));
  return { vec, colors, coverage, cut };
}

async function embed(img, processor, vision) {
  const { image_embeds } = await vision(await processor(img));
  return unit(image_embeds.data);
}

async function makeMask(img, { cutout, RawImage, Tensor }) {
  const small = await img.clone().resize(N, N);
  const x = new Float32Array(3 * N * N);
  let peak = 1;
  for (const v of small.data) if (v > peak) peak = v;
  for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) x[c * N * N + i] = (small.data[i * 3 + c] / peak - MEAN[c]) / STD[c];
  const out = (await cutout({ 'input.1': new Tensor('float32', x, [1, 3, N, N]) }))['1959'].data;
  let lo = Infinity, hi = -Infinity;
  for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const m = new Uint8ClampedArray(N * N);
  let on = 0;
  for (let i = 0; i < N * N; i++) {
    const t = (out[i] - lo) / (hi - lo || 1);
    m[i] = 255 * Math.min(1, Math.max(0, (t - 0.3) / 0.4)); // 흐린 가장자리를 또렷하게
    if (m[i] > 128) on++;
  }
  const coverage = on / (N * N);
  // 옷을 거의 못 찾았으면 원본 사진을 그대로 쓴다.
  if (coverage < 0.12) return { mask: new Uint8ClampedArray(img.width * img.height).fill(255), coverage: 1 };
  const big = await new RawImage(m, N, N, 1).resize(img.width, img.height);
  return { mask: big.data, coverage };
}

function bounds(mask, w, h) {
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x] > 100) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : [0, 0, w - 1, h - 1];
}
