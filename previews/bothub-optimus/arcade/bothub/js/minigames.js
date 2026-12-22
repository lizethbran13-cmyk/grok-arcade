// Game Corner mini games (2D cabinet screens): Pickle Dink, Bot Stack, and the NEW bonus cabinet Key Courier.
// Canvas is 360x540 logical and is scaled to fit the phone with its aspect kept (never stretched).
const $ = (id) => document.getElementById(id);
export const MG = { on: false };
let cv, g, raf = 0, last = 0, game = null, input = { x: null, left: false, right: false, tap: false }, done = null;
const W = 360, H = 540;
function fit() { const ww = Math.min(window.innerWidth - 16, 520), hh = window.innerHeight - 130; const s = Math.min(ww / W, hh / H); cv.style.width = Math.floor(W * s) + 'px'; cv.style.height = Math.floor(H * s) + 'px'; }
export function initMini() { cv = $('mgCv'); const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; g = cv.getContext('2d'); g.scale(dpr, dpr); window.addEventListener('resize', () => MG.on && fit());
  const pos = (e) => { const r = cv.getBoundingClientRect(); const t = e.touches ? e.touches[0] : e; return (t.clientX - r.left) / r.width * W; };
  cv.addEventListener('touchstart', (e) => { e.preventDefault(); input.x = pos(e); input.tap = true; }, { passive: false }); cv.addEventListener('touchmove', (e) => { e.preventDefault(); input.x = pos(e); }, { passive: false }); cv.addEventListener('touchend', () => { input.x = null; });
  cv.addEventListener('mousedown', (e) => { input.x = pos(e); input.tap = true; input.md = true; }); cv.addEventListener('mousemove', (e) => { if (input.md) input.x = pos(e); }); window.addEventListener('mouseup', () => { input.md = false; input.x = null; });
  window.addEventListener('keydown', (e) => { if (!MG.on) return; if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true; if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true; if (e.code === 'Space' || e.code === 'Enter') { input.tap = true; e.preventDefault(); } });
  window.addEventListener('keyup', (e) => { if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false; if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false; });
  $('mgX').addEventListener('click', () => closeMini()); }
