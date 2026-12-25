// 화면이 멈추지 않도록 AI 계산을 따로 돌린다. 사진은 이 기기 밖으로 나가지 않는다.
import { env, AutoModel, AutoProcessor, RawImage, SiglipVisionModel, Tensor } from '@huggingface/transformers';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import mjsUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import labelData from '../data/label-embeddings.json';
import { MODEL_ID, MODEL_REVISION, CUTOUT_ID, CUTOUT_REVISION } from '../core/model-config.js';
import { analyzePixels } from '../core/vision.js';
import { classify, loadLabels } from '../core/classify.js';

const abs = (u) => new URL(u, self.location.href).href;
env.allowLocalModels = false;
env.backends.onnx.wasm.wasmPaths = { wasm: abs(wasmUrl), mjs: abs(mjsUrl) };
env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, navigator.hardwareConcurrency >> 1)) : 1;
const labels = loadLabels(labelData);

let loading;
function load() {
  return (loading ??= (async () => {
    const seen = new Map();
    const progress_callback = (p) => {
      if (p.status !== 'progress' || !p.total) return;
      seen.set(`${p.name}/${p.file}`, [p.loaded, p.total]);
      let a = 0;
      for (const [x] of seen.values()) a += x;
      postMessage({ progress: Math.min(0.99, a / 66e6) });
    };
    const [processor, vision, cutout] = await Promise.all([
      AutoProcessor.from_pretrained(MODEL_ID, { revision: MODEL_REVISION, progress_callback }),
      SiglipVisionModel.from_pretrained(MODEL_ID, { revision: MODEL_REVISION, dtype: 'q4', device: 'wasm', progress_callback }),
      AutoModel.from_pretrained(CUTOUT_ID, { revision: CUTOUT_REVISION, dtype: 'fp32', device: 'wasm', progress_callback }),
    ]);
    postMessage({ progress: 1 });
    return { processor, vision, cutout, RawImage, Tensor };
  })().catch((e) => { loading = null; throw e; }));
}

self.onmessage = async ({ data: { id, blob } }) => {
  try {
    const models = await load();
    const t = performance.now();
    const img = (await RawImage.fromBlob(blob)).rgb();
    const { vec, colors, coverage, cut } = await analyzePixels(img, models);
    const k = Math.min(1, 560 / Math.max(cut.width, cut.height));
    const src = new OffscreenCanvas(cut.width, cut.height);
    src.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(cut.data), cut.width, cut.height), 0, 0);
    const out = new OffscreenCanvas(Math.max(1, Math.round(cut.width * k)), Math.max(1, Math.round(cut.height * k)));
    const g = out.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, out.width, out.height);
    const cutBlob = await out.convertToBlob({ type: 'image/webp', quality: 0.88 });
    postMessage({ id, result: { ...classify(vec, labels), colors, cutBlob, isCut: coverage < 1, ms: Math.round(performance.now() - t) } });
  } catch (e) {
    postMessage({ id, error: String(e?.message ?? e) });
  }
};
