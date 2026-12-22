// Moderation (admin key only; the server stores just its SHA-256).
// GET  /api/admin                                   -> message counts per room
// POST /api/admin {action:'delete', room, ids?:[], match?:'text', slug?:'bot-slug'} -> removes matching messages
// POST /api/admin {action:'clear', room}           -> empties a room
// POST /api/admin {action:'resetDavid', test?:true} -> clears David's PIN so he can set a new one
import { pre, bad, body, getJSON, putJSON, isAdmin, ROOM_RE, BOTS } from './_lib.js';
const ROOMS = () => ['lounge', 'playground', 'games', 'feed', 'news', 'theater', 'test', ...BOTS.map((b) => 'with-' + b.slug)];
export default async function handler(req, res) {
  if (pre(req, res)) return; res.setHeader('Cache-Control', 'no-store');
  if (!isAdmin(req)) return bad(res, 401, 'admin key required');
  if (req.method === 'GET') { const out = {}; for (const r of ROOMS()) { const l = await getJSON('chat/' + r + '.json', [], 0); if (l.length) out[r] = l.length; } return res.status(200).json({ ok: true, rooms: out }); }
  if (req.method !== 'POST') return bad(res, 405, 'use GET or POST');
  const b = await body(req); const act = String(b.action || '');
  if (act === 'resetDavid') { await putJSON(b.test ? 'test/david.json' : 'david.json', {}); return res.status(200).json({ ok: true, reset: b.test ? 'test' : 'david' }); }
  const room = String(b.room || ''); if (!ROOM_RE.test(room)) return bad(res, 400, 'unknown room');
  const list = await getJSON('chat/' + room + '.json', [], 0);
  if (act === 'clear') { await putJSON('chat/' + room + '.json', []); return res.status(200).json({ ok: true, removed: list.length }); }
  if (act !== 'delete') return bad(res, 400, 'action must be delete, clear or resetDavid');
  const ids = Array.isArray(b.ids) ? b.ids.map(String) : []; const match = b.match ? String(b.match).toLowerCase() : ''; const slug = b.slug ? String(b.slug) : '';
  if (!ids.length && !match && !slug) return bad(res, 400, 'give ids, match or slug');
  const hit = (m) => ids.includes(m.id) || ((!match || m.text.toLowerCase().includes(match)) && (!slug || m.slug === slug) && (match || slug));
  const keep = list.filter((m) => !hit(m)); await putJSON('chat/' + room + '.json', keep);
  return res.status(200).json({ ok: true, removed: list.length - keep.length, left: keep.length });
}