export function openMini(id, onDone) { MG.on = true; done = onDone; $('mgOv').classList.add('on'); document.body.classList.add('modal-open'); fit(); game = GAMES[id](); $('mgTitle').textContent = game.title; $('mgHelp').textContent = game.help; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
export function closeMini() { MG.on = false; cancelAnimationFrame(raf); $('mgOv').classList.remove('on'); document.body.classList.remove('modal-open'); if (done && game) done(game.tickets | 0, game); game = null; }
function loop(t) { const dt = Math.min(0.033, (t - last) / 1000); last = t; if (!game) return; game.step(dt); if (!game) return; game.draw(); input.tap = false; raf = requestAnimationFrame(loop); }
const R = (a, b) => a + Math.random() * (b - a);
function txt(s, x, y, size = 22, col = '#fff', al = 'center', wt = 900) { g.font = wt + ' ' + size + 'px system-ui,-apple-system,sans-serif'; g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); }
function rr(x, y, w, h, r, col) { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function moveX(cur, speed, dt) { if (input.x != null) return cur + Math.max(-speed * dt, Math.min(speed * dt, input.x - cur)); return cur + ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * speed * dt; }
function overlay(a, b, c) { rr(30, 190, 300, 170, 20, 'rgba(2,6,23,.88)'); txt(a, 180, 240, 30, '#fde047'); txt(b, 180, 285, 18, '#e2e8f0', 'center', 700); txt(c, 180, 325, 16, '#86efac', 'center', 700); }
// ------------------------------------------------ PICKLE DINK: dink rally vs Gamer Grok, to 11 win by 2 (physics rework)
// Real velocity physics: capped ball speed, paddle hits send the ball where you aim (offset + paddle motion), side walls bounce,
// the ball always stays inside the court, and it must bounce once on a side before that side may hit it.
function dink() { const S = { title: '🏓 Pickle Dink', help: 'Drag (or ← →) to move your paddle. Hit the ball after it bounces on your side. Hit near the paddle edge or move while hitting to aim. First to 11, win by 2!', me: 180, cpu: 180, meV: 0, cpuT: 180, you: 0, bot: 0, tickets: 0, state: 'serve', t: 0, b: null, msg: '', msgT: 0, serveMe: true, rally: 0, trail: [] };
  const NET = 270, YME = 470, YCPU = 70, L = 30, Rr = 330, TOP = 44, BOT = 500, BR = 8;
  const say = (m) => { S.msg = m; S.msgT = 1.3; };
  function serve() { S.state = 'serve'; S.t = 0; S.rally = 0; S.b = null; }
  function launch(fromMe, x) { const b = { x, y: fromMe ? YME - 14 : YCPU + 14, vx: 0, vy: 0, bounced: false, hitter: fromMe ? 'me' : 'cpu', air: 0, volleyLock: false };
    const tx = R(80, 280), ty = fromMe ? R(150, 200) : R(340, 395); const T = 1.05; b.vx = (tx - b.x) / T; b.vy = (ty - b.y) / T; b.tx = tx; b.ty = ty; S.b = b; S.state = 'play'; }
  function speedCap(b) { const sp = Math.hypot(b.vx, b.vy), mx = 330 + Math.min(90, S.rally * 6), mn = 150; if (sp > mx) { b.vx *= mx / sp; b.vy *= mx / sp; } else if (sp < mn && sp > 0) { b.vx *= mn / sp; b.vy *= mn / sp; } }
  function point(who, why) { if (who === 'me') { S.you++; S.tickets += 1; } else S.bot++; say(why + ' · ' + (who === 'me' ? 'Your point!' : 'Gamer Grok scores'));
    S.serveMe = who === 'me'; const win = (S.you >= 11 || S.bot >= 11) && Math.abs(S.you - S.bot) >= 2;
    if (win) { S.state = 'over'; S.won = S.you > S.bot; if (S.won) S.tickets += 10; S.t = 0; S.b = null; } else { S.state = 'pause'; S.t = 0; S.b = null; } }
  function hit(b, who, pad, padV) { const off = Math.max(-1, Math.min(1, (b.x - pad) / 38)); const target = 180 + off * 120 + Math.max(-40, Math.min(40, padV * 0.12)) + R(-14, 14);
    const tx = Math.max(L + 16, Math.min(Rr - 16, target)); const ty = who === 'me' ? R(135, 205) : R(335, 405); const T = Math.max(0.72, 1.0 - S.rally * 0.015);
    b.vx = (tx - b.x) / T; b.vy = (ty - b.y) / T; speedCap(b); b.hitter = who; b.bounced = false; b.air = 1; S.rally++; }
  S.step = (dt) => { S.t += dt; if (S.msgT > 0) S.msgT -= dt;
    const om = S.me; S.me = Math.max(L + 20, Math.min(Rr - 20, moveX(S.me, 380, dt))); S.meV = (S.me - om) / Math.max(dt, 1e-3);
    if (S.state === 'serve') { if (S.serveMe ? input.tap : S.t > 1.1) launch(S.serveMe, S.serveMe ? S.me : S.cpu); return; }
    if (S.state === 'pause') { if (S.t > 1.3) serve(); return; }
    if (S.state === 'over') { if (input.tap && S.t > 1) closeMini(); return; }
    const b = S.b; b.air = Math.max(0, b.air - dt * 1.6);
    // sub-steps so a fast ball never tunnels through paddles or walls
    const n = 3, h = dt / n;
    for (let k = 0; k < n && S.b; k++) { b.x += b.vx * h; b.y += b.vy * h;
      if (b.x < L + BR) { b.x = L + BR; b.vx = Math.abs(b.vx) * 0.92; } else if (b.x > Rr - BR) { b.x = Rr - BR; b.vx = -Math.abs(b.vx) * 0.92; }
      // bounce once it reaches its landing spot (only before the first bounce of this shot)
      if (!b.bounced && ((b.vy > 0 && b.y >= b.ty) || (b.vy < 0 && b.y <= b.ty))) { b.bounced = true; b.air = 0.6; b.vy *= 0.82; b.vx *= 0.9; }
      // player paddle
      if (b.vy > 0 && b.y >= YME - 12 && b.y <= YME + 10 && Math.abs(b.x - S.me) < 40) {
        if (!b.bounced && b.hitter === 'cpu') { point('bot', 'Volley before the bounce'); break; }
        hit(b, 'me', S.me, S.meV); b.y = YME - 12; }
      // cpu paddle
      else if (b.vy < 0 && b.y <= YCPU + 12 && b.y >= YCPU - 10 && Math.abs(b.x - S.cpu) < 38) {
        if (!b.bounced && b.hitter === 'me') { point('me', 'Gamer Grok volleyed too early'); break; }
        if (Math.random() < Math.min(0.3, 0.05 + S.rally * 0.02)) { /* whiff sometimes so rallies end fairly */ b.y = YCPU - 30; }
        else { hit(b, 'cpu', S.cpu, 0); b.y = YCPU + 12; } }
      if (b.y > BOT + 6) { if (b.hitter === 'cpu' && !b.bounced) point('me', 'Out!'); else if (b.hitter === 'cpu') point('me', 'Winner!'); else point('bot', 'You missed'); break; }
      if (b.y < TOP - 6) { if (b.hitter === 'me' && !b.bounced) point('bot', 'Out!'); else if (b.hitter === 'me') point('bot', 'Gamer Grok missed'); else point('me', 'Winner!'); break; }
    }
    // cpu movement: tracks the ball when it comes to its side, with limited speed and a small reaction lag
    if (S.b) { const bb = S.b; const want = bb.vy < 0 ? bb.x + bb.vx * 0.25 : 180 + (bb.x - 180) * 0.3; S.cpuT += (want - S.cpuT) * Math.min(1, dt * 6);
      const v = 175 + Math.min(60, S.rally * 4); S.cpu += Math.max(-v * dt, Math.min(v * dt, S.cpuT - S.cpu)); S.cpu = Math.max(L + 20, Math.min(Rr - 20, S.cpu)); }
  };
  S.draw = () => { g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, W, H); rr(20, 40, 320, 460, 6, '#15803d'); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(20, 40, 320, 460); g.beginPath(); g.moveTo(20, NET - 60); g.lineTo(340, NET - 60); g.moveTo(20, NET + 60); g.lineTo(340, NET + 60); g.moveTo(180, 40); g.lineTo(180, NET - 60); g.moveTo(180, NET + 60); g.lineTo(180, 500); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(20, NET - 60, 320, 120); txt('KITCHEN', 180, NET - 30, 12, 'rgba(255,255,255,.5)'); txt('KITCHEN', 180, NET + 42, 12, 'rgba(255,255,255,.5)');
    rr(10, NET - 4, 340, 8, 3, '#111827');
    rr(S.cpu - 36, YCPU - 8, 72, 14, 7, '#7c3aed'); txt('🤖', S.cpu, YCPU - 14, 22); rr(S.me - 36, YME - 6, 72, 14, 7, '#0ea5e9'); txt('David', S.me, YME + 30, 13, '#e0f2fe');
    const b = S.b; if (b) { const hgt = 26 * b.air + (b.bounced ? 0 : 10);
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(b.x, b.y + 4, 8, 4, 0, 0, 7); g.fill(); g.fillStyle = '#e6ff3b'; g.beginPath(); g.arc(b.x, b.y - hgt, 8, 0, 7); g.fill(); g.fillStyle = '#a3b800'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(b.x - 3 + (i % 2) * 6, b.y - hgt - 3 + (i >> 1) * 6, 1.3, 0, 7); g.fill(); }
      if (b.bounced && b.vy > 0) { g.strokeStyle = 'rgba(230,255,59,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y + 4, 12, 0, 7); g.stroke(); } }
    txt('You ' + S.you + '  —  ' + S.bot + ' Gamer Grok', 180, 28, 18, '#fde047');
    if (S.state === 'serve') txt(S.serveMe ? 'Tap to serve' : 'Gamer Grok serves…', 180, 300, 18, '#fff');
    if (S.state === 'pause') txt('Next serve', 180, 300, 16, '#fff');
    if (S.msgT > 0 && S.state !== 'over') txt(S.msg, 180, 250, 16, '#fef08a');
    if (S.state === 'over') overlay(S.won ? 'YOU WIN! 🏆' : 'Gamer Grok wins', S.you + ' – ' + S.bot + ' · +' + S.tickets + ' 🎟️', 'Tap to go back'); };
  return S; }
// ------------------------------------------------ BOT STACK: stack robot parts as high as you can
function stack() { const S = { title: '🤖 Bot Stack', help: 'Tap (or Space) to drop the sliding part. Overhang gets sliced off. Stack a tall robot!', tickets: 0, blocks: [{ x: 110, w: 140 }], cur: null, dir: 1, speed: 150, state: 'play', t: 0, cam: 0 };
  const BH = 26, COLS = ['#a78bfa', '#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#f87171'];
  const next = () => { const top = S.blocks[S.blocks.length - 1]; S.cur = { x: S.dir > 0 ? -top.w : W, w: top.w }; S.speed = Math.min(380, 150 + S.blocks.length * 9); };
  next();
  S.step = (dt) => { S.t += dt; if (S.state === 'over') { if (input.tap && S.t > 0.8) closeMini(); return; }
    const c = S.cur; c.x += S.dir * S.speed * dt; if (c.x > W - c.w + 40 || c.x < -40) S.dir *= -1;
    if (input.tap) { const top = S.blocks[S.blocks.length - 1]; const l = Math.max(c.x, top.x), r = Math.min(c.x + c.w, top.x + top.w);
      if (r - l <= 2) { S.state = 'over'; S.t = 0; return; } const perfect = Math.abs(c.x - top.x) < 5; S.blocks.push(perfect ? { x: top.x, w: top.w } : { x: l, w: r - l }); S.tickets = S.blocks.length - 1 + (perfect ? 0 : 0); if (perfect) S.flash = 0.5; S.dir *= -1; next(); }
    if (S.flash) S.flash = Math.max(0, S.flash - dt); S.cam += ((Math.max(0, S.blocks.length - 12) * BH) - S.cam) * Math.min(1, dt * 4); };
  S.draw = () => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0f172a'); gr.addColorStop(1, '#312e81'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const base = H - 40 + S.cam; rr(60, base, 240, 30, 8, '#475569');
    S.blocks.forEach((b, i) => { const y = base - (i + 1) * BH; if (y < -BH) return; rr(b.x, y, b.w, BH - 3, 9, COLS[i % COLS.length]); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(b.x + 6, y + 4, Math.max(0, b.w - 12), 4);
      if (i % 3 === 2 && b.w > 30) { g.fillStyle = '#0b1020'; g.beginPath(); g.roundRect(b.x + b.w / 2 - 18, y + 6, 36, 12, 5); g.fill(); g.fillStyle = '#4ade80'; g.fillRect(b.x + b.w / 2 - 12, y + 9, 6, 6); g.fillRect(b.x + b.w / 2 + 6, y + 9, 6, 6); } });
    if (S.state !== 'over') { const y = base - (S.blocks.length + 1) * BH; rr(S.cur.x, y, S.cur.w, BH - 3, 9, COLS[S.blocks.length % COLS.length]); }
    txt('Height ' + (S.blocks.length - 1), 180, 34, 22, '#fde047'); if (S.flash) txt('PERFECT!', 180, 70, 24, '#4ade80');
    if (S.state === 'over') overlay('TOPPLED!', 'Height ' + (S.blocks.length - 1) + ' · +' + S.tickets + ' 🎟️', 'Tap to go back'); };
  return S; }
