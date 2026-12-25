import { signal, computed, effect } from '@preact/signals';
import * as db from './db.js';
import { analyze, readLabel, shrink, setProgressHandler, warmLabelReader } from './ai/client.js';
import { ASK_BELOW } from './core/classify.js';
import { slotOf, typeOf } from './core/taxonomy.js';
import { materialFrom, compositionText } from './core/label-text.js';
import { conflicts, recommend, weatherForMonth } from './core/recommend.js';

export const items = signal([]);
export const outfits = signal([]);
export const pickedIds = signal([]);
export const settings = signal({ id: 'main', babySize: '' });
export const weatherId = signal(weatherForMonth(new Date().getMonth() + 1));
export const modelProgress = signal(null); // null: 아직 안 받음, 0~1
export const toast = signal(null);
export const loaded = signal(false);

export const ready = computed(() => items.value.filter((i) => i.status === 'ready'));
export const pending = computed(() => items.value.filter((i) => i.status === 'pending'));
export const picked = computed(() => pickedIds.value.map((id) => ready.value.find((i) => i.id === id)).filter(Boolean));
export const result = computed(() => recommend({ items: ready.value, picked: picked.value, weatherId: weatherId.value, babySize: settings.value.babySize }));

const needsSize = (i) => ['onepiece', 'top', 'bottom', 'outer', 'shoes'].includes(slotOf(i));
export function questionFor(i) {
  if (!i.sure?.type && i.ai.typeP < ASK_BELOW.type) return 'type';
  if (!i.size && !i.sure?.size && needsSize(i)) return 'size';
  if (!i.sure?.material && i.ai.materialP < ASK_BELOW.material) return 'material';
  return null;
}
export const questions = computed(() => ready.value
  .map((item) => ({ item, field: questionFor(item) }))
  .filter((q) => q.field)
  // 추천에 영향이 큰 것부터: 종류 → 옷 사이즈 → 옷감 → 신발 사이즈
  .sort((a, b) => urgency(a) - urgency(b)));
const urgency = ({ item, field }) => (field === 'type' ? 0 : field === 'material' ? 2 : slotOf(item) === 'shoes' ? 3 : 1);

let timer;
export function say(text, action) {
  clearTimeout(timer);
  toast.value = { text, action };
  timer = setTimeout(() => { toast.value = null; }, action ? 6000 : 3200);
}

setProgressHandler((p) => { modelProgress.value = p; });

export async function init() {
  const [a, b, c] = await Promise.all([db.all('items'), db.all('outfits'), db.all('settings')]);
  // 라벨을 읽다가 앱이 닫혔으면 처음부터 다시 한다.
  items.value = a.map((i) => (i.status === 'label' ? { ...i, status: 'pending' } : i)).sort((x, y) => y.createdAt - x.createdAt);
  outfits.value = b.sort((x, y) => y.createdAt - x.createdAt);
  if (c[0]) settings.value = c[0];
  loaded.value = true;
  effect(() => { db.put('settings', settings.value); });
  await takeShared();
  pump();
}

// 갤러리에서 '공유 → 아기 옷장'으로 보낸 사진을 꺼낸다.
async function takeShared() {
  if (!new URLSearchParams(location.search).has('shared') || !('caches' in window)) return;
  history.replaceState(null, '', location.pathname);
  const c = await caches.open('shared-photos'), files = [];
  for (const req of await c.keys()) { files.push(await (await c.match(req)).blob()); await c.delete(req); }
  if (files.length) await addPhotos(files);
}

const save = async (item) => {
  const list = items.value;
  items.value = list.some((i) => i.id === item.id) ? list.map((i) => (i.id === item.id ? item : i)) : [item, ...list];
  await db.put('items', item);
};
const latest = (id) => items.value.find((i) => i.id === id);

