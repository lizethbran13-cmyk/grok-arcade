// Bothub Cinema: poster wall (real 3D frames sized to each image's own aspect — never stretched), the screening-room
// screen that cycles poster art, tap-a-poster cards and the "Now Showing, picked by Interest Bot" sheet.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './geo.js';
import { sign } from './kit.js';
import { E } from './engine.js';
import { API } from './config.js';
import { api, show, openChat } from './ui.js';
import { DYN, AREAS } from './world.js';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const CINE = { items: [], picks: [], meshes: [], imgs: new Map(), idx: 0, t: 0, ready: false };
const src = (it) => (it.proxied ? API + it.img : it.img);
function loadImg(it) { if (CINE.imgs.has(it.id)) return CINE.imgs.get(it.id);
  const p = new Promise((ok) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; let done = false; const fin = (v) => { if (!done) { done = true; ok(v); } };
    im.onload = () => fin(im.naturalWidth > 10 ? im : null); im.onerror = () => fin(null); setTimeout(() => fin(null), 12000); im.src = src(it); });
  CINE.imgs.set(it.id, p); return p; }
const FRAME = new RoundedBoxGeometry(1, 1, 1, 2, 0.04), PLANE = new THREE.PlaneGeometry(1, 1);
const frameMat = new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.7, roughness: 0.35 }), backMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
export async function initCinema(scene) {
  try { const j = await api('/api/theater'); if (!j.ok) return; CINE.items = j.items || []; CINE.picks = j.picks || []; } catch (e) { return; }
  const W = DYN.posterWall; if (!W) return; const want = CINE.items.slice(0, 14);
  const loaded = await Promise.all(want.map((it) => loadImg(it).then((im) => ({ it, im }))));
  // lay out left to right: every frame is exactly the image's aspect (fit the frame to the picture)
  let x = W.x0; const gap = 0.32, H = W.h;
  for (const { it, im } of loaded) { if (!im) continue; const a = im.naturalWidth / im.naturalHeight; let h = H, w = h * a; if (w > 3.4) { w = 3.4; h = w / a; } if (x + w > W.x1) continue;
    const cx = x + w / 2; x += w + gap;
    const tex = new THREE.Texture(im); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
    const g = new THREE.Group(); g.position.set(cx, W.y + (H - h) / 2 - 0.0, W.z);
    const fr = new THREE.Mesh(FRAME, frameMat); fr.scale.set(w + 0.16, h + 0.16, 0.1); fr.position.z = 0.05; fr.castShadow = true; g.add(fr);
    const bk = new THREE.Mesh(PLANE, backMat); bk.scale.set(w + 0.02, h + 0.02, 1); bk.position.z = 0.101; g.add(bk);
    const pl = new THREE.Mesh(PLANE, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.28 })); pl.scale.set(w, h, 1); pl.position.z = 0.104; pl.userData.item = it; g.add(pl);
    const tg = sign(it.title.length > 26 ? it.title.slice(0, 25) + '…' : it.title, Math.max(1.2, w), 0.26, { bg: '#111827', border: false, glow: 0.5 }); tg.position.set(0, -h / 2 - 0.3, 0.06); g.add(tg);
    scene.add(g); CINE.meshes.push(pl); }
  CINE.ready = true; DYN.cineDraw = drawScreen; drawNow();
  // tap a poster -> card
  const cv = E.renderer.domElement; let down = null; const ray = new THREE.Raycaster(), v = new THREE.Vector2();
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  cv.addEventListener('pointerup', (e) => { if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10 || performance.now() - down.t > 450) return; const r = cv.getBoundingClientRect(); v.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(v, E.camera); ray.far = 30; const hit = ray.intersectObjects(CINE.meshes, false)[0]; if (hit) openPoster(hit.object.userData.item); });
}
function drawNow() { const s = DYN.cine; if (!s) return; drawScreen(s); s.tex.needsUpdate = true; }
let cur = null;
function drawScreen(s) { const g = s.g, W = s.c.width, H = s.c.height; const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0b0f19'); bg.addColorStop(1, '#3b0764'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const it = cur && cur.it; if (!it) { g.fillStyle = '#fde68a'; g.font = '900 72px system-ui'; g.textAlign = 'center'; g.fillText('BOTHUB CINEMA', W / 2, H / 2); return; }
  if (cur.im) { const a = cur.im.naturalWidth / cur.im.naturalHeight; let h = H - 80, w = h * a; if (w > W * 0.55) { w = W * 0.55; h = w / a; } g.drawImage(cur.im, 40, (H - h) / 2, w, h); var tx = 40 + w + 50; } else var tx = 60;
  g.textAlign = 'left'; g.fillStyle = '#f9a8d4'; g.font = '800 30px system-ui'; g.fillText(it.source === 'Interest Bot' ? '⭐ INTEREST BOT PICK' : 'NOW SHOWING · ' + String(it.kind || '').toUpperCase(), tx, 110);
  g.fillStyle = '#fff'; g.font = '900 54px system-ui'; const words = String(it.title).split(' '); let line = '', y = 185; for (const wd of words) { const tst = line ? line + ' ' + wd : wd; if (g.measureText(tst).width > W - tx - 40 && line) { g.fillText(line, tx, y); y += 62; line = wd; if (y > 330) break; } else line = tst; } if (y <= 330) g.fillText(line, tx, y);
  g.fillStyle = '#cbd5e1'; g.font = '600 30px system-ui'; g.fillText([it.genre, it.release, it.rating].filter(Boolean).join(' · '), tx, Math.min(y, 330) + 60); }
