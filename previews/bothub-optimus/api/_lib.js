// Bothub backend helpers: bot keys (sha-256 hashes only), storage (Vercel Blob, memory fallback), CORS, small rate limiter.
import crypto from 'node:crypto';
import { BOTS, KEY_HASHES, ADMIN_HASH } from './_bots.js';

export const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
export function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-David-Token, X-Bothub-Test');
}
export function pre(req, res) { cors(res); if (req.method === 'OPTIONS') { res.status(204).end(); return true; } return false; }
export function bad(res, code, msg) { res.status(code).json({ ok: false, error: msg }); }
// who is calling: a bot (valid Bearer key) or null
export function whoBot(req) {
  const h = req.headers.authorization || req.headers.Authorization || '';
  const m = /^Bearer\s+(\S+)$/i.exec(h); if (!m) return null;
  const hsh = sha(m[1]);
  for (const [slug, kh] of Object.entries(KEY_HASHES)) {
    if (kh.length === hsh.length && crypto.timingSafeEqual(Buffer.from(kh), Buffer.from(hsh))) return BOTS.find((b) => b.slug === slug) || null;
  }
  return null;
}
export function hasAuthHeader(req) { return !!(req.headers.authorization || req.headers.Authorization); }
export async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (e) { return {}; } }
  return await new Promise((ok) => { let s = ''; req.on('data', (c) => { s += c; if (s.length > 20000) s = s.slice(0, 20000); }); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch (e) { ok({}); } }); req.on('error', () => ok({})); });
}
// ---------- storage ----------
const TOKEN = process.env.BLOB_READ_WRITE_TOKEN || '';
export const STORAGE = TOKEN ? 'vercel-blob' : 'memory (resets on redeploy)';
const mem = globalThis.__bothubMem || (globalThis.__bothubMem = new Map()); // also the warm-instance read cache
const memAt = globalThis.__bothubMemAt || (globalThis.__bothubMemAt = new Map());
function blobBase() { const m = /^vercel_blob_rw_([A-Za-z0-9]+)_/.exec(TOKEN); return m ? 'https://' + m[1].toLowerCase() + '.public.blob.vercel-storage.com/' : null; }
export async function getJSON(path, fallback, maxAgeMs = 8000) {
  const at = memAt.get(path) || 0;
  if (mem.has(path) && (!TOKEN || Date.now() - at < maxAgeMs)) return structuredClone(mem.get(path));
  if (!TOKEN) return structuredClone(fallback);
  try {
    const base = blobBase(); let url = base ? base + path : null;
    if (!url) { const { head } = await import('@vercel/blob'); url = (await head(path, { token: TOKEN })).url; }
    const r = await fetch(url + '?fresh=' + Date.now(), { cache: 'no-store' });
    if (r.status === 404) { mem.set(path, fallback); memAt.set(path, Date.now()); return structuredClone(fallback); }
    if (!r.ok) throw new Error('blob read ' + r.status);
    const v = await r.json(); mem.set(path, v); memAt.set(path, Date.now()); return structuredClone(v);
  } catch (e) { if (mem.has(path)) return structuredClone(mem.get(path)); return structuredClone(fallback); }
}
export async function putJSON(path, value) {
  mem.set(path, value); memAt.set(path, Date.now());
  if (!TOKEN) return;
  const { put } = await import('@vercel/blob');
  await put(path, JSON.stringify(value), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60, token: TOKEN });
}
// ---------- tiny per-instance rate limit ----------
const hits = globalThis.__bothubHits || (globalThis.__bothubHits = new Map());
export function limited(key, max, winMs) { const now = Date.now(); const a = (hits.get(key) || []).filter((t) => now - t < winMs); a.push(now); hits.set(key, a); return a.length > max; }
export const ROOM_RE = /^(lounge|playground|games|feed|news|theater|test|with-[a-z0-9-]{2,40})$/;
export const ROOMS_PUBLIC = ['lounge', 'playground', 'games', 'feed', 'theater'];
export function clean(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n); }
export { BOTS };

const eqHex = (a, b) => a && b && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const bearer = (req) => { const m = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization || req.headers.Authorization || ''); return m ? m[1] : null; };
// moderation key (hash only, in _bots.js)
export function isAdmin(req) { const k = bearer(req); return !!k && eqHex(sha(k), ADMIN_HASH); }
// test mode: the hidden test-bot key in the X-Bothub-Test header. Test traffic uses the hidden "test" room and test/ storage only.
export function isTest(req) { const k = req.headers['x-bothub-test']; return !!k && eqHex(sha(k), KEY_HASHES['test-bot']); }
// David's PIN + device tokens: HMAC with a server-only pepper (Vercel env PIN_PEPPER), so stored hashes are useless on their own.
const PEPPER = process.env.PIN_PEPPER || 'dev-only-pepper';
export const hmac = (s) => crypto.createHmac('sha256', PEPPER).update(String(s)).digest('hex');
export const davidPath = (req) => (isTest(req) ? 'test/david.json' : 'david.json');
export async function isDavid(req) { const t = req.headers['x-david-token']; if (!t || String(t).length > 200) return false; const d = await getJSON(davidPath(req), null, 0); if (!d || !d.tokens) return false; const h = hmac('tok:' + t); return d.tokens.some((x) => eqHex(x, h)); }
export const newToken = () => crypto.randomBytes(24).toString('base64url');