export async function addPhotos(files) {
  const batch = crypto.randomUUID();
  navigator.storage?.persist?.();
  let failed = 0, n = 0;
  for (const f of files) {
    try {
      const photo = await shrink(f);
      await save({ id: crypto.randomUUID(), createdAt: Date.now() + n++, batch, status: 'pending', photo });
    } catch (e) {
      if (e?.name === 'QuotaExceededError') { say('저장 공간이 부족해서 사진을 넣지 못했어요. 폰의 저장 공간을 비워 주세요.'); break; }
      failed++;
    }
    pump();
  }
  if (failed) say(`사진 ${failed}장은 열 수 없는 형식이에요. JPG나 PNG로 넣어 주세요.`);
}

let busy = false;
async function pump() {
  if (busy) return;
  busy = true;
  try {
    let next;
    while ((next = items.value.filter((i) => i.status === 'pending').sort((a, b) => a.createdAt - b.createdAt)[0])) {
      try { await finish(next, await analyze(next.photo)); warmLabelReader(); } catch (e) {
        console.error(e);
        if (latest(next.id)) await save({ ...next, status: 'error', error: navigator.onLine ? '분석하지 못했어요' : '인터넷에 연결되면 다시 시도해 주세요' });
      }
    }
  } finally { busy = false; }
}

// 같은 때 올린 사진 중 라벨 바로 앞에 찍은 옷
const beforeLabel = (item) => items.value.filter((i) => i.batch === item.batch && i.status === 'ready' && i.createdAt < item.createdAt).sort((a, b) => b.createdAt - a.createdAt)[0];

async function finish(item, r) {
  if (!latest(item.id)) return; // 분석하는 사이에 지운 사진
  const prev = r.labelP > 0.85 && beforeLabel(item);
  if (!prev) return save(readyItem(item, r));
  await save({ ...item, status: 'label' });
  attachLabel(item, r, prev.id); // 기다리지 않는다. 글자를 읽는 동안 다른 사진을 계속 정리한다.
}

// 옷 다음에 라벨을 찍었으면 새 옷으로 넣지 않고 앞 옷의 정보로 쓴다.
async function attachLabel(item, r, prevId) {
  let label;
  try { label = await readLabel(item.photo); } catch (e) {
    console.error(e);
    if (latest(item.id)) await save({ ...item, status: 'error', error: '라벨을 읽지 못했어요' });
    return;
  }
  if (!latest(item.id)) return;
  if (!latest(prevId) || (!label.size && !label.composition.length)) return save(readyItem(item, r));
  await applyLabel(prevId, label, item.photo);
  items.value = items.value.filter((i) => i.id !== item.id);
  await db.del('items', item.id);
  say('라벨 사진을 바로 앞 옷에 붙였어요.', { label: '따로 두기', run: () => save(readyItem({ ...item }, r)) });
}

const readyItem = (item, r) => ({
  ...item, status: 'ready', cut: r.cutBlob, isCut: r.isCut, useCut: r.isCut,
  type: r.type, material: r.material, pattern: r.pattern, mood: r.mood, colors: r.colors,
  size: '', composition: '', memo: '', sure: {},
  ai: { typeP: r.typeP, typeAlts: r.typeAlts, materialP: r.materialP, materialAlts: r.materialAlts, ms: r.ms },
});

async function applyLabel(id, label, photo) {
  const i = latest(id);
  if (!i) return;
  const material = materialFrom(label.composition, i.material);
  await save({
    ...i, labelPhoto: photo ?? i.labelPhoto,
    size: label.size ?? i.size,
    composition: label.composition.length ? compositionText(label.composition) : i.composition,
    material: material ?? i.material,
    sure: { ...i.sure, size: !!label.size || i.sure.size, material: !!material || i.sure.material },
  });
}

export async function scanLabel(id, file) {
  const label = await readLabel(file);
  if (!label.size && !label.composition.length) return false;
  await applyLabel(id, label, await shrink(file));
  return label;
}

export const update = (id, patch, sure = {}) => { const i = latest(id); return i && save({ ...i, ...patch, sure: { ...i.sure, ...sure } }); };
export async function updateSizeForBatch(id, size) {
  const i = latest(id);
  const same = ready.value.filter((x) => x.batch === i.batch && questionFor({ ...x, sure: { ...x.sure, type: true } }) === 'size' && slotOf(x) !== 'shoes');
  const next = new Map(same.map((x) => [x.id, { ...x, size, sure: { ...x.sure, size: true } }]));
  items.value = items.value.map((x) => next.get(x.id) ?? x);
  await db.putMany('items', [...next.values()]);
  return same.length;
}
export const retry = async (id) => { await save({ ...latest(id), status: 'pending' }); pump(); };

