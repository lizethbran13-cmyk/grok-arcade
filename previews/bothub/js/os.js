// David's Personal OS: a phone-friendly grid of live cards. Cards can be reordered or hidden; layout and all lists save locally.
import { ARCADE, BOTS, API } from './config.js';
import { UI, closeAll, refreshPresence, refreshNews, api, openChat } from './ui.js';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'bothub.os.v1';
const CARDS = [['clock', '🕒 Clock'], ['weather', '🌤️ Henderson weather'], ['countdown', '⏳ Countdowns'], ['school', '📚 School today'], ['pets', '🐾 Pet care'], ['activity', '🏓 Activity log'], ['todo', '✅ To-do'], ['notes', '📝 Notes'],
  ['bots', '🤖 Latest from your bots'], ['showing', '🎬 Now Showing'], ['news', '⚡ Tesla headlines'], ['arcade', '🕹️ Grok Arcade · Time Jumper'], ['waiting', '⏳ Waiting on your go'], ['next', '🎮 What to play next'], ['launch', '🚀 Quick links']];
let st = load(); let editing = false, tick = 0;
function load() { let s = {}; try { s = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {} s.order = (s.order || []).filter((id) => CARDS.some((c) => c[0] === id)); for (const [id] of CARDS) if (!s.order.includes(id)) s.order.push(id);
  s.hidden = s.hidden || []; s.daily = s.daily || {}; s.log = s.log || []; s.todos = s.todos || []; s.notes = s.notes || ''; return s; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
// ---------- Pacific-time date helpers
const PT = 'America/Los_Angeles';
const ymd = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: PT, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const dayNum = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const today = () => ymd(); const dow = () => new Date(dayNum(today()) * 864e5).getUTCDay(); // 0 Sun .. 6 Sat
const BREAKS = [['2026-11-26', '2026-11-27'], ['2026-12-21', '2027-01-01'], ['2027-03-29', '2027-04-02']]; const LAST_DAY = '2027-06-11', FIRST_DAY = '2026-11-24';
function onBreak(t) { return BREAKS.some(([a, b]) => t >= a && t <= b); }
function daily(id) { const t = today(); if (!st.daily[id] || st.daily[id].date !== t) st.daily[id] = { date: t, done: {} }; return st.daily[id].done; }
function checklist(id, items) { const done = daily(id); return '<div class="ck">' + items.map(([k, label, note]) => '<label class="cki' + (done[k] ? ' on' : '') + '"><input type="checkbox" data-ck="' + id + '" data-k="' + k + '"' + (done[k] ? ' checked' : '') + '><span>' + label + (note ? '<small>' + note + '</small>' : '') + '</span></label>').join('') + '</div>'; }
// ---------- card bodies
const B = {
  clock: () => '<div class="clk" id="osClock"></div><div class="muted" id="osDate"></div>',
  weather: () => '<div id="osWx" class="muted">Getting the weather…</div>',
  countdown: () => { const t = dayNum(today()); const y = +today().slice(0, 4); const xmas = today() > y + '-12-25' ? (y + 1) + '-12-25' : y + '-12-25';
    return '<ul class="brk">' + [['❄️ Winter break', '2026-12-21'], ['🎄 Christmas', xmas], ['🌸 Spring break', '2027-03-29'], ['☀️ Last day of school', LAST_DAY]].map(([n, d]) => { const k = dayNum(d) - t; return '<li><b>' + n + '</b><span>' + new Date(dayNum(d) * 864e5).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }) + '</span><em class="' + (k <= 0 ? 'hot' : '') + '">' + (k < 0 ? 'done' : k === 0 ? 'TODAY!' : k === 1 ? 'tomorrow' : k + ' days') + '</em></li>'; }).join('') + '</ul>'; },
  school: () => { const t = today(), d = dow(); let head;
    if (t > LAST_DAY) head = '☀️ Summer break! School is done for the year.'; else if (t < FIRST_DAY) head = 'School year hasn\'t started yet.'; else if (onBreak(t)) head = '🎉 No school today: you\'re on break!'; else if (d < 2 || d > 5) head = 'No school today. Your school week runs Tuesday to Friday.'; else head = '📖 School day! Miacademy time.';
    const school = !(t > LAST_DAY || t < FIRST_DAY || onBreak(t) || d < 2 || d > 5);
    return '<p class="sch">' + head + '</p><a class="go" href="https://miacademy.co" target="_blank" rel="noopener">Open Miacademy</a>' + (school ? checklist('school', [['login', 'Log in to Miacademy'], ['math', 'Math lesson'], ['ela', 'Reading / language arts'], ['sci', 'Science or social studies'], ['move', 'Move for 30+ min', 'log it in the Activity card']]) : ''); },
  pets: () => checklist('pets', [['tg', '🐢 Torty (Martina): fresh grass', 'grass is her staple'], ['tl', '🐢 Torty: a little lettuce / greens on the side'], ['tw', '🐢 Torty: check water, warmth and her burrow'], ['ta', '🍎 Torty: apple?', 'only on special days!'],
    ['cb', '🐶 Candy: breakfast'], ['cd', '🐶 Candy: dinner'], ['cw', '🐶 Candy: walk + fresh water'], ['rf', '🐀 Luna, Pi-rat & Snowie: food + fresh water'], ['rp', '🐀 Rats: playtime and a health check']]),
  activity: () => { const wk = dayNum(today()) - 6; const mins = st.log.filter((e) => dayNum(e.date) >= wk).reduce((a, e) => a + (e.min || 0), 0);
    return '<div class="acts">' + [['pickleball', '🏓'], ['trampoline', '🤸'], ['walk', '🚶'], ['scooter', '🛴'], ['bike', '🚲']].map(([k, e]) => '<button class="abtn" data-act="' + k + '">' + e + '<span>' + k + '</span></button>').join('') + '</div>' +
      '<div class="arow"><input id="osMin" type="number" inputmode="numeric" min="1" max="600" value="30"><span class="muted">minutes · tap an activity to log it</span></div><p class="muted">Last 7 days: <b>' + mins + ' min</b></p>' +
      '<div class="lst">' + st.log.slice(-8).reverse().map((e) => '<div class="li"><span>' + esc(e.date) + ' · ' + esc(e.kind) + ' · ' + e.min + ' min</span><button class="del" data-dellog="' + e.id + '">✕</button></div>').join('') + '</div>'; },
  todo: () => '<form class="arow" id="osTodoF"><input id="osTodo" maxlength="120" placeholder="Add a to-do…"><button class="go">Add</button></form><div class="lst">' + (st.todos.length ? st.todos.map((t) => '<div class="li' + (t.done ? ' done' : '') + '"><label><input type="checkbox" data-todo="' + t.id + '"' + (t.done ? ' checked' : '') + '> ' + esc(t.text) + '</label><button class="del" data-deltodo="' + t.id + '">✕</button></div>').join('') : '<p class="muted">Nothing to do. Nice!</p>') + '</div>',
  notes: () => '<textarea id="osNotes" maxlength="4000" placeholder="Game ideas, reminders, anything…">' + esc(st.notes) + '</textarea><small class="src" id="osNoteSaved">Saved on this device</small>',
  bots: () => '<div id="osBots" class="muted">Loading…</div>',
  showing: () => '<div id="osShow" class="muted">Loading posters…</div>',
  news: () => '<div id="osNews" class="strip muted">Loading…</div>',
  arcade: () => '<div id="osJumper" class="muted">Reading preview.json…</div><a class="go alt" href="' + ARCADE + '" target="_blank" rel="noopener">Open the Grok Arcade</a>',
  waiting: () => '<div id="osWait" class="muted">…</div>',
  next: () => '<div id="osNext" class="muted">…</div>',
  launch: () => '<div class="launch">' + QUICK.map(([e, n, u]) => '<a class="lbtn" href="' + u + '" target="_blank" rel="noopener"><span>' + e + '</span>' + esc(n) + '</a>').join('') + '</div>',
};
const QUICK = [['🤖', 'Bothub (this place!)', 'https://bothub-three-gamma.vercel.app/'], ['🕹️', 'Grok Arcade', ARCADE], ['🛷', "Candy's Snow Day", ARCADE + 'candy-snow-day/'], ['🎅', 'North Pole', 'https://lizethbran13-cmyk.github.io/grok-north-pole/'], ['🏎️', 'Grok Kart Party', 'https://lizethbran13-cmyk.github.io/grok-kart/'],
  ['🏓', 'Pickleball Park', 'https://lizethbran13-cmyk.github.io/grok-pickleball-park/'], ['🐢', 'Torty Town', 'https://lizethbran13-cmyk.github.io/grok-torty-town/'], ['🦃', 'Thanksgiving Feast', ARCADE + 'thanksgiving-feast/'], ['🐀', 'Great Rodentia', ARCADE + 'great-rodentia/'], ['🌪️', 'Disaster Zone', 'https://lizethbran13-cmyk.github.io/grok-disaster/']];
