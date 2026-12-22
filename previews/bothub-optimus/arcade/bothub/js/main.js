// Bothub: the Grok bots' hangout. Turbo engine (PBR + soft shadows + GTAO + bloom), one connected park: lounge, playground,
// pickleball, Game Corner, Personal OS Tower, Chat Corner and the Tesla News Wall.
import * as THREE from 'three';
import { E, initEngine, setEnvironment, followShadow, render, trackFps } from './engine.js';
import { IN, initInput, readMove, edge } from './input.js';
import { FollowCam } from './cam.js';
import { collide, ray, PI, solid } from './kit.js';
import { initMats } from './mats.js';
import { makePet, animPet } from './pets.js';
import { $, toast, clamp } from './util.js';
import { buildWorld, AREAS, SPOTS, TRIG, DYN, SCREENDATA } from './world.js';
import { makeRobot, animRobot, lodRobot, setTag, wearCosmetics, LOOKS, COSMETICS } from './robots.js';
import { initCinema, tickCinema, openNowShowing } from './posters.js';
import { openShop, wornIds, cosState } from './shop.js';
import { BOTS, API } from './config.js';
import { openOS } from './os.js';
import { UI, initUI, openChat, openNews, closeAll, refreshPresence, refreshNews, api } from './ui.js';
import { initMini, openMini, MG } from './minigames.js';
import { buildOptimus, OPT, ODYN } from './optimus.js';
import { densifyOptimus, updateBlades } from './optimus-detail.js';
import { detailBranch, stockBranch } from './optimus-branch.js';
import { fillOptimus } from './optimus-fill.js';
import { shipMesh } from './optimus.js';
window.__scene = null;
import { initOptimusPlay, groundAt } from './optimus-play.js';

const QS = new URLSearchParams(location.search);
initEngine($('c'), 'high'); initInput(); initUI(); initMini();
const scene = E.scene; const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0; if (isTouch) document.body.classList.add('touch');
setEnvironment({ skyTop: 0x2f7fd6, skyMid: 0xa9d4f5, skyBot: 0xe9f2f8, sunDir: [0.45, 0.75, 0.35], sunColor: 0xfff1d6, sunI: 2.5, sunDisc: 0.8, hemiSky: 0xd6ecff, hemiGround: 0x7a8f5a, hemiI: 0.75, exposure: 0.95, fog: 0xcfe3f2, fogD: 0.0042, envI: 0.75, bloomT: 1.0, bloomS: 0.32 });
initMats(); buildWorld(scene); buildOptimus(scene); densifyOptimus(scene); fillOptimus(scene, shipMesh); detailBranch(scene); stockBranch(scene); window.__scene = scene; window.__cam = E.camera;
const world = { ray: (o, d, m, f) => ray(o, d, m, f) };
// inner door points so bots walk through real door gaps
const INNER = { lounge: { x: -40, z: -39 }, games: { x: 34, z: -41 }, os: { x: 72, z: -4 }, theater: { x: 0, z: -61 } };
AREAS.os.door = { x: 63.5, z: -4 }; AREAS.pickle.door = { x: -75, z: -16 };
AREAS.optimus = { name: 'Optimus Land', x: OPT.city.x, z: OPT.city.z, door: { x: OPT.city.x, z: OPT.road.z } };
AREAS.port = { name: 'Optimus Ship Port', x: OPT.port.x, z: OPT.port.z, door: { x: OPT.port.x, z: OPT.port.z + 30 } };
AREAS.branch = { name: 'Ratita Industries Branch', x: OPT.branch.x, z: OPT.branch.z, door: { x: OPT.branch.x, z: OPT.branch.z + 12 } };
// ---------------- save
const KEY = 'bothub.v1'; let S = { tickets: 0, best: {}, plays: 0 };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) S = Object.assign(S, s); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
// ---------------- player (David's bot)
const BASE_DAVID = { ...LOOKS.david, acc: [...LOOKS.david.acc] }; let me = null;
function buildMe() { const c = cosState(S); const paint = COSMETICS.find((x) => x.id === c.worn.paint); LOOKS.david = { ...BASE_DAVID, c1: paint ? paint.c1 : BASE_DAVID.c1, acc: c.worn.hat ? ['paddle'] : [...BASE_DAVID.acc] };
  const old = me; me = makeRobot('david', 'David'); me.tag.visible = false; me.noTag = true; wearCosmetics(me, wornIds(S).filter((id) => { const it = COSMETICS.find((x) => x.id === id); return it && it.slot !== 'paint'; }));
  if (old) { me.x = old.x; me.z = old.z; me.y = old.y; me.yaw = old.yaw; scene.remove(old.root); old.root.traverse((o) => o.geometry && o.geometry.dispose()); } scene.add(me.root); }
