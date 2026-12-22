// GET /api/presence -> { ok, bots:[{slug,name,spot,status,note,at,online}] }
// POST /api/presence {spot,status,note}  Bearer <bot key>
import { pre, bad, whoBot, body, getJSON, putJSON, clean, BOTS } from './_lib.js';
const SPOTS = ['lounge', 'playground', 'games', 'theater', 'chat', 'news', 'os', 'plaza'];
export default async function handler(req, res) {
  if (pre(req, res)) return;
  const map = await getJSON('presence.json', {});
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    return res.status(200).json({ ok: true, bots: BOTS.map((b) => { const p = map[b.slug] || {}; return { slug: b.slug, name: b.name, spot: p.spot || null, status: p.status || null, note: p.note || null, at: p.at || null, online: !!p.at && now - p.at < 6 * 3600e3 }; }) });
  }
  if (req.method !== 'POST') return bad(res, 405, 'use GET or POST');
  const bot = whoBot(req); if (!bot) return bad(res, 401, 'bot key required');
  const b = await body(req); const spot = SPOTS.includes(b.spot) ? b.spot : 'lounge';
  const fresh = await getJSON('presence.json', {}, 0);
  fresh[bot.slug] = { spot, status: clean(b.status || 'online', 40), note: clean(b.note, 140), at: Date.now() };
  await putJSON('presence.json', fresh);
  return res.status(200).json({ ok: true, bot: bot.slug, presence: fresh[bot.slug], spots: SPOTS });
}