// ---------- render
export function openOS() { closeAll(); $('osOv').classList.add('on'); UI.open = 'osOv'; document.body.classList.add('modal-open'); render(); live(); clearInterval(tick); tick = setInterval(() => { if (UI.open !== 'osOv') return clearInterval(tick); clock(); }, 1000); }
function render() { const box = $('osBody'); st = load();
  const hid = st.hidden.length ? '<div class="hidrow">Hidden: ' + st.hidden.map((id) => '<button class="chip" data-show="' + id + '">+ ' + esc((CARDS.find((c) => c[0] === id) || [])[1]) + '</button>').join('') + '</div>' : '';
  box.innerHTML = '<div class="osbar"><span class="muted">Your cards save on this device.</span><button class="chip' + (editing ? ' on' : '') + '" id="osEdit">' + (editing ? '✓ Done' : '✏️ Arrange cards') + '</button></div>' + (editing ? hid : '') +
    '<div class="osgrid' + (editing ? ' editing' : '') + '">' + st.order.filter((id) => !st.hidden.includes(id)).map((id, i, arr) => '<section class="pan p-' + id + '" data-card="' + id + '"><div class="ph"><h3>' + esc(CARDS.find((c) => c[0] === id)[1]) + '</h3>' +
      (editing ? '<span class="ed"><button data-up="' + id + '"' + (i ? '' : ' disabled') + '>↑</button><button data-dn="' + id + '"' + (i < arr.length - 1 ? '' : ' disabled') + '>↓</button><button data-hide="' + id + '">Hide</button></span>' : '') + '</div>' + B[id]() + '</section>').join('') + '</div>';
  wire(box); clock(); }
