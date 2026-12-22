// Bothub world: one connected park of 7 areas around a central plaza. Static props are baked into chunked, vertex-coloured
// batches (a handful of draw calls per 40 m chunk, culled per chunk); repeated scenery (trees, lamps, bushes, benches) is instanced.
import * as THREE from 'three';
import { Batch, G, solid, sign, PI } from './kit.js';
import { Builder, P, blob, RoundedBoxGeometry } from './geo.js';
const RB1 = new RoundedBoxGeometry(1, 1, 1, 1, 0.12), RB2 = new RoundedBoxGeometry(1, 1, 1, 2, 0.1), SPT = new THREE.SphereGeometry(1, 9, 6);
const rbG = (w, h, d) => { const m = Math.max(w, h, d), mn = Math.min(w, h, d); return m < 0.45 || mn < 0.3 ? RB1 : m < 1.6 || mn < 0.9 ? RB2 : P.rboxS; };
import { MATS } from './mats.js';
import { cosmeticGeo, COSMETICS } from './robots.js';
import { rcyl, lathe, torus, cone, capsule, leaf, star, heart } from './shapes.js';
export const AREAS = {
  plaza: { name: 'Bot Plaza', x: 0, z: 0, door: { x: 0, z: 0 } },
  lounge: { name: 'Bot Lounge', x: -40, z: -50, door: { x: -40, z: -31 } },
  games: { name: 'Game Corner', x: 34, z: -50, door: { x: 34, z: -35 } },
  os: { name: 'Personal OS Tower', x: 80, z: -4, door: { x: 66, z: -4 } },
  chat: { name: 'Chat Corner', x: 46, z: 46, door: { x: 34, z: 34 } },
  news: { name: 'Tesla News Wall', x: -4, z: 58, door: { x: -4, z: 40 } },
  playground: { name: 'Playground', x: -74, z: 34, door: { x: -52, z: 22 } },
  pickle: { name: 'Pickleball Court', x: -88, z: -16, door: { x: -70, z: -10 } },
  theater: { name: 'Bothub Cinema', x: 0, z: -70, door: { x: 0, z: -55.5 } },
};
export const SPOTS = { lounge: [], games: [], os: [], chat: [], news: [], playground: [], plaza: [], pickle: [], theater: [] };
export const TRIG = []; // interactive points {x,z,r,label,kind,arg}
export const DYN = { swings: [], screens: [], water: null, tramp: null };
const W = { b: null };
// local -> world transform helper for rotated props
function T(ox, oz, yaw = 0, oy = 0) { const cs = Math.cos(yaw), sn = Math.sin(yaw), b = W.b;
  const wx = (x, z) => ox + x * cs + z * sn, wz = (x, z) => oz - x * sn + z * cs;
  const o = {
    add(bk, g, c, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy, sz, em = 0) { b.add(bk, g, c, wx(x, z), oy + y, wz(x, z), rx, ry + yaw, rz, sx, sy == null ? sx : sy, sz == null ? sx : sz, em); return o; },
    box(bk, c, x, y, z, w, h, d, ry = 0, em = 0) { return o.add(bk, G.box, c, x, y + h / 2, z, 0, ry, 0, w, h, d, em); },
    rb(bk, c, x, y, z, w, h, d, ry = 0, em = 0) { return o.add(bk, rbG(w, h, d), c, x, y + h / 2, z, 0, ry, 0, w, h, d, em); },
    rbb(bk, c, x, y, z, w, h, d, ry = 0, em = 0) { return o.add(bk, P.rbox, c, x, y + h / 2, z, 0, ry, 0, w, h, d, em); },
    cyl(bk, c, x, y, z, r, h, em = 0) { return o.add(bk, G.cyl, c, x, y + h / 2, z, 0, 0, 0, r, h, r, em); },
    sph(bk, c, x, y, z, sx, sy, sz, em = 0) { return o.add(bk, Math.max(sx, sy || 0, sz || 0) < 0.2 ? SPT : P.sphereLo, c, x, y, z, 0, 0, 0, sx, sy == null ? sx : sy, sz == null ? sx : sz, em); },
    solid(x, z, w, d, h = 2.5, tag) { const q = Math.abs(Math.round(yaw / (PI / 2))) % 2 === 1; const W2 = q ? d : w, D2 = q ? w : d; const cx = wx(x, z), cz = wz(x, z); return solid(cx - W2 / 2, cz - D2 / 2, cx + W2 / 2, cz + D2 / 2, 0, h, null, tag); },
    pt(x, z) { return { x: wx(x, z), z: wz(x, z) }; }, yaw,
  }; return o; }
const spot = (area, x, z, yaw, pose, y = 0) => SPOTS[area].push({ x, z, yaw, pose, y, taken: null });
// ---------------------------------------------------------------- props
function couch(t, x, z, c, len = 2.4) { t.rb('f', c, x, 0.2, z, len, 0.42, 0.95).rb('f', c, x, 0.4, z - 0.38, len, 0.75, 0.26).rb('f', c, x - len / 2 + 0.12, 0.35, z, 0.26, 0.5, 0.95).rb('f', c, x + len / 2 - 0.12, 0.35, z, 0.26, 0.5, 0.95);
  const n = Math.max(2, Math.round(len / 0.9)); for (let i = 0; i < n; i++) { const px = x - len / 2 + 0.3 + (i + 0.5) * (len - 0.6) / n; t.rb('f', c, px, 0.58, z + 0.05, (len - 0.7) / n - 0.05, 0.16, 0.72); t.rb('f', i % 2 ? 0xfde68a : 0xffffff, px, 0.7, z - 0.25, 0.38, 0.34, 0.12, 0.1); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.cyl('x', 0x3f3f46, x + sx * (len / 2 - 0.15), 0, z + sz * 0.35, 0.04, 0.2); }
function coffeeTable(t, x, z) { t.add('g', rcyl(0.55, 0.08, 0.03, 32), 0x8b5a2b, x, 0.4, z).cyl('x', 0x52525b, x, 0, z, 0.06, 0.42).add('g', rcyl(0.3, 0.04, 0.02, 24), 0x52525b, x, 0, z);
  t.add('g', lathe([[0, 0], [0.07, 0], [0.08, 0.1], [0.06, 0.11]], 16, 'mug'), 0xf43f5e, x + 0.2, 0.48, z).add('g', rcyl(0.12, 0.04, 0.02, 20), 0xfacc15, x - 0.15, 0.48, z + 0.1); }
function beanbag(t, x, z, c) { t.add('f', blob(Math.abs(x * 7 + z) | 0, 0.08, 2), c, x, 0.32, z, 0, 0, 0, 0.55, 0.34, 0.55); }
function plantPot(t, x, z, s = 1) { t.add('g', lathe([[0, 0], [0.22, 0], [0.28, 0.45], [0.3, 0.5], [0, 0.5]], 24, 'pot'), 0xe7e5e4, x, 0, z, 0, 0, 0, s, s, s);
  for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; t.add('g', leaf(), i % 2 ? 0x16a34a : 0x22c55e, x + Math.cos(a) * 0.08 * s, 0.45 * s, z + Math.sin(a) * 0.08 * s, -0.5, -a + PI / 2, 0, 0.55 * s, 0.75 * s, 0.55 * s); } }
function floorLamp(t, x, z) { t.cyl('x', 0x27272a, x, 0, z, 0.18, 0.04).cyl('x', 0x52525b, x, 0, z, 0.025, 1.6).add('f', lathe([[0.12, 0], [0.24, 0.3], [0.23, 0.31], [0.11, 0.01]], 24, 'shade'), 0xfef3c7, x, 1.5, z).sph('l', 0xfff1c2, x, 1.55, z, 0.09, 0.09, 0.09, 1.2); }
function arcadeCab(t, x, z, c, sc, ry = 0) { const q = T(t.pt(x, z).x, t.pt(x, z).z, t.yaw + ry);
  q.rb('g', c, 0, 0, 0, 0.8, 1.15, 0.75).rb('g', c, 0, 1.1, -0.1, 0.8, 0.9, 0.55).add('g', P.rboxS, 0x0b1020, 0, 1.55, 0.18, -0.25, 0, 0, 0.66, 0.55, 0.06).add('l', P.rboxS, sc, 0, 1.55, 0.2, -0.25, 0, 0, 0.58, 0.47, 0.04, 0.6)
   .rb('g', 0x111827, 0, 1.05, 0.33, 0.78, 0.12, 0.32).sph('g', 0xef4444, -0.15, 1.2, 0.38, 0.05).sph('g', 0x3b82f6, 0.05, 1.2, 0.4, 0.035).sph('g', 0xfacc15, 0.15, 1.2, 0.4, 0.035)
   .rb('l', sc, 0, 2.05, 0.05, 0.8, 0.22, 0.55, 0, 0.4); q.solid(0, 0, 0.9, 0.85, 2.2); }
function stool(t, x, z, c) { t.cyl('x', 0x71717a, x, 0, z, 0.03, 0.75).add('g', rcyl(0.2, 0.08, 0.03, 24), c, x, 0.75, z).add('x', P.torus, 0x71717a, x, 0.35, z, PI / 2, 0, 0, 0.17, 0.17, 0.1); }
function chair(t, x, z, c, ry) { const q = T(t.pt(x, z).x, t.pt(x, z).z, t.yaw + ry); q.rb('g', c, 0, 0.42, 0, 0.45, 0.06, 0.45).rb('g', c, 0, 0.45, -0.2, 0.45, 0.45, 0.05); for (const a of [-1, 1]) for (const b of [-1, 1]) q.cyl('x', 0x52525b, a * 0.18, 0, b * 0.18, 0.02, 0.43); }
function roundTable(t, x, z, top = 0xf5f5f4) { t.add('g', rcyl(0.5, 0.06, 0.025, 28), top, x, 0.72, z).cyl('x', 0x3f3f46, x, 0, z, 0.05, 0.74).add('x', rcyl(0.28, 0.04, 0.02, 20), 0x3f3f46, x, 0, z); }
function umbrella(t, x, z, c) { t.cyl('x', 0xd4d4d8, x, 0, z, 0.03, 2.4).add('f', cone(16), c, x, 2.15, z, 0, 0, 0, 1.4, 0.5, 1.4).sph('g', 0xffffff, x, 2.68, z, 0.06); }
function bookshelf(t, x, z, ry = 0) { const q = T(t.pt(x, z).x, t.pt(x, z).z, t.yaw + ry); q.rb('m', 0x92400e, 0, 0, 0, 1.6, 2, 0.4); const cs = [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15, 0xa855f7, 0xf97316];
  for (let s = 0; s < 4; s++) { q.box('m', 0x78350f, 0, 0.08 + s * 0.48, 0.03, 1.5, 0.04, 0.36); for (let i = 0; i < 9; i++) q.rb('m', cs[(i * 7 + s * 3) % 6], -0.64 + i * 0.16, 0.12 + s * 0.48, 0.05, 0.12, 0.28 + ((i * 13 + s) % 4) * 0.03, 0.26); } q.solid(0, 0, 1.7, 0.5, 2.1); }
function bench(t, x, z, ry = 0, sitArea) { const q = T(t.pt(x, z).x, t.pt(x, z).z, t.yaw + ry); for (let i = 0; i < 4; i++) q.rb('m', 0xb45309, 0, 0.45, -0.18 + i * 0.12, 1.8, 0.05, 0.1); for (let i = 0; i < 2; i++) q.rb('m', 0xb45309, 0, 0.62 + i * 0.14, -0.27, 1.8, 0.1, 0.05);
  for (const a of [-0.75, 0.75]) { q.rb('x', 0x27272a, a, 0, 0, 0.08, 0.45, 0.5); q.rb('x', 0x27272a, a, 0.45, -0.27, 0.08, 0.45, 0.06); } q.solid(0, 0, 1.9, 0.6, 0.9);
  if (sitArea) for (const s of [-0.45, 0.45]) { const p = q.pt(s, 0.05); spot(sitArea, p.x, p.z, t.yaw + ry, 'sit', 0); } }
