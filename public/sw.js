// 오프라인 사용, 갤러리 '공유'로 사진 받기, 멀티스레드용 헤더를 맡는다.
const VERSION = '__VERSION__';
const FILES = [/*__FILES__*/];
const APP = `app-${VERSION}`, HEAVY = 'heavy-v1', SHARED = 'shared-photos';
const root = new URL('./', self.registration.scope);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(['./', ...FILES].map((f) => new Request(new URL(f, root), { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('app-') && k !== APP) await caches.delete(k);
    await self.clients.claim();
  })());
});

const isolate = (res) => {
  if (!res || res.status === 0 || res.type === 'opaque') return res;
  const h = new Headers(res.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Embedder-Policy', 'require-corp');
  h.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
};

async function receiveShare(req) {
  const files = (await req.formData()).getAll('photos').filter((f) => f.size);
  const c = await caches.open(SHARED);
  await Promise.all(files.map((f, i) => c.put(new URL(`shared/${Date.now()}-${i}`, root), new Response(f, { headers: { 'Content-Type': f.type || 'image/jpeg' } }))));
  return Response.redirect(new URL('./?shared=1', root), 303);
}

async function answer(req) {
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    try { return isolate(await fetch(req)); } catch { return isolate(await caches.match(new URL('./', root), { ignoreSearch: true, ignoreVary: true })); }
  }
  const hit = await caches.match(req, { ignoreSearch: true, ignoreVary: true });
  if (hit) return isolate(hit);
  const res = await fetch(req);
  if (res.ok && (url.pathname.includes('/ocr/') || url.pathname.endsWith('.wasm'))) {
    const c = await caches.open(HEAVY);
    await c.put(req, res.clone());
  }
  return isolate(res);
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
  if (e.request.method === 'POST' && url.pathname.endsWith('/share')) return e.respondWith(receiveShare(e.request));
  if (e.request.method === 'GET') e.respondWith(answer(e.request));
});
