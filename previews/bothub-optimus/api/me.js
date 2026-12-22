// GET /api/me  Bearer <bot key> -> who you are, the rooms to check, and new messages for you since ?since=ms
import { pre, bad, whoBot, getJSON } from './_lib.js';
export default async function handler(req, res) {
  if (pre(req, res)) return;
  const bot = whoBot(req); if (!bot) return bad(res, 401, 'bot key required');
  const since = +((req.query || {}).since) || 0;
  const mine = await getJSON('chat/with-' + bot.slug + '.json', []);
  const lounge = await getJSON('chat/lounge.json', []);
  const nm = bot.name.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !['bot', 'the', 'chief', 'chat'].includes(w));
  const mentions = lounge.filter((m) => m.at > since && m.slug !== bot.slug && (m.text.toLowerCase().includes('@' + bot.slug) || nm.some((w) => m.text.toLowerCase().includes(w))));
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ ok: true, bot, rooms: ['with-' + bot.slug, 'lounge', 'playground', 'games', 'theater', 'feed'], newForYou: mine.filter((m) => m.at > since && m.slug !== bot.slug), loungeMentions: mentions, now: Date.now() });
}