// ------------------------------------------------ KEY COURIER (NEW bonus cabinet): catch bot keys, dodge glitch bugs
function keys() { const S = { title: '🔑 Key Courier', help: 'NEW bonus cabinet! Catch the gold bot keys so every bot can join Bothub. Dodge the glitch bugs: each hit cracks your bot (−1 life) and costs a 2 🎟️ repair.', x: 180, items: [], score: 0, lives: 3, tickets: 0, repairs: 0, t: 0, spawn: 0, state: 'play', hurt: 0 };
  S.step = (dt) => { S.t += dt; if (S.state === 'over') { if (input.tap && S.t > 0.8) closeMini(); return; }
    S.x = Math.max(28, Math.min(332, moveX(S.x, 460, dt))); S.spawn -= dt; const lvl = 1 + S.t / 25;
    if (S.spawn <= 0) { S.spawn = Math.max(0.32, 0.9 - S.t * 0.008); const r = Math.random(); S.items.push({ x: R(24, 336), y: -20, v: R(120, 170) * lvl, k: r < 0.62 ? 'key' : r < 0.94 ? 'bug' : 'bolt' }); }
    for (const it of S.items) { it.y += it.v * dt; if (!it.gone && it.y > 470 && it.y < 505 && Math.abs(it.x - S.x) < 34) { it.gone = true;
        if (it.k === 'key') { S.score++; if (S.score % 5 === 0) S.tickets++; } else if (it.k === 'bolt') { if (S.lives < 3) S.lives++; else S.score += 3; } else { S.lives--; S.repairs++; S.hurt = 0.5; if (S.lives <= 0) { S.state = 'over'; S.t = 0; S.tickets = Math.max(0, S.tickets + Math.floor(S.score / 3) - S.repairs * 2); } } } }
    S.items = S.items.filter((i) => !i.gone && i.y < H + 30); if (S.hurt) S.hurt = Math.max(0, S.hurt - dt); };
  S.draw = () => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#831843'); gr.addColorStop(1, '#1e1b4b'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.1 + (i % 3) * 0.1) + ')'; g.fillRect((i * 97) % W, (i * 53 + S.t * 30 * (1 + i % 3)) % H, 2, 2); }
    for (const it of S.items) txt(it.k === 'key' ? '🔑' : it.k === 'bug' ? '🐛' : '⚡', it.x, it.y, 30);
    rr(S.x - 30, 478, 60, 34, 14, S.hurt ? '#ef4444' : '#e2e8f0'); g.fillStyle = '#0b1020'; g.beginPath(); g.roundRect(S.x - 20, 484, 40, 14, 6); g.fill(); g.fillStyle = '#38bdf8'; g.fillRect(S.x - 13, 488, 7, 7); g.fillRect(S.x + 6, 488, 7, 7); rr(S.x - 34, 470, 68, 8, 4, '#db2777');
    txt('🔑 ' + S.score, 20, 34, 20, '#fde047', 'left'); txt('❤️'.repeat(Math.max(0, S.lives)) + '🖤'.repeat(Math.max(0, 3 - S.lives)), 340, 34, 18, '#fff', 'right'); txt('Repairs: ' + S.repairs, 180, 34, 14, '#fecaca');
    if (S.state === 'over') overlay('OUT OF LIVES', S.score + ' keys · ' + S.repairs + ' repairs (−' + S.repairs * 2 + ' 🎟️)', 'Net +' + S.tickets + ' 🎟️ · tap to go back'); };
  return S; }