function move(id, d) { const o = st.order, i = o.indexOf(id); let j = i; const vis = (k) => !st.hidden.includes(o[k]); do { j += d; } while (j >= 0 && j < o.length && !vis(j)); if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; save(); render(); live(); }
function wire(box) {
  box.querySelector('#osEdit').onclick = () => { editing = !editing; render(); live(); };
  box.querySelectorAll('[data-up]').forEach((b) => b.onclick = () => move(b.dataset.up, -1)); box.querySelectorAll('[data-dn]').forEach((b) => b.onclick = () => move(b.dataset.dn, 1));
  box.querySelectorAll('[data-hide]').forEach((b) => b.onclick = () => { st.hidden.push(b.dataset.hide); save(); render(); live(); }); box.querySelectorAll('[data-show]').forEach((b) => b.onclick = () => { st.hidden = st.hidden.filter((x) => x !== b.dataset.show); save(); render(); live(); });
  box.querySelectorAll('[data-ck]').forEach((c) => c.onchange = () => { daily(c.dataset.ck)[c.dataset.k] = c.checked; c.closest('.cki').classList.toggle('on', c.checked); save(); });
  box.querySelectorAll('[data-act]').forEach((b) => b.onclick = () => { const min = Math.max(1, Math.min(600, parseInt($('osMin').value, 10) || 30)); st.log.push({ id: Date.now().toString(36), date: today(), kind: b.dataset.act, min }); if (st.log.length > 400) st.log.shift(); save(); rerender('activity'); });
  box.querySelectorAll('[data-dellog]').forEach((b) => b.onclick = () => { st.log = st.log.filter((e) => e.id !== b.dataset.dellog); save(); rerender('activity'); });
  const tf = box.querySelector('#osTodoF'); if (tf) tf.onsubmit = (e) => { e.preventDefault(); const v = $('osTodo').value.trim(); if (!v) return; st.todos.push({ id: Date.now().toString(36), text: v, done: false }); save(); rerender('todo'); };
  box.querySelectorAll('[data-todo]').forEach((c) => c.onchange = () => { const t = st.todos.find((x) => x.id === c.dataset.todo); if (t) t.done = c.checked; save(); rerender('todo'); });
  box.querySelectorAll('[data-deltodo]').forEach((b) => b.onclick = () => { st.todos = st.todos.filter((x) => x.id !== b.dataset.deltodo); save(); rerender('todo'); });
  const nt = box.querySelector('#osNotes'); if (nt) { let tm = 0; nt.oninput = () => { clearTimeout(tm); $('osNoteSaved').textContent = 'Saving…'; tm = setTimeout(() => { st.notes = nt.value; save(); $('osNoteSaved').textContent = 'Saved on this device'; }, 400); }; }
}
function rerender(id) { const sec = document.querySelector('[data-card="' + id + '"]'); if (!sec) return; const h = sec.querySelector('.ph').outerHTML; sec.innerHTML = h + B[id](); wire(sec.closest('#osBody')); }
function clock() { const c = $('osClock'); if (!c) return; const d = new Date(); c.textContent = d.toLocaleTimeString('en-US', { timeZone: PT, hour: 'numeric', minute: '2-digit', second: '2-digit' }) + ' PT'; $('osDate').textContent = d.toLocaleDateString('en-US', { timeZone: PT, weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }); }
// ---------- live data
const WX = { 0: ['☀️', 'Clear'], 1: ['🌤️', 'Mostly clear'], 2: ['⛅', 'Partly cloudy'], 3: ['☁️', 'Cloudy'], 45: ['🌫️', 'Fog'], 48: ['🌫️', 'Fog'], 51: ['🌦️', 'Drizzle'], 53: ['🌦️', 'Drizzle'], 55: ['🌦️', 'Drizzle'], 61: ['🌧️', 'Rain'], 63: ['🌧️', 'Rain'], 65: ['🌧️', 'Heavy rain'], 71: ['🌨️', 'Snow'], 73: ['🌨️', 'Snow'], 75: ['🌨️', 'Snow'], 80: ['🌦️', 'Showers'], 81: ['🌦️', 'Showers'], 82: ['⛈️', 'Big showers'], 95: ['⛈️', 'Thunderstorm'], 96: ['⛈️', 'Thunderstorm'], 99: ['⛈️', 'Thunderstorm'] };
const wx = (c) => WX[c] || ['🌡️', 'Weather'];
let wxCache = null;
function live() {
  if ($('osWx')) { const go = wxCache ? Promise.resolve(wxCache) : fetch('https://api.open-meteo.com/v1/forecast?latitude=36.03&longitude=-114.98&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FLos_Angeles&forecast_days=3').then((r) => r.json());
    go.then((j) => { wxCache = j; const c = j.current, d = j.daily; const el = $('osWx'); if (!el) return; el.classList.remove('muted');
      el.innerHTML = '<div class="wxnow"><span class="wxi">' + wx(c.weather_code)[0] + '</span><b>' + Math.round(c.temperature_2m) + '°F</b><span>' + wx(c.weather_code)[1] + '<small>feels ' + Math.round(c.apparent_temperature) + '° · wind ' + Math.round(c.wind_speed_10m) + ' mph</small></span></div><div class="wxd">' +
        d.time.map((t, i) => '<div><small>' + (i ? new Date(t + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' }) : 'Today') + '</small><span>' + wx(d.weather_code[i])[0] + '</span><b>' + Math.round(d.temperature_2m_max[i]) + '°</b><small>' + Math.round(d.temperature_2m_min[i]) + '°</small></div>').join('') + '</div><small class="src">Henderson, NV 89011 · Open-Meteo</small>'; })
      .catch(() => { const el = $('osWx'); if (el) el.textContent = "Couldn't get the weather right now."; }); }
  if ($('osBots')) Promise.all([refreshPresence(), api('/api/chat?room=lounge').catch(() => ({})), api('/api/chat?room=feed').catch(() => ({}))]).then(([ps, a, f]) => { const el = $('osBots'); if (!el) return;
    const msgs = [...(a.messages || []), ...(f.messages || [])].filter((m) => m.slug !== 'david').sort((x, y) => y.at - x.at).slice(0, 5); const on = (ps || []).filter((p) => p.online).length;
    el.classList.remove('muted'); el.innerHTML = '<p class="muted">' + on + ' of ' + BOTS.length + ' bots checked in in the last 6 h. Bots answer when they check in, not instantly.</p>' + (msgs.length ? msgs.map((m) => '<div class="msg bot"><b>' + esc(m.who) + '</b><p>' + esc(m.text) + '</p><small>' + new Date(m.at).toLocaleString('en-US', { timeZone: PT, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' PT</small></div>').join('') : '<p class="muted">No bot messages yet.</p>') + '<button class="go alt" id="osOpenChat">Open Bot Chat</button>';
    $('osOpenChat').onclick = () => openChat('lounge'); });
  if ($('osShow')) api('/api/theater').then((j) => { const el = $('osShow'); if (!el) return; el.classList.remove('muted'); const src = (it) => (it.proxied ? API + it.img : it.img);
    el.innerHTML = '<h4>⭐ Picked by Interest Bot</h4>' + ((j.picks || []).length ? j.picks.slice(0, 3).map((p) => '<div class="msg bot"><b>' + esc(p.title || 'Interest Bot') + '</b><p>' + esc(p.text) + '</p></div>').join('') : '<p class="muted">No picks yet. Interest Bot posts them in the Theater chat.</p>') +
      '<div class="pstrip">' + (j.items || []).slice(0, 8).map((it) => '<a target="_blank" rel="noopener" href="' + esc(it.link || '#') + '"><img loading="lazy" src="' + esc(src(it)) + '" alt=""><span>' + esc(it.title) + '</span></a>').join('') + '</div><small class="src">Apple TV top charts (kid-friendly ratings) · posters keep their real shape</small>'; }).catch(() => { const el = $('osShow'); if (el) el.textContent = "Couldn't load the cinema right now."; });
  if ($('osNews')) refreshNews().then((n) => { const el = $('osNews'); if (!el) return; el.classList.remove('muted'); el.innerHTML = n.length ? n.slice(0, 8).map((x) => '<a class="hl" target="_blank" rel="noopener" href="' + esc(x.link) + '">' + esc(x.title) + '<small>' + esc(x.source) + '</small></a>').join('') : 'No headlines right now.'; });
  if ($('osJumper') || $('osWait') || $('osNext')) {
    const pj = fetch(ARCADE + 'preview.json', { cache: 'no-cache' }).then((r) => r.json()).catch(() => null);
    const dash = fetch('./data/dashboard.json', { cache: 'no-cache' }).then((r) => r.json()).catch(() => null);
    Promise.all([pj, dash]).then(([p, d]) => {
      const shipped = p ? (p.items || []).filter((i) => i.stage === 'shipped') : []; const shippedNames = shipped.map((i) => String(i.name || '').toLowerCase());
      const fresh = (s) => s && Date.now() - Date.parse(s) < 14 * 864e5;
      if ($('osJumper')) { const el = $('osJumper'); el.classList.remove('muted'); if (!p) el.textContent = "Couldn't reach the arcade right now.";
        else { const pv = (p.previews || []).filter((x) => x.playable).sort((a, b) => String(b.built || '').localeCompare(String(a.built || ''))).slice(0, 4);
          el.innerHTML = '<h4>In the Time Jumper</h4>' + (pv.length ? pv.map((x) => '<div class="row"><div><b>' + esc(x.name) + '</b><small>' + (x.built ? 'built ' + esc(x.built) : '') + (fresh(x.built) && x.notes ? ' · ' + esc(String(x.notes).slice(0, 80)) : '') + '</small></div><a class="go" target="_blank" rel="noopener" href="' + ARCADE + esc(x.url) + '">Play</a></div>').join('') : '<p class="muted">Nothing in the Jumper right now.</p>') +
            (shipped.length ? '<h4>Newest releases</h4>' + shipped.slice(0, 3).map((i) => '<div class="row"><div><b>' + esc(i.name) + '</b>' + (i.shippedAt ? '<small>shipped ' + esc(String(i.shippedAt).slice(0, 10)) + '</small>' : '') + '</div>' + (i.liveUrl ? '<a class="go alt" target="_blank" rel="noopener" href="' + esc(i.liveUrl) + '">Open</a>' : '') + '</div>').join('') : '') + '<small class="src">Live from preview.json (updated ' + esc(p.updated || '?') + ')</small>'; } }
      if (d && $('osWait')) { const w = d.waiting.filter((x) => !shippedNames.some((n) => n.includes(x.name.toLowerCase()))); const el = $('osWait'); el.classList.remove('muted'); el.innerHTML = w.length ? w.map((x) => '<div class="row"><div><b>' + esc(x.name) + '</b><small>' + esc(x.note) + '</small></div><span class="tagw">needs your go</span></div>').join('') : '<p class="muted">Nothing waiting on you right now.</p>'; }
      if (d && $('osNext')) { const el = $('osNext'); el.classList.remove('muted'); el.innerHTML = d.picks.map((x) => '<div class="row"><div><b>' + esc(x.name) + '</b><small>' + esc(x.when) + ' · ' + esc(x.where) + ' · ' + esc(x.why) + '</small></div></div>').join('') + '<small class="src">From <a target="_blank" rel="noopener" href="' + esc(d.sourceUrl) + '">' + esc(d.source) + '</a></small>'; } }); }
}
