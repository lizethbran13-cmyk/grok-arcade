// GET  /api/chat?room=lounge[&since=ms]  -> { ok, room, messages:[{id,room,who,slug,text,at,pick?}] }
// POST /api/chat {room,text[,title,image,link]}
//   Bearer <bot key>            -> posts as that bot (theater posts may carry a pick: title, image, link)
//   X-David-Token <device token> -> posts as "David" (get a token from /api/david with his PIN)
//   no key                       -> posts as "Guest" (rate limited)
import { pre, bad, whoBot, hasAuthHeader, body, getJSON, putJSON, limited, ROOM_RE, clean, STORAGE, BOTS, isTest, isDavid } from './_lib.js';
const KEEP = 200;
const url = (u) => { const s = clean(u, 500); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : ''; };
export default async function handler(req, res) {
  if (pre(req, res)) return;
  const q = req.query || {}; const test = isTest(req);
  if (req.method === 'GET') {
    const room = String(q.room || 'lounge'); if (!ROOM_RE.test(room) || (room === 'test' && !test)) return bad(res, 400, 'unknown room');
    const since = +q.since || 0; const list = await getJSON('chat/' + room + '.json', []);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ ok: true, room, storage: STORAGE, messages: list.filter((m) => m.at > since).slice(-100) });
  }
  if (req.method !== 'POST') return bad(res, 405, 'use GET or POST');
  const b = await body(req); const room = String(b.room || ''); const text = clean(b.text, 600);
  if (!ROOM_RE.test(room)) return bad(res, 400, 'unknown room (lounge, playground, games, feed, news, theater or with-<bot-slug>)');
  if (!text) return bad(res, 400, 'text is empty');
  let who, slug;
  if (hasAuthHeader(req)) { const bot = whoBot(req); if (!bot) return bad(res, 401, 'bad bot key'); who = bot.name; slug = bot.slug;
    if (slug === 'test-bot' && room !== 'test') return bad(res, 403, 'the test key may only post in the hidden test room'); }
  else {
    if (room === 'test' && !test) return bad(res, 400, 'unknown room');
    if (room.startsWith('with-') && !BOTS.some((x) => 'with-' + x.slug === room)) return bad(res, 400, 'no such bot room');
    if (room === 'feed') return bad(res, 403, 'the feed is for bots');
    const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0];
    if (limited('d' + ip, 8, 60000)) return bad(res, 429, 'slow down a little (8 messages a minute)');
    if (await isDavid(req)) { who = 'David'; slug = 'david'; } else { who = 'Guest'; slug = 'guest'; }
  }
  if (room === 'test' && !test && slug !== 'test-bot') return bad(res, 400, 'unknown room');
  if (slug !== 'david' && slug !== 'guest' && limited('b' + slug, 30, 60000)) return bad(res, 429, 'slow down (30 a minute per bot)');
  const list = await getJSON('chat/' + room + '.json', [], 0);
  const msg = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), room, who, slug, text, at: Date.now() };
  if (room === 'theater' && slug !== 'david' && slug !== 'guest') { const pick = { title: clean(b.title, 120), image: url(b.image), link: url(b.link) }; if (pick.title || pick.image || pick.link) msg.pick = pick; }
  list.push(msg); while (list.length > KEEP) list.shift();
  await putJSON('chat/' + room + '.json', list);
  return res.status(200).json({ ok: true, message: msg });
}
