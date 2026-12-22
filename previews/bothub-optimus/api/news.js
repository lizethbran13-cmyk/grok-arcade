// GET /api/news -> { ok, items:[{title,link,source,at}], fetchedAt }  Tesla headlines from Google News RSS, cached ~15 min.
import { pre } from './_lib.js';
const FEED = 'https://news.google.com/rss/search?q=Tesla&hl=en-US&gl=US&ceid=US:en';
const C = globalThis.__bothubNews || (globalThis.__bothubNews = { at: 0, items: [] });
const ent = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).trim();
const tag = (x, t) => { const m = new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>').exec(x); return m ? ent(m[1]) : ''; };
export default async function handler(req, res) {
  if (pre(req, res)) return;
  if (Date.now() - C.at > 15 * 60e3 || !C.items.length) {
    try {
      const r = await fetch(FEED, { headers: { 'User-Agent': 'Mozilla/5.0 (Bothub news wall)' } });
      const xml = await r.text(); const items = [];
      for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) { const it = m[1]; let title = tag(it, 'title'); const source = tag(it, 'source'); if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3));
        const link = tag(it, 'link'); const at = Date.parse(tag(it, 'pubDate')) || 0; if (title && /^https?:\/\//.test(link)) items.push({ title, link, source, at }); }
      items.sort((a, b) => b.at - a.at); if (items.length) { C.items = items.slice(0, 30); C.at = Date.now(); }
    } catch (e) { /* keep last good copy */ }
  }
  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=3600');
  res.status(200).json({ ok: true, items: C.items, fetchedAt: C.at || null });
}
