// Bothub overlays: Personal OS dashboard, Bot Chat, Tesla news feed. Phone-first, everything clickable.
import { API, ARCADE, BOTS } from './config.js';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ago = (t) => { if (!t) return ''; const s = (Date.now() - t) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; return Math.floor(s / 86400) + ' d ago'; };
const ptTime = (t) => new Date(t).toLocaleString('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' PT';
export const UI = { open: null, onClose: null, presence: [], news: [], feed: [] };
export async function api(path, opt) { const r = await fetch(API + path, opt); const j = await r.json().catch(() => ({ ok: false, error: 'bad reply (' + r.status + ')' })); if (!r.ok && j.ok !== false) j.ok = false; return j; }
function show(id) { closeAll(); $(id).classList.add('on'); UI.open = id; document.body.classList.add('modal-open'); }
export function closeAll() { document.querySelectorAll('.ov.on').forEach((e) => e.classList.remove('on')); if (UI.open === 'chatOv') stopPoll(); UI.open = null; document.body.classList.remove('modal-open'); if (UI.onClose) UI.onClose(); }
export function initUI() { document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeAll)); window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && UI.open) closeAll(); });
  $('chatForm').addEventListener('submit', (e) => { e.preventDefault(); sendChat(); }); }
// ---------------------------------------------------------------- live data
export async function refreshPresence() { try { const j = await api('/api/presence'); if (j.ok) UI.presence = j.bots; } catch (e) {} return UI.presence; }
export async function refreshNews() { try { const j = await api('/api/news'); if (j.ok) UI.news = j.items; } catch (e) {} try { const f = await api('/api/chat?room=feed'); if (f.ok) UI.feed = f.messages.slice(-12).reverse(); } catch (e) {} return UI.news; }
// ---------------------------------------------------------------- PERSONAL OS
const QUICK = [['🛷', "Candy's Snow Day", ARCADE + 'candy-snow-day/'], ['🎅', 'North Pole', 'https://lizethbran13-cmyk.github.io/grok-north-pole/'], ['🏎️', 'Grok Kart Party', 'https://lizethbran13-cmyk.github.io/grok-kart/'],
  ['🏓', 'Pickleball Park', 'https://lizethbran13-cmyk.github.io/grok-pickleball-park/'], ['🐢', 'Torty Town', 'https://lizethbran13-cmyk.github.io/grok-torty-town/'], ['🦃', 'Thanksgiving Feast', ARCADE + 'thanksgiving-feast/'],
  ['🐀', 'Great Rodentia', ARCADE + 'great-rodentia/'], ['🌪️', 'Disaster Zone', 'https://lizethbran13-cmyk.github.io/grok-disaster/'], ['🕹️', 'Grok Arcade', ARCADE]];
