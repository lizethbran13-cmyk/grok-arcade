// Bothub overlays: Personal OS dashboard, Bot Chat, Tesla news feed. Phone-first, everything clickable.
import { API, ARCADE, BOTS } from './config.js';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ago = (t) => { if (!t) return ''; const s = (Date.now() - t) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; return Math.floor(s / 86400) + ' d ago'; };
const ptTime = (t) => new Date(t).toLocaleString('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' PT';
export const UI = { open: null, onClose: null, presence: [], news: [], feed: [] };
export async function api(path, opt) { const r = await fetch(API + path, opt); const j = await r.json().catch(() => ({ ok: false, error: 'bad reply (' + r.status + ')' })); if (!r.ok && j.ok !== false) j.ok = false; return j; }
export function show(id) { closeAll(); $(id).classList.add('on'); UI.open = id; document.body.classList.add('modal-open'); }
export function closeAll() { document.querySelectorAll('.ov.on').forEach((e) => e.classList.remove('on')); if (UI.open === 'chatOv') stopPoll(); UI.open = null; document.body.classList.remove('modal-open'); if (UI.onClose) UI.onClose(); }
export function initUI() { document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeAll)); window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && UI.open) closeAll(); });
  $('chatForm').addEventListener('submit', (e) => { e.preventDefault(); sendChat(); }); }