// ---------------------------------------------------------------- buildings: walls with real door gaps, colliders, roof, inner lights
function walls(cx, cz, w, d, h, wall, opts) { const t = T(cx, cz, 0), th = 0.3, doors = opts.doors || {};
  const run = (name, alongX, fixed, len) => { const dr = doors[name]; const segs = dr ? [[-len / 2, dr[0] - dr[1] / 2], [dr[0] + dr[1] / 2, len / 2]] : [[-len / 2, len / 2]];
    for (const [a, b] of segs) { if (b - a < 0.05) continue; const m = (a + b) / 2, L = b - a; const mx = alongX ? m : fixed, mz = alongX ? fixed : m; const sw = alongX ? L : th, sd = alongX ? th : L;
      if (opts.glass) { t.box('e', 0xcfeaff, mx, 0.5, mz, alongX ? L : 0.1, h - 1.1, alongX ? 0.1 : L); t.box('x', opts.trim || 0x334155, mx, 0, mz, sw, 0.5, sd); t.box('x', opts.trim || 0x334155, mx, h - 0.6, mz, sw, 0.6, sd);
        for (let k = Math.ceil(a / 3.2); k * 3.2 <= b; k++) t.box('x', opts.trim || 0x334155, alongX ? k * 3.2 : fixed, 0, alongX ? fixed : k * 3.2, 0.14, h, 0.14); }
      else { t.box('w', wall, mx, 0, mz, sw, h, sd); t.box('m', opts.trim || 0x475569, mx, 0, mz, alongX ? L : th + 0.06, 0.32, alongX ? th + 0.06 : L); }
      const p0 = t.pt(mx, mz); solid(p0.x - sw / 2, p0.z - sd / 2, p0.x + sw / 2, p0.z + sd / 2, 0, h); }
    if (dr) { const mx = alongX ? dr[0] : fixed, mz = alongX ? fixed : dr[0]; t.box('m', opts.trim || 0x475569, mx, h - 0.55, mz, alongX ? dr[1] + 0.2 : th + 0.12, 0.55, alongX ? th + 0.12 : dr[1] + 0.2); } };
  run('n', true, -d / 2, w); run('s', true, d / 2, w); run('w', false, -w / 2, d); run('e', false, w / 2, d);
  // floor + roof (roof is a collider only for the camera, high above the player's head)
  t.box('m', opts.floor || 0xd6d3d1, 0, 0, 0, w, 0.06, d); t.box('w', opts.roof || 0xe5e7eb, 0, h, 0, w + 0.8, 0.35, d + 0.8); t.box('m', opts.trim || 0x475569, 0, h + 0.35, 0, w + 1.0, 0.2, d + 1.0);
  const r = solid(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, h, h + 0.6); r.roof = true;
  // ceiling lights
  for (let i = -w / 2 + 4; i <= w / 2 - 4; i += 6) for (let j = -d / 2 + 4; j <= d / 2 - 4; j += 6) t.add('l', SPT, 0xfff6dd, i, h - 0.05, j, 0, 0, 0, 0.5, 0.06, 0.5, 0.8);
  const L = new THREE.PointLight(opts.light || 0xffe7c2, 30, Math.max(w, d) * 1.1, 1.6); L.position.set(cx, h - 1, cz); W.scene.add(L);
  return t; }
// ---------------------------------------------------------------- big screen canvas (plane matches canvas aspect exactly)
function screen(x, y, z, ry, wpx, hpx, worldW, draw, name) { const c = document.createElement('canvas'); c.width = wpx; c.height = hpx; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldW * hpx / wpx), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry; W.scene.add(m);
  const s = { name, c, g: c.getContext('2d'), tex, mesh: m, draw }; draw(s, 0); tex.needsUpdate = true; DYN.screens.push(s); return s; }