buildMe();
const P = { x: 0, z: 13.2, y: 0, vy: 0, yaw: PI, speed: 0, air: false };
const cam = new FollowCam(); cam.yaw = 0; cam.dist = cam.want = 7;
// ---------------- bots
const START = { 'gamer-grok': 'plaza', 'holiday-desk-director': 'plaza', 'boss-bot-jr': 'plaza', 'pet-keeper': 'plaza', 'deal-bot': 'lounge', 'boss-chat': 'lounge', 'shop-bot': 'lounge', 'helper-bot': 'lounge', 'super-chat': 'lounge', 'interest-bot': 'theater', 'scout-groky': 'news', 'ceo-the-boss': 'os' };
const bots = BOTS.map((b, i) => { const r = makeRobot(b.slug, b.short); r.info = b; r.state = 'idle'; r.wait = 1 + i * 0.4; r.route = []; r.spot = null; scene.add(r.root);
  if (b.slug === 'interest-bot') { const hs = SPOTS.theater.find((s) => s.host); if (hs) { place(r, hs); r.wait = 60; return r; } }
  const a = START[b.slug] || b.hang[0]; const LA = AREAS.lounge; const list = a === 'lounge' ? SPOTS.lounge.filter((s) => s.pose === 'sit' && Math.abs(s.x - LA.x) < 19 && Math.abs(s.z - LA.z) < 14).sort((p1, p2) => Math.hypot(p1.x - LA.x, p1.z - LA.z - 9) - Math.hypot(p2.x - LA.x, p2.z - LA.z - 9)) : (SPOTS[a] || SPOTS.plaza); const near = a === 'plaza' ? list.filter((s) => s.spawn) : list; const sp = near.find((s) => !s.taken) || list.find((s) => !s.taken) || SPOTS.plaza[i % SPOTS.plaza.length]; place(r, sp); startWait(r); if (a === 'plaza') r.wait = 25 + i * 4; return r; });
function place(r, sp) { if (r.spot) r.spot.taken = null; sp.taken = r; r.spot = sp; r.x = sp.x; r.z = sp.z; r.y = sp.y || 0; r.yaw = sp.yaw; r.pose = sp.pose; r.state = 'at'; r.wait = 8 + Math.random() * 20; }
function startWait(r) { r.wait = 50 + Math.random() * 70; }
function areaOf(x, z) { let best = 'plaza', bd = 1e9; for (const [k, a] of Object.entries(AREAS)) { if (k === 'plaza') continue; const d = Math.hypot(x - a.x, z - a.z); if (d < bd) { bd = d; best = k; } } const lim = { lounge: 24, games: 19, os: 16, chat: 17, news: 17, playground: 26, pickle: 12, theater: 17, optimus: 70, port: 64, branch: 18 }[best]; if (bd < lim) return best; if (x >= OPT.x0 - 4 && x <= OPT.x1 + 4 && z >= -96 && z <= 104) return 'optimus'; return 'plaza'; } // anywhere inside the Optimus Land district reads Optimus Land
function routeTo(r, sp) { const pts = []; const fa = areaOf(r.x, r.z), ta = areaOf(sp.x, sp.z);
  if (fa !== ta) { if (fa !== 'plaza') { if (INNER[fa]) pts.push(INNER[fa]); pts.push(AREAS[fa].door); }
    const a0 = Math.atan2(fa === 'plaza' ? r.x : AREAS[fa].door.x, fa === 'plaza' ? r.z : AREAS[fa].door.z), a1 = Math.atan2(ta === 'plaza' ? sp.x : AREAS[ta].door.x, ta === 'plaza' ? sp.z : AREAS[ta].door.z);
    let da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); const n = Math.ceil(Math.abs(da) / 0.9); for (let i = 0; i <= n; i++) { const a = a0 + da * i / Math.max(1, n); pts.push({ x: Math.sin(a) * 17.5, z: Math.cos(a) * 17.5 }); }
    if (ta !== 'plaza') { pts.push(AREAS[ta].door); if (INNER[ta]) pts.push(INNER[ta]); } }
  pts.push(sp); r.route = pts; r.state = 'walk'; r.pose = 'walk'; r.y = 0; r.stuck = 0; }