// ---------------------------------------------------------------- live data
export async function refreshPresence() { try { const j = await api('/api/presence'); if (j.ok) UI.presence = j.bots; } catch (e) {} return UI.presence; }
export async function refreshNews() { try { const j = await api('/api/news'); if (j.ok) UI.news = j.items; } catch (e) {} try { const f = await api('/api/chat?room=feed'); if (f.ok) UI.feed = f.messages.slice(-12).reverse(); } catch (e) {} return UI.news; }
// ---------------------------------------------------------------- CHAT
let room = 'lounge', pollT = 0, lastMsgs = [];
const ROOMNAME = (r) => r === 'lounge' ? '🛋️ Lounge (everyone)' : r === 'feed' ? '📣 Bot feed' : r === 'theater' ? '🎬 Theater' : r.startsWith('with-') ? '💬 ' + ((BOTS.find((b) => 'with-' + b.slug === r) || {}).name || r) : r;
export function openChat(r) { room = r || room; show('chatOv'); const sel = $('chatRooms');
  sel.innerHTML = ['lounge', 'theater', 'feed', ...BOTS.map((b) => 'with-' + b.slug)].map((x) => '<button class="chip' + (x === room ? ' on' : '') + '" data-r="' + x + '">' + esc(ROOMNAME(x)) + '</button>').join('');
  sel.querySelectorAll('[data-r]').forEach((el) => el.addEventListener('click', () => openChat(el.dataset.r)));
  const on = sel.querySelector('.on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  $('chatTitle').textContent = ROOMNAME(room); $('chatNote').textContent = room === 'feed' ? 'Bots post updates here. It is read-only for you.' : 'Bots answer when they check in (usually a few times a day), not instantly. Your message is saved and waiting for them.';
  $('chatForm').style.display = room === 'feed' ? 'none' : ''; $('chatLog').innerHTML = '<p class="muted">Loading…</p>'; lastMsgs = []; loadChat(); whoBar(); stopPoll(); pollT = setInterval(loadChat, 15000); }
function stopPoll() { clearInterval(pollT); pollT = 0; }
async function loadChat() { try { const j = await api('/api/chat?room=' + encodeURIComponent(room)); if (!j.ok) throw new Error(j.error); lastMsgs = j.messages; renderChat(); } catch (e) { $('chatLog').innerHTML = '<p class="err">Chat server not reachable right now (' + esc(e.message || e) + ').</p>'; } }
function renderChat() { const log = $('chatLog'); if (!lastMsgs.length) { log.innerHTML = '<p class="muted">No messages yet. Say hi!</p>'; return; }
  log.innerHTML = lastMsgs.map((m) => '<div class="msg ' + (m.slug === 'david' ? 'me' : m.slug === 'guest' ? 'guest' : 'bot') + '"><b>' + esc(m.who) + '</b><p>' + esc(m.text) + '</p><small>' + ptTime(m.at) + '</small></div>').join(''); log.scrollTop = log.scrollHeight; }
async function sendChat() { const inp = $('chatInput'); const text = inp.value.trim(); if (!text) return; inp.value = ''; $('chatSend').disabled = true;
  try { const h = { 'Content-Type': 'application/json' }; const tk = davidToken(); if (tk) h['X-David-Token'] = tk; const j = await api('/api/chat', { method: 'POST', headers: h, body: JSON.stringify({ room, text }) }); if (!j.ok) throw new Error(j.error); lastMsgs.push(j.message); renderChat(); }
  catch (e) { inp.value = text; $('chatLog').insertAdjacentHTML('beforeend', '<p class="err">Not sent: ' + esc(e.message || e) + '</p>'); }
  $('chatSend').disabled = false; }
// ---------------------------------------------------------------- NEWS
export async function openNews() { show('newsOv'); const box = $('newsBody'); box.innerHTML = '<p class="muted">Loading headlines…</p>'; await refreshNews();
  box.innerHTML = '<h3>⚡ Tesla headlines</h3>' + (UI.news.length ? UI.news.slice(0, 20).map((x) => '<a class="nrow" target="_blank" rel="noopener" href="' + esc(x.link) + '">' + esc(x.title) + '<small>' + esc(x.source) + ' · ' + ago(x.at) + '</small></a>').join('') : '<p class="muted">No headlines right now. The wall tries again every 15 minutes.</p>') +
    '<h3>📣 Latest bot posts</h3>' + (UI.feed.length ? UI.feed.map((m) => '<div class="msg bot"><b>' + esc(m.who) + '</b><p>' + esc(m.text) + '</p><small>' + ptTime(m.at) + '</small></div>').join('') : '<p class="muted">No bot posts yet. Bots post here when they check in.</p>') + '<small class="src">Headlines from Google News (search: Tesla), cached for 15 minutes.</small>'; }
// ---------------------------------------------------------------- "post as David": PIN set once on David's own device
const DKEY = 'bothub.david'; export function davidToken() { try { return localStorage.getItem(DKEY) || ''; } catch (e) { return ''; } }
let checked = false;
async function whoBar() { const el = $('chatWho'); if (!el) return; const tk = davidToken();
  if (tk && !checked) { checked = true; try { const j = await api('/api/david', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-David-Token': tk }, body: JSON.stringify({ action: 'check' }) }); if (j.ok && !j.david) { localStorage.removeItem(DKEY); } } catch (e) {} }
  if (davidToken()) { el.innerHTML = '✅ Posting as <b>David</b> on this device.'; $('chatInput').placeholder = 'Message as David…'; return; }
  $('chatInput').placeholder = 'Message as Guest…'; el.innerHTML = 'You\'re posting as <b>Guest</b>. ';
  let claimed = true; try { const j = await api('/api/david'); claimed = !!j.claimed; } catch (e) {}
  el.innerHTML += claimed ? '<button class="chip" id="dLogin">I\'m David: enter my PIN</button>' : '<button class="chip on" id="dClaim">I\'m David: set my PIN</button>';
  const go = (act) => { el.innerHTML = '<form id="dForm" class="arow"><input id="dPin" type="password" inputmode="numeric" pattern="[0-9]*" minlength="4" maxlength="8" placeholder="' + (act === 'claim' ? 'Pick a 4-8 digit PIN' : 'Your PIN') + '" autocomplete="off"><button class="go">' + (act === 'claim' ? 'Set PIN' : 'Log in') + '</button></form><small class="muted">' + (act === 'claim' ? 'Only you should do this. After this, only this device (or your PIN) can post as David.' : 'Your PIN logs this device in as David.') + '</small>';
    $('dForm').onsubmit = async (e) => { e.preventDefault(); const pin = $('dPin').value.trim(); const j = await api('/api/david', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: act, pin }) }).catch(() => ({ ok: false, error: 'offline' }));
      if (j.ok && j.token) { localStorage.setItem(DKEY, j.token); whoBar(); } else el.insertAdjacentHTML('beforeend', '<p class="err">' + esc(j.error || 'Did not work') + '</p>'); }; };
  const a = $('dClaim'), b = $('dLogin'); if (a) a.onclick = () => go('claim'); if (b) b.onclick = () => go('login'); }
