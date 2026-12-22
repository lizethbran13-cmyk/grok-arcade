// David's identity. Only David's own device can post as "David".
// GET  /api/david                         -> { ok, claimed }
// POST /api/david {action:'claim', pin}   -> first claim only: saves a hash of the PIN, returns a device token
// POST /api/david {action:'login', pin}   -> right PIN: returns a new device token (too many wrong PINs = 1 h lockout)
// POST /api/david {action:'check'} + X-David-Token -> { ok, david:true|false }
// Tests send X-Bothub-Test and use a separate test record, so they never touch David's real PIN.
import { pre, bad, body, getJSON, putJSON, hmac, davidPath, isDavid, newToken, limited } from './_lib.js';
export default async function handler(req, res) {
  if (pre(req, res)) return; res.setHeader('Cache-Control', 'no-store');
  const path = davidPath(req);
  if (req.method === 'GET') { const d = await getJSON(path, null, 0); return res.status(200).json({ ok: true, claimed: !!(d && d.pin) }); }
  if (req.method !== 'POST') return bad(res, 405, 'use GET or POST');
  const b = await body(req); const act = String(b.action || '');
  if (act === 'check') return res.status(200).json({ ok: true, david: await isDavid(req) });
  const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0];
  if (limited('pin' + ip, 6, 60000)) return bad(res, 429, 'too many tries, wait a minute');
  const pin = String(b.pin || ''); if (!/^\d{4,8}$/.test(pin)) return bad(res, 400, 'PIN must be 4 to 8 digits');
  const d = (await getJSON(path, null, 0)) || {};
  if (act === 'claim') {
    if (d.pin) return bad(res, 409, 'David already has a PIN. Use "I have a PIN" to log in on this device.');
    const tok = newToken(); const rec = { pin: hmac('pin:' + pin), tokens: [hmac('tok:' + tok)], claimedAt: Date.now(), fails: [] };
    await putJSON(path, rec); return res.status(200).json({ ok: true, token: tok, claimed: true });
  }
  if (act === 'login') {
    if (!d.pin) return bad(res, 404, 'No PIN yet. Set one first.');
    const now = Date.now(); d.fails = (d.fails || []).filter((t) => now - t < 3600e3);
    if (d.fails.length >= 8) return bad(res, 429, 'Too many wrong PINs. Try again in an hour.');
    if (hmac('pin:' + pin) !== d.pin) { d.fails.push(now); await putJSON(path, d); return bad(res, 401, 'Wrong PIN'); }
    const tok = newToken(); d.tokens = [...(d.tokens || []), hmac('tok:' + tok)].slice(-12); d.fails = []; await putJSON(path, d);
    return res.status(200).json({ ok: true, token: tok });
  }
  return bad(res, 400, 'action must be claim, login or check');
}
