// 모든 옷과 사진은 이 기기의 IndexedDB에만 저장한다.
let opening;
const open = () => (opening ??= new Promise((ok, no) => {
  const r = indexedDB.open('baby-closet', 1);
  r.onupgradeneeded = () => { for (const s of ['items', 'outfits', 'settings']) r.result.createObjectStore(s, { keyPath: 'id' }); };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
}));
const run = async (store, mode, fn) => {
  const db = await open();
  return new Promise((ok, no) => {
    const tx = db.transaction(store, mode), r = fn(tx.objectStore(store));
    tx.oncomplete = () => ok(r?.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  });
};
export const all = (s) => run(s, 'readonly', (o) => o.getAll());
export const put = (s, v) => run(s, 'readwrite', (o) => o.put(v));
export const putMany = (s, vs) => run(s, 'readwrite', (o) => { for (const v of vs) o.put(v); });
export const del = (s, id) => run(s, 'readwrite', (o) => o.delete(id));
export const clear = (s) => run(s, 'readwrite', (o) => o.clear());
