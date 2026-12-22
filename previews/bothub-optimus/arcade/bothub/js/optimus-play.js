// Optimus Land gameplay: hover ship flight, the hidden underground route, DLC door message, bonus game trigger.
import * as THREE from 'three';
import { OPT, OTRIG, ODYN, ZONES_UNDER } from './optimus.js';
import { IN, held, edge } from './input.js';
import { collide, PI } from './kit.js';
import { toast, clamp } from './util.js';

export function groundAt(x, z, curY) {
  const S = ODYN.secret; if (!S) return 0;
  const rp = S.ramp;
  if (S.open && x > rp.x0 - 0.2 && x < rp.x1 + 0.2 && z > rp.z0 && z < rp.z1 + 0.1 && curY > -8) { const k = clamp((rp.z1 - z) / (rp.z1 - rp.z0), 0, 1); return rp.yTop + (rp.yBot - rp.yTop) * k; }
  if (curY < -1.2) { for (const u of ZONES_UNDER) if (x > u.x0 && x < u.x1 && z > u.z0 && z < u.z1) return u.y;
    // pushed slightly past a zone edge (e.g. by a steam vent): stay underground instead of popping up to the surface
    for (const u of ZONES_UNDER) if (x > u.x0 - 1.2 && x < u.x1 + 1.2 && z > u.z0 - 1.2 && z < u.z1 + 1.2) return u.y;
    if (S.open && x > rp.x0 - 1.4 && x < rp.x1 + 1.4 && z >= rp.z0 - 1.2 && z < rp.z1 + 0.1) return rp.yBot;
    return S.U; }
  return 0;
}

