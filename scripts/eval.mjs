// 개발용: 저장된 특징값으로 분류 정확도를 잰다. node scripts/eval.mjs <결과.json> <정답.json>
import { readFileSync, existsSync } from 'node:fs';
import { loadLabels, classify, ASK_BELOW } from '../src/core/classify.js';
import { slotOf } from '../src/core/taxonomy.js';
const [f, t] = process.argv.slice(2);
const d = {}; for (let i = 0; i < 8; i++) if (existsSync(`${f}.${i}`)) Object.assign(d, JSON.parse(readFileSync(`${f}.${i}`)));
const truth = JSON.parse(readFileSync(t));
const labels = loadLabels(JSON.parse(readFileSync(new URL('../src/data/label-embeddings.json', import.meta.url))));
{
  let ty = 0, sl = 0, n = 0, asked = 0, silent = 0; const bad = [];
  for (const [i, r] of Object.entries(d)) {
    const c = classify(r.vec ?? r.raw, labels), ok = truth[i].split('|'); n++;
    const T = ok.includes(c.type), S = ok.some((o) => slotOf({ type: o }) === slotOf(c));
    ty += T; sl += S; const ask = c.typeP < ASK_BELOW.type; asked += ask; if (!T && !ask) silent++;
    if (!T) bad.push(`${i}:${c.type}(${c.typeP.toFixed(2)})≠${truth[i]}${c.typeAlts.some((a) => ok.includes(a)) ? '' : ' !후보에도없음'}`);
    if (process.argv[4]) console.log(i, c.type, c.typeP.toFixed(2), '|', c.material, c.materialP.toFixed(2), '|', c.pattern, c.patternP.toFixed(2), '|', c.mood, '|', r.colors.map((x) => x.name + x.w).join(' '), '| lab', c.labelP.toFixed(2), 'cov', r.coverage.toFixed(2));
  }
  console.log(`\n종류 ${ty}/${n} 자리 ${sl}/${n} 물어봄 ${asked} 틀렸는데 안 물어봄 ${silent}\n  ${bad.join('  ')}`);
}
