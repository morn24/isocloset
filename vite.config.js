import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

// 멀티스레드로 AI를 빠르게 돌리려면 이 두 헤더가 필요하다. 배포본에서는 sw.js가 붙인다.
const headers = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' };

// 라벨 글자 읽기(OCR)에 필요한 파일을 앱 안에 함께 넣는다.
function ocrFiles() {
  const from = [
    ['tesseract.js/dist/worker.min.js', 'worker.min.js'],
    ...['', '-simd', '-relaxedsimd'].map((v) => [`tesseract.js-core/tesseract-core${v}-lstm.wasm.js`, `tesseract-core${v}-lstm.wasm.js`]),
    ...['kor', 'eng'].map((l) => [`@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, `${l}.traineddata.gz`]),
  ];
  return { name: 'ocr-files', buildStart() { mkdirSync('public/ocr', { recursive: true }); for (const [a, b] of from) cpSync(`node_modules/${a}`, `public/ocr/${b}`); } };
}

// 빌드 결과 파일 목록과 버전을 서비스 워커에 적어 넣는다. 큰 파일은 처음 쓸 때 저장한다.
function precache() {
  return {
    name: 'precache', apply: 'build',
    closeBundle() {
      const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
      const files = walk('dist').map((f) => relative('dist', f).replaceAll('\\', '/')).filter((f) => f !== 'sw.js' && !f.startsWith('ocr/') && !f.endsWith('.wasm'));
      const hash = createHash('sha1');
      for (const f of files) hash.update(f).update(readFileSync(join('dist', f)));
      const sw = readFileSync('dist/sw.js', 'utf8').replace("'__VERSION__'", `'${hash.digest('hex').slice(0, 10)}'`).replace('/*__FILES__*/', files.map((f) => `'${f}'`).join(','));
      writeFileSync('dist/sw.js', sw);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [preact(), ocrFiles(), precache()],
  // CPU용 실행 파일만 쓴다. 기본(WebGPU 포함)은 27MB, 이것은 14MB다.
  resolve: { alias: { 'onnxruntime-web/webgpu': 'onnxruntime-web/wasm' } },
  optimizeDeps: { exclude: ['@huggingface/transformers', 'onnxruntime-web'] },
  worker: { format: 'es' },
  server: { headers, port: 5180, strictPort: true },
  preview: { headers: {}, port: 5181, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
});
