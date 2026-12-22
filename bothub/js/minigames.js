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
// ------------------------------------------------ PICKLE DINK: dink rally vs Gamer Grok, to 11 win by 2
function dink() { const S = { title: '🏓 Pickle Dink', help: 'Drag (or ← →) to move your paddle. The ball must bounce once before you hit it. First to 11, win by 2!', me: 180, cpu: 180, you: 0, bot: 0, tickets: 0, state: 'serve', t: 0, ball: null, msg: 'Tap to serve', serveMe: true, rally: 0 };
  const NET = 270, YME = 470, YCPU = 70;
  function launch(fromMe, x) { const tx = R(60, 300); const ty = fromMe ? R(140, 210) : R(330, 400); S.ball = { x0: x, y0: fromMe ? YME : YCPU, x1: tx, y1: ty, t: 0, dur: R(1.0, 1.25) - Math.min(0.35, S.rally * 0.02), phase: 'air', toMe: !fromMe }; }
  S.step = (dt) => { S.t += dt; S.me = Math.max(30, Math.min(330, moveX(S.me, 420, dt)));
    if (S.state === 'serve') { if (S.serveMe ? input.tap : S.t > 1.2) { S.state = 'play'; S.rally = 0; launch(S.serveMe, S.serveMe ? S.me : S.cpu); } return; }
    if (S.state === 'over') { if (input.tap && S.t > 1) closeMini(); return; }
    const b = S.ball; b.t += dt / b.dur; // first the arc to the bounce point, then a short hop to the hitter's line
    if (b.phase === 'air' && b.t >= 1) { b.phase = 'hop'; b.t = 0; b.x0 = b.x1; b.y0 = b.y1; b.x1 = b.x1 + R(-30, 30); b.y1 = b.toMe ? YME : YCPU; b.dur = 0.55; }
    else if (b.phase === 'hop' && b.t >= 1) { const hx = b.x1; const pad = b.toMe ? S.me : S.cpu; if (Math.abs(hx - pad) < 40) { S.rally++; const off = (hx - pad) / 40; launch(!b.toMe, hx); S.ball.x1 = Math.max(40, Math.min(320, S.ball.x1 + off * 70)); }
      else { if (b.toMe) S.bot++; else { S.you++; S.tickets += 1; } S.serveMe = !b.toMe ? true : false; S.state = 'serve'; S.t = 0; S.ball = null;
        const win = (S.you >= 11 || S.bot >= 11) && Math.abs(S.you - S.bot) >= 2; if (win) { S.state = 'over'; S.won = S.you > S.bot; if (S.won) S.tickets += 10; } } }
    if (S.ball && !S.ball.toMe) { const bx = S.ball.phase === 'hop' ? S.ball.x1 : S.ball.x1; S.cpu += Math.max(-170 * dt, Math.min(170 * dt, bx + Math.sin(S.t * 3) * 18 - S.cpu)); } };
  S.draw = () => { g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, W, H); rr(20, 40, 320, 460, 6, '#15803d'); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(20, 40, 320, 460); g.beginPath(); g.moveTo(20, NET - 60); g.lineTo(340, NET - 60); g.moveTo(20, NET + 60); g.lineTo(340, NET + 60); g.moveTo(180, 40); g.lineTo(180, NET - 60); g.moveTo(180, NET + 60); g.lineTo(180, 500); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(20, NET - 60, 320, 120); txt('KITCHEN', 180, NET - 30, 12, 'rgba(255,255,255,.5)'); txt('KITCHEN', 180, NET + 42, 12, 'rgba(255,255,255,.5)');
    rr(10, NET - 4, 340, 8, 3, '#111827');
    rr(S.cpu - 36, YCPU - 8, 72, 14, 7, '#7c3aed'); txt('🤖', S.cpu, YCPU - 14, 22); rr(S.me - 36, YME - 6, 72, 14, 7, '#0ea5e9'); txt('David', S.me, YME + 30, 13, '#e0f2fe');
    const b = S.ball; if (b) { const k = Math.min(1, b.t); const x = b.x0 + (b.x1 - b.x0) * k, y = b.y0 + (b.y1 - b.y0) * k; const h = (b.phase === 'air' ? 60 : 22) * Math.sin(Math.PI * k);
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y + 4, 8, 4, 0, 0, 7); g.fill(); g.fillStyle = '#e6ff3b'; g.beginPath(); g.arc(x, y - h, 8 + h * 0.06, 0, 7); g.fill(); g.fillStyle = '#a3b800'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x - 3 + (i % 2) * 6, y - h - 3 + (i >> 1) * 6, 1.3, 0, 7); g.fill(); } }
    txt('You ' + S.you + '  —  ' + S.bot + ' Gamer Grok', 180, 28, 18, '#fde047');
    if (S.state === 'serve') txt(S.serveMe ? 'Tap to serve' : 'Gamer Grok serves…', 180, 300, 18, '#fff');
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
const GAMES = { dink, stack, keys };