// ---------------------------------------------------------------- instanced scenery
function instanced(builderFn, list, bucket = 'g', shadow = true) { const b = new Builder(); builderFn(b); const g = b.build(); const m = new THREE.InstancedMesh(g, MATS[bucket], list.length); const o = new THREE.Object3D();
  list.forEach((p, i) => { o.position.set(p[0], p[1] || 0, p[2]); o.rotation.set(0, p[3] || 0, 0); o.scale.setScalar(p[4] || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); W.scene.add(m); return m; }

export function buildWorld(scene) {
  W.scene = scene; const b = W.b = new Batch(40); const g = T(0, 0, 0);
  // ---------- ground: lawn, paths, plaza
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 210, 1, 1), new THREE.MeshStandardMaterial({ color: 0x5fae4c, roughness: 0.95 })); ground.rotation.x = -PI / 2; ground.receiveShadow = true; scene.add(ground);
  g.add('m', rcyl(16, 0.08, 0.04, 64), 0xe7dcc8, 0, 0, 0); g.add('m', P.torus, 0xc4b59a, 0, 0.06, 0, PI / 2, 0, 0, 16, 16, 0.4);
  for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; g.add('m', G.box, i % 2 ? 0xd9ccb4 : 0xcfc0a4, Math.cos(a) * 12, 0.09, Math.sin(a) * 12, 0, -a, 0, 3.0, 0.02, 0.5); }
  const path = (x0, z0, x1, z1, w = 4) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); g.add('m', G.box, 0xd6c7aa, (x0 + x1) / 2, 0.05, (z0 + z1) / 2, 0, a, 0, w, 0.06, L); g.add('m', G.box, 0xb8a888, (x0 + x1) / 2, 0.03, (z0 + z1) / 2, 0, a, 0, w + 0.5, 0.04, L);
    const lamps = []; const n = Math.floor(L / 12); for (let i = 1; i < n; i++) { const k = i / n; const px = x0 + (x1 - x0) * k, pz = z0 + (z1 - z0) * k; const nx = Math.cos(a) * (w / 2 + 1.2), nz = -Math.sin(a) * (w / 2 + 1.2); lamps.push([px + nx, 0, pz + nz], [px - nx, 0, pz - nz]); } return lamps; };
  const LAMPS = [];
  for (const k of ['lounge', 'games', 'os', 'chat', 'news', 'playground', 'pickle', 'theater']) { const d = AREAS[k].door; const a = Math.atan2(d.x, d.z); LAMPS.push(...path(Math.sin(a) * 15, Math.cos(a) * 15, d.x, d.z)); }
  // ---------- plaza: fountain, welcome arch, planters
  g.add('g', lathe([[0, 0], [4.2, 0], [4.4, 0.55], [4.0, 0.6], [3.8, 0.2], [0, 0.2]], 64, 'fount'), 0xe2e8f0, 0, 0, 0); g.add('e', rcyl(3.85, 0.42, 0.05, 64), 0x7dd3fc, 0, 0.12, 0);
  g.add('g', lathe([[0, 0], [0.6, 0], [0.5, 1.4], [1.6, 1.6], [1.6, 1.75], [0.3, 1.8], [0.25, 2.8], [0.8, 3.0], [0.8, 3.1], [0, 3.15]], 48, 'fount2'), 0xf1f5f9, 0, 0.1, 0);
  g.add('l', P.sphereLo, 0x7c3aed, 0, 3.6, 0, 0, 0, 0, 0.5, 0.5, 0.5, 1.4); g.add('x', P.torus, 0x94a3b8, 0, 3.6, 0, PI / 2, 0, 0, 0.75, 0.75, 0.1); solid(-4.3, -4.3, 4.3, 4.3, 0, 1.2);
  DYN.water = true;
  { const t = T(0, 15.5, 0); for (const sx of [-1, 1]) { t.add('g', rcyl(0.5, 5.4, 0.15, 32), 0x7c3aed, sx * 4.2, 0, 0); t.sph('l', 0x22d3ee, sx * 4.2, 5.6, 0, 0.45, 0.45, 0.45, 1.3); t.solid(sx * 4.2, 0, 1.0, 1.0, 5); }
    t.add('g', torus(0.18, 48, PI), 0x7c3aed, 0, 5.0, 0, 0, 0, 0, 4.2, 1.6, 1.6); const s = sign('BOTHUB', 4.4, 1.1, { bg: '#1e1b4b', border: '#22d3ee', glow: 0.7 }); s.position.set(0, 6.2, 0.05); s.rotation.y = PI; scene.add(s); const s2 = s.clone(); s2.rotation.y = 0; s2.position.z = -0.05; s2.position.set(0, 6.2, 15.45); scene.add(s2); s.position.set(0, 6.2, 15.55); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + PI / 8; if (Math.abs(Math.sin(a)) < 0.3 && Math.cos(a) > 0) continue; const x = Math.cos(a) * 9, z = Math.sin(a) * 9;
    g.add('g', rcyl(1.1, 0.6, 0.12, 32), 0xd6d3d1, x, 0, z); for (let f = 0; f < 10; f++) { const fa = f / 10 * PI * 2; g.sph('g', [0xf43f5e, 0xfacc15, 0xa855f7, 0xffffff][f % 4], x + Math.cos(fa) * 0.6, 0.72, z + Math.sin(fa) * 0.6, 0.13); } g.sph('g', 0x15803d, x, 0.62, z, 0.85, 0.3, 0.85); solid(x - 1.1, z - 1.1, x + 1.1, z + 1.1, 0, 0.7); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + PI / 4; bench(g, Math.cos(a) * 13.5, Math.sin(a) * 13.5, -a - PI / 2, 'plaza'); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; spot('plaza', Math.cos(a) * 6.5, Math.sin(a) * 6.5, -a + PI / 2, 'stand'); }
  for (const [x, z] of [[-5.2, 9.2], [-2.6, 7.6], [0.2, 6.9], [2.8, 7.6], [5.4, 9.2], [-6.8, 11.8], [6.8, 11.8]]) { spot('plaza', x, z, Math.atan2(-x * 0.3, 13.5 - z), 'stand'); SPOTS.plaza[SPOTS.plaza.length - 1].spawn = true; }
  // welcome kiosk (chat) at plaza
  kiosk(g, 7.5, 5.5, -PI * 0.75, 'lounge');
  // ---------- LOUNGE (glass pavilion)
  { const A = AREAS.lounge, w = 40, d = 30, h = 6; const t = walls(A.x, A.z, w, d, h, 0xf1f5f9, { glass: true, doors: { s: [0, 5], e: [6, 4] }, floor: 0xd8c3a5, roof: 0xf8fafc, trim: 0x312e81, light: 0xffe4c4 });
    const s = sign('BOT LOUNGE', 6, 1.2, { bg: '#312e81', border: '#f0abfc' }); s.position.set(A.x, h + 1.3, A.z + d / 2 + 0.5); scene.add(s);
    // rugs + 3 couch pits
    const pits = [[-10, -4, 0xa855f7], [6, -4, 0x0ea5e9], [-2, 7, 0xf97316]];
    for (const [px, pz, c] of pits) { t.add('f', rcyl(3.6, 0.03, 0.02, 48), (new THREE.Color(c)).multiplyScalar(0.55).getHex(), px, 0.06, pz);
      const q = T(A.x + px, A.z + pz, 0); couch(q, 0, -2.2, c, 3.2); q.solid(0, -2.3, 3.3, 1.0, 0.9); for (const s2 of [-1, 0, 1]) spot('lounge', q.pt(s2 * 0.95, -1.95).x, q.pt(s2 * 0.95, -1.95).z, 0, 'sit');
      const q2 = T(A.x + px - 2.4, A.z + pz, PI / 2); couch(q2, 0, 0, c, 2.4); q2.solid(0, 0, 2.5, 1.0, 0.9); spot('lounge', A.x + px - 2.15, A.z + pz - 0.5, PI / 2, 'sit'); spot('lounge', A.x + px - 2.15, A.z + pz + 0.5, PI / 2, 'sit');
      coffeeTable(q, 0, 0); q.solid(0, 0, 1.1, 1.1, 0.5); beanbag(q, 2.3, 0.8, 0xfacc15); beanbag(q, 2.0, -1.0, 0x22c55e); floorLamp(q, -2.9, -2.8); }
    // big screen on the north wall
    t.rb('g', 0x111827, 0, 1.15, -d / 2 + 0.45, 7.6, 4.45, 0.3); t.rb('m', 0x334155, 0, 0, -d / 2 + 0.75, 7, 0.75, 0.7); t.solid(0, -d / 2 + 0.7, 7.2, 0.9, 1.0);
    DYN.tv = screen(A.x, 3.4, A.z - d / 2 + 0.62, 0, 1024, 576, 7.2, (s3, tt) => drawTV(s3, tt), 'tv');
    // snack bar (west wall)
    { const q = T(A.x - w / 2 + 2.2, A.z + 2, PI / 2); q.rbb('g', 0x7c3aed, 0, 0, 0, 10, 1.05, 0.9).rb('g', 0xfafafa, 0, 1.05, 0, 10.2, 0.08, 1.1); q.solid(0, 0, 10.2, 1.1, 1.2);
      for (let i = 0; i < 5; i++) { stool(q, -4 + i * 2, 1.1, 0xf43f5e); spot('lounge', q.pt(-4 + i * 2, 1.15).x, q.pt(-4 + i * 2, 1.15).z, PI / 2 + PI, 'sit', 0.3); }
      const q2 = T(A.x - w / 2 + 0.55, A.z + 2, PI / 2); q2.rb('g', 0xe2e8f0, -3.8, 0, 0, 1.2, 2.2, 0.7).rb('e', 0x93c5fd, -3.8, 0.3, 0.36, 1.0, 1.7, 0.02);
      for (let s4 = 0; s4 < 3; s4++) for (let i = 0; i < 3; i++) q2.add('g', P.capsule, [0xef4444, 0x22c55e, 0xf97316][(i + s4) % 3], -4.15 + i * 0.32, 0.6 + s4 * 0.5, 0.15, 0, 0, 0, 0.12, 0.25, 0.12);
      q2.rb('m', 0x78350f, 0, 0, 0, 5, 2.4, 0.5); for (let s4 = 0; s4 < 4; s4++) for (let i = 0; i < 10; i++) q2.rb('g', [0xfacc15, 0xef4444, 0x3b82f6, 0xf97316, 0xa855f7][(i + s4 * 2) % 5], -2.2 + i * 0.48, 0.15 + s4 * 0.55, 0.12, 0.36, 0.42, 0.22);
      q2.rb('g', 0xdc2626, 3.6, 0, 0, 1.0, 1.0, 0.7).rb('e', 0xfef9c3, 3.6, 1.0, 0, 0.9, 0.8, 0.65); for (let i = 0; i < 14; i++) q2.sph('g', 0xfef3c7, 3.3 + (i % 5) * 0.14, 1.1 + Math.floor(i / 5) * 0.1, -0.1 + (i % 3) * 0.1, 0.06);
      q2.solid(0, 0, 9.5, 0.8, 2.4); const ss = sign('SNACK BAR', 3.2, 0.7, { bg: '#7c3aed' }); const p = q2.pt(0, 0.3); ss.position.set(p.x + 0.05, 3.1, p.z); ss.rotation.y = PI / 2; scene.add(ss); }
    // arcade row on the east side + bookshelves + plants
    for (let i = 0; i < 4; i++) arcadeCab(T(A.x + w / 2 - 1.0, A.z - 10 + i * 1.3, -PI / 2), 0, 0, [0xef4444, 0x2563eb, 0x16a34a, 0xf59e0b][i], [0x22d3ee, 0xf0abfc, 0xfde047, 0x86efac][i]);
    for (let i = 0; i < 4; i++) spot('lounge', A.x + w / 2 - 2.1, A.z - 10 + i * 1.3, PI / 2, 'play');
    bookshelf(t, -14, -d / 2 + 0.5); bookshelf(t, 14, -d / 2 + 0.5); bookshelf(t, -16, -d / 2 + 0.5);
    for (const [px, pz] of [[-w / 2 + 1, -d / 2 + 1], [w / 2 - 1, -d / 2 + 1], [-w / 2 + 1, d / 2 - 1], [w / 2 - 1, d / 2 - 1], [-3.5, d / 2 - 1], [3.5, d / 2 - 1], [10, d / 2 - 1], [-10, d / 2 - 1], [w / 2 - 1, 1], [w / 2 - 1, 11]]) { plantPot(t, px, pz, 1.4); t.solid(px, pz, 0.8, 0.8, 1.2); }
    // ping-pong table
    { const q = T(A.x + 12, A.z + 8, 0); q.rb('g', 0x1d4ed8, 0, 0.72, 0, 2.7, 0.06, 1.5).box('l', 0xffffff, 0, 0.78, 0, 0.02, 0.01, 1.5, 0, 0.3).box('m', 0xf8fafc, 0, 0.78, 0, 0.02, 0.15, 1.6); for (const a of [-1, 1]) for (const c of [-1, 1]) q.cyl('x', 0x27272a, a * 1.1, 0, c * 0.6, 0.04, 0.72); q.solid(0, 0, 2.8, 1.6, 0.9); spot('lounge', A.x + 12 - 2.1, A.z + 8, PI / 2, 'play'); spot('lounge', A.x + 12 + 2.1, A.z + 8, -PI / 2, 'play'); }
    kiosk(t, -6, d / 2 - 2.2, PI, 'lounge'); }
  // ---------- GAME CORNER (arcade hall, open front)
  { const A = AREAS.games, w = 30, d = 24, h = 6; const t = walls(A.x, A.z, w, d, h, 0x1e1b4b, { doors: { s: [0, 10] }, floor: 0x312e81, roof: 0x1e1b4b, trim: 0xf0abfc, light: 0xd8b4fe });
    const s = sign('GAME CORNER', 7, 1.4, { bg: '#0f172a', border: '#22d3ee', glow: 0.8 }); s.position.set(A.x, h + 1.2, A.z + d / 2 + 0.5); scene.add(s);
    // checkered carpet tiles
    for (let i = -6; i < 6; i++) for (let j = -5; j < 5; j++) if ((i + j) % 2 === 0) t.box('m', 0x4338ca, i * 2.4 + 1.2, 0.065, j * 2.4 + 1.2, 2.4, 0.01, 2.4);
    const CABS = [['dink', '🏓 Pickle Dink', 0x16a34a, 0xe6ff3b], ['stack', '🤖 Bot Stack', 0x2563eb, 0x67e8f9], ['keys', '🔑 Key Courier (NEW bonus cab)', 0xdb2777, 0xfde047]];
    CABS.forEach(([id, label, c, sc], i) => { const x = A.x - 6 + i * 6, z = A.z - d / 2 + 2.2; arcadeCab(T(x, z, 0), 0, 0, c, sc); TRIG.push({ x, z: z + 1.3, r: 1.8, label: 'Play ' + label, kind: 'game', arg: id });
      const ss = sign(label.replace(/ \(.*\)/, ''), 2.4, 0.5, { bg: '#0f172a', border: '#' + new THREE.Color(sc).getHexString(), glow: 0.8 }); ss.position.set(x, 3.0, z - 0.3); scene.add(ss); });
    { const ss = sign('★ NEW BONUS CABINET ★', 3.2, 0.5, { bg: '#831843', border: '#fde047', glow: 0.9 }); ss.position.set(A.x + 6, 3.6, A.z - d / 2 + 1.9); scene.add(ss); }
    for (let i = 0; i < 5; i++) { arcadeCab(T(A.x - w / 2 + 1, A.z - 8 + i * 1.6, PI / 2), 0, 0, [0xf97316, 0x0ea5e9, 0x9333ea, 0x22c55e, 0xe11d48][i], [0xfef08a, 0xa5f3fc, 0xf5d0fe, 0xbbf7d0, 0xfecdd3][i]); spot('games', A.x - w / 2 + 2.1, A.z - 8 + i * 1.6, -PI / 2, 'play'); }
    for (let i = 0; i < 5; i++) { arcadeCab(T(A.x + w / 2 - 1, A.z - 8 + i * 1.6, -PI / 2), 0, 0, [0x0891b2, 0xdc2626, 0x65a30d, 0x7c3aed, 0xea580c][i], [0x99f6e4, 0xfecaca, 0xd9f99d, 0xddd6fe, 0xfed7aa][i]); spot('games', A.x + w / 2 - 2.1, A.z - 8 + i * 1.6, PI / 2, 'play'); }
    // center island: two back-to-back rows of cabinets + a skee-ball pair
    for (let i = 0; i < 4; i++) { const x = A.x - 5.4 + i * 1.6; arcadeCab(T(x, A.z - 2.6, 0), 0, 0, [0xf43f5e, 0x8b5cf6, 0x06b6d4, 0x84cc16][i], [0xfecdd3, 0xddd6fe, 0xa5f3fc, 0xd9f99d][i]); spot('games', x, A.z - 1.5, PI, 'play');
      arcadeCab(T(x, A.z - 4.0, PI), 0, 0, [0xfb923c, 0x14b8a6, 0xeab308, 0xec4899][i], [0xfed7aa, 0x99f6e4, 0xfef08a, 0xfbcfe8][i]); spot('games', x, A.z - 5.1, 0, 'play'); }
    for (let i = 0; i < 2; i++) { const q = T(A.x + 5 + i * 1.6, A.z - 3.3, PI); q.rb('g', 0x7c3aed, 0, 0, 0, 1.2, 0.8, 3.6).add('g', P.rboxS, 0xfde68a, 0, 0.9, 0.6, -0.25, 0, 0, 1.0, 0.06, 2.2).rb('g', 0x1e1b4b, 0, 0, -1.9, 1.2, 2.3, 0.4);
      for (let k = 0; k < 3; k++) q.add('x', P.torus, [0xfacc15, 0xef4444, 0x22d3ee][k], 0, 1.4 + k * 0.25, -1.7, PI / 2.4, 0, 0, 0.32 - k * 0.08, 0.32 - k * 0.08, 0.2); q.add('l', P.rboxS, 0x22d3ee, 0, 2.15, -1.88, 0, 0, 0, 1.0, 0.25, 0.04, 0.8); q.solid(0, 0, 1.3, 3.8, 1.2); }
    // claw machine + prize counter + air hockey
    { const q = T(A.x + 9, A.z + 6, -PI / 2); q.rb('g', 0xec4899, 0, 0, 0, 1.4, 1.0, 1.4).rb('e', 0xe0f2fe, 0, 1.0, 0, 1.3, 1.3, 1.3).rb('g', 0xec4899, 0, 2.3, 0, 1.45, 0.4, 1.45, 0, 0.2); for (let i = 0; i < 12; i++) q.sph('f', [0xfacc15, 0x60a5fa, 0xf472b6, 0x4ade80][i % 4], -0.45 + (i % 4) * 0.3, 1.15 + Math.floor(i / 4) * 0.12, -0.4 + Math.floor(i / 4) * 0.35, 0.16); q.solid(0, 0, 1.5, 1.5, 2.6); }
    { const q = T(A.x - 8, A.z + 5, 0); q.rbb('g', 0x0f172a, 0, 0, 0, 5, 1.1, 0.9).rb('e', 0xc7d2fe, 0, 1.1, 0, 4.8, 0.3, 0.8); prizeHeads(q); q.solid(0, 0, 5.1, 1.0, 1.4);
      q.rb('m', 0x1e293b, 0, 0, -1.6, 5, 2.6, 0.4); for (let s4 = 0; s4 < 3; s4++) for (let i = 0; i < 8; i++) q.add('f', P.sphereLo, [0xfca5a5, 0x93c5fd, 0xfde68a, 0xc4b5fd, 0x86efac][(i + s4) % 5], -2.1 + i * 0.6, 0.6 + s4 * 0.75, -1.3, 0, 0, 0, 0.22, 0.26, 0.2); q.solid(0, -1.6, 5.1, 0.5, 2.6);
      const ps = sign('🎁 PRIZE SHOP', 3.2, 0.7, { bg: '#be185d', glow: 0.6 }); ps.position.set(A.x - 8, 3.0, A.z + 3.15); scene.add(ps); DYN.prize = { x: A.x - 8, z: A.z + 5 }; }
    { const q = T(A.x, A.z + 3, 0); q.rbb('g', 0xf8fafc, 0, 0.75, 0, 2.2, 0.15, 1.2).rb('g', 0x2563eb, 0, 0, 0, 2.0, 0.75, 1.0).box('l', 0xef4444, 0, 0.92, 0, 0.02, 0.005, 1.1, 0, 0.4); q.add('g', rcyl(0.07, 0.03, 0.01, 16), 0x111827, 0.3, 0.9, 0.1); q.solid(0, 0, 2.3, 1.3, 1); spot('games', A.x - 1.6, A.z + 3, PI / 2, 'play'); spot('games', A.x + 1.6, A.z + 3, -PI / 2, 'play'); }
    for (const [px, pz] of [[-w / 2 + 1, d / 2 - 1], [w / 2 - 1, d / 2 - 1]]) { plantPot(t, px, pz, 1.3); t.solid(px, pz, 0.8, 0.8, 1.2); }
    // neon strips
    for (const z of [-d / 2 + 0.2]) t.box('l', 0x22d3ee, 0, h - 1.2, z, w - 1, 0.08, 0.06, 0, 1.2); t.box('l', 0xf0abfc, -w / 2 + 0.2, h - 1.2, 0, 0.06, 0.08, d - 1, 0, 1.2); t.box('l', 0xf0abfc, w / 2 - 0.2, h - 1.2, 0, 0.06, 0.08, d - 1, 0, 1.2); }
  // ---------- PERSONAL OS TOWER
  { const A = AREAS.os, w = 24, d = 22, h = 8; const t = walls(A.x, A.z, w, d, h, 0x0f172a, { glass: true, doors: { w: [0, 5] }, floor: 0x1e293b, roof: 0x0f172a, trim: 0x0ea5e9, light: 0x93c5fd });
    t.rb('g', 0x0ea5e9, 0, h + 0.5, 0, 6, 3, 6).add('l', P.sphereLo, 0x38bdf8, 0, h + 4.2, 0, 0, 0, 0, 0.8, 0.8, 0.8, 1.5); t.cyl('x', 0x94a3b8, 0, h + 3.5, 0, 0.08, 0.8);
    const s = sign('PERSONAL OS', 6, 1.3, { bg: '#0c4a6e', border: '#38bdf8', glow: 0.8 }); s.position.set(A.x - w / 2 - 0.5, h + 1.2, A.z); s.rotation.y = -PI / 2; scene.add(s);
    // central round desk with the OS console
    t.add('g', lathe([[0, 0], [2.2, 0], [2.3, 0.95], [2.1, 1.05], [0, 1.05]], 48, 'osdesk'), 0xe2e8f0, 0, 0, 0); t.add('l', P.torus, 0x38bdf8, 0, 0.98, 0, PI / 2, 0, 0, 2.2, 2.2, 0.05, 1.2); t.solid(0, 0, 4.4, 4.4, 1.1);
    for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + PI / 4; t.add('g', P.rboxS, 0x0b1020, Math.cos(a) * 1.4, 1.6, Math.sin(a) * 1.4, -0.1, -a + PI / 2 + PI, 0, 1.1, 0.65, 0.05); t.add('l', P.rboxS, [0x38bdf8, 0x22c55e, 0xfacc15, 0xf472b6][i], Math.cos(a) * 1.43, 1.6, Math.sin(a) * 1.43, -0.1, -a + PI / 2 + PI, 0, 1.0, 0.56, 0.03, 0.5); t.cyl('x', 0x475569, Math.cos(a) * 1.4, 1.05, Math.sin(a) * 1.4, 0.03, 0.3); }
    TRIG.push({ x: A.x - 3, z: A.z, r: 2.6, label: '🖥️ Open My Personal OS', kind: 'os' });
    // wall screens (live canvases)
    DYN.os1 = screen(A.x, 4.2, A.z - d / 2 + 0.3, 0, 1024, 512, 10, (s3, tt) => drawOSWall(s3, tt), 'osw');
    // server racks + desks with chairs
    for (let i = 0; i < 6; i++) { const q = T(A.x + w / 2 - 0.8, A.z - 8 + i * 3.2, -PI / 2); q.rb('x', 0x1f2937, 0, 0, 0, 1.0, 2.4, 0.8); for (let k = 0; k < 8; k++) q.box('l', k % 3 ? 0x22c55e : 0x38bdf8, -0.3 + (k % 2) * 0.2, 0.3 + k * 0.26, 0.41, 0.08, 0.03, 0.01, 0, 1); q.solid(0, 0, 1.0, 0.9, 2.4); }
    for (const [px, pz, ry] of [[-6, -7, 0], [6, -7, 0], [-6, 7, PI], [6, 7, PI]]) { const q = T(A.x + px, A.z + pz, ry); q.rb('m', 0xf1f5f9, 0, 0.72, 0, 2.2, 0.06, 1).cyl('x', 0x64748b, -0.9, 0, 0, 0.04, 0.72).cyl('x', 0x64748b, 0.9, 0, 0, 0.04, 0.72);
      q.add('g', P.rboxS, 0x0b1020, 0, 1.15, -0.25, 0, 0, 0, 1.0, 0.6, 0.04).add('l', P.rboxS, 0x60a5fa, 0, 1.15, -0.22, 0, 0, 0, 0.92, 0.52, 0.02, 0.4).rb('g', 0x334155, 0, 0.78, 0.1, 0.6, 0.03, 0.2); chair(q, 0, 0.75, 0x0ea5e9, PI); q.solid(0, 0, 2.3, 1.1, 1.3);
      const p = q.pt(0, 0.8); spot('os', p.x, p.z, ry + PI, 'sit'); }
    for (const [px, pz] of [[-w / 2 + 1, -d / 2 + 1], [-w / 2 + 1, d / 2 - 1], [w / 2 - 2.5, d / 2 - 1], [-3, d / 2 - 1], [3, d / 2 - 1]]) { plantPot(t, px, pz, 1.3); t.solid(px, pz, 0.8, 0.8, 1.2); }
    { const q = T(A.x - 8.5, A.z - 3.2, PI / 2); q.add('f', rcyl(2.0, 0.03, 0.02, 40), 0x1e3a8a, 0, 0.06, 1.5); couch(q, 0, 0.4, 0x0ea5e9, 2.6); q.solid(0, 0.4, 2.7, 1.0, 0.9); coffeeTable(q, 0, 2.0); q.solid(0, 2.0, 1.1, 1.1, 0.5); beanbag(q, -1.7, 2.6, 0x38bdf8); beanbag(q, 1.7, 2.6, 0xa78bfa); for (const sx of [-0.8, 0.8]) { const p = q.pt(sx, 0.65); spot('os', p.x, p.z, q.yaw, 'sit'); } }
    spot('os', A.x - 4.5, A.z + 3, PI / 2, 'stand'); spot('os', A.x - 4.5, A.z - 3, PI / 2, 'stand'); }
  // ---------- CHAT CORNER (open-air cafe under a pergola, chat kiosks + phone pods)
  { const A = AREAS.chat; const t = T(A.x, A.z, 0); t.box('m', 0xe7e5e4, 0, 0, 0, 26, 0.08, 22); t.box('m', 0xa8a29e, 0, 0, 0, 26.6, 0.05, 22.6);
    for (let i = -3; i <= 3; i++) for (const sz of [-1, 1]) { t.rb('m', 0x9a6b3f, i * 4, 0, sz * 10, 0.3, 3.6, 0.3); t.solid(i * 4, sz * 10, 0.35, 0.35, 3.6); }
    { const keep = W.b; W.b = new Batch(0); const t2 = T(A.x, A.z, 0); const roofG = new THREE.Group();
      for (let i = -3; i <= 3; i++) t2.rb('m', 0x8b5a2b, i * 4, 3.6, 0, 0.25, 0.25, 20.6); for (let j = -10; j <= 10; j += 1.25) t2.rb('m', 0xa0522d, 0, 3.85, j, 24.6, 0.12, 0.18);
      for (let i = -3; i <= 3; i++) for (let j = -9; j <= 9; j += 3) t2.add('g', blob(i * 5 + j + 40, 0.2, 1), 0x22c55e, i * 4 + 0.5, 3.9, j, 0, 0, 0, 0.6, 0.3, 0.6);
      W.b.finish(roofG); W.b = keep; scene.add(roofG); DYN.pergola = { g: roofG, x: A.x, z: A.z, hw: 13.6, hd: 11.2 }; const rf = solid(A.x - 13, A.z - 10.5, A.x + 13, A.z + 10.5, 3.5, 4.3, roofG); rf.roof = true; }
    const s = sign('CHAT CORNER', 5.6, 1.2, { bg: '#0f766e', border: '#99f6e4' }); s.position.set(A.x - 12, 4.6, A.z - 10.3); s.rotation.y = PI * 0.25; scene.add(s);
    for (let i = 0; i < 6; i++) { const x = -8 + (i % 3) * 7, z = -5 + Math.floor(i / 3) * 9; roundTable(t, x, z, [0xfef3c7, 0xe0f2fe, 0xfce7f3][i % 3]); t.solid(x, z, 1.1, 1.1, 0.9);
      for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2 + i; const cx = x + Math.sin(a) * 0.95, cz = z + Math.cos(a) * 0.95; chair(t, cx, cz, [0x14b8a6, 0xf97316, 0x8b5cf6][k], a + PI); spot('chat', A.x + cx, A.z + cz, a + PI, 'sit'); }
      if (i % 2 === 0) umbrella(t, x, z, [0x14b8a6, 0xf97316, 0xe11d48][i % 3]); }
    kiosk(t, -10, 8, PI * 0.75, 'lounge'); kiosk(t, 10, -8, -PI * 0.25, 'lounge');
    // talk pods: rounded glass phone-booth pods
    for (let i = 0; i < 3; i++) { const x = 11.5, z = 1 + i * 3.2; t.add('g', rcyl(1.0, 0.15, 0.06, 32), 0x0f766e, x, 0, z).add('e', lathe([[1.0, 0], [1.0, 2.2], [0.8, 2.5], [0, 2.6]], 32, 'pod'), 0xccfbf1, x, 0.15, z).add('g', rcyl(1.05, 0.25, 0.08, 32), 0x0f766e, x, 2.55, z).add('l', P.sphereLo, 0x5eead4, x, 2.45, z, 0, 0, 0, 0.3, 0.05, 0.3, 1);
      t.solid(x, z, 2, 2, 2.6); }
    // coffee counter
    { const q = T(A.x - 11.5, A.z - 1, PI / 2); q.rbb('g', 0x0f766e, 0, 0, 0, 6, 1.05, 0.9).rb('m', 0xfafaf9, 0, 1.05, 0, 6.2, 0.06, 1.0).rb('x', 0xd4d4d8, -1.5, 1.1, -0.1, 0.8, 0.6, 0.5).rb('x', 0x18181b, -1.5, 1.2, 0.16, 0.5, 0.25, 0.05);
      for (let i = 0; i < 6; i++) q.add('g', lathe([[0, 0], [0.06, 0], [0.07, 0.12], [0.05, 0.13]], 16, 'cup'), [0xffffff, 0xfef3c7][i % 2], 0.4 + i * 0.25, 1.11, 0.2); q.add('e', lathe([[0.2, 0], [0.2, 0.4], [0, 0.42]], 24, 'jar'), 0xfde68a, 2.2, 1.11, 0); q.solid(0, 0, 6.2, 1.1, 1.2); } }
  // ---------- TESLA NEWS WALL (curved LED wall, cars on display, Superchargers)
  { const A = AREAS.news; const t = T(A.x, A.z, 0); t.box('m', 0x374151, 0, 0, 2, 32, 0.08, 22); for (let i = -7; i <= 7; i++) t.box('l', 0xf8fafc, i * 2, 0.09, 6, 0.08, 0.01, 4, 0, 0.2);
    const wz = A.z + 11; t.rbb('x', 0x111827, 0, 0, 11, 17.4, 7.6, 0.8); t.solid(0, 11, 17.6, 1.0, 7.6); t.rb('x', 0x1f2937, 0, 0, 10.2, 2, 1.0, 1.4);
    DYN.newsWall = screen(A.x, 4.0, wz - 0.46, PI, 1600, 640, 16, (s3) => drawNews(s3), 'news');
    { const s = sign('TESLA NEWS WALL', 6, 0.9, { bg: '#b91c1c', border: '#f8fafc', glow: 0.7 }); s.position.set(A.x, 8.3, wz - 0.42); s.rotation.y = PI; scene.add(s); }
    TRIG.push({ x: A.x, z: wz - 4.5, r: 4.5, label: '📰 Read the Tesla news feed', kind: 'news' });
    cybertruck(T(A.x - 10, A.z - 2, PI * 0.15)); modelY(T(A.x + 10, A.z - 2, -PI * 0.15), 0xdc2626);
    for (let i = 0; i < 4; i++) { const q = T(A.x - 13 + i * 3, A.z + 7.5, PI); q.add('g', capsule(20), 0xf8fafc, 0, 0.95, 0, 0, 0, 0, 0.42, 1.5, 0.28).add('l', P.capsuleLo, 0xef4444, 0, 1.7, 0.12, 0, 0, 0, 0.18, 0.08, 0.05, 1).add('x', P.capsuleLo, 0x111827, 0.22, 1.1, 0.05, 0, 0, 0, 0.07, 0.4, 0.07); q.solid(0, 0, 0.6, 0.5, 1.9); }
    for (let i = 0; i < 3; i++) bench(t, -6 + i * 6, -6, PI, 'news');
    for (let i = 0; i < 4; i++) spot('news', A.x - 6 + i * 4, A.z + 2, 0, 'stand'); }
  // ---------- PLAYGROUND
  { const A = AREAS.playground; const t = T(A.x, A.z, 0); t.add('m', rcyl(22, 0.08, 0.04, 64), 0x2dd4bf, 0, 0, 0); t.add('m', P.torus, 0xf59e0b, 0, 0.08, 0, PI / 2, 0, 0, 22, 22, 0.3);
    const s = sign('PLAYGROUND', 5, 1.1, { bg: '#c2410c', border: '#fde047' }); { const q = T(A.x + 19, A.z - 6, PI * 0.75); q.cyl('x', 0x64748b, -2.6, 0, 0, 0.1, 5.2).cyl('x', 0x64748b, 2.6, 0, 0, 0.1, 5.2); q.solid(-2.6, 0, 0.3, 0.3, 5); q.solid(2.6, 0, 0.3, 0.3, 5); const p = q.pt(0, 0); s.position.set(p.x, 4.8, p.z); s.rotation.y = PI * 0.75; scene.add(s); }
    // slide tower
    { const q = T(A.x - 8, A.z - 8, 0); for (const a of [-1, 1]) for (const c of [-1, 1]) q.cyl('x', 0xef4444, a * 1.1, 0, c * 1.1, 0.1, 3.6); q.rb('g', 0xfacc15, 0, 2.0, 0, 2.4, 0.15, 2.4); q.add('g', cone(4), 0x2563eb, 0, 3.6, 0, 0, PI / 4, 0, 2.0, 1.3, 2.0);
      for (let i = 0; i < 6; i++) q.rb('g', 0x22c55e, 0, i * 0.33, -1.4 - i * 0.0, 1.0, 0.06, 0.25).rb('x', 0x94a3b8, -0.55, 0, -1.4, 0.06, 2.1, 0.06).rb('x', 0x94a3b8, 0.55, 0, -1.4, 0.06, 2.1, 0.06);
      const sl = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 2.1, 1.2), new THREE.Vector3(0, 1.6, 2.6), new THREE.Vector3(0, 0.8, 4.2), new THREE.Vector3(0, 0.35, 5.6), new THREE.Vector3(0, 0.3, 6.2)]);
      const pts = sl.getPoints(24); for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], c = pts[i + 1]; const L = a.distanceTo(c); q.add('g', P.capsule, 0x2563eb, (a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2, Math.atan2(c.z - a.z, c.y - a.y), 0, 0, 1.0, (L + 0.1) / 2, 0.12); }
      q.solid(0, 0, 2.6, 2.6, 2.2); q.solid(0, -1.4, 1.2, 0.5, 2.0); const sp = q.pt(0, 6.6); spot('playground', sp.x, sp.z, 0, 'cheer'); DYN.slide = { q, curve: sl }; }
    // swings: 2 frames x 2 seats; seats animate
    for (let f = 0; f < 2; f++) { const q = T(A.x + 6, A.z - 10 + f * 6, PI / 2); q.add('x', P.capsule, 0xa855f7, -2.6, 1.4, 0, 0, 0, 0.3, 0.12, 2.9, 0.12).add('x', P.capsule, 0xa855f7, -2.6, 1.4, 0, 0, 0, -0.3, 0.12, 2.9, 0.12).add('x', P.capsule, 0xa855f7, 2.6, 1.4, 0, 0, 0, 0.3, 0.12, 2.9, 0.12).add('x', P.capsule, 0xa855f7, 2.6, 1.4, 0, 0, 0, -0.3, 0.12, 2.9, 0.12);
      q.add('x', G.cyl, 0x7c3aed, 0, 2.75, 0, 0, 0, PI / 2, 0.1, 5.4, 0.1); q.solid(-2.6, 0, 0.5, 1.6, 2.8); q.solid(2.6, 0, 0.5, 1.6, 2.8);
      for (const sx of [-1.1, 1.1]) { const piv = new THREE.Group(); const p = q.pt(sx, 0); piv.position.set(p.x, 2.7, p.z); const bb = new Builder(); bb.add(P.cyl, 0x9ca3af, 0, -1.1, -0.3, 0, 0, 0, 0.015, 2.2, 0.015).add(P.cyl, 0x9ca3af, 0, -1.1, 0.3, 0, 0, 0, 0.015, 2.2, 0.015).add(P.rboxS, 0xfacc15, 0, -2.2, 0, 0, 0, 0, 0.35, 0.08, 0.75);
        const m = new THREE.Mesh(bb.build(), MATS.g); m.castShadow = true; piv.add(m); scene.add(piv); const sw = { piv, x: p.x, z: p.z, yaw: PI / 2, ph: Math.random() * 6, amp: 0.15 }; DYN.swings.push(sw); spot('playground', p.x, p.z, PI / 2, 'swing'); SPOTS.playground[SPOTS.playground.length - 1].swing = sw; } }
    // trampoline
    { const x = A.x + 2, z = A.z + 9; t.add('x', P.torus, 0x2563eb, 2, 0.7, 9, PI / 2, 0, 0, 2.6, 2.6, 0.35).add('g', rcyl(2.5, 0.04, 0.02, 48), 0x111827, 2, 0.68, 9); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; t.cyl('x', 0x64748b, 2 + Math.cos(a) * 2.5, 0, 9 + Math.sin(a) * 2.5, 0.06, 0.7); }
      t.add('f', P.torus, 0xf97316, 2, 0.72, 9, PI / 2, 0, 0, 2.6, 2.6, 0.5); DYN.tramp = { x, z, r: 2.4 }; spot('playground', x - 0.8, z, 0, 'bounce', 0.7); spot('playground', x + 0.8, z + 0.4, PI, 'bounce', 0.7); }
    // climbing dome (geodesic tubes) + monkey bars + sandbox + seesaw + spring riders
    { const x = -10, z = 8; const ico = new THREE.IcosahedronGeometry(2.6, 1); const pos = ico.attributes.position; const seen = new Set();
      for (let i = 0; i < pos.count; i += 3) for (let k = 0; k < 3; k++) { const a = new THREE.Vector3().fromBufferAttribute(pos, i + k), c = new THREE.Vector3().fromBufferAttribute(pos, i + (k + 1) % 3); if (a.y < -0.2 && c.y < -0.2) continue; const key = [a.x.toFixed(2), a.y.toFixed(2), a.z.toFixed(2), c.x.toFixed(2), c.y.toFixed(2), c.z.toFixed(2)].sort().join(); if (seen.has(key)) continue; seen.add(key);
        const m = a.clone().add(c).multiplyScalar(0.5); const L = a.distanceTo(c); const dir = c.clone().sub(a).normalize(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
        t.add('x', G.cyl8, [0xef4444, 0xfacc15, 0x22c55e, 0x3b82f6][seen.size % 4], x + m.x, m.y + 0.2, z + m.z, e.x, e.y, e.z, 0.06, L, 0.06); }
      t.solid(x, z, 4.6, 4.6, 2.6); spot('playground', A.x + x, A.z + z + 3.2, PI, 'cheer'); }
    { const q = T(A.x - 14, A.z - 4, 0); for (const sz of [-0.7, 0.7]) { q.cyl('x', 0x16a34a, -2.5, 0, sz, 0.07, 2.4).cyl('x', 0x16a34a, 2.5, 0, sz, 0.07, 2.4); q.add('x', G.cyl, 0x16a34a, 0, 2.4, sz, 0, 0, PI / 2, 0.06, 5, 0.06); } for (let i = -4; i <= 4; i++) q.add('x', G.cyl, 0xfacc15, i * 0.55, 2.4, 0, PI / 2, 0, 0, 0.04, 1.4, 0.04); q.solid(-2.5, 0, 0.3, 1.6, 2.4); q.solid(2.5, 0, 0.3, 1.6, 2.4); spot('playground', A.x - 14, A.z - 2.5, PI, 'cheer'); }
    { const x = 12, z = 6; t.rb('m', 0xb45309, x, 0, z, 6, 0.4, 0.3).rb('m', 0xb45309, x, 0, z + 5, 6, 0.4, 0.3).rb('m', 0xb45309, x - 3, 0, z + 2.5, 0.3, 0.4, 5).rb('m', 0xb45309, x + 3, 0, z + 2.5, 0.3, 0.4, 5).box('m', 0xfde68a, x, 0, z + 2.5, 5.7, 0.3, 4.7);
      t.add('g', lathe([[0, 0], [0.4, 0], [0.32, 0.4], [0, 0.42]], 20, 'castle'), 0xf59e0b, x - 1, 0.3, z + 2).add('g', cone(12), 0xef4444, x + 1.2, 0.3, z + 3, 0, 0, 0, 0.25, 0.4, 0.25).add('g', lathe([[0, 0], [0.15, 0], [0.18, 0.2], [0, 0.2]], 16, 'pail'), 0x3b82f6, x + 0.3, 0.3, z + 1.3); DYN.sand = { x: A.x + x, z: A.z + z + 2.5 }; }
    { const q = T(A.x - 2, A.z + 17, 0.3); q.add('g', P.rbox, 0xec4899, 0, 0.55, 0, 0, 0, 0.18, 4, 0.12, 0.35).add('x', lathe([[0, 0], [0.35, 0], [0.12, 0.5], [0, 0.5]], 16, 'pivot'), 0x64748b, 0, 0, 0); for (const sx of [-1.8, 1.8]) q.add('x', P.torus, 0x111827, sx, 0.8 + sx * 0.08, 0, 0, PI / 2, 0, 0.12, 0.12, 0.12); q.solid(0, 0, 4, 0.5, 0.9); }
    for (let i = 0; i < 3; i++) { const q = T(A.x + 14, A.z + 4 + i * 3, -PI / 2); q.add('x', lathe([[0.25, 0], [0.12, 0.08], [0.14, 0.2], [0.12, 0.4], [0.14, 0.5]], 16, 'spring'), 0x94a3b8, 0, 0, 0).add('g', P.capsule, [0xfacc15, 0x22c55e, 0x60a5fa][i], 0, 0.85, 0, PI / 2, 0, 0, 0.45, 0.6, 0.4).add('g', P.sphereLo, [0xfacc15, 0x22c55e, 0x60a5fa][i], 0, 1.15, 0.45, 0, 0, 0, 0.26).add('x', G.cyl, 0x111827, 0, 1.2, 0.3, 0, 0, PI / 2, 0.03, 0.5, 0.03); q.solid(0, 0, 0.9, 0.9, 1.2); }
    for (let i = 0; i < 4; i++) bench(T(A.x, A.z, 0), -18 + i * 0, -8 + i * 6, PI / 2, 'playground');
    plantPot(t, 18, -14, 1.6); plantPot(t, -18, 14, 1.6); }
  // ---------- PICKLEBALL COURT (20 x 44 ft = 6.1 x 13.4 m)
  { const A = AREAS.pickle; const t = T(A.x, A.z, PI / 2); t.box('m', 0x1d4ed8, 0, 0, 0, 10, 0.08, 18).box('m', 0x15803d, 0, 0.081, 0, 6.1, 0.01, 13.4);
    const line = (x, z, w, d) => t.box('m', 0xffffff, x, 0.09, z, w, 0.005, d); line(-3.05, 0, 0.06, 13.4); line(3.05, 0, 0.06, 13.4); line(0, -6.7, 6.1, 0.06); line(0, 6.7, 6.1, 0.06); line(0, -2.13, 6.1, 0.06); line(0, 2.13, 6.1, 0.06); line(0, -4.4, 0.06, 4.6); line(0, 4.4, 0.06, 4.6);
    for (let i = -6; i <= 6; i++) t.box('m', 0xf8fafc, i * 0.5, 0.86, 0, 0.02, 0.06, 0.02); t.box('f', 0x111827, 0, 0.1, 0, 6.4, 0.78, 0.03).box('m', 0xffffff, 0, 0.84, 0, 6.4, 0.06, 0.05).cyl('x', 0x111827, -3.3, 0, 0, 0.05, 0.92).cyl('x', 0x111827, 3.3, 0, 0, 0.05, 0.92); t.solid(0, 0, 6.6, 0.2, 0.9);
    for (const sx of [-5, 5]) { t.box('x', 0x14532d, sx, 0, 0, 0.06, 2.4, 18); } t.box('x', 0x14532d, 0, 0, -9, 10, 2.4, 0.06); t.solid(-5, 0, 0.2, 18, 2.4); t.solid(5, 0, 0.2, 18, 2.4); t.solid(0, -9, 10, 0.2, 2.4);
    for (const [x, z] of [[-1.5, -4.5], [1.5, 4.5], [-1.5, 4.5], [1.5, -4.5]]) { const p = t.pt(x, z); spot('pickle', p.x, p.z, z < 0 ? PI / 2 + PI : PI / 2, 'play'); }
    const s = sign('PICKLEBALL', 4, 0.9, { bg: '#1d4ed8', border: '#e6ff3b' }); const p = t.pt(0, 9.1); s.position.set(p.x, 2.0, p.z); s.rotation.y = PI / 2 + PI; scene.add(s);
    TRIG.push({ x: A.x + 9.5, z: A.z, r: 2.5, label: '🏓 Play Pickle Dink', kind: 'game', arg: 'dink' }); bench(T(A.x + 11, A.z + 4, -PI / 2), 0, 0, 0, 'pickle'); }
  buildTheater(scene); loungeExtras();
  // ---------- scenery: instanced trees, bushes, lamps (tidy rows along paths + park edges)
  const TREES = [], BUSH = [];
  const R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  for (let x = -120; x <= 120; x += 9) { TREES.push([x, 0, -97, R() * 6, 0.9 + R() * 0.3], [x, 0, 97, R() * 6, 0.9 + R() * 0.3]); }
  for (let z = -88; z <= 88; z += 9) { TREES.push([-124, 0, z, R() * 6, 0.9 + R() * 0.3]); if (Math.abs(z - 20) > 7) TREES.push([124, 0, z, R() * 6, 0.9 + R() * 0.3]); }
  for (const p of [[-20, -20], [20, -20], [-22, 20], [24, 22], [60, 20], [62, -30], [-62, -40], [-20, 80], [20, 80], [70, 70], [-100, 60], [-100, 10], [95, -50], [95, 40], [-22, -86], [60, -75], [-80, -60], [22, -86]]) TREES.push([p[0], 0, p[1], R() * 6, 1.1]);
  for (const t2 of TREES) solid(t2[0] - 0.5, t2[2] - 0.5, t2[0] + 0.5, t2[2] + 0.5, 0, 6);
  instanced((bb) => { bb.add(P.cyl, 0x7c4a2a, 0, 1.2, 0, 0, 0, 0, 0.28, 2.4, 0.28); bb.add(blob(3, 0.16, 2), 0x2f8f3a, 0, 3.4, 0, 0, 0, 0, 2.0, 1.7, 2.0); bb.add(blob(5, 0.18, 2), 0x3aa645, 0.6, 4.4, 0.2, 0, 0, 0, 1.4, 1.2, 1.4); bb.add(blob(9, 0.2, 2), 0x2b7d35, -0.7, 3.9, -0.3, 0, 0, 0, 1.3, 1.1, 1.3); }, TREES);
  for (const L of LAMPS) BUSH.push([L[0] + 1.2, 0, L[2], 0, 1]);
  instanced((bb) => { bb.add(blob(11, 0.2, 2), 0x2f8f3a, 0, 0.45, 0, 0, 0, 0, 0.75, 0.55, 0.75); bb.add(P.sphereLo, 0xf472b6, 0.3, 0.8, 0.3, 0, 0, 0, 0.1); bb.add(P.sphereLo, 0xfde047, -0.35, 0.75, 0.1, 0, 0, 0, 0.1); }, BUSH);
  instanced((bb) => { bb.add(P.cyl, 0x334155, 0, 2.0, 0, 0, 0, 0, 0.07, 4.0, 0.07); bb.add(rcyl(0.22, 0.3, 0.05, 20), 0x334155, 0, 0, 0); bb.add(P.cyl, 0x334155, 0, 4.0, 0, 0, 0, 0, 0.25, 0.08, 0.25); }, LAMPS, 'x');
  instanced((bb) => { bb.add(P.sphereLo, 0xfff3c4, 0, 4.25, 0, 0, 0, 0, 0.22, 0.22, 0.22, 1.2); }, LAMPS, 'l', false);
  for (const L of LAMPS) solid(L[0] - 0.2, L[2] - 0.2, L[0] + 0.2, L[2] + 0.2, 0, 4);
  // perimeter hedge
  for (const [x, z, w, d] of [[0, -100, 250, 1.2], [0, 100, 250, 1.2], [-127, 0, 1.2, 200], [127, -42.7, 1.2, 114.6], [127, 62.3, 1.2, 75.4]]) { g.add('g', P.rbox, 0x166534, x, 0.7, z, 0, 0, 0, w, 1.4, d); solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, 1.4); }
  dressOutdoors();
  b.finish(scene);
  return { areas: AREAS };
}
function kiosk(t, x, z, ry, room) { const q = T(t.pt(x, z).x, t.pt(x, z).z, t.yaw + ry); q.add('g', rcyl(0.45, 0.1, 0.04, 28), 0x0f766e, 0, 0, 0).add('g', P.capsule, 0xf0fdfa, 0, 0.75, 0, 0, 0, 0, 0.5, 1.1, 0.4).add('g', P.rboxS, 0x0b1020, 0, 1.45, 0.15, -0.35, 0, 0, 0.7, 0.5, 0.06).add('l', P.rboxS, 0x2dd4bf, 0, 1.45, 0.18, -0.35, 0, 0, 0.62, 0.42, 0.03, 0.7).add('l', P.sphereLo, 0x5eead4, 0, 2.0, 0, 0, 0, 0, 0.12, 0.12, 0.12, 1.4); q.solid(0, 0, 0.8, 0.8, 2);
  const p = q.pt(0, 1.1); TRIG.push({ x: p.x, z: p.z, r: 1.8, label: '💬 Open the Bot Chat kiosk', kind: 'chat', arg: room }); }