const TA = AREAS.theater; const inScreen = (x, z) => Math.abs(x - TA.x) < 14 && z < TA.z - 1 && z > TA.z - 12;
function theaterLegs(x, z) { const sx = x < TA.x ? -1 : 1; return [{ x: TA.x + sx * 11, z: TA.z + 1.4 }, { x: TA.x + sx * 11, z: TA.z - 2.6 }]; }
const _routeTo = routeTo; routeTo = function (r, sp) { _routeTo(r, sp); const R = r.route; const fin = R.pop(); const pre = [];
  if (inScreen(r.x, r.z)) pre.push(...theaterLegs(r.x, r.z).reverse()); const post = []; if (inScreen(fin.x, fin.z)) post.push(...theaterLegs(fin.x, fin.z)); if (fin.via) post.push(fin.via);
  r.route = [...pre, ...R, ...post, fin]; };
function presenceOf(slug) { return (UI.presence || []).find((p) => p.slug === slug && p.online); }
function pickNext(r) { const pr = presenceOf(r.info.slug); const SPOTMAP = { lounge: 'lounge', playground: 'playground', games: 'games', chat: 'chat', news: 'news', os: 'os', plaza: 'plaza', theater: 'theater' };
  let area = pr && pr.spot && SPOTMAP[pr.spot] && Math.random() < 0.75 ? SPOTMAP[pr.spot] : r.info.hang[(Math.random() * r.info.hang.length) | 0];
  const free = (SPOTS[area] || []).filter((s) => !s.taken); let sp = free[(Math.random() * free.length) | 0]; if (r.info.slug === 'interest-bot') { const hs = SPOTS.theater.find((s) => s.host && !s.taken); if (hs && Math.random() < 0.7) sp = hs; } if (!sp) { const fp = SPOTS.plaza.filter((s) => !s.taken); sp = fp[0]; } if (!sp) { r.wait = 5; return; }
  if (r.spot) r.spot.taken = null; sp.taken = r; r.spot = sp; routeTo(r, sp); }