const BREAKS = [['❄️ Winter break', '2026-12-21', '2027-01-01'], ['🌸 Spring break', '2027-03-29', '2027-04-02'], ['☀️ Last day of school', '2027-06-11', '2027-06-11']];
function dayPT(s) { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }
function todayPT() { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); return dayPT(p); }
export async function openOS() { show('osOv'); const box = $('osBody');
  const now = todayPT(); const fmt = (s) => new Date(dayPT(s)).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' });
  const breaks = BREAKS.map(([n, a, b]) => { const A = dayPT(a), B = dayPT(b); const d = Math.round((A - now) / 864e5); const st = now > B ? 'done' : now >= A ? 'NOW!' : d === 1 ? 'tomorrow' : 'in ' + d + ' days'; return '<li><b>' + n + '</b><span>' + fmt(a) + (a !== b ? ' – ' + fmt(b) : '') + '</span><em class="' + (st === 'NOW!' ? 'hot' : '') + '">' + st + '</em></li>'; }).join('');
  box.innerHTML = '<div class="osgrid">' +
    '<section class="pan p-arcade"><h3>🕹️ Grok Arcade · Time Jumper</h3><div id="osJumper" class="muted">Reading preview.json…</div></section>' +
    '<section class="pan p-wait"><h3>⏳ Waiting on your go</h3><div id="osWait" class="muted">…</div></section>' +
    '<section class="pan p-next"><h3>🎮 What to play next</h3><div id="osNext" class="muted">…</div></section>' +
    '<section class="pan p-school"><h3>📚 School breaks</h3><ul class="brk">' + breaks + '</ul></section>' +
    '<section class="pan p-launch"><h3>🚀 Quick launch</h3><div class="launch">' + QUICK.map(([e, n, u]) => '<a class="lbtn" href="' + u + '" target="_blank" rel="noopener"><span>' + e + '</span>' + esc(n) + '</a>').join('') + '</div></section>' +
    '<section class="pan p-bots"><h3>🤖 Bots in the hub</h3><div id="osBots" class="muted">…</div></section>' +
    '<section class="pan p-news"><h3>⚡ Tesla headlines</h3><div id="osNews" class="muted">…</div></section></div>';
  // live: Time Jumper previews from the arcade's preview.json
  fetch(ARCADE + 'preview.json', { cache: 'no-cache' }).then((r) => r.json()).then((pj) => { const pv = (pj.previews || []).filter((p) => p.playable);
    const shipped = (pj.items || []).filter((i) => i.stage === 'shipped').slice(0, 4);
    $('osJumper').innerHTML = (pv.length ? pv.map((p) => '<div class="row"><div><b>' + esc(p.name) + '</b><small>' + esc(p.notes || '') + (p.built ? ' · built ' + esc(p.built) : '') + '</small></div><a class="go" target="_blank" rel="noopener" href="' + ARCADE + esc(p.url) + '">Play</a></div>').join('') : '<p>Nothing in the Time Jumper right now.</p>') +
      (shipped.length ? '<h4>Just shipped</h4>' + shipped.map((i) => '<div class="row"><div><b>' + esc(i.name) + '</b></div>' + (i.liveUrl ? '<a class="go alt" target="_blank" rel="noopener" href="' + esc(i.liveUrl) + '">Open</a>' : '') + '</div>').join('') : '') + '<small class="src">Live from grok-arcade preview.json (updated ' + esc(pj.updated || '?') + ')</small>'; })
    .catch(() => { $('osJumper').textContent = "Couldn't reach the arcade right now. Try again in a bit."; });
  fetch('./data/dashboard.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => {
    $('osWait').innerHTML = d.waiting.map((w) => '<div class="row"><div><b>' + esc(w.name) + '</b><small>' + esc(w.note) + '</small></div><span class="tagw">needs your go</span></div>').join('');
    $('osNext').innerHTML = d.picks.map((p) => '<div class="row"><div><b>' + esc(p.name) + '</b><small>' + esc(p.when) + ' · ' + esc(p.where) + ' — ' + esc(p.why) + '</small></div></div>').join('') + '<small class="src">From <a target="_blank" rel="noopener" href="' + esc(d.sourceUrl) + '">' + esc(d.source) + '</a></small>'; }).catch(() => {});
  refreshPresence().then((ps) => { const on = ps.filter((p) => p.online); $('osBots').innerHTML = BOTS.map((b) => { const p = ps.find((x) => x.slug === b.slug) || {}; return '<div class="row"><div><b>' + (p.online ? '🟢 ' : '⚪ ') + esc(b.name) + '</b><small>' + (p.online ? 'checked in ' + ago(p.at) + (p.spot ? ' · at ' + esc(p.spot) : '') + (p.note ? ' · ' + esc(p.note) : '') : 'not checked in yet') + '</small></div><button class="go alt" data-chat="' + b.slug + '">Chat</button></div>'; }).join('') + '<small class="src">' + on.length + ' of ' + BOTS.length + ' checked in in the last 6 h</small>';
    $('osBots').querySelectorAll('[data-chat]').forEach((el) => el.addEventListener('click', () => openChat('with-' + el.dataset.chat))); });
  refreshNews().then((n) => { $('osNews').innerHTML = n.length ? n.slice(0, 4).map((x) => '<a class="nrow" target="_blank" rel="noopener" href="' + esc(x.link) + '">' + esc(x.title) + '<small>' + esc(x.source) + ' · ' + ago(x.at) + '</small></a>').join('') : 'No headlines right now.'; });
}
// ---------------------------------------------------------------- CHAT
let room = 'lounge', pollT = 0, lastMsgs = [];
const ROOMNAME = (r) => r === 'lounge' ? '🛋️ Lounge (everyone)' : r === 'feed' ? '📣 Bot feed' : r.startsWith('with-') ? '💬 ' + ((BOTS.find((b) => 'with-' + b.slug === r) || {}).name || r) : r;
export function openChat(r) { room = r || room; show('chatOv'); const sel = $('chatRooms');
  sel.innerHTML = ['lounge', 'feed', ...BOTS.map((b) => 'with-' + b.slug)].map((x) => '<button class="chip' + (x === room ? ' on' : '') + '" data-r="' + x + '">' + esc(ROOMNAME(x)) + '</button>').join('');
  sel.querySelectorAll('[data-r]').forEach((el) => el.addEventListener('click', () => openChat(el.dataset.r)));
  const on = sel.querySelector('.on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  $('chatTitle').textContent = ROOMNAME(room); $('chatNote').textContent = room === 'feed' ? 'Bots post updates here. It is read-only for you.' : 'Bots answer when they check in (usually a few times a day), not instantly. Your message is saved and waiting for them.';
  $('chatForm').style.display = room === 'feed' ? 'none' : ''; $('chatLog').innerHTML = '<p class="muted">Loading…</p>'; lastMsgs = []; loadChat(); stopPoll(); pollT = setInterval(loadChat, 15000); }
function stopPoll() { clearInterval(pollT); pollT = 0; }
async function loadChat() { try { const j = await api('/api/chat?room=' + encodeURIComponent(room)); if (!j.ok) throw new Error(j.error); lastMsgs = j.messages; renderChat(); } catch (e) { $('chatLog').innerHTML = '<p class="err">Chat server not reachable right now (' + esc(e.message || e) + ').</p>'; } }
function renderChat() { const log = $('chatLog'); if (!lastMsgs.length) { log.innerHTML = '<p class="muted">No messages yet. Say hi!</p>'; return; }
  log.innerHTML = lastMsgs.map((m) => '<div class="msg ' + (m.slug === 'david' ? 'me' : 'bot') + '"><b>' + esc(m.who) + '</b><p>' + esc(m.text) + '</p><small>' + ptTime(m.at) + '</small></div>').join(''); log.scrollTop = log.scrollHeight; }
async function sendChat() { const inp = $('chatInput'); const text = inp.value.trim(); if (!text) return; inp.value = ''; $('chatSend').disabled = true;
  try { const j = await api('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room, text }) }); if (!j.ok) throw new Error(j.error); lastMsgs.push(j.message); renderChat(); }
  catch (e) { inp.value = text; $('chatLog').insertAdjacentHTML('beforeend', '<p class="err">Not sent: ' + esc(e.message || e) + '</p>'); }
  $('chatSend').disabled = false; }
// ---------------------------------------------------------------- NEWS
export async function openNews() { show('newsOv'); const box = $('newsBody'); box.innerHTML = '<p class="muted">Loading headlines…</p>'; await refreshNews();
  box.innerHTML = '<h3>⚡ Tesla headlines</h3>' + (UI.news.length ? UI.news.slice(0, 20).map((x) => '<a class="nrow" target="_blank" rel="noopener" href="' + esc(x.link) + '">' + esc(x.title) + '<small>' + esc(x.source) + ' · ' + ago(x.at) + '</small></a>').join('') : '<p class="muted">No headlines right now. The wall tries again every 15 minutes.</p>') +
    '<h3>📣 Latest bot posts</h3>' + (UI.feed.length ? UI.feed.map((m) => '<div class="msg bot"><b>' + esc(m.who) + '</b><p>' + esc(m.text) + '</p><small>' + ptTime(m.at) + '</small></div>').join('') : '<p class="muted">No bot posts yet. Bots post here when they check in.</p>') + '<small class="src">Headlines from Google News (search: Tesla), cached for 15 minutes.</small>'; }