function cybertruck(q) { const sh = new THREE.Shape(); sh.moveTo(-2.9, 0.45); sh.lineTo(2.9, 0.45); sh.lineTo(2.95, 1.05); sh.lineTo(0.1, 1.95); sh.lineTo(-2.85, 1.25); sh.lineTo(-2.95, 0.6); sh.lineTo(-2.9, 0.45);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1.9, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); g.translate(0, 0, -0.95); g.rotateY(PI / 2);
  q.add('x', g, 0xc0c4c9, 0, 0, 0); q.add('e', P.rboxS, 0x1e293b, 0, 1.55, 0.6, 0.55, 0, 0, 1.7, 0.03, 1.3); q.add('l', P.rboxS, 0xf8fafc, 0, 1.05, 2.97, 0, 0, 0, 1.9, 0.05, 0.03, 1.2); q.add('l', P.rboxS, 0xef4444, 0, 1.15, -2.92, 0, 0, 0, 1.9, 0.05, 0.03, 0.8);
  for (const sx of [-0.92, 0.92]) for (const sz of [-1.9, 1.9]) { q.add('f', P.torus, 0x111827, sx, 0.42, sz, 0, PI / 2, 0, 0.3, 0.3, 0.6); q.add('x', P.cyl, 0x9ca3af, sx, 0.42, sz, 0, 0, PI / 2, 0.24, 0.26, 0.24); } q.solid(0, 0, 2.1, 6, 2); }