// ---------------- pets (cameos): Luna (grey), Pi-rat (white, taupe hood, one eye), Snowie (white), Candy (schnauzer), Torty (desert tortoise)
const pets = [];
function addPet(id, x, z, yaw, o = {}) { const p = makePet(id, o); p.x = x; p.z = z; p.y = o.y || 0; p.yaw = yaw; p.home = { x, z, r: o.roam || 0 }; p.name = { luna: 'Luna', pirat: 'Pi-rat', snowie: 'Snowie', candy: 'Candy', torty: 'Torty' }[id]; p.line = o.line; scene.add(p.root); pets.push(p); return p; }
addPet('luna', -46.5, -56.8, 0, { s: 0.75, y: 0.62, line: 'Luna: "Best couch in the hub. I called it first."' });
addPet('pirat', -4, 52.6, PI, { s: 0.75, y: 0.45, line: 'Pi-rat: "Front row for the Tesla news, as always. One eye on every headline!"' });
{ const cs = DYN.cineSeat; addPet('snowie', cs.x, cs.z, PI, { s: 0.75, y: cs.y, line: 'Snowie: "Shh, the movie is starting! You can share my popcorn."' }); }
addPet('candy', -2.4, 10.6, 0, { s: 1.0, roam: 1.2, line: 'Candy: "Woof! Welcome to Bothub! Race you to the playground!"' });
addPet('torty', 3.6, 10.8, -0.4, { s: 1.0, roam: 0.8, line: 'Torty: "Welcome to Bothub! I know where all the best grass is."' });
addPet('luna', OPT.city.x + 7, OPT.city.z + 6, -2, { s: 0.75, line: 'Luna: "Optimus Land is so shiny! I can see my whiskers in the floor."' });
addPet('pirat', OPT.port.x + 20, OPT.port.z + 18, PI, { s: 0.75, line: 'Pi-rat: "Ahoy from the ship port! Try flying the hover ship!"' });
addPet('snowie', OPT.port.x - 20, OPT.port.z + 14, 0.5, { s: 0.75, line: 'Snowie: "These ships are bigger than my popcorn bucket!"' });
addPet('candy', OPT.city.x - 8, OPT.road.z + 8, 1, { s: 1.0, roam: 1.2, line: 'Candy: "Woof! I ran all the way across the bridge to Optimus Land!"' });
addPet('torty', OPT.branch.x + 6, OPT.branch.z + 14, 3, { s: 1.0, roam: 0.8, line: 'Torty: "Ratita Industries makes the fanciest gadgets."' });
// Optimus Land citizens: decorative bots placed tidily on sidewalks, plaza and port (static)
const citizens = [];
{ const LK = Object.keys(LOOKS).filter((k) => k !== 'david'); const spots = [];
  for (let i = 0; i < 14; i++) { const x = 164 + i * 14.5; if ([172, 222, 272, 322].some((q) => Math.abs(q - x) < 6)) continue; spots.push([x, 20 + (i % 2 ? 6.6 : -6.6), i % 2 ? PI : 0, i % 3 ? 'stand' : 'wave']); }
  for (let i = 0; i < 8; i++) { const x = 170 + i * 26; spots.push([x + 3, 56 + (i % 2 ? 6.4 : -6.4), i % 2 ? PI : 0, 'stand']); }
  for (let i = 0; i < 6; i++) { const an = i / 6 * PI * 2 + 0.3; spots.push([OPT.city.x + Math.cos(an) * 9.5, OPT.city.z + Math.sin(an) * 9.5, -an - PI / 2, i % 2 ? 'cheer' : 'stand']); }
  [[OPT.port.x - 2, OPT.port.z + 16, 0.4], [OPT.port.x + 12, OPT.port.z + 2, -1.2], [OPT.port.x + 30, OPT.port.z - 8, 2.2], [OPT.port.x - 26, OPT.port.z - 4, 1.0], [OPT.port.x + 40, OPT.port.z - 12, -2], [OPT.port.x - 8, OPT.port.z + 24, PI]].forEach(([x, z, yw]) => spots.push([x, z, yw, 'wave']));
  if (ODYN.dlcOwned) [[OPT.branch.x - 2, OPT.branch.z + 4.2, 0], [OPT.branch.x + 2, OPT.branch.z + 4.2, 0], [OPT.branch.x - 9, OPT.branch.z - 1, PI / 2], [OPT.branch.x + 5, OPT.branch.z + 5.2, PI], [OPT.branch.x + 7.6, OPT.branch.z + 5.2, PI]].forEach(([x, z, yw]) => spots.push([x, z, yw, 'stand']));
  for (const z of [-20, 56]) for (let i = 0; i < 9; i++) { const x = 168 + i * 23 + 5; if ([172, 222, 272, 322].some((q) => Math.abs(q - x) < 6)) continue; spots.push([x, z + (i % 2 ? 6.5 : -6.5), i % 2 ? PI : 0, i % 4 ? 'stand' : 'wave']); }
  [[OPT.port.x - 20, OPT.port.z + 12, 0.5], [OPT.port.x - 30, OPT.port.z + 18, -0.8], [OPT.port.x - 6, OPT.port.z - 16, 2.6], [OPT.port.x + 20, OPT.port.z + 20, PI], [OPT.port.x + 44, OPT.port.z + 9, -1.5], [OPT.port.x + 18, OPT.port.z + 27, PI], [OPT.port.x - 15, OPT.port.z + 23, 0], [OPT.port.x + 32, OPT.port.z - 10, 1], [OPT.port.x + 8, OPT.port.z + 12, 0.3]].forEach(([x, z, yw]) => spots.push([x, z, yw, 'stand']));
  [[248.9, -27.9, 0.3, 'stand'], [253.0, -27.8, -0.4, 'wave'], [240.6, -32.3, -1.9, 'stand'], [257.6, -36.9, 0.9, 'stand'], [264.2, -37.6, -1.2, 'wave'], [259.6, -45.6, -2.4, 'stand'], [261.4, -42.4, 0.6, 'wave']].forEach((c) => spots.push(c)); // port ground crew beside the apron service equipment
  spots.forEach(([x, z, yw, pose], i) => { const r = makeRobot(LK[i % LK.length], ''); r.x = x; r.z = z; r.y = 0; r.yaw = yw; r.pose = pose; r.tag.visible = false; r.noTag = true; scene.add(r.root); citizens.push(r);
    solid(x - 0.35, z - 0.35, x + 0.35, z + 0.35, 0, 1.8); }); }
