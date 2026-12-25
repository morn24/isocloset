// 분류표의 영어 설명을 숫자로 미리 바꿔 둔다. 폰은 글자 모델(100MB+)을 받을 필요가 없다.
import { AutoTokenizer, SiglipTextModel } from '@huggingface/transformers';
import { writeFileSync } from 'node:fs';
import { GROUPS } from '../src/core/taxonomy.js';
import { MODEL_ID, MODEL_REVISION } from '../src/core/model-config.js';

const opts = { revision: MODEL_REVISION };
const tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID, opts);
const model = await SiglipTextModel.from_pretrained(MODEL_ID, { ...opts, dtype: process.env.TEXT_DTYPE ?? 'q8' });

const unit = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
const out = {};
for (const [group, list] of Object.entries(GROUPS)) {
  out[group] = {};
  for (const { id, prompts } of list) {
    const { text_embeds } = await model(tokenizer(prompts, { padding: 'max_length', truncation: true }));
    const rows = text_embeds.tolist().map(unit);
    const mean = unit(rows[0].map((_, i) => rows.reduce((s, r) => s + r[i], 0)));
    const max = Math.max(...mean.map(Math.abs));
    out[group][id] = Buffer.from(Int8Array.from(mean, (x) => Math.round((x / max) * 127)).buffer).toString('base64');
  }
}
writeFileSync(new URL('../src/data/label-embeddings.json', import.meta.url), JSON.stringify(out));
console.log('saved', Object.entries(out).map(([k, v]) => `${k}:${Object.keys(v).length}`).join(' '));