function modelY(q, c) { q.add('g', P.capsule, c, 0, 0.85, 0, PI / 2, 0, 0, 1.85, 3.0, 0.75); q.add('g', P.sphere, c, 0, 1.25, -0.2, 0, 0, 0, 0.86, 0.6, 1.7); q.add('e', P.sphere, 0x0f172a, 0, 1.3, -0.15, 0, 0, 0, 0.8, 0.55, 1.55); q.add('g', P.rboxS, 0x111827, 0, 0.4, 0, 0, 0, 0, 1.9, 0.2, 4.3);
  for (const sx of [-0.88, 0.88]) for (const sz of [-1.45, 1.45]) { q.add('f', P.torus, 0x111827, sx, 0.4, sz, 0, PI / 2, 0, 0.3, 0.3, 0.6); q.add('x', P.cyl, 0xd1d5db, sx, 0.4, sz, 0, 0, PI / 2, 0.22, 0.26, 0.22); }
  q.add('l', P.capsuleLo, 0xf8fafc, -0.6, 0.95, 2.2, 0, 0, PI / 2, 0.08, 0.3, 0.05, 1); q.add('l', P.capsuleLo, 0xf8fafc, 0.6, 0.95, 2.2, 0, 0, PI / 2, 0.08, 0.3, 0.05, 1); q.solid(0, 0, 2, 4.8, 1.8); }