// ---------------- pickleball rally ball for bots
const pb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), new THREE.MeshStandardMaterial({ color: 0xe6ff3b, roughness: 0.6 })); pb.castShadow = true; pb.visible = false; scene.add(pb);
// ---------------- HUD / triggers
let started = false, act = null;
function nearBot() { let best = null, bd = 2.4; for (const r of bots) { const d = Math.hypot(r.x - P.x, r.z - P.z); if (d < bd) { bd = d; best = r; } } return best; }
function nearTrig() { let best = null, bd = 1e9; for (const t of TRIG) { const d = Math.hypot(t.x - P.x, t.z - P.z); if (d < t.r && d < bd) { bd = d; best = t; } } return best; }
function nearPet() { for (const p of pets) if (Math.hypot(p.x - P.x, p.z - P.z) < 2.2) return p; return null; }
let OP = null;
function doAct() { if (!act) return; if (act.trig && OP && OP.act(act.trig) !== false && ['board', 'valve', 'dlclocked', 'ratinfo'].includes(act.trig.kind)) return; if (act.bot) return openChat('with-' + act.bot.info.slug); if (act.pet) return toast(act.pet.line);
  const t = act.trig; if (t.kind === 'os') openOS(); else if (t.kind === 'chat') openChat(t.arg); else if (t.kind === 'news') openNews(); else if (t.kind === 'game') openMini(t.arg, (tix, gm) => { S.tickets += tix; S.plays++; save(); updHud(); if (tix) toast('+' + tix + ' 🎟️ tickets'); }); else if (t.kind === 'prize') openShop(S, save, () => { buildMe(); updHud(); }); else if (t.kind === 'theater' || t.kind === 'picks') openNowShowing(); else if (t.kind === 'snack') toast('🍿 Fresh popcorn! Snowie already grabbed a bucket for the movie.'); }