// call every frame; cycles every 8 s while you're near the cinema
export function tickCinema(dt, P) { if (!CINE.ready || !CINE.items.length) return; if (Math.hypot(P.x - AREAS.theater.x, P.z - AREAS.theater.z) > 40) return; CINE.t -= dt; if (CINE.t > 0) return; CINE.t = 8; const it = CINE.items[CINE.idx++ % CINE.items.length];
  loadImg(it).then((im) => { cur = { it, im }; drawNow(); }); }
// ---------------------------------------------------------------- overlays
function when(it) { return [it.kind, it.genre, it.release ? (it.source === 'Interest Bot' ? 'picked ' : 'released ') + it.release : '', it.rating].filter(Boolean).map(esc).join(' · '); }
export function openPoster(it) { show('cineOv'); $('cineTitle').textContent = '🎬 ' + it.title;
  $('cineBody').innerHTML = '<div class="pcard"><img class="pimg" src="' + esc(src(it)) + '" alt="' + esc(it.title) + '"><div><h3>' + esc(it.title) + '</h3>' + (it.by && it.by !== it.title ? '<p class="muted">' + esc(it.by) + '</p>' : '') + '<p class="muted">' + when(it) + '</p>' + (it.summary ? '<p>' + esc(it.summary) + '</p>' : '') +
    (it.link ? '<a class="go" target="_blank" rel="noopener" href="' + esc(it.link) + '">Open link</a>' : '') + '<button class="go alt" id="cineAll">All posters</button></div></div><small class="src">' + esc(it.source || '') + '</small>';
  $('cineAll').onclick = () => openNowShowing(); }
export async function openNowShowing() { show('cineOv'); $('cineTitle').textContent = '🎬 Bothub Cinema';
  if (!CINE.items.length) { try { const j = await api('/api/theater'); CINE.items = j.items || []; CINE.picks = j.picks || []; } catch (e) {} }
  const picks = CINE.picks; const box = $('cineBody');
  box.innerHTML = '<h3>⭐ Now Showing, picked by Interest Bot</h3>' + (picks.length ? picks.map((p) => '<div class="msg bot"><b>' + esc(p.title || 'Interest Bot') + '</b><p>' + esc(p.text) + '</p>' + (p.link ? '<a target="_blank" rel="noopener" href="' + esc(p.link) + '">link</a>' : '') + '</div>').join('') : '<p class="muted">No picks yet. Interest Bot posts picks in the Theater chat room when it checks in.</p>') +
    '<button class="go alt" id="cineChat">💬 Theater chat</button><h3>🎞️ Top movies & shows</h3><div class="pgrid">' + CINE.items.map((it, i) => '<button class="pth" data-i="' + i + '"><img loading="lazy" src="' + esc(src(it)) + '" alt=""><span>' + esc(it.title) + '</span></button>').join('') + '</div>' +
    '<small class="src">Posters from the Apple TV top charts (kid-friendly ratings only: G, PG, PG-13, TV-Y to TV-PG) plus Interest Bot\'s picks. Refreshed every couple of hours.</small>';
  $('cineChat').onclick = () => openChat('theater'); box.querySelectorAll('[data-i]').forEach((b) => b.onclick = () => openPoster(CINE.items[+b.dataset.i])); }