// ------------------------------------------------ ORBIT DEFENDER (NEW bonus cabinet, Optimus Land update)
function orbit() { const S = { title: '🛰️ Orbit Defender', help: 'NEW bonus cabinet! Drag (or ← →) to slide the satellite around its orbit. Catch the energy orbs (+1) and dodge the space rocks: each hit costs a shield (−1) and a 2 🎟️ repair. First to lose 3 shields ends the run.', a: Math.PI / 2, score: 0, lives: 3, tickets: 0, repairs: 0, items: [], t: 0, spawn: 0, state: 'play', hurt: 0 };
  const CX = 180, CY = 290, RO = 150;
  S.step = (dt) => { S.t += dt; if (S.state === 'over') { if (input.tap && S.t > 0.8) closeMini(); return; }
    if (input.x != null) { const d = input.x - S.lastX; if (S.lastX != null && Math.abs(d) < 80) S.a += d * 0.012; S.lastX = input.x; } else S.lastX = null;
    S.a += ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * 2.4 * dt;
    S.spawn -= dt; if (S.spawn <= 0) { S.spawn = Math.max(0.35, 0.95 - S.t * 0.01); const an = R(0, Math.PI * 2), rock = Math.random() < 0.38; S.items.push({ x: CX + Math.cos(an) * 10, y: CY + Math.sin(an) * 10, vx: Math.cos(an) * R(70, 110) * (1 + S.t / 40), vy: Math.sin(an) * R(70, 110) * (1 + S.t / 40), rock }); }
    const sx = CX + Math.cos(S.a) * RO, sy = CY + Math.sin(S.a) * RO;
    for (const it of S.items) { it.x += it.vx * dt; it.y += it.vy * dt; if (!it.gone && Math.hypot(it.x - sx, it.y - sy) < 26) { it.gone = true; if (it.rock) { S.lives--; S.repairs++; S.hurt = 0.5; if (S.lives <= 0) { S.state = 'over'; S.t = 0; S.tickets = Math.max(0, S.score + Math.floor(S.score / 3) - S.repairs * 2); } } else { S.score++; if (S.score % 5 === 0) S.tickets++; } } }
    S.items = S.items.filter((i) => !i.gone && Math.hypot(i.x - CX, i.y - CY) < RO + 60); if (S.hurt) S.hurt = Math.max(0, S.hurt - dt); };
  S.draw = () => { const gr = g.createRadialGradient(CX, CY, 10, CX, CY, 330); gr.addColorStop(0, '#312e81'); gr.addColorStop(1, '#020617'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.2 + (i % 3) * 0.2) + ')'; g.fillRect((i * 89) % W, (i * 47) % H, 2, 2); }
    g.fillStyle = '#0ea5e9'; g.beginPath(); g.arc(CX, CY, 34, 0, 7); g.fill(); g.fillStyle = '#22c55e'; g.beginPath(); g.arc(CX - 8, CY - 4, 12, 0, 7); g.fill(); g.beginPath(); g.arc(CX + 12, CY + 8, 9, 0, 7); g.fill();
    g.strokeStyle = 'rgba(167,139,250,.5)'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.arc(CX, CY, RO, 0, 7); g.stroke(); g.setLineDash([]);
    for (const it of S.items) txt(it.rock ? '🪨' : '⚡', it.x, it.y, 26);
    const sx = CX + Math.cos(S.a) * RO, sy = CY + Math.sin(S.a) * RO; g.save(); g.translate(sx, sy); g.rotate(S.a); rr(-14, -9, 28, 18, 5, S.hurt ? '#ef4444' : '#e2e8f0'); rr(-30, -4, 14, 8, 2, '#38bdf8'); rr(16, -4, 14, 8, 2, '#38bdf8'); g.restore();
    txt('⚡ ' + S.score, 20, 34, 20, '#fde047', 'left'); txt('🛡️'.repeat(Math.max(0, S.lives)), 340, 34, 18, '#fff', 'right'); txt('Repairs: ' + S.repairs, 180, 34, 14, '#fecaca');
    if (S.state === 'over') overlay('SHIELDS DOWN', S.score + ' orbs · ' + S.repairs + ' repairs (−' + S.repairs * 2 + ' 🎟️)', 'Net +' + S.tickets + ' 🎟️ · tap to go back'); };
  return S; }
const GAMES = { dink, stack, keys, orbit };