// ---------------------------------------------------------------- outdoor dressing: picnic lawns, flower beds, signposts, food cart, charging pads
function picnic(t, x, z, ry, c) { const q = T(t.pt(x, z).x, t.pt(x, z).z, t.yaw + ry); for (let i = 0; i < 5; i++) q.rb('m', 0xb45309, 0, 0.74, -0.4 + i * 0.2, 2.0, 0.05, 0.18); for (const sz of [-0.85, 0.85]) for (let i = 0; i < 2; i++) q.rb('m', 0xb45309, 0, 0.44, sz + (i - 0.5) * 0.18, 2.0, 0.05, 0.16);
  for (const sx of [-0.8, 0.8]) { q.add('m', G.box, 0x92400e, sx, 0.38, 0, 0.0, 0, 0, 0.08, 0.76, 1.9); } q.add('f', P.rboxS, c, 0, 0.78, 0, 0, 0, 0, 1.2, 0.02, 0.8); q.add('g', lathe([[0, 0], [0.18, 0], [0.2, 0.2], [0, 0.22]], 20, 'basket2'), 0xd97706, 0.3, 0.79, 0.1); q.sph('g', 0xef4444, -0.3, 0.86, 0.1, 0.08); q.sph('g', 0x22c55e, -0.15, 0.86, -0.1, 0.08); q.solid(0, 0, 2.1, 2.1, 0.9);
  for (const [sx, sz, yy] of [[-0.5, 0.85, PI], [0.5, 0.85, PI], [-0.5, -0.85, 0], [0.5, -0.85, 0]]) { const p = q.pt(sx, sz); spot('plaza', p.x, p.z, t.yaw + ry + yy, 'sit'); } }
function flowerBed(t, x, z, r, cols) { t.add('m', rcyl(r, 0.25, 0.08, 40), 0x8b6b4a, x, 0, z); t.add('m', P.torus, 0xd6d3d1, x, 0.22, z, PI / 2, 0, 0, r, r, 0.35); const n = Math.round(r * r * 5); for (let i = 0; i < n; i++) { const a = i * 2.39996, rr = Math.sqrt((i + 0.5) / n) * (r - 0.25); t.sph('g', cols[i % cols.length], x + Math.cos(a) * rr, 0.42, z + Math.sin(a) * rr, 0.12); if (i % 3 === 0) t.add('g', leaf(), 0x16a34a, x + Math.cos(a) * rr, 0.25, z + Math.sin(a) * rr, -0.4, a, 0, 0.22, 0.3, 0.22); } t.solid(x, z, r * 1.6, r * 1.6, 0.4); }
function signpost(x, z) { const t = T(x, z, 0); t.cyl('x', 0x334155, 0, 0, 0, 0.09, 3.2).sph('g', 0xa78bfa, 0, 3.3, 0, 0.16); solid(x - 0.15, z - 0.15, x + 0.15, z + 0.15, 0, 3);
  const L = [['lounge', '🛋️ Lounge'], ['games', '🕹️ Game Corner'], ['os', '🖥️ Personal OS'], ['chat', '💬 Chat Corner'], ['news', '📰 Tesla News'], ['playground', '🛝 Playground'], ['pickle', '🏓 Pickleball']];
  L.forEach(([k, txt], i) => { const a = AREAS[k]; const ang = Math.atan2(a.x - x, a.z - z); const sg = sign(txt, 1.5, 0.32, { bg: '#1e1b4b', border: '#a78bfa', glow: 0.5 }); const pv = new THREE.Group(); pv.position.set(x, 1.1 + i * 0.3, z); pv.rotation.y = ang - PI / 2; sg.position.x = 0.8; const back = sg.clone(); back.rotation.y = PI; back.position.x = 0.8; pv.add(sg, back); W.scene.add(pv); }); }
function foodCart(t, x, z, ry) { const q = T(t.pt(x, z).x, t.pt(x, z).z, t.yaw + ry); q.rbb('g', 0xf97316, 0, 0.4, 0, 2.2, 1.0, 1.1).rb('m', 0xfafaf9, 0, 1.4, 0, 2.3, 0.05, 1.2); for (const sx of [-0.8, 0.8]) q.add('f', P.torus, 0x111827, sx, 0.35, 0.58, 0, 0, 0, 0.3, 0.3, 0.6);
  q.add('f', lathe([[1.5, 0], [0.9, 0.45], [0.05, 0.6], [0, 0.6]], 16, 'canopy'), 0xef4444, 0, 2.35, 0).cyl('x', 0xd4d4d8, -1, 1.4, 0, 0.04, 1.0).cyl('x', 0xd4d4d8, 1, 1.4, 0, 0.04, 1.0);
  for (let i = 0; i < 5; i++) q.add('g', cone(16), [0xfde047, 0xf472b6, 0x93c5fd, 0x86efac, 0xfca5a5][i], -0.8 + i * 0.4, 1.45, 0.3, PI, 0, 0, 0.07, 0.2, 0.07).sph('g', [0xfef3c7, 0xfbcfe8, 0xbfdbfe, 0xbbf7d0, 0xfecaca][i], -0.8 + i * 0.4, 1.68, 0.3, 0.09);
  const sg = sign('BOT SNACKS', 1.6, 0.35, { bg: '#c2410c' }); const p = q.pt(0, 0.62); sg.position.set(p.x, 1.05, p.z); sg.rotation.y = t.yaw + ry; W.scene.add(sg); q.solid(0, 0, 2.4, 1.3, 2); const sp = q.pt(0, 1.6); spot('plaza', sp.x, sp.z, t.yaw + ry + PI, 'stand'); }