TRIG.push({ x: DYN.prize.x, z: DYN.prize.z + 1.2, r: 1.8, label: '🎁 Prize shop', kind: 'prize' });
$('actBtn').addEventListener('click', doAct);
$('bOS').addEventListener('click', openOS); $('bChat').addEventListener('click', () => openChat('lounge')); $('bNews').addEventListener('click', openNews); $('bMap').addEventListener('click', openMap);
function updHud() { $('hTix').textContent = '🎟️ ' + S.tickets; }
updHud();
// ---------------- map + fast travel
function openMap() { closeAll(); $('mapOv').classList.add('on'); UI.open = 'mapOv'; document.body.classList.add('modal-open'); const cv = $('mapCv'), g = cv.getContext('2d'); const W2 = cv.width, H2 = cv.height, k = W2 / 260;
  const X = (x) => (x + 130) * k, Z = (z) => (z + 105) * k; g.fillStyle = '#4d9a3f'; g.fillRect(0, 0, W2, H2); g.strokeStyle = '#e7dcc8'; g.lineWidth = 4 * k;
  for (const a of Object.values(AREAS)) { g.beginPath(); g.moveTo(X(0), Z(0)); g.lineTo(X(a.door.x), Z(a.door.z)); g.stroke(); }
  const col = { theater: '#f472b6', plaza: '#e7dcc8', lounge: '#a78bfa', games: '#22d3ee', os: '#38bdf8', chat: '#2dd4bf', news: '#ef4444', playground: '#f59e0b', pickle: '#2563eb' };
  for (const [kk, a] of Object.entries(AREAS)) { g.fillStyle = col[kk]; g.beginPath(); g.arc(X(a.x), Z(a.z), (kk === 'plaza' ? 14 : 12) * k, 0, 7); g.fill(); g.fillStyle = '#0f172a'; g.font = '800 ' + Math.round(9 * k) + 'px system-ui'; g.textAlign = 'center'; g.fillText(a.name, X(a.x), Z(a.z) + 3 * k); }
  for (const r of bots) { g.fillStyle = '#' + r.look.eye.toString(16).padStart(6, '0'); g.beginPath(); g.arc(X(r.x), Z(r.z), 2.2 * k, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.strokeStyle = '#0ea5e9'; g.lineWidth = 2 * k; g.beginPath(); g.arc(X(P.x), Z(P.z), 3.4 * k, 0, 7); g.fill(); g.stroke();
  $('mapList').innerHTML = Object.entries(AREAS).map(([kk, a]) => '<button class="chip" data-a="' + kk + '">' + a.name + '</button>').join('');
  $('mapList').querySelectorAll('[data-a]').forEach((el) => el.addEventListener('click', () => { const d = AREAS[el.dataset.a].door; P.x = d.x; P.z = d.z + (el.dataset.a === 'plaza' ? 9 : 0); P.vy = 0; cam.snap = true; closeAll(); toast('Zoomed to ' + AREAS[el.dataset.a].name); })); }
// ---------------- live data: presence, lounge/feed for the TV, news for the wall
async function pullLive() { await refreshPresence(); for (const r of bots) { const pr = presenceOf(r.info.slug); setTag(r, pr ? '● online' + (pr.status && pr.status !== 'online' ? ' · ' + pr.status.slice(0, 16) : '') : null); }
  try { const [a, b] = await Promise.all([api('/api/chat?room=lounge'), api('/api/chat?room=feed')]); SCREENDATA.bots = [...(a.messages || []), ...(b.messages || [])].filter((m) => m.slug !== 'david').sort((x, y) => y.at - x.at); if (DYN.tv) { DYN.tv.draw(DYN.tv, 0); DYN.tv.tex.needsUpdate = true; } } catch (e) {}
  const on = (UI.presence || []).filter((p) => p.online).length; $('hOn').textContent = '🤖 ' + on + ' online'; }
async function pullNews() { await refreshNews(); SCREENDATA.news = UI.news; if (DYN.newsWall) { DYN.newsWall.draw(DYN.newsWall); DYN.newsWall.tex.needsUpdate = true; } }
// ---------------- title
$('playBtn').addEventListener('click', () => { $('title').classList.remove('on'); started = true; toast(isTouch ? 'Thumb-stick to walk · drag right side to look' : 'WASD to walk · drag to look · E to use'); });
pullLive(); pullNews(); initCinema(scene); setInterval(pullLive, 60000); setInterval(pullNews, 15 * 60000);
OP = initOptimusPlay({ P, S, save, me, cam, scene, TRIG, world, updHud: () => updHud() });
// ---------------- loop
let last = performance.now(), osT = 0, sec = 0; const DT = 0.05; const tmp = new THREE.Vector3();
function frame(now) { requestAnimationFrame(frame); let dt = Math.min(DT, (now - last) / 1000); last = now; if (document.hidden) return; sec += dt;
  const busy = !!UI.open || MG.on || !started;
  // player
  const mv = busy ? [0, 0] : readMove();
  if (ODYN.shipCol && ODYN.ship) { const s = ODYN.ship, c = Math.cos(s.rotation.y), n = Math.sin(s.rotation.y), ex = 5.9 * Math.abs(c) + 6.6 * Math.abs(n), ez = 5.9 * Math.abs(n) + 6.6 * Math.abs(c); const b = ODYN.shipCol; b.x0 = s.position.x - ex; b.x1 = s.position.x + ex; b.z0 = s.position.z - ez; b.z1 = s.position.z + ez; b.y0 = s.position.y - 0.3; b.y1 = s.position.y + 5.0; } // camera collider follows the hover ship wherever it flies or parks
  if (!OP.F.on && ODYN.boardTrig && ODYN.ship) { ODYN.boardTrig.x = ODYN.ship.position.x; ODYN.boardTrig.z = ODYN.ship.position.z + 4.2; } // board wherever the ship is parked
  if (OP.F.on) { if (!busy) OP.flyStep(dt, mv); else OP.flyStep(0.0001, [0, 0]); followShadow(P.x, P.y, P.z); }
  const fy = cam.moveYaw; const fx = Math.sin(fy), fz = Math.cos(fy); const rx = Math.cos(fy), rz = -Math.sin(fy);
  let vx = (fx * mv[1] - rx * mv[0]) * 6.2, vz = (fz * mv[1] - rz * mv[0]) * 6.2; const sp = Math.hypot(vx, vz);
  if (!OP.F.on) { P.x += vx * dt; P.z += vz * dt; } if (sp > 0.1) { let d = Math.atan2(vx, vz) - P.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); P.yaw += d * Math.min(1, dt * 12); }
  if (!OP.F.on) collide(P, 0.42, P.y + 0.3); P.x = clamp(P.x, -125, OPT.x1 - 2); P.z = clamp(P.z, P.y < -1.2 ? -134 : -98, 98); // underground secret corridors extend past the surface boundary
  const onTramp = DYN.tramp && Math.hypot(P.x - DYN.tramp.x, P.z - DYN.tramp.z) < DYN.tramp.r; const floorY = onTramp ? 0.7 : groundAt(P.x, P.z, P.y);
  if (!OP.F.on) OP.secretStep(dt);
  if (P.y < -12) { P.x = OPT.port.x - 50; P.z = OPT.port.z - 18; P.y = 0; P.vy = 0; }
  if (!busy && !OP.F.on && (edge('jump')) && !P.air) { P.vy = onTramp ? 11 : 6.5; P.air = true; }
  P.vy -= 20 * dt; P.y += P.vy * dt; if (P.y <= floorY) { if (onTramp && P.air && P.vy < -4) { P.vy = Math.min(13, -P.vy * 0.82); } else { P.y = floorY; P.vy = 0; P.air = false; } } else if (P.y > floorY + 0.05) P.air = true;
  me.x = P.x; me.z = P.z; me.y = P.y; me.yaw = P.yaw; me.pose = P.air && onTramp ? 'bounce' : sp > 0.5 && !OP.F.on ? 'walk' : 'stand'; animRobot(me, dt); me.tag.visible = false;
  cam.noOverhead = P.x > 182 && P.x < 210 && P.z > -41 && P.z < -17; // inside the Ratita branch: never tilt to an overhead view, pull in instead
  cam.asmView = Math.abs(Math.atan2(Math.sin(cam.yaw + PI / 2), Math.cos(cam.yaw + PI / 2))) < 0.75 && P.x > 198.6 && P.x < 203.4 && P.z > -37.6 && P.z < -29.6; // beside/behind the south-east display case, facing the assembly line: swing camera along the aisle
  if (P.x > 191 && P.x < 201 && P.z > -19.6 && P.z < -12.5 && Math.cos(cam.yaw) > 0.6 && !OP.F.on) { if (!cam.doorFar) { cam.doorFar = true; cam.want = 12.5; cam.snap = true; } } else if (cam.doorFar) { cam.doorFar = false; cam.want = 6.5; } // in front of the branch door looking in: pull back so the RATITA INDUSTRIES facade sign fits on screen
  if (!OP.F.on) { cam.update(dt, { x: P.x, y: P.y, z: P.z, yaw: P.yaw, speed: sp }, world); followShadow(P.x, Math.max(0, P.y), P.z); }
  if (me) me.root.visible = OP.F.on ? false : !(cam.cur < 1.3); // never show the inside of your own head when the camera is pushed in
  // bots
  for (const r of bots) { const d = Math.hypot(r.x - P.x, r.z - P.z); lodRobot(r, d);
    if (r.state === 'walk') { const tgt = r.route[0]; const dx = tgt.x - r.x, dz = tgt.z - r.z, dd = Math.hypot(dx, dz); const v = 2.6 * dt;
      if (dd < v + 0.05) { r.x = tgt.x; r.z = tgt.z; r.route.shift(); if (!r.route.length) place(r, r.spot); } else { const ox = r.x, oz = r.z; r.x += dx / dd * v; r.z += dz / dd * v; let a = Math.atan2(dx, dz) - r.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); r.yaw += a * Math.min(1, dt * 8);
        const fin = r.route[r.route.length - 1]; if (Math.hypot(fin.x - r.x, fin.z - r.z) > 1.3) { collide(r, 0.34, 0.3); const pd = Math.hypot(r.x - P.x, r.z - P.z); if (pd < 0.8 && pd > 1e-3) { r.x += (r.x - P.x) / pd * (0.8 - pd); r.z += (r.z - P.z) / pd * (0.8 - pd); } }
        const moved = Math.hypot(r.x - ox, r.z - oz); r.stuck = moved < v * 0.35 ? (r.stuck || 0) + dt : Math.max(0, (r.stuck || 0) - dt); if (r.stuck > 1.6) { r.stuck = 0; if (r.route.length > 1) r.route.shift(); else { r.x = tgt.x; r.z = tgt.z; } } } }
    else { r.wait -= dt; if (r.wait <= 0) pickNext(r);
      if (d < 3.2 && r.pose !== 'sit' && r.pose !== 'swing' && r.pose !== 'bounce') { let a = Math.atan2(P.x - r.x, P.z - r.z) - r.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); r.yaw += a * Math.min(1, dt * 4); r.pose = 'wave'; r.wait = Math.max(r.wait, 3); }
      else if (r.spot && r.pose === 'wave') r.pose = r.spot.pose;
      if (r.pose === 'swing' && r.spot.swing) { const s = r.spot.swing; const a = s.piv.rotation.z; r.x = s.x + Math.sin(a) * 2.2; r.y = 2.7 - Math.cos(a) * 2.2 - 0.45; r.z = s.z; r.yaw = PI / 2; }
      if (r.pose === 'bounce') r.y = 0.7 + Math.abs(Math.sin(r.t * 3.2)) * 1.3; }
    animRobot(r, dt); }
  for (const r of citizens) { const d = Math.hypot(r.x - P.x, r.z - P.z); r.root.visible = d < 90; if (d < 90) { lodRobot(r, d); animRobot(r, dt); r.tag.visible = false; } }
  // swings
  for (const s of DYN.swings) { const used = bots.some((r) => r.state === 'at' && r.spot && r.spot.swing === s); s.amp += ((used ? 0.55 : 0.04) - s.amp) * Math.min(1, dt * 0.6); s.ph += dt * 2.1; s.piv.rotation.z = Math.sin(s.ph) * s.amp; }
  // bots' pickleball rally
  { const pl = bots.filter((r) => r.state === 'at' && r.spot && SPOTS.pickle.includes(r.spot)); if (pl.length >= 2) { const a = pl[0], b = pl[1]; const k = (sec * 0.7) % 2, u = k < 1 ? k : 2 - k; pb.visible = true; pb.position.set(a.x + (b.x - a.x) * u, 0.9 + Math.sin(u * PI) * 2.2, a.z + (b.z - a.z) * u); } else pb.visible = false; }
  // pets (far ones hidden)
  for (const p of pets) { const d = Math.hypot(p.x - P.x, p.z - P.z); p.root.visible = d < (p.id === 'candy' || p.id === 'torty' ? 50 : 32); if (!p.root.visible) continue; if (p.home.r) { p.t2 = (p.t2 || 0) + dt; p.x = p.home.x + Math.sin(p.t2 * 0.25) * p.home.r; p.z = p.home.z + Math.sin(p.t2 * 0.18) * p.home.r * 0.6; p.yaw = Math.atan2(Math.cos(p.t2 * 0.25) * 0.25, Math.cos(p.t2 * 0.18) * 0.108); p.speed = p.id === 'torty' ? 0.3 : 1.2; } animPet(p, dt, d < 7 ? P : null); }
  if (DYN.pergola) { const pg = DYN.pergola; pg.g.visible = !(Math.abs(P.x - pg.x) < pg.hw && Math.abs(P.z - pg.z) < pg.hd); }
  tickCinema(dt, P);
  // screens (only redraw the OS wall when close)
  osT += dt; if (osT > 0.2 && DYN.os1 && Math.hypot(P.x - AREAS.os.x, P.z - AREAS.os.z) < 40) { osT = 0; DYN.os1.draw(DYN.os1, sec); DYN.os1.tex.needsUpdate = true; }
  // action prompt
  if (!busy) { const nb = nearBot(), t = nearTrig(), pt = nearPet(); act = t && (!nb || Math.hypot(t.x - P.x, t.z - P.z) < Math.hypot(nb.x - P.x, nb.z - P.z)) ? { trig: t, label: t.label } : nb ? { bot: nb, label: '💬 Chat with ' + nb.info.name } : pt ? { pet: pt, label: '🐾 Say hi to ' + pt.name } : null;
    $('actBtn').textContent = act ? act.label : ''; $('actBtn').classList.toggle('on', !!act); if (edge('act')) doAct(); $('hArea').textContent = '📍 ' + AREAS[areaOf(P.x, P.z)].name; }
  else $('actBtn').classList.remove('on');
  updateBlades(E.camera); render(dt); trackFps(dt, now);
}
requestAnimationFrame(frame);
window.addEventListener('beforeunload', save);
// test / debug hooks (used by the automated phone test)
window.__bh = { P, bots, pets, S, cam, AREAS, shop: () => openShop(S, save, () => { buildMe(); updHud(); }), cine: () => openNowShowing(), me: () => me, tp: (k) => { const d = AREAS[k].door; P.x = d.x; P.z = d.z; cam.snap = true; }, go: (x, z, yaw, pitch) => { P.x = x; P.z = z; cam.yaw = yaw; if (pitch != null) cam.pitch = pitch; cam.snap = true; }, look: (yaw, pitch) => { cam.yaw = yaw; if (pitch != null) cam.pitch = pitch; }, start: () => $('playBtn').click(),
  info: () => { const ri = E.renderer.info; ri.autoReset = false; ri.reset(); E.renderer.render(scene, E.camera); const calls = ri.render.calls, tris = ri.render.triangles; ri.autoReset = true; let verts = 0; scene.traverse((o) => { if (o.geometry && o.geometry.attributes.position) verts += o.geometry.attributes.position.count; }); return ({ calls, tris, verts, geos: E.renderer.info.memory.geometries, tex: E.renderer.info.memory.textures, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, pr: E.pixelRatio, fps: E.lastFps }); } };
