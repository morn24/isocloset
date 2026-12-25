// 개발용: 폴더 안 사진의 특징값·배경 제거 결과·대표색을 계산해 저장한다.
// node scripts/embed-photos.mjs <사진 폴더> <결과.json> [dtype] [조각번호/전체]
import { AutoModel, SiglipVisionModel, AutoProcessor, RawImage, Tensor } from '@huggingface/transformers';
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { MODEL_ID, MODEL_REVISION, CUTOUT_ID, CUTOUT_REVISION } from '../src/core/model-config.js';
import { analyzePixels } from '../src/core/vision.js';
const [dir, out, dtype = 'q4', part = '0/1'] = process.argv.slice(2);
const [pi, pn] = part.split('/').map(Number);
const session_options = { intraOpNumThreads: 4 };
const processor = await AutoProcessor.from_pretrained(MODEL_ID, { revision: MODEL_REVISION });
const vision = await SiglipVisionModel.from_pretrained(MODEL_ID, { revision: MODEL_REVISION, dtype, session_options });
const cutout = await AutoModel.from_pretrained(CUTOUT_ID, { revision: CUTOUT_REVISION, dtype: 'fp32', session_options });
mkdirSync(out + '.cut', { recursive: true });
const res = {};
const files = readdirSync(dir).filter((f) => f.endsWith('.jpg')).sort();
for (let i = pi; i < files.length; i += pn) {
  const img = (await RawImage.read(`${dir}/${files[i]}`)).rgb();
  const r = await analyzePixels(img, { processor, vision, cutout, RawImage, Tensor });
  res[i] = { file: files[i], vec: [...r.vec], colors: r.colors, coverage: r.coverage };
  await r.cut.save(`${out}.cut/${String(i).padStart(2, '0')}.png`);
}
writeFileSync(out + '.' + pi, JSON.stringify(res));
