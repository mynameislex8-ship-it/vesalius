/* everything in this app is stored locked. This file unlocks it on the device, with the key that was made from the passcode, and keeps it for use without internet */
const L = '1fbabe122a65b2600fe8f72d2b0e2270', V = '0fcea87bf2', SHELL = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'favicon.png', 'title.woff2', 'text.woff2'];
const C = 'anat-files', O = 'anat-own', H = 'anat-shell-' + V, BASE = new URL('./', self.location).pathname, TD = new TextDecoder();
const db = () => new Promise((ok, no) => { const r = indexedDB.open('anat', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const kv = async (n) => { const d = await db(); try { return await new Promise((ok, no) => { const q = d.transaction('k').objectStore('k').get(n); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); } finally { d.close(); } };
const open1 = async (k, b) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(b, 0, 12) }, k, new Uint8Array(b, 12));
const at = (n) => new Request(BASE + '_f/' + n);
let K = null, LST = null, LN = '';
const key = async () => K || (K = (await kv('key')) || null);
async function raw(n, k) { const r = await fetch(BASE + 'x/' + n, { cache: 'no-cache' }); if (!r.ok) throw new Error('file ' + r.status); return open1(k, await r.arrayBuffer()); }
async function list() { if (LST && LN === L) return LST; const k = await key(); if (!k) return null; const c = await caches.open(C), h = await c.match(at(L)); let t; if (h) t = await h.text(); else { t = TD.decode(await raw(L, k)); await c.put(at(L), new Response(t)); } LST = JSON.parse(t); LN = L; return LST; }
const going = {};
async function give(p) { const l = await list(), e = l && l[p]; if (!e) return null; const c = await caches.open(C), h = await c.match(at(e[0])); if (h) return h;
  const b = await (going[e[0]] = going[e[0]] || raw(e[0], await key()).finally(() => { delete going[e[0]]; })), r = () => new Response(b, { headers: { 'content-type': e[1], 'content-length': String(b.byteLength) } }); try { await c.put(at(e[0]), r()); } catch (x) {} return r(); }
/* own pictures: from this device, or from the shared progress */
async function own(u) { const c = await caches.open(O), h = await c.match(u); if (h) return h; const s = await kv('sync'), k = await key(); if (!s || !k) return new Response('', { status: 404 });
  const r = await fetch(s.api + '/repos/' + s.repo + '/contents/i/' + u.split('/').pop() + '?ref=sync', { headers: { authorization: 'Bearer ' + s.token, accept: 'application/vnd.github.raw+json' } }); if (!r.ok) return new Response('', { status: 404 });
  const n = new Response(await open1(k, await r.arrayBuffer()), { headers: { 'content-type': 'image/jpeg', 'x-sent': '1' } }); await c.put(u, n.clone()); return n; }
self.addEventListener('install', (e) => e.waitUntil((async () => { const c = await caches.open(H); await Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' }))));
  /* an update takes only what changed, and the app itself is complete before it is used */
  if (await key()) { const l = await list(); await Promise.all(Object.keys(l).filter((p) => l[p][3]).map(give)); } await self.skipWaiting(); })()));
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const n of await caches.keys()) if (n.startsWith('anat-shell-') && n !== H) await caches.delete(n); await self.clients.claim();
  try { const l = await list(); if (l) { const keep = new Set([L, ...Object.values(l).map((x) => x[0])]), c = await caches.open(C); for (const q of await c.keys()) if (!keep.has(q.url.split('/').pop())) await c.delete(q); } } catch (x) {} })()));
const shell = async (u) => (await (await caches.open(H)).match(u)) || fetch(u);
self.addEventListener('fetch', (e) => { const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  const p = u.pathname.startsWith(BASE) ? u.pathname.slice(BASE.length) : u.pathname; if (/^(x\/|sw\.js)/.test(p) || (p[0] === '/' && !p.startsWith('/_blob/'))) return;
  e.respondWith((async () => {
    if (r.mode === 'navigate' && (p === '' || p === 'index.html')) { if (u.search !== '?lock') try { if (await key()) { const a = await give('app.html'); if (a) return a; } } catch (x) {} return shell('index.html'); }
    if (SHELL.includes(p)) return shell(p);
    if (p.startsWith('/_blob/u')) return own(p);
    try { return (await give(p)) || new Response('', { status: 404 }); } catch (x) { return new Response('', { status: 504 }); }
  })()); });
/* the page asks which files are still missing on this device */
self.addEventListener('message', (e) => { const m = e.data || {}, a = e.ports[0]; if (m === 'key' || m.key) { K = null; LST = null; } if (!a) return; e.waitUntil((async () => { if (m.need) { const l = await list(), c = await caches.open(C), h = new Set((await c.keys()).map((q) => q.url.split('/').pop())); const A = l ? Object.keys(l) : []; a.postMessage({ all: A.length, need: A.filter((p) => !h.has(l[p][0])) }); } else a.postMessage({ ok: 1 }); })()); });
