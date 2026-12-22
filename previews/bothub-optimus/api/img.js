// GET /api/img?u=<https image url> -> the image, but ONLY for images Interest Bot posted as theater picks
// (so the 3D poster frames can load them with CORS). Not an open proxy.
import { pre, bad, getJSON } from './_lib.js';
export default async function handler(req, res) {
  if (pre(req, res)) return;
  const u = String((req.query || {}).u || ''); const room = await getJSON('chat/theater.json', []);
  if (!/^https:\/\//.test(u) || !room.some((m) => m.slug === 'interest-bot' && m.pick && m.pick.image === u)) return bad(res, 404, 'not a theater pick image');
  try { const r = await fetch(u, { headers: { 'User-Agent': 'Bothub theater' } }); const ct = r.headers.get('content-type') || '';
    if (!r.ok || !/^image\/(jpeg|png|webp|gif)/.test(ct)) return bad(res, 415, 'not an image');
    const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > 4e6) return bad(res, 413, 'image too big');
    res.setHeader('Content-Type', ct); res.setHeader('Cache-Control', 'public, s-maxage=86400, max-age=86400'); return res.status(200).send(buf);
  } catch (e) { return bad(res, 502, 'could not fetch image'); }
}