function chargePad(t, x, z) { t.add('g', rcyl(0.9, 0.12, 0.05, 32), 0x334155, x, 0, z).add('l', P.torus, 0x22d3ee, x, 0.13, z, PI / 2, 0, 0, 0.7, 0.7, 0.06, 1.2).add('g', capsule(16), 0xe2e8f0, x, 0.9, z - 1.1, 0, 0, 0, 0.3, 1.2, 0.2).add('l', P.sphereLo, 0x4ade80, x, 1.5, z - 1.0, 0, 0, 0, 0.08, 0.08, 0.04, 1.2); solid(t.pt(x, z - 1.1).x - 0.2, t.pt(x, z - 1.1).z - 0.2, t.pt(x, z - 1.1).x + 0.2, t.pt(x, z - 1.1).z + 0.2, 0, 1.6); spot('plaza', t.pt(x, z).x, t.pt(x, z).z, 0, 'stand'); }
function vending(t, x, z, ry, c) { const q = T(t.pt(x, z).x, t.pt(x, z).z, t.yaw + ry); q.rb('g', c, 0, 0, 0, 1.0, 2.0, 0.8).rb('e', 0xe0f2fe, -0.12, 0.8, 0.41, 0.62, 1.0, 0.02); for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) q.add('g', P.capsule, [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15][(r + i) % 4], -0.32 + i * 0.2, 0.95 + r * 0.24, 0.3, 0, 0, 0, 0.1, 0.18, 0.1); q.rb('l', 0xffffff, 0.35, 1.3, 0.41, 0.15, 0.3, 0.02, 0, 0.6); q.solid(0, 0, 1.1, 0.9, 2); }
function dressOutdoors() { const g = T(0, 0, 0);
  // spawn plaza: signpost, food cart, vending, charging pads, flower beds just off the paved ring
  signpost(5, 4); foodCart(g, -11.5, 4, PI / 2 + 0.3); vending(g, 10.5, -6, -PI / 2 - 0.4, 0x7c3aed); vending(g, 11.4, -4.2, -PI / 2 - 0.4, 0x0ea5e9);
  for (let i = 0; i < 3; i++) chargePad(g, -6 + i * 3, -11.5);
  for (const [x, z] of [[-19, 8], [19, 8], [-19, -8], [19, -8], [-10, 19], [10, 19]]) flowerBed(g, x, z, 1.8, [0xf43f5e, 0xfacc15, 0xa855f7, 0xffffff, 0xfb923c]);
  // picnic lawns between areas (bots hang out here too)
  for (const [x, z, ry, c] of [[-14, 26, 0.3, 0xef4444], [-24, 18, 1.2, 0x3b82f6], [16, 24, -0.4, 0x22c55e], [24, 14, -1.1, 0xf59e0b], [-18, -22, 0.6, 0xa855f7], [14, -24, -0.5, 0xef4444], [52, 8, 0.2, 0x0ea5e9], [-46, -8, -0.3, 0x22c55e]]) { picnic(g, x, z, ry, c); if ((x + z) % 2 === 0) umbrella(g, x, z, c); }
  for (const [x, z] of [[-30, 10], [28, 4], [56, -18], [-60, -2], [8, 30], [-30, -16], [40, 20], [-8, -24]]) flowerBed(g, x, z, 1.4, [0xf472b6, 0xfde047, 0x60a5fa, 0xffffff]);
  // lounge patio, game corner neon arch, OS tower charging row, playground benches
  { const A = AREAS.lounge; for (let i = 0; i < 3; i++) { const x = A.x - 14 + i * 7, z = A.z + 19.5; roundTable(g, x, z, 0xfafaf9); umbrella(g, x, z, [0xa855f7, 0x0ea5e9, 0xf97316][i]); for (let k = 0; k < 2; k++) { chair(g, x + (k ? 0.9 : -0.9), z, 0xa855f7, k ? -PI / 2 : PI / 2); spot('lounge', x + (k ? 0.9 : -0.9), z, k ? -PI / 2 : PI / 2, 'sit'); } g.solid(x, z, 1.1, 1.1, 0.9); }
    for (let i = 0; i < 8; i++) { const x = A.x - 19 + i * 5.4; if (Math.abs(x - A.x) < 4) continue; plantPot(g, x, A.z + 16, 1.2); g.solid(x, A.z + 16, 0.8, 0.8, 1.2); } }
  { const A = AREAS.games; const q = T(A.x, A.z + 13, 0); for (const sx of [-5.5, 5.5]) { q.add('g', rcyl(0.35, 4.6, 0.1, 24), 0x1e1b4b, sx, 0, 0); q.add('l', P.torus, 0xf0abfc, sx, 4.7, 0, PI / 2, 0, 0, 0.4, 0.4, 0.3, 1); q.solid(sx, 0, 0.8, 0.8, 4.6); } q.add('l', torus(0.06, 48, PI), 0x22d3ee, 0, 4.6, 0, 0, 0, 0, 5.5, 2.2, 1, 1.3);
    for (let i = 0; i < 4; i++) { const sp2 = q.pt(-3 + i * 2, 2.5); spot('games', sp2.x, sp2.z, PI, 'stand'); } }
  { const A = AREAS.os; for (let i = 0; i < 4; i++) chargePad(T(A.x - 17, A.z - 9 + i * 6, -PI / 2), 0, 0); }
  { const A = AREAS.chat; flowerBed(g, A.x - 15, A.z + 12, 1.6, [0x2dd4bf, 0xfde047, 0xf472b6]); flowerBed(g, A.x + 15, A.z - 12, 1.6, [0x2dd4bf, 0xfde047, 0xf472b6]); }
}
// ---------------------------------------------------------------- screen painters
export const SCREENDATA = { news: [], bots: [], osLines: [] };
function drawTV(s, t) { const g = s.g, W2 = s.c.width, H = s.c.height; const gr = g.createLinearGradient(0, 0, W2, H); gr.addColorStop(0, '#1e1b4b'); gr.addColorStop(1, '#7c3aed'); g.fillStyle = gr; g.fillRect(0, 0, W2, H);
  g.fillStyle = '#22d3ee'; g.font = '900 92px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('BOTHUB TV', W2 / 2, 140); g.fillStyle = '#fff'; g.font = '700 40px system-ui,sans-serif';
  const lines = SCREENDATA.bots.length ? SCREENDATA.bots.slice(0, 5).map((m) => m.who + ': ' + m.text) : ['Welcome to Bothub, David!', 'Bots check in a few times a day', 'Walk to a bot and press ACT to chat'];
  lines.forEach((l, i) => g.fillText(l.length > 46 ? l.slice(0, 45) + '…' : l, W2 / 2, 240 + i * 62)); }
function drawNews(s) { const g = s.g, W2 = s.c.width, H = s.c.height; g.fillStyle = '#0b0f19'; g.fillRect(0, 0, W2, H); g.fillStyle = '#e31937'; g.fillRect(0, 0, W2, 96); g.fillStyle = '#fff'; g.font = '900 60px system-ui,sans-serif'; g.textAlign = 'left'; g.fillText('TESLA NEWS  ·  live feed', 36, 68);
  const it = SCREENDATA.news; g.font = '700 38px system-ui,sans-serif'; if (!it.length) { g.fillStyle = '#94a3b8'; g.fillText('Loading headlines…', 36, 180); }
  it.slice(0, 6).forEach((n, i) => { g.fillStyle = i % 2 ? '#e2e8f0' : '#f8fafc'; let tx = n.title; while (g.measureText(tx).width > W2 - 330 && tx.length > 10) tx = tx.slice(0, -2); if (tx !== n.title) tx += '…'; g.fillText(tx, 36, 160 + i * 78); g.fillStyle = '#f87171'; g.font = '600 26px system-ui,sans-serif'; g.textAlign = 'right'; g.fillText(n.source || '', W2 - 30, 160 + i * 78); g.textAlign = 'left'; g.font = '700 38px system-ui,sans-serif'; }); }
