// GET /api/theater -> { ok, items:[{id,kind,title,by,genre,release,released,rating,link,img,summary,source}], picks:[...], fetchedAt }
// Posters: Apple iTunes top movies + top TV seasons RSS (no key), kid-friendly ratings only (G/PG/PG-13, TV-Y..TV-PG),
// plus Interest Bot's picks from the "theater" chat room. Cached ~2 h on the server.
import { pre, getJSON } from './_lib.js';
const C = globalThis.__bothubTheater || (globalThis.__bothubTheater = { at: 0, items: [] });
const OKR = new Set(['G', 'PG', 'PG-13', 'TV-Y', 'TV-Y7', 'TV-Y7-FV', 'TV-G', 'TV-PG']);
const big = (u) => String(u || '').replace(/\/\d+x\d+bb\.(png|jpg)$/, '/600x600bb.jpg');
async function itunes() {
  const get = (u) => fetch(u, { headers: { 'User-Agent': 'Bothub theater' } }).then((r) => r.json()).catch(() => null);
  const [mv, tv] = await Promise.all([get('https://itunes.apple.com/us/rss/topmovies/limit=60/json'), get('https://itunes.apple.com/us/rss/toptvseasons/limit=80/json')]);
  const ent = (f, kind) => ((f && f.feed && f.feed.entry) || []).map((e) => ({ id: e.id && e.id.attributes && e.id.attributes['im:id'], kind, title: e['im:name'] && e['im:name'].label, by: e['im:artist'] && e['im:artist'].label,
    genre: e.category && e.category.attributes && e.category.attributes.label, release: e['im:releaseDate'] && e['im:releaseDate'].attributes && e['im:releaseDate'].attributes.label, released: e['im:releaseDate'] && e['im:releaseDate'].label,
    link: Array.isArray(e.link) ? (e.link.find((l) => l.attributes && l.attributes.rel === 'alternate') || {}).attributes?.href : e.link && e.link.attributes && e.link.attributes.href,
    img: big(e['im:image'] && e['im:image'][e['im:image'].length - 1].label), summary: e.summary ? String(e.summary.label).slice(0, 260) : '', source: 'Apple TV top charts' })).filter((x) => x.id && x.title && x.img);
  const all = [...ent(mv, 'Movie'), ...ent(tv, 'TV show')]; if (!all.length) return [];
  const rate = {}; for (let i = 0; i < all.length; i += 100) { const j = await get('https://itunes.apple.com/lookup?id=' + all.slice(i, i + 100).map((x) => x.id).join(',')); for (const r of (j && j.results) || []) rate[r.trackId || r.collectionId] = r.contentAdvisoryRating; }
  const ok = all.filter((x) => OKR.has(rate[x.id])).map((x) => ({ ...x, rating: rate[x.id] }));
  const m = ok.filter((x) => x.kind === 'Movie').slice(0, 16), t = ok.filter((x) => x.kind !== 'Movie').slice(0, 10); const out = []; for (let i = 0; i < Math.max(m.length, t.length); i++) { if (m[i]) out.push(m[i]); if (i % 2 === 0 && t[i / 2 | 0] && !out.includes(t[i / 2 | 0])) out.push(t[i / 2 | 0]); }
  for (const x of t) if (!out.includes(x)) out.push(x); return out;
}
export default async function handler(req, res) {
  if (pre(req, res)) return;
  if (Date.now() - C.at > 2 * 3600e3 || !C.items.length) { try { const it = await itunes(); if (it.length) { C.items = it; C.at = Date.now(); } } catch (e) { /* keep last good copy */ } }
  const room = await getJSON('chat/theater.json', []);
  const picks = room.filter((m) => m.slug === 'interest-bot').slice(-12).reverse().map((m) => ({ id: m.id, text: m.text, at: m.at, title: (m.pick && m.pick.title) || '', link: (m.pick && m.pick.link) || '', img: m.pick && m.pick.image ? '/api/img?u=' + encodeURIComponent(m.pick.image) : '' }));
  const pickItems = picks.filter((p) => p.img).map((p) => ({ id: 'pick-' + p.id, kind: 'Interest Bot pick', title: p.title || p.text.slice(0, 60), genre: '', release: new Date(p.at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles' }), link: p.link, img: p.img, summary: p.text, source: 'Interest Bot', proxied: true }));
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600');
  res.status(200).json({ ok: true, items: [...pickItems, ...C.items], picks, fetchedAt: C.at || null });
}
