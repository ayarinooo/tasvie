// صفحهٔ رمز. خود اپ در app.dat قفل است و بدون رمز باز نمی‌شود
{
const $ = i => document.getElementById(i), f = $('f'), m = $('m'), ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform), app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// ---------- حافظهٔ دستگاه
let dbp; const wrap = r => new Promise((k, no) => { r.onsuccess = () => k(r.result); r.onerror = () => no(r.error); });
const conn = () => dbp ||= new Promise((k, no) => { const r = indexedDB.open('tasvie', 1); r.onupgradeneeded = () => { for (const s of ['docs', 'blobs', 'kv']) r.result.createObjectStore(s); }; r.onsuccess = () => { const d = r.result; d.onclose = () => { dbp = null; }; d.onversionchange = () => { d.close(); dbp = null; }; k(d); }; r.onerror = () => { dbp = null; no(r.error); }; });
const tx = async (S, mode) => { for (let n = 0; ; n++) { const d = await conn(); try { return d.transaction(S, mode, { durability: 'strict' }); } catch (e) { dbp = null; if (n) throw e; } } }; // آیفون گاهی اتصال را در پس‌زمینه می‌بندد
const idb = {
  get: async (s, k) => wrap((await tx([s], 'readonly')).objectStore(s).get(k)),
  all: async s => { const o = (await tx([s], 'readonly')).objectStore(s), [K, V] = await Promise.all([wrap(o.getAllKeys()), wrap(o.getAll())]); return K.map((k, i) => [k, V[i]]); },
  write: async fn => { const t = await tx(['docs', 'blobs', 'kv'], 'readwrite'); return new Promise((k, no) => { t.oncomplete = () => k(); t.onabort = () => no(t.error || Error('abort')); t.onerror = () => {}; try { fn(s => t.objectStore(s)); } catch (e) { t.abort(); no(e); } }); },
};
// ---------- قفل
const norm = s => s.replace(/[۰-۹٠-٩]/g, d => d.codePointAt(0) & 15).replace(/[\s\-–_\u200e\u200f\u200c]+/g, '').toLowerCase(), ITER = 600000; let KEY, SALT;
const derive = async (pw, salt) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, await crypto.subtle.importKey('raw', new TextEncoder().encode(norm(pw)), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const open = (buf, key = KEY) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(buf, 16, 12) }, key, new Uint8Array(buf, 28));
const seal = async u8 => { const iv = crypto.getRandomValues(new Uint8Array(12)); return new Blob([SALT, iv, await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, KEY, u8)], { type: 'application/octet-stream' }); };
const forget = () => idb.write(s => s('kv').delete('key'));
// ---------- گرفتن اپ
let pack; const load = () => pack ||= (async () => { const r = await fetch('app.dat', { cache: 'no-cache' }).catch(() => { throw Error('اینترنت وصل نیست. وصل شوید و دوباره بزنید.'); }); if (r.status === 404 || r.status === 410) throw Error('این نسخهٔ آزمایشی در دسترس نیست. اگر همین الان به‌روز شده، چند دقیقهٔ دیگر امتحان کنید.'); if (!r.ok) throw Error('سایت جواب نداد. دوباره بزنید.'); const b = await r.arrayBuffer(); SALT = new Uint8Array(b, 0, 16); return b; })().catch(e => { pack = null; throw e; });
async function mount(plain) {
  const o = JSON.parse(new TextDecoder().decode(plain)), d = new DOMParser().parseFromString(o.html, 'text/html'), st = document.createElement('style'); st.textContent = o.css; $('gcss').remove(); document.head.append(st);
  document.title = d.title; document.body.className = d.body.className; document.body.replaceChildren(...d.body.childNodes); window.tasvieGate = { idb, seal, open, forget };
  for (const js of o.js) { const s = document.createElement('script'), u = URL.createObjectURL(new Blob([js], { type: 'text/javascript' })); s.async = false; s.src = u; s.onload = () => URL.revokeObjectURL(u); document.body.append(s); }
}
const show = () => { document.body.classList.remove('wait'); if (ios && !app) { $('first').hidden = false; $('in').hidden = true; if (/CriOS|FxiOS|EdgiOS/.test(ua)) $('saf').firstChild.data = 'دکمهٔ اشتراک‌گذاری مرورگر '; } if (/; wv\)/.test(ua)) $('wv').hidden = false; };
$('skip').onclick = () => { $('first').hidden = true; $('in').hidden = false; $('p').focus(); };
$('eye').onclick = () => { const p = $('p'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; $('eye').textContent = on ? 'پنهان' : 'نمایش'; $('eye').setAttribute('aria-pressed', on); p.focus(); };
let bip; addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; const b = $('inst'); if (b) b.hidden = false; }); $('inst').onclick = async () => { bip?.prompt(); await bip?.userChoice; $('inst').hidden = true; };
f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('.go'), p = $('p'); b.disabled = true; b.textContent = 'در حال باز کردن…'; m.textContent = '';
  try { const buf = await load(), k = await derive(p.value, SALT); let x; try { x = await open(buf, k); } catch { throw Error('رمز درست نیست.'); } KEY = k; try { await idb.write(s => s('kv').put(k, 'key')); } catch (q) { console.warn(q); throw Error('این مرورگر اجازهٔ ذخیره نمی‌دهد. حالت ناشناس را ببندید یا مرورگر دیگری باز کنید.'); } await mount(x); return; }
  catch (x) { console.warn(x); m.textContent = x.message; } b.disabled = false; b.textContent = 'ورود'; p.select(); };
(async () => {
  if (!window.crypto?.subtle || !window.indexedDB) { show(); m.textContent = 'این صفحه باید با https و در یک مرورگر به‌روز باز شود.'; f.querySelector('.go').disabled = true; return; }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(e => console.warn(e));
  let k; try { k = await idb.get('kv', 'key'); } catch (e) { console.warn(e); } if (!k) return show();
  try { const buf = await load(); let x; try { x = await open(buf, k); } catch { throw Error('رمز عوض شده است. رمز تازه را بزنید؛ اطلاعاتتان سر جایش است.'); } KEY = k; await mount(x); } catch (e) { console.warn(e); show(); m.textContent = e.message; }
})();
}