function drawOSWall(s, t) { const g = s.g, W2 = s.c.width, H = s.c.height; g.fillStyle = '#020617'; g.fillRect(0, 0, W2, H); const cols = ['#38bdf8', '#22c55e', '#facc15', '#f472b6']; const names = ['GAMES', 'TIME JUMPER', 'SCHOOL', 'BOTS'];
  for (let i = 0; i < 4; i++) { const x = 24 + i * 250; g.fillStyle = '#0f172a'; g.beginPath(); g.roundRect(x, 60, 226, 400, 22); g.fill(); g.strokeStyle = cols[i]; g.lineWidth = 5; g.stroke(); g.fillStyle = cols[i]; g.font = '900 32px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(names[i], x + 113, 110);
    for (let k = 0; k < 5; k++) { g.globalAlpha = 0.35 + 0.65 * ((Math.sin(t * 1.5 + i + k) + 1) / 2); g.fillRect(x + 22, 150 + k * 56, 182 * (0.4 + ((i * 3 + k * 7) % 6) / 10), 26); g.globalAlpha = 1; } }
  g.fillStyle = '#e0f2fe'; g.font = '800 30px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText("DAVID'S PERSONAL OS · step up to the round desk", W2 / 2, 40); }

// ---------------------------------------------------------------- prize shop display: little mannequin heads wearing the real cosmetics
function prizeHeads(q) { const show = ['party', 'cowboy', 'tophat', 'crown', 'halo', 'shades']; show.forEach((id, i) => { const x = -2.1 + i * 0.84, y = 1.4, z = 0;
  q.add('x', rcyl(0.16, 0.16, 0.03, 20), 0x334155, x, y, z).add('g', P.sphereLo, 0xe2e8f0, x, y + 0.42, z, 0, 0, 0, 0.21, 0.19, 0.2).add('l', P.sphereLo, 0x38bdf8, x - 0.07, y + 0.43, z + 0.18, 0, 0, 0, 0.03).add('l', P.sphereLo, 0x38bdf8, x + 0.07, y + 0.43, z + 0.18, 0, 0, 0, 0.03);
  const ad = (bk) => ({ add: (geo, c, gx, gy, gz, rx = 0, ry = 0, rz = 0, sx = 1, sy, sz, em = 0) => { const k = 0.7; q.add(bk, geo, c, x + gx * k, y + 0.22 + gy * k, z + gz * k, rx, ry, rz, sx * k, (sy == null ? sx : sy) * k, (sz == null ? sx : sz) * k, em); } });
  cosmeticGeo(id, { m: ad('m'), g: ad('g'), x: ad('x'), l: ad('l'), f: ad('f') }, 'head'); }); }
// ---------------------------------------------------------------- BOTHUB CINEMA (run by Interest Bot): lobby + screening room
function cinemaSeat(t, x, z) { t.rb('f', 0xb91c1c, x, 0.36, z, 0.6, 0.14, 0.55).rb('f', 0xb91c1c, x, 0.42, z + 0.26, 0.6, 0.62, 0.12).rb('f', 0x991b1b, x, 0.05, z + 0.02, 0.5, 0.32, 0.45)
  .rb('x', 0x27272a, x - 0.34, 0, z + 0.05, 0.07, 0.62, 0.6).cyl('x', 0x52525b, x - 0.34, 0.62, z - 0.18, 0.05, 0.06); }
function popBucket(t, x, y, z, s = 1) { t.add('g', lathe([[0, 0], [0.09, 0], [0.12, 0.22], [0.11, 0.23], [0, 0.22]], 16, 'pop'), 0xdc2626, x, y, z, 0, 0, 0, s, s, s); for (let i = 0; i < 6; i++) t.sph('g', 0xfef3c7, x + Math.cos(i * 1.1) * 0.06 * s, y + 0.24 * s, z + Math.sin(i * 1.1) * 0.06 * s, 0.04 * s); }
function buildTheater(scene) { const A = AREAS.theater, w = 28, d = 24, h = 7; const t = walls(A.x, A.z, w, d, h, 0x4c1d95, { doors: { s: [0, 5] }, floor: 0x7f1d1d, roof: 0x2e1065, trim: 0xfacc15, light: 0xffd9a0 });
  // facade: marquee + canopy with bulbs + red carpet + rope lines
  const mq = sign('BOTHUB CINEMA', 9, 1.6, { bg: '#7f1d1d', border: '#facc15', glow: 0.8 }); mq.position.set(A.x, h + 1.25, A.z + d / 2 + 0.25); scene.add(mq);
  const ns = sign('NOW SHOWING · picked by Interest Bot', 7, 0.8, { bg: '#1e1b4b', border: '#f9a8d4', glow: 0.7 }); ns.position.set(A.x, 5.3, A.z + d / 2 + 2.3); scene.add(ns);
  t.rb('g', 0x7f1d1d, 0, 4.4, d / 2 + 1.2, 10, 0.4, 2.4); t.box('l', 0xfde047, 0, 4.36, d / 2 + 2.42, 10, 0.06, 0.04, 0, 0.8); for (let i = 0; i < 21; i++) t.sph('l', 0xfff3c4, -5 + i * 0.5, 4.3, d / 2 + 2.45, 0.07, 0.07, 0.07, 1.4);
  for (const sx of [-1, 1]) { t.add('g', rcyl(0.18, 4.4, 0.05, 20), 0xfacc15, sx * 4.7, 0, d / 2 + 2.2); t.solid(sx * 4.7, d / 2 + 2.2, 0.4, 0.4, 4.4); }
  t.box('f', 0xb91c1c, 0, 0.07, d / 2 + 2, 3, 0.02, 4.2); t.box('f', 0xb91c1c, 0, 0.07, 6, 3, 0.02, 12);
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { const z = d / 2 + 3.6 - i * 1.3; t.cyl('x', 0xfacc15, sx * 2, 0, z, 0.05, 0.95).sph('x', 0xfacc15, sx * 2, 0.98, z, 0.07); if (i < 3) t.add('f', P.capsule, 0xdc2626, sx * 2, 0.82, z - 0.65, PI / 2, 0, 0, 0.04, 1.2, 0.04); }
  // divider wall between lobby (south) and screening room (north), two 3 m doorways
  const zw = -1; for (const [a, b] of [[-14, -12.5], [-9.5, 9.5], [12.5, 14]]) { t.box('w', 0x3b0764, (a + b) / 2, 0, zw, b - a, h, 0.3); const p0 = t.pt((a + b) / 2, zw); solid(p0.x - (b - a) / 2, p0.z - 0.15, p0.x + (b - a) / 2, p0.z + 0.15, 0, h); }
  for (const cx of [-11, 11]) { t.box('w', 0x3b0764, cx, 3.2, zw, 3, h - 3.2, 0.3); t.box('m', 0xfacc15, cx, 3.0, zw, 3.2, 0.2, 0.4); const s = sign(cx < 0 ? 'THEATER 1' : 'THEATER 1', 2.2, 0.45, { bg: '#111827', border: '#facc15' }); s.position.set(A.x + cx, 3.55, A.z + zw + 0.17); scene.add(s); }
  // poster wall (lobby side of the divider): real 3D frames are added by posters.js, sized to each image
  t.box('m', 0x1e1b4b, 0, 1.0, zw + 0.2, 19, 3.6, 0.1); t.box('l', 0xf9a8d4, 0, 4.7, zw + 0.24, 19, 0.06, 0.04, 0, 1.0); t.box('l', 0xf9a8d4, 0, 0.95, zw + 0.24, 19, 0.06, 0.04, 0, 1.0);
  const nw = sign('🎬 NOW SHOWING', 4.2, 0.7, { bg: '#be185d', border: '#fde68a', glow: 0.6 }); nw.position.set(A.x, 5.3, A.z + zw + 0.2); scene.add(nw);
  DYN.posterWall = { x0: A.x - 9.2, x1: A.x + 9.2, y: 2.85, z: A.z + zw + 0.26, h: 2.25 };
  TRIG.push({ x: A.x, z: A.z + 2.6, r: 3.2, label: '🎬 Browse Now Showing', kind: 'theater' });
  // concession stand (west side of the lobby)
  { const q = T(A.x - 11.6, A.z + 5.5, PI / 2); q.rbb('g', 0xb91c1c, 0, 0, 0, 7.5, 1.05, 1.0).rb('m', 0xfef3c7, 0, 1.05, 0, 7.7, 0.07, 1.15).rb('e', 0xe0f2fe, 1.8, 0.2, 0.52, 2.6, 0.75, 0.02); q.solid(0, 0, 7.7, 1.2, 1.2);
    for (let i = 0; i < 12; i++) q.rb('g', [0xfacc15, 0xef4444, 0x3b82f6, 0xa855f7, 0x22c55e][i % 5], 0.8 + (i % 6) * 0.36, 0.35 + Math.floor(i / 6) * 0.3, 0.38, 0.26, 0.22, 0.12);
    // popcorn machine
    q.rb('g', 0xdc2626, -2.4, 1.1, -0.1, 1.1, 0.25, 0.8).rb('e', 0xfef9c3, -2.4, 1.35, -0.1, 1.0, 0.95, 0.72).rb('g', 0xdc2626, -2.4, 2.3, -0.1, 1.15, 0.28, 0.85).add('x', rcyl(0.2, 0.18, 0.04, 20), 0x9ca3af, -2.4, 2.0, -0.1);
    for (let i = 0; i < 36; i++) q.sph('g', i % 7 ? 0xfef3c7 : 0xfde68a, -2.8 + (i % 6) * 0.16, 1.42 + Math.floor(i / 12) * 0.08 + (i % 2) * 0.03, -0.35 + Math.floor((i % 12) / 6) * 0.3, 0.05);
    for (let i = 0; i < 4; i++) popBucket(q, -1.3 + i * 0.32, 1.12, 0.25, 1);
    // soda fountain + cups
    q.rb('x', 0xd4d4d8, 2.6, 1.12, -0.25, 1.4, 0.9, 0.45).rb('l', 0x38bdf8, 2.6, 1.75, -0.02, 1.2, 0.18, 0.02, 0, 0.6); for (let i = 0; i < 4; i++) q.cyl('x', 0x52525b, 2.1 + i * 0.33, 1.35, -0.02, 0.03, 0.12);
    for (let i = 0; i < 5; i++) q.add('g', lathe([[0, 0], [0.05, 0], [0.065, 0.2], [0, 0.2]], 14, 'cupc'), [0xef4444, 0x3b82f6, 0xfacc15][i % 3], 1.3 + i * 0.17, 1.12, 0.3);
    // back shelves + menu board
    q.rb('m', 0x450a0a, 0, 0, -1.6, 7.4, 2.4, 0.45); for (let s4 = 0; s4 < 3; s4++) for (let i = 0; i < 12; i++) q.rb('g', [0xfacc15, 0xf472b6, 0x22d3ee, 0xf97316][(i + s4) % 4], -3.2 + i * 0.58, 0.2 + s4 * 0.7, -1.45, 0.34, 0.42, 0.18);
    const mb = sign('🍿 POPCORN · 🥤 SODA · 🌭 HOT DOGS · 🍫 CANDY', 6.4, 0.9, { bg: '#111827', border: '#facc15' }); const mp = q.pt(0, -1.35); mb.position.set(mp.x + 0.02, 3.4, mp.z); mb.rotation.y = PI / 2; scene.add(mb);
    TRIG.push({ x: A.x - 10.2, z: A.z + 5.5, r: 2.2, label: '🍿 Concession stand', kind: 'snack' }); }
  // ticket booth (east side) — Interest Bot is the host
  { const q = T(A.x + 11.2, A.z + 6.5, -PI / 2); q.rbb('g', 0x7c3aed, 0, 0, 0, 3.4, 1.1, 1.3).rb('m', 0xfde68a, 0, 1.1, 0.1, 3.5, 0.07, 1.4).rb('e', 0xe0f2fe, 0, 1.2, 0.6, 3.2, 1.5, 0.04).rb('g', 0x7c3aed, 0, 2.7, 0, 3.5, 0.5, 1.4).rb('x', 0x111827, 1.1, 1.17, 0.35, 0.5, 0.3, 0.35);
    for (let i = 0; i < 6; i++) q.rb('g', 0xfef3c7, -1.2 + i * 0.12, 1.17, 0.45, 0.1, 0.02, 0.2); q.solid(0, 0, 3.5, 1.4, 2.9);
    const tb = sign('🎟️ TICKETS', 2.6, 0.55, { bg: '#7c3aed', border: '#fde68a' }); const tp = q.pt(0, 0.75); tb.position.set(tp.x, 3.45, tp.z); tb.rotation.y = -PI / 2; scene.add(tb);
    const hs = q.pt(-0.9, 1.15); SPOTS.theater.push({ x: hs.x, z: hs.z, yaw: -PI / 2, pose: 'wave', y: 0, taken: null, host: true });
    const tr = q.pt(0.8, 1.7); TRIG.push({ x: tr.x, z: tr.z, r: 2.0, label: '🎟️ Box office · Interest Bot\'s picks', kind: 'picks' }); }
  // lobby seating, tables, plants, arcade cabs, chat kiosk
  for (const [x, z, ry] of [[-4.5, 9.5, PI], [4.5, 9.5, PI]]) { const q = T(A.x + x, A.z + z, ry); couch(q, 0, 0, 0x7c3aed, 2.6); q.solid(0, 0, 2.7, 1.0, 0.9); for (const s2 of [-0.8, 0.8]) { const sp = q.pt(s2, 0.25); spot('theater', sp.x, sp.z, ry, 'sit'); } }
  for (const [x, z] of [[-6.5, 3.5], [6.5, 3.5]]) { roundTable(t, x, z, 0xfde68a); t.solid(x, z, 1.1, 1.1, 0.9); popBucket(t, x + 0.15, 0.76, z, 1); for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2 + 0.5; const cx = x + Math.sin(a) * 0.95, cz = z + Math.cos(a) * 0.95; chair(t, cx, cz, 0xdc2626, a + PI); spot('theater', A.x + cx, A.z + cz, a + PI, 'sit'); } }
  for (const [x, z] of [[-13, 11], [13, 11], [-13, 0.2], [13, 0.2], [-2.5, 11.2], [2.5, 11.2]]) { plantPot(t, x, z, 1.3); t.solid(x, z, 0.8, 0.8, 1.2); }
  for (let i = 0; i < 2; i++) arcadeCab(T(A.x + 13.2, A.z + 1.6 + i * 1.1, -PI / 2), 0, 0, [0xdb2777, 0x2563eb][i], [0xfde68a, 0x22d3ee][i]);
  kiosk(t, 9, 10.5, PI, 'theater');
  // screening room: big screen, curtains, stage, projector beam, 3 rows x 10 seats
  t.rb('g', 0x0b0f19, 0, 0.75, -d / 2 + 0.4, 12.6, 6.3, 0.3); t.rb('m', 0x3f0d12, 0, 0, -d / 2 + 1.1, 13.5, 0.55, 1.4); t.solid(0, -d / 2 + 1.1, 13.6, 1.5, 0.6);
  for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) t.add('f', P.capsule, i % 2 ? 0xb91c1c : 0x991b1b, sx * (6.6 + i * 0.28), 3.4, -d / 2 + 0.75, 0, 0, 0, 0.32, 6.4, 0.22);
  DYN.cine = screen(A.x, 3.9, A.z - d / 2 + 0.58, 0, 1280, 640, 11.6, (s3) => { if (DYN.cineDraw) DYN.cineDraw(s3); else { s3.g.fillStyle = '#000'; s3.g.fillRect(0, 0, 1280, 640); } }, 'cine');
  t.rb('x', 0x111827, 0, 5.6, zw - 0.35, 0.8, 0.6, 0.4).add('l', P.sphereLo, 0xfffbe6, 0, 5.9, zw - 0.56, 0, 0, 0, 0.12, 0.12, 0.05, 2);
  const rows = [-7.2, -5.5, -3.8]; rows.forEach((rz, ri) => { for (let i = 0; i < 10; i++) { const x = -4.6 + i * 1.02 + (ri % 2 ? 0.2 : 0); cinemaSeat(t, x, rz); if ((i + ri) % 3 === 1 && !(ri === 1 && i === 6)) spot('theater', A.x + x, A.z + rz + 0.05, PI, 'sit'); } t.solid(0.2, rz + 0.1, 10.8, 0.8, 1.0); });
  popBucket(t, -4.6 + 7 * 1.02 + 0.2, 0.5, -5.5, 1.1); DYN.cineSeat = { x: A.x - 4.6 + 6 * 1.02 + 0.2, z: A.z - 5.45, y: 0.5 };
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) t.add('l', P.sphereLo, 0xfbbf24, sx * 13.7, 2.6, -10 + i * 2.6, 0, 0, 0, 0.1, 0.28, 0.1, 1.0);
}
// ---------------------------------------------------------------- LOUNGE extras: reading nook, more cabinets, foosball, plants, art
function loungeExtras() { const A = AREAS.lounge, d = 30; const t = T(A.x, A.z, 0);
  for (let i = 0; i < 3; i++) { arcadeCab(T(A.x - 9 + i * 1.1, A.z - d / 2 + 1.0, 0), 0, 0, [0x7c3aed, 0x0891b2, 0xdb2777][i], [0xfde047, 0xf0abfc, 0x86efac][i]); spot('lounge', A.x - 9 + i * 1.1, A.z - d / 2 + 2.1, PI, 'play'); }
  for (let i = 0; i < 3; i++) { arcadeCab(T(A.x + 6 + i * 1.1, A.z - d / 2 + 1.0, 0), 0, 0, [0xea580c, 0x16a34a, 0x2563eb][i], [0x22d3ee, 0xfde047, 0xf472b6][i]); spot('lounge', A.x + 6 + i * 1.1, A.z - d / 2 + 2.1, PI, 'play'); }
  // reading nook: two armchairs, side table, lamp, bookshelf on the west wall
  t.add('f', rcyl(1.9, 0.03, 0.02, 40), 0x065f46, -14.5, 0.06, -10);
  { const q = T(A.x - 16.6, A.z - 10, PI / 2); couch(q, 0, 0, 0x0d9488, 1.2); q.solid(0, 0, 1.3, 1.0, 0.9); spot('lounge', A.x - 16.3, A.z - 10, PI / 2, 'sit'); }
  { const q = T(A.x - 12.4, A.z - 10, -PI / 2); couch(q, 0, 0, 0xd97706, 1.2); q.solid(0, 0, 1.3, 1.0, 0.9); spot('lounge', A.x - 12.7, A.z - 10, -PI / 2, 'sit'); }
  coffeeTable(t, -14.5, -10); t.solid(-14.5, -10, 1.1, 1.1, 0.5); floorLamp(t, -14.5, -12.2); bookshelf(t, -19.4, -10, PI / 2); bookshelf(t, -19.4, -12, PI / 2);
  // foosball
  { const q = T(A.x + 12.5, A.z - 10.5, 0); q.rb('g', 0x92400e, 0, 0.55, 0, 1.4, 0.35, 0.8).rb('e', 0x16a34a, 0, 0.9, 0, 1.3, 0.02, 0.7); for (const sx of [-1, 1]) for (const sz of [-1, 1]) q.rb('x', 0x27272a, sx * 0.6, 0, sz * 0.32, 0.1, 0.6, 0.1);
    for (let i = 0; i < 4; i++) { q.add('x', P.cyl, 0xd4d4d8, -0.45 + i * 0.3, 0.95, 0, PI / 2, 0, 0, 0.012, 1.3, 0.012); for (let k = 0; k < 3; k++) q.sph('g', i % 2 ? 0xef4444 : 0x2563eb, -0.45 + i * 0.3, 0.88, -0.2 + k * 0.2, 0.035, 0.08, 0.035); }
    q.solid(0, 0, 1.5, 0.9, 1.0); spot('lounge', A.x + 12.5, A.z - 11.6, 0, 'play'); spot('lounge', A.x + 12.5, A.z - 9.4, PI, 'play'); }
  // more plants + framed abstract art (solid-colour 3D panels, no images) + side tables with snacks
  for (const [x, z, s] of [[-19, -7, 1.5], [-19, 11.5, 1.5], [-13, 13.8, 1.3], [13, 13.8, 1.3], [4.9, -14, 1.1], [-4.9, -14, 1.1], [16, -13.6, 1.3]]) { plantPot(t, x, z, s); t.solid(x, z, 0.8, 0.8, 1.2); }
  for (const [x, c1, c2] of [[-11.5, 0xf472b6, 0x38bdf8], [11.5, 0xfacc15, 0x8b5cf6]]) { t.rb('m', 0x1f2937, x, 2.6, -d / 2 + 0.3, 2.0, 1.4, 0.08); t.box('g', c1, x - 0.4, 2.75, -d / 2 + 0.36, 0.9, 1.1, 0.04); t.box('g', c2, x + 0.45, 2.75, -d / 2 + 0.36, 0.8, 1.1, 0.04); t.sph('g', 0xffffff, x, 3.3, -d / 2 + 0.4, 0.22, 0.22, 0.05); }
  for (const [px, pz] of [[-10, -4], [6, -4], [-2, 7]]) { const q = T(A.x + px + 2.1, A.z + pz - 2.4, 0); q.add('g', rcyl(0.3, 0.5, 0.05, 20), 0xe5e7eb, 0, 0, 0); popBucket(q, 0.05, 0.5, 0, 0.8); }
}