export async function remove(id) {
  const i = latest(id);
  items.value = items.value.filter((x) => x.id !== id);
  pickedIds.value = pickedIds.value.filter((x) => x !== id);
  await db.del('items', id);
  say('옷을 지웠어요.', { label: '되돌리기', run: () => save(i) });
}

export function togglePick(item) {
  const ids = pickedIds.value;
  if (ids.includes(item.id)) { pickedIds.value = ids.filter((x) => x !== item.id); return; }
  const out = picked.value.filter((p) => conflicts(p, item));
  pickedIds.value = [...ids.filter((id) => !out.some((o) => o.id === id)), item.id];
  if (out.length) say(`함께 입을 수 없는 ${out.map((o) => typeOf(o.type).name).join(', ')} 대신 골랐어요.`);
}

export async function saveOutfit(list) {
  const key = list.map((i) => i.id).sort().join();
  if (outfits.value.some((o) => [...o.itemIds].sort().join() === key)) return say('이미 저장한 코디예요.');
  const o = { id: crypto.randomUUID(), createdAt: Date.now(), itemIds: list.map((i) => i.id) };
  outfits.value = [o, ...outfits.value];
  await db.put('outfits', o);
  say('코디를 저장했어요.');
}
export async function removeOutfit(o) {
  outfits.value = outfits.value.filter((x) => x.id !== o.id);
  await db.del('outfits', o.id);
  say('저장한 코디를 지웠어요.', { label: '되돌리기', run: async () => { outfits.value = [o, ...outfits.value].sort((a, b) => b.createdAt - a.createdAt); await db.put('outfits', o); } });
}

// 백업: 사진까지 파일 하나로 묶는다. 다른 폰에서 불러오면 합쳐진다.
const BLOBS = ['photo', 'cut', 'labelPhoto'];
const toData = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
const fromData = (s) => {
  const [head, body] = s.split(','), type = head.match(/^data:(image\/[\w.+-]+);base64$/)?.[1];
  if (!type) throw new Error('bad image');
  return new Blob([Uint8Array.from(atob(body), (c) => c.charCodeAt(0))], { type });
};
export async function exportFile() {
  const parts = ['{"app":"baby-closet","version":1,"outfits":', JSON.stringify(outfits.value), ',"items":['];
  for (const [n, i] of items.value.entries()) {
    const o = { ...i };
    for (const k of BLOBS) if (o[k]) o[k] = await toData(o[k]);
    parts.push(n ? ',' : '', JSON.stringify(o));
  }
  parts.push(']}');
  return new File(parts, `아기옷장-${new Date().toLocaleDateString('sv')}.json`, { type: 'application/json' });
}
export async function importFile(file) {
  let d;
  try { d = JSON.parse(await file.text()); } catch { d = null; }
  if (d?.app !== 'baby-closet' || !Array.isArray(d.items)) return say('아기 옷장 백업 파일이 아니에요.');
  let n = 0;
  for (const raw of d.items) {
    if (latest(raw.id)) continue;
    try {
      const o = { ...raw };
      for (const k of BLOBS) if (o[k]) o[k] = fromData(o[k]);
      if (o.status === 'ready' && !typeOf(o.type)) continue;
      await db.put('items', o);
      n++;
    } catch (e) { console.warn('건너뜀', e); }
  }
  for (const o of d.outfits ?? []) if (!outfits.value.some((x) => x.id === o.id)) await db.put('outfits', o);
  items.value = (await db.all('items')).sort((x, y) => y.createdAt - x.createdAt);
  outfits.value = (await db.all('outfits')).sort((x, y) => y.createdAt - x.createdAt);
  say(n ? `옷 ${n}벌을 불러왔어요.` : '새로 불러올 옷이 없어요.');
  pump();
}
