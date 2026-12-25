// 사진 줄이기, AI 워커 호출, 라벨 글자 읽기
import { parseLabel } from '../core/label-text.js';

let worker, seq = 0, onProgress = () => {};
const waits = new Map();
export const setProgressHandler = (f) => { onProgress = f; };

function start() {
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (data.progress != null) return onProgress(data.progress);
    const w = waits.get(data.id);
    waits.delete(data.id);
    data.error ? w?.no(new Error(data.error)) : w?.ok(data.result);
  };
  worker.onerror = (e) => {
    for (const w of waits.values()) w.no(new Error(e.message || 'AI를 시작하지 못했어요'));
    waits.clear();
    worker.terminate();
    worker = null;
  };
}
export function analyze(blob) {
  if (!worker) start();
  return new Promise((ok, no) => { const id = ++seq; waits.set(id, { ok, no }); worker.postMessage({ id, blob }); });
}

// 사진의 회전 정보를 반영하면서 긴 변을 max로 줄인다.
export async function shrink(file, max = 900) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('사진을 읽지 못했어요'))), 'image/jpeg', 0.86));
}

let ocr;
export async function readLabel(file) {
  ocr ??= (async () => {
    const { createWorker } = await import('tesseract.js');
    const base = new URL('./ocr/', document.baseURI).href;
    return createWorker(['kor', 'eng'], 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, workerBlobURL: false });
  })().catch((e) => { ocr = null; throw e; });
  const w = await ocr;
  const big = await shrink(file, 1600);
  const { data } = await w.recognize(big);
  return { ...parseLabel(data.text), text: data.text };
}