export function initOptimusPlay(ctx) {
  const { P, S, save, me, cam, scene } = ctx;
  for (const t of OTRIG) ctx.TRIG.push(t);
  const F = { on: false, vx: 0, vy: 0, vz: 0, yaw: 0, hull: 3, cd: 0, speed: 0 };
  ODYN.flight = F;
  const ship = ODYN.ship;
  // flight HUD buttons (touch): up / down / land
  const hud = document.createElement('div'); hud.id = 'flyHud';
  hud.innerHTML = '<div class="flyInfo" id="flyInfo"></div><button data-f="up">▲ UP</button><button data-f="down">▼ DOWN</button><button data-f="land">🛬 LAND</button>';
  document.body.appendChild(hud);
  const FH = { up: false, down: false };
  hud.querySelectorAll('[data-f]').forEach((b) => { const k = b.dataset.f;
    const on = (e) => { e.preventDefault(); e.stopPropagation(); if (k === 'land') land(false); else FH[k] = true; };
    const off = (e) => { e.preventDefault(); if (k !== 'land') FH[k] = false; };
    b.addEventListener('touchstart', on, { passive: false }); b.addEventListener('touchend', off, { passive: false }); b.addEventListener('touchcancel', off);
    b.addEventListener('mousedown', on); b.addEventListener('mouseup', off); b.addEventListener('mouseleave', off); });
  window.addEventListener('keydown', (e) => { if (!F.on) return; if (e.code === 'KeyL') land(false); });

  function board() { if (F.on) return; F.on = true; F.hull = 3; F.vx = F.vy = F.vz = 0; F.yaw = ship.rotation.y; F.pad = { x: ship.position.x, y: ship.position.y, z: ship.position.z };
    document.body.classList.add('flying'); me.root.visible = false; cam.want = 12; toast('🛸 Flying! Stick / WASD to fly, SPACE or ▲ to rise, SHIFT or ▼ to descend, LAND (or L) when slow and low.'); }
  function exitShip(x, z) { F.on = false; document.body.classList.remove('flying'); me.root.visible = true; cam.want = 7; P.x = x; P.z = z; P.y = 0; P.vy = 0; cam.snap = true; }
  function exitSpot(sx, sz) { // stand clear of the ship hull/wings and of any prop
    const cands = [[4.5, 9.6], [-4.5, 9.6], [9.6, 4.5], [-9.6, 4.5], [4.5, -9.6], [-4.5, -9.6], [0, 9.6], [0, -9.6]]; // stand off the nose/tail side so the exit view shows the ship in profile, not end-on
    for (const [dx, dz] of cands) { const x = sx + dx, z = sz + dz; const q = { x, z }; collide(q, 0.6, 0.5); if (Math.hypot(q.x - x, q.z - z) < 0.05 && x > OPT.x0 + 1 && x < OPT.x1 - 1) return { x, z }; }
    return { x: sx, z: sz + 9 }; }
  function placeExit(sx, sz) { const e = exitSpot(sx, sz); P.x = e.x; P.z = e.z; P.y = 0; P.vy = 0; cam.yaw = Math.atan2(e.x - sx, e.z - sz); cam.pitch = 0.1; cam.side = 0; cam.snap = true; cam.want = 5.6; } // after landing look more level at the ship, less empty tarmac
  function land(forced) {
    if (!F.on) return;
    const sp = ship.position; const pads = ODYN.pads;
    const onPad = pads.some((p) => Math.hypot(sp.x - p.x, sp.z - p.z) < 6.5);
    const slow = Math.hypot(F.vx, F.vz) < 4 && Math.abs(F.vy) < 3;
    if (!forced && sp.y > 3.2) return toast('Too high to land. Descend below 3 m first.');
    if (!forced && !slow) return toast('Slow down before landing!');
    if (!forced && !onPad && !(sp.x > OPT.x0 && sp.x < OPT.x1)) return toast('Land on a landing pad.');
    // settle onto ground/pad
    F.on = false; document.body.classList.remove('flying'); me.root.visible = true; cam.want = 7;
    const spot = onPad ? pads.find((p) => Math.hypot(sp.x - p.x, sp.z - p.z) < 6.5) : null;
    if (spot) { sp.x = spot.x; sp.z = spot.z; }
    sp.y = spot ? spot.y : 0.05; ship.rotation.x = ship.rotation.z = 0;
    placeExit(sp.x, sp.z); toast('🛬 Landed safely.');
  }
  function crash(why) {
    const cost = Math.min(S.tickets, 5); S.tickets -= cost; save(); ctx.updHud();
    const pad = ODYN.pads[0]; ship.position.set(pad.x, pad.y, pad.z); ship.rotation.set(0, 0, 0); F.vx = F.vy = F.vz = 0;
    F.on = false; document.body.classList.remove('flying'); me.root.visible = true; cam.want = 7; placeExit(pad.x, pad.z);
    F.hull = 3; toast('💥 Crash! ' + why + ' Repair bill: −' + cost + ' 🎟️. The tow crew brought your ship back to the pad.');
  }
  function flyStep(dt, mv) {
    const sp = ship.position;
    // mv: [x, y] stick. forward = camera direction
    const fy = cam.moveYaw; const fx = Math.sin(fy), fz = Math.cos(fy), rx = Math.cos(fy), rz = -Math.sin(fy);
    const ax = (fx * mv[1] - rx * mv[0]), az = (fz * mv[1] - rz * mv[0]);
    F.vx += ax * 22 * dt; F.vz += az * 22 * dt; const damp = Math.exp(-1.6 * dt); F.vx *= damp; F.vz *= damp;
    const hs = Math.hypot(F.vx, F.vz), mx = 20; if (hs > mx) { F.vx *= mx / hs; F.vz *= mx / hs; }
    const up = held('jump') || FH.up || IN.keys.KeyR, down = FH.down || IN.keys.ShiftLeft || IN.keys.ShiftRight || IN.keys.KeyC;
    F.vy += ((up ? 1 : 0) - (down ? 1 : 0)) * 16 * dt; F.vy *= Math.exp(-2.2 * dt); F.vy = clamp(F.vy, -8, 8);
    const ox = sp.x, oy = sp.y, oz = sp.z;
    sp.x += F.vx * dt; sp.z += F.vz * dt; sp.y += F.vy * dt;
    const vyIn = F.vy; sp.y = clamp(sp.y, 0.3, 60); if (sp.y === 0.3 && F.vy < 0) F.vy = 0;
    sp.x = clamp(sp.x, -120, OPT.x1); sp.z = clamp(sp.z, -96, 96);
    const impact = Math.hypot(F.vx, F.vy, F.vz);
    const hit = collide(sp, 2.6, sp.y + 0.6);
    if (hit && impact > 11) { crash('You hit a building too fast.'); return; }
    if (hit) { F.vx *= 0.3; F.vz *= 0.3; }
    if (sp.y <= 0.31 && vyIn <= -5.5) { crash('Hard landing.'); return; }
    if (hs > 0.6) { let d = Math.atan2(F.vx, F.vz) - F.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); F.yaw += d * Math.min(1, dt * 4); }
    ship.rotation.y = F.yaw;
    ship.rotation.x += ((-mv[1]) * 0.18 - ship.rotation.x) * Math.min(1, dt * 4); ship.rotation.z += ((mv[0]) * 0.22 - ship.rotation.z) * Math.min(1, dt * 4);
    (ship.userData.flames || []).forEach((f) => f.scale.setScalar(0.8 + Math.min(1, hs / 12) + Math.sin(performance.now() / 60) * 0.08));
    P.x = sp.x; P.z = sp.z; P.y = sp.y + 0.6;
    F.speed = hs;
    const info = document.getElementById('flyInfo'); if (info) info.textContent = '🛸 ' + Math.round(hs * 3.6) + ' km/h · altitude ' + sp.y.toFixed(1) + ' m';
    cam.update(dt, { x: sp.x, y: sp.y + 0.5, z: sp.z, yaw: F.yaw, speed: hs }, ctx.world, { dist: 15, fly: true });
  }

  // ---------- secret route logic (no UI hints)
  const SEC = ODYN.secret; let secT = 0, hurtCd = 0, found = false;
  function valve(i) {
    if (SEC.open) return toast('The old maintenance door is already open.');
    if (i === SEC.order[SEC.step]) { SEC.step++; SEC.lamps[i].material.emissiveIntensity = 1.6; toast('🔧 The valve turns with a clunk.');
      if (SEC.step >= 3) { SEC.open = true; SEC.doorCol.off = true; SEC.doorMesh.position.y = 5.2; SEC.hatchMesh.visible = false; toast('The rusty maintenance door slides open…'); } }
    else { SEC.step = 0; SEC.lamps.forEach((l) => l.material.emissiveIntensity = 0.15); toast('🔧 Hiss… the valves reset.'); }
  }
  function secretStep(dt) {
    secT += dt; hurtCd -= dt;
    if (P.y > -1.5) return;
    // steam vents
    for (const v of SEC.vents) { const on = Math.sin(secT * 1.6 + v.ph) > 0.1; v.on = on;
      if (on && Math.hypot(P.x - v.x, P.z - v.z) < 1.3 && hurtCd <= 0) { hurtCd = 2; const c = Math.min(S.tickets, 2); S.tickets -= c; save(); ctx.updHud(); P.z = Math.min(P.z + 2.2, SEC.corr.zB - 0.5); collide(P, 0.42, P.y + 0.3); // push back but never through the corridor wall
      toast('♨️ Steam burst! You got pushed back. Repair: −' + c + ' 🎟️'); } }
    // floor plate opens the laser gate while you stand on it... the gate stays open once stepped (so you can walk through)
    if (!SEC.plateOk && Math.hypot(P.x - SEC.plate.x, P.z - SEC.plate.z) < 1.0) { SEC.plateOk = true; SEC.gateCol.off = true; SEC.gateMesh.visible = false; toast('A distant hum stops. Something powered down.'); }
    if (!found && P.x > SEC.corr.x + 30) { found = true; S.secrets = (S.secrets || 0) + 1; S.tickets += 15; save(); ctx.updHud(); toast('👽 You found the secret underground hangar! +15 🎟️'); }
    if (ODYN.ufo) ODYN.ufo.rotation.y += dt * 0.3;
    if (ODYN.aliens) ODYN.aliens.forEach((a, i) => { a.position.y = SEC.U + Math.abs(Math.sin(secT * 2 + i)) * 0.08; });
  }

  function dlcShopPrompt() { // link to the DLC Shop: the preview's own shop copy inside this preview, otherwise the arcade shop
    let el = document.getElementById('dlcShopLink'); if (el) { el.style.display = 'flex'; return; }
    const pi = location.pathname.indexOf('/previews/bothub-optimus/');
    const href = pi >= 0 ? location.pathname.slice(0, pi + '/previews/bothub-optimus/'.length) + 'arcade/?dlc=shop&item=ratita_branch' : new URL('../?dlc=shop&item=ratita_branch', location.href).href; // preview shop lives at <preview root>/arcade/
    el = document.createElement('div'); el.id = 'dlcShopLink';
    el.style.cssText = 'position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;gap:8px;align-items:center;background:rgba(15,23,42,.94);border:2px solid #facc15;border-radius:16px;padding:14px 16px;color:#fff;font:600 15px system-ui,sans-serif;max-width:86vw;text-align:center';
    el.innerHTML = '<div>🔒 Ratita Industries Branch is a paid DLC · 75 🎟️</div>';
    const a = document.createElement('a'); a.href = href; a.id = 'dlcShopGo'; a.textContent = '🎟️ Open the DLC Shop'; a.style.cssText = 'background:#facc15;color:#1e1b4b;border-radius:12px;padding:10px 16px;text-decoration:none;font-weight:800';
    const c = document.createElement('button'); c.textContent = 'Close'; c.style.cssText = 'background:#334155;color:#fff;border:0;border-radius:10px;padding:6px 14px'; c.onclick = () => { el.style.display = 'none'; };
    el.append(a, c); document.body.appendChild(el); }
  function act(t) {
    if (t.kind === 'board') return board();
    if (t.kind === 'valve') return valve(t.arg);
    if (t.kind === 'dlclocked') { toast('🔒 The Ratita Industries Branch is a DLC (75 🎟️). Buy it in the Grok Arcade DLC Shop.'); return dlcShopPrompt(); }
    if (t.kind === 'ratinfo') return toast('🐀 Welcome to the Ratita Industries Optimus Land branch! Gadgets, robots and more.');
    return false;
  }
  return { F, flyStep, land, board, act, secretStep, exitShip, crash };
}
