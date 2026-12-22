// Optimus Land: a high-tech city east of Bothub, joined by the Optimus Road and bridge.
// Includes the Optimus Ship Port (board a hover ship and fly), the Ratita Industries branch (paid DLC, locked until bought in the DLC Shop)
// and a new bonus cabinet. Dense, tidy, real 3D geometry, chunked vertex-coloured batches.
import * as THREE from 'three';
import { Batch, solid, sign, PI, COL } from './kit.js';
import { P } from './geo.js';
import { rcyl, torus, cone, lathe } from './shapes.js';

export const OPT = { x0: 128, x1: 372, road: { z: 20 }, city: { x: 246, z: 14 }, port: { x: 250, z: -56 }, branch: { x: 196, z: -30 } };
export const OTRIG = [];
export const ODYN = {};
export const PLATFORMS = []; // walkable raised floors {x0,x1,z0,z1,y}
export const ZONES_UNDER = []; // underground floor zones {x0,x1,z0,z1,y}
const GB = new THREE.BoxGeometry(1, 1, 1);
const WHITE = 0xe2e8f0, DARK = 0x1e293b, NEON = 0x22d3ee, PURPLE = 0x8b5cf6, PINK = 0xf472b6;

function T(b, ox, oz, yaw = 0) { const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const wx = (x, z) => ox + x * cs + z * sn, wz = (x, z) => oz - x * sn + z * cs;
  const o = {
    add(bk, g, c, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy, sz, em = 0) { b.add(bk, g, c, wx(x, z), y, wz(x, z), rx, ry + yaw, rz, sx, sy == null ? sx : sy, sz == null ? sx : sz, em); return o; },
    box(bk, c, x, y, z, w, h, d, ry = 0, em = 0) { return o.add(bk, (GB) || new THREE.BoxGeometry(1, 1, 1), c, x, y + h / 2, z, 0, ry, 0, w, h, d, em); },
    pt(x, z) { return { x: wx(x, z), z: wz(x, z) }; },
  }; return o; }

function tower(b, x, z, w, d, h, c, accent, seed) {
  c = ({ 0xe0e7ff: 0xa3aede, 0xdbeafe: 0x9cb8e8, 0xf1f5f9: 0xc2ccdb })[c] ?? c; // deeper facade tint so the street towers don't read pale/washed in daylight // slightly deeper facade tint so towers don't read pale/washed in daylight
  const t = T(b, x, z);
  t.add('m', P.rboxS, c, 0, h / 2, 0, 0, 0, 0, w, h, d);
  t.add('m', P.rboxS, DARK, 0, h + 0.6, 0, 0, 0, 0, w * 0.6, 1.2, d * 0.6);
  t.add('l', P.cyl || new THREE.CylinderGeometry(1, 1, 1), accent, 0, h + 2.6, 0, 0, 0, 0, 0.12, 3, 0.12, 1.2);
  // window bands (emissive strips on all 4 faces)
  const floors = Math.floor((h - 3) / 3.2);
  for (let f = 0; f < floors; f++) { const y = 2.4 + f * 3.2; const lit = ((seed + f) % 3) !== 0;
    t.add('l', (GB), lit ? accent : 0x334155, 0, y, d / 2 + 0.03, 0, 0, 0, w - 1.2, 1.3, 0.06, lit ? 0.55 : 0.1);
    t.add('l', (GB), lit ? accent : 0x334155, 0, y, -d / 2 - 0.03, 0, 0, 0, w - 1.2, 1.3, 0.06, lit ? 0.55 : 0.1);
    t.add('l', (GB), ((seed + f) % 2) ? accent : 0x334155, w / 2 + 0.03, y, 0, 0, 0, 0, 0.06, 1.3, d - 1.2, 0.5);
    t.add('l', (GB), ((seed + f) % 2) ? accent : 0x334155, -w / 2 - 0.03, y, 0, 0, 0, 0, 0.06, 1.3, d - 1.2, 0.5); }
  t.add('m', P.rboxS, 0x94a3b8, 0, 0.5, 0, 0, 0, 0, w + 1.2, 1.0, d + 1.2);
  solid(x - w / 2 - 0.6, z - d / 2 - 0.6, x + w / 2 + 0.6, z + d / 2 + 0.6, 0, h);
}
function lampPost(b, x, z, c = NEON) { const t = T(b, x, z); t.add('x', P.cyl, 0x475569, 0, 2.4, 0, 0, 0, 0, 0.09, 4.8, 0.09); t.add('x', torus(0.06, 16, PI), 0x475569, 0.45, 4.75, 0, 0, 0, 0, 1, 1, 1); t.add('l', P.sphereLo, c, 0.95, 4.55, 0, 0, 0, 0, 0.22, 0.16, 0.22, 1.3); solid(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 0, 4); }
function planter(b, x, z, c = 0x22c55e) { const t = T(b, x, z); t.add('m', rcyl(1.0, 0.6, 0.08, 20), 0xcbd5e1, 0, 0, 0); t.add('g', P.sphereLo, c, 0, 0.95, 0, 0, 0, 0, 0.85, 0.6, 0.85); t.add('g', cone(10), 0x16a34a, 0, 1.8, 0, 0, 0, 0, 0.45, 1.4, 0.45); solid(x - 1, z - 1, x + 1, z + 1, 0, 1.2); }
function bench(b, x, z, ry = 0) { const t = T(b, x, z, ry); t.add('m', P.rboxS, 0x64748b, 0, 0.45, 0, 0, 0, 0, 2.0, 0.12, 0.6); t.add('m', P.rboxS, 0x64748b, 0, 0.85, -0.26, 0, 0, 0, 2.0, 0.7, 0.1); t.add('l', (GB), NEON, 0, 0.36, 0.3, 0, 0, 0, 1.9, 0.05, 0.03, 0.8); solid(x - 1.1, z - 0.4, x + 1.1, z + 0.4, 0, 1); }
function holo(scene, text, x, y, z, ry, w = 6, h = 1.4, bg = '#020617', border = '#22d3ee') { const s = sign(text, w, h, { bg, border, glow: 0.9 }); s.position.set(x, y, z); s.rotation.y = ry; scene.add(s); return s; }

export function shipMesh(tint = 0x8b5cf6, scale = 2.1) { // detailed hover ship, nose toward +z
  const g = new THREE.Group(); const inner = new THREE.Group(); g.add(inner);
  const mat = (c, e = 0, m = 0.4, r = 0.35) => new THREE.MeshStandardMaterial({ color: c, emissive: e ? c : 0, emissiveIntensity: e, metalness: m, roughness: r });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.castShadow = true; inner.add(o); return o; };
  const hull = mat(0xf1f5f9, 0, 0.55, 0.28), dark = mat(0x1e293b, 0, 0.6, 0.35), acc = mat(tint, 0, 0.45, 0.3), glow = mat(0x22d3ee, 1.4), glass = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.62, metalness: 0.1, roughness: 0.05 });
  // fuselage: rounded body + tapered nose + tail
  add(new THREE.CapsuleGeometry(0.78, 2.4, 8, 24), hull, 0, 0.95, -0.1, PI / 2, 0, 0, 1, 1, 0.68);
  add(new THREE.ConeGeometry(0.76, 1.5, 24), hull, 0, 0.92, 2.0, PI / 2, 0, 0, 1, 1, 0.66);
  add(new THREE.SphereGeometry(0.2, 14, 10), glow, 0, 0.92, 2.72);
  add(new THREE.BoxGeometry(1.3, 0.18, 3.4), acc, 0, 0.5, -0.1);
  add(new THREE.BoxGeometry(0.16, 0.06, 3.0), glow, 0, 1.47, -0.5);
  // cockpit canopy with frame + seats
  add(new THREE.SphereGeometry(0.62, 24, 16), glass, 0, 1.28, 0.75, 0, 0, 0, 0.92, 0.62, 1.45);
  add(new THREE.TorusGeometry(0.6, 0.05, 8, 28), dark, 0, 1.2, 0.75, PI / 2, 0, 0, 0.95, 1.45, 1);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.34, 0.4, 0.36), dark, s * 0.22, 1.25, 0.45);
  // wings with winglets, engine pods with glowing intakes and thrusters
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(2.1, 0.12, 1.25), acc, s * 1.6, 0.82, -0.35, 0, s * 0.18, s * 0.06);
    add(new THREE.BoxGeometry(1.9, 0.04, 0.12), glow, s * 1.6, 0.9, 0.2, 0, s * 0.18, 0);
    { // swept winglet: tapered 3D fin (was a plain flat box that read as a white slab on the ship side)
      const ws = new THREE.Shape(); ws.moveTo(-0.45, 0); ws.lineTo(0.45, 0); ws.lineTo(0.12, 0.78); ws.lineTo(-0.22, 0.78); ws.closePath();
      const wg = new THREE.ExtrudeGeometry(ws, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2 }); wg.translate(0, 0, -0.04);
      add(wg, acc, s * 2.62, 0.84, -0.55, 0, PI / 2, s * 0.22); }
    const pod = add(new THREE.CylinderGeometry(0.36, 0.42, 1.5, 20), dark, s * 2.25, 0.72, -0.35, PI / 2);
    add(new THREE.TorusGeometry(0.36, 0.06, 8, 24), glow, s * 2.25, 0.72, 0.42);
    add(new THREE.CylinderGeometry(0.26, 0.34, 0.3, 18), mat(0x475569), s * 2.25, 0.72, -1.2, PI / 2);
    const fl = add(new THREE.ConeGeometry(0.24, 1.1, 14), new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 }), s * 2.25, 0.72, -1.85, -PI / 2);
    g.userData.flames = (g.userData.flames || []).concat([fl]);
    // rear main engines
    add(new THREE.CylinderGeometry(0.26, 0.34, 0.9, 16), dark, s * 0.5, 0.8, -1.95, PI / 2);
    const fl2 = add(new THREE.ConeGeometry(0.22, 0.9, 12), new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.85 }), s * 0.5, 0.8, -2.75, -PI / 2);
    g.userData.flames.push(fl2);
    // tail fins
    { // tail fin: swept tapered 3D fin (the old square plate read as a flat box stuck on the ship)
      const ts = new THREE.Shape(); ts.moveTo(-0.5, 0); ts.lineTo(0.5, 0); ts.lineTo(-0.05, 1.05); ts.lineTo(-0.42, 1.0); ts.closePath();
      const tg = new THREE.ExtrudeGeometry(ts, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }); tg.translate(0, 0, -0.035);
      add(tg, acc, s * 0.62, 1.12, -1.75, 0, PI / 2, s * 0.22); }
    // landing skids
    add(new THREE.BoxGeometry(0.12, 0.1, 2.2), dark, s * 0.7, 0.08, 0.1);
    for (const zz of [-0.7, 0.8]) add(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 8), dark, s * 0.7, 0.3, zz);
    // side lights
    add(new THREE.SphereGeometry(0.08, 8, 6), mat(s < 0 ? 0xef4444 : 0x22c55e, 1.5), s * 2.66, 1.48, -0.55);
  }
  // belly hover glow ring
  add(new THREE.TorusGeometry(0.7, 0.07, 8, 28), glow, 0, 0.36, 0.0, PI / 2);
  // antenna
  add(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6), dark, 0.3, 1.9, -0.9); add(new THREE.SphereGeometry(0.07, 8, 6), mat(0xf43f5e, 1.5), 0.3, 2.27, -0.9);
  inner.scale.setScalar(scale);
  return g; }
export function buildOptimus(scene) {
  const b = new Batch(40);
  const O = OPT;
  // ---------- ground extension + road + bridge
  const gw = O.x1 - 126 + 6, gcx = (126 + O.x1 + 6) / 2;
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(gw, 206, 1, 1), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })); gnd.rotation.x = -PI / 2; gnd.position.set(gcx, -0.02, 0); gnd.receiveShadow = true; scene.add(gnd);
  // road from Bothub plaza east edge to the city
  const rz = O.road.z;
  b.add('m', (GB), 0x334155, (14 + 172) / 2, 0.035, rz, 0, 0, 0, 158, 0.06, 7);
  // river + bridge between x 134 and 150
  b.add('m', (GB), 0x1d4ed8, 142, -0.0, 0, 0, 0, 0, 16, 0.03, 206);
  b.add('l', (GB), 0x38bdf8, 142, 0.005, 0, 0, 0, 0, 12, 0.03, 206, 0.15);
  b.add('m', (GB), 0x94a3b8, 142, 0.1, rz, 0, 0, 0, 18, 0.25, 8.4);
  for (const s of [-1, 1]) { b.add('m', (GB), 0xe2e8f0, 142, 1.0, rz + s * 4.1, 0, 0, 0, 18, 0.12, 0.14); b.add('l', (GB), NEON, 142, 0.55, rz + s * 4.1, 0, 0, 0, 18, 0.06, 0.06, 1);
    for (let i = 0; i <= 6; i++) b.add('m', (GB), 0xe2e8f0, 133.5 + i * 2.85, 0.6, rz + s * 4.1, 0, 0, 0, 0.12, 1.0, 0.12);
    solid(133, rz + s * 4.1 - 0.2, 151, rz + s * 4.1 + 0.2, 0, 1.4);
    for (const px of [135, 149]) { b.add('m', P.cyl, 0xcbd5e1, px, 4.5, rz + s * 4.1, 0, 0, 0, 0.35, 9, 0.35); } }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const k = i / 6; const y = 8.6 - Math.sin(k * PI) * 0.0; b.add('x', (GB), 0x94a3b8, 135 + k * 14, 8.6, rz + s * 4.1, 0, 0, 0, 0.06, 0.06, 0.06); }
  // river banks block walking into water except on the bridge
  solid(134, -104, 150, rz - 4.4, 0, 2); solid(134, rz + 4.4, 150, 104, 0, 2);
  // road markings
  for (let x = 18; x < 200; x += 5) if (x < 133 || x > 151) b.add('l', (GB), 0xfde047, x, 0.065, rz, 0, 0, 0, 2.4, 0.01, 0.18, 0.2);
  // welcome arch
  { const ax = 156; for (const s of [-1, 1]) { b.add('m', P.cyl, 0x8b5cf6, ax, 3.6, rz + s * 4.6, 0, 0, 0, 0.4, 7.2, 0.4); solid(ax - 0.5, rz + s * 4.6 - 0.5, ax + 0.5, rz + s * 4.6 + 0.5, 0, 7); b.add('l', P.sphereLo, NEON, ax, 7.4, rz + s * 4.6, 0, 0, 0, 0.4, 0.4, 0.4, 1.4); }
    b.add('m', (GB), 0x1e1b4b, ax, 6.6, rz, 0, 0, 0, 0.6, 1.8, 9.6); holo(scene, 'OPTIMUS LAND', ax - 0.35, 6.6, rz, -PI / 2, 8.4, 1.5, '#0b1026', '#a78bfa'); holo(scene, 'OPTIMUS LAND', ax + 0.35, 6.6, rz, PI / 2, 8.4, 1.5, '#0b1026', '#a78bfa');
    holo(scene, '→ OPTIMUS LAND', 118, 3.6, rz + 5.2, PI, 5, 1.1, '#0b1026', '#22d3ee'); b.add('x', P.cyl, 0x475569, 118, 1.5, rz + 5.2, 0, 0, 0, 0.08, 3, 0.08); }
  // ---------- city ground: plazas and streets
  const C = O.city;
  b.add('m', (GB), 0x475569, 262, 0.0, 0, 0, 0, 0, 216, 0.04, 196);
  // main avenues
  for (const z of [-20, 20, 56]) b.add('m', (GB), 0x1f2937, 262, 0.03, z, 0, 0, 0, 214, 0.03, 9);
  for (const x of [172, 222, 272, 322]) b.add('m', (GB), 0x1f2937, x, 0.03, 0, 0, 0, 0, 9, 0.03, 196);
  for (const z of [-20, 20, 56]) for (let x = 156; x < 366; x += 6) b.add('l', (GB), 0x22d3ee, x, 0.05, z, 0, 0, 0, 2.6, 0.01, 0.16, 0.5);
  for (const x of [172, 222, 272, 322]) for (let z = -94; z < 96; z += 6) b.add('l', (GB), 0xa78bfa, x, 0.05, z, 0, 0, 0, 0.16, 0.01, 2.6, 0.5);
  // central plaza with holo obelisk
  b.add('m', rcyl(15, 0.12, 0.04, 48), 0xcbd5e1, C.x, 0, C.z, 0, 0, 0, 1); b.add('l', torus(0.02, 96), NEON, C.x, 0.14, C.z, PI / 2, 0, 0, 14.6, 14.6, 0.3, 0.9); // thin neon ring: P.torus tube 0.3 x scale 14.6 became a ~4 m glowing cyan band washing the street
  b.add('m', lathe([[0, 0], [2.4, 0], [2.2, 0.8], [0, 0.8]], 32, 'ob'), 0x334155, C.x, 0.1, C.z, 0, 0, 0, 1);
  b.add('l', new THREE.OctahedronGeometry(1.6, 0), 0xa78bfa, C.x, 5.2, C.z, 0, 0.4, 0, 1, 2.2, 1, 1.2);
  for (let i = 0; i < 3; i++) b.add('l', P.torus, [NEON, PINK, 0xfde047][i], C.x, 4.4 + i * 0.9, C.z, PI / 2 + 0.25 * i, 0, 0.2 * i, 3.2 + i * 0.5, 3.2 + i * 0.5, 0.3, 1);
  solid(C.x - 2.5, C.z - 2.5, C.x + 2.5, C.z + 2.5, 0, 3);
  ODYN.holo = true;
  // towers in tidy blocks
  const TW = [
    [186, 38, 12, 12, 26, 0xdbeafe, NEON], [206, 40, 10, 12, 34, 0xe0e7ff, PURPLE], [186, 76, 13, 12, 22, 0xf1f5f9, PINK], [207, 78, 11, 12, 40, 0xdbeafe, NEON],
    [238, 38, 12, 12, 30, 0xe0e7ff, NEON], [256, 40, 11, 12, 46, 0xf1f5f9, PURPLE], [238, 78, 12, 12, 24, 0xdbeafe, PINK], [257, 77, 12, 12, 32, 0xe0e7ff, NEON],
    [288, 38, 12, 12, 38, 0xf1f5f9, NEON], [307, 40, 12, 12, 28, 0xdbeafe, PINK], [288, 78, 12, 12, 44, 0xe0e7ff, PURPLE], [308, 77, 11, 12, 26, 0xf1f5f9, NEON],
    [338, 38, 12, 12, 30, 0xdbeafe, NEON], [340, 78, 12, 12, 36, 0xe0e7ff, PINK], [340, 0, 12, 14, 34, 0xf1f5f9, PURPLE], [340, -36, 12, 12, 24, 0xdbeafe, NEON],
    [186, -2, 12, 12, 20, 0xe0e7ff, PINK], [206, -2, 10, 12, 28, 0xf1f5f9, NEON],
    [288, 0, 12, 12, 26, 0xdbeafe, PURPLE], [308, 0, 12, 12, 36, 0xe0e7ff, NEON], [288, -34, 12, 12, 22, 0xf1f5f9, PINK], [308, -36, 12, 12, 30, 0xdbeafe, NEON],
    [186, 60, 10, 10, 18, 0xf1f5f9, NEON],
  ];
  TW.forEach((t, i) => tower(b, t[0], t[1], t[2], t[3], t[4], t[5], t[6], i));
  // street furniture: lamps, planters, benches in tidy rows
  for (const z of [-20, 20, 56]) for (let x = 160; x <= 364; x += 14) { if ([172, 222, 272, 322].some((a) => Math.abs(a - x) < 7)) continue; const inBranch = (px, pz) => px > OPT.branch.x - 14 && px < OPT.branch.x + 14 && pz > OPT.branch.z - 11 && pz < OPT.branch.z + 11;
    if (!inBranch(x, z + 5.4)) lampPost(b, x, z + 5.4); const x2 = x + 7 < 366 ? x + 7 : x; if (!inBranch(x2, z - 5.4)) lampPost(b, x2, z - 5.4); } // no street lamps poking through the Ratita branch
  for (let a = 0; a < 8; a++) { const an = a / 8 * PI * 2 + PI / 8; planter(b, C.x + Math.cos(an) * 11.5, C.z + Math.sin(an) * 11.5); }
  for (let a = 0; a < 4; a++) { const an = a / 4 * PI * 2; bench(b, C.x + Math.cos(an) * 8, C.z + Math.sin(an) * 8, -an + PI / 2); }
  // hover cars parked along avenues (static, tidy)
  const car = (x, z, ry, c) => { const t = T(b, x, z, ry); t.add('g', P.capsule, c, 0, 0.75, 0, PI / 2, 0, 0, 1.7, 3.4, 0.7); t.add('g', P.sphereLo, 0x0f172a, 0, 1.1, -0.1, 0, 0, 0, 0.75, 0.45, 1.2); t.add('l', (GB), NEON, 0, 0.42, 0, 0, 0, 0, 1.5, 0.05, 3.0, 1); solid(x - 1.2, z - 1.9, x + 1.2, z + 1.9, 0, 1.4); };
  [[180, 25, 0, 0xf43f5e], [196, 25, 0, 0xfacc15], [236, 15, 0, 0x22d3ee], [286, 25, 0, 0xa78bfa], [300, 15, 0, 0xf8fafc], [227, 62, PI / 2, 0x34d399], [316, -25, 0, 0xfb923c]].forEach((c) => car(...c));

  // ---------- SHIP PORT (north side)
  const PT = O.port;
  b.add('m', (GB), 0x334155, PT.x, 0.02, PT.z, 0, 0, 0, 120, 0.06, 64);
  b.add('l', (GB), NEON, PT.x, 0.06, PT.z + 31.6, 0, 0, 0, 120, 0.02, 0.3, 0.8);
  // hangar (open front facing south)
  { const hx = PT.x - 34, hz = PT.z - 18, w = 30, d = 22, h = 11;
    b.add('m', P.rboxS, 0x94a3b8, hx, h / 2, hz - d / 2, 0, 0, 0, w, h, 0.5); solid(hx - w / 2, hz - d / 2 - 0.3, hx + w / 2, hz - d / 2 + 0.3, 0, h);
    for (const s of [-1, 1]) { b.add('m', P.rboxS, 0xcbd5e1, hx + s * w / 2, h / 2, hz, 0, 0, 0, 0.5, h, d); solid(hx + s * w / 2 - 0.3, hz - d / 2, hx + s * w / 2 + 0.3, hz + d / 2, 0, h);
      b.add('l', (GB), NEON, hx + s * (w / 2 - 0.3), h - 1.5, hz, 0, 0, 0, 0.08, 0.2, d - 1, 1); }
    b.add('m', (GB), 0x64748b, hx, h + 0.3, hz, 0, 0, 0, w + 1, 0.6, d + 1);
    { const rc = solid(hx - w / 2 - 0.5, hz - d / 2 - 0.5, hx + w / 2 + 0.5, hz + d / 2 + 0.5, h, h + 0.6); rc.camOnly = true; rc.roof = true; }
    b.add('m', (GB), 0xcbd5e1, hx - 10.5, h / 2, hz + d / 2, 0, 0, 0, 9, h, 0.5); b.add('m', (GB), 0xcbd5e1, hx + 10.5, h / 2, hz + d / 2, 0, 0, 0, 9, h, 0.5);
    solid(hx - 15, hz + d / 2 - 0.3, hx - 6, hz + d / 2 + 0.3, 0, h); solid(hx + 6, hz + d / 2 - 0.3, hx + 15, hz + d / 2 + 0.3, 0, h);
    holo(scene, 'OPTIMUS SHIP PORT', hx, h - 2.2, hz + d / 2 + 0.35, 0, 10, 1.5, '#020617', '#22d3ee');
    // hangar interior: tool benches, fuel cells, crates, a parked ship on a lift
    for (let i = 0; i < 4; i++) { b.add('m', P.rboxS, 0xf59e0b, hx - 12, 0.55, hz - 8 + i * 4.5, 0, 0, 0, 2.2, 1.1, 1.4); solid(hx - 13.2, hz - 8.8 + i * 4.5, hx - 10.8, hz - 7.2 + i * 4.5, 0, 1.1); }
    for (let i = 0; i < 5; i++) { b.add('l', P.cyl, [0x22d3ee, 0xa78bfa][i % 2], hx + 12.5, 0.9, hz - 8 + i * 3.4, 0, 0, 0, 0.45, 1.8, 0.45, 0.7); solid(hx + 12, hz - 8.5 + i * 3.4, hx + 13, hz - 7.5 + i * 3.4, 0, 1.8); }
    b.add('m', P.cyl, 0x475569, hx + 2, 0.3, hz - 3, 0, 0, 0, 4.2, 0.6, 4.2); solid(hx - 2.2, hz - 7.2, hx + 6.2, hz + 1.2, 0, 0.6);
    ODYN.hangarShip = { x: hx + 2, z: hz - 3 }; solid(hx + 2 - 5.8, hz - 3 - 5.8, hx + 2 + 5.8, hz - 3 + 5.8, 0, 4.6).camOnly = true;
    const hs = shipMesh(); hs.position.set(hx + 2, 0.6, hz - 3); hs.rotation.y = 0.4; scene.add(hs);
    for (let i = 0; i < 3; i++) { b.add('m', (GB), 0xb45309, hx - 6 + i * 1.4, 0.6, hz + 7.5, 0, 0.2 * i, 0, 1.2, 1.2, 1.2); } solid(hx - 6.8, hz + 6.8, hx - 1.8, hz + 8.2, 0, 1.2);
  }
  // landing pads
  const pads = [[PT.x + 6, PT.z + 8], [PT.x + 26, PT.z + 22], [PT.x + 14, PT.z - 14], [PT.x + 36, PT.z - 16]];
  pads.forEach(([x, z], i) => { b.add('m', rcyl(6, 0.3, 0.05, 40), 0x1e293b, x, 0, z, 0, 0, 0, 1); b.add('l', P.torus, i % 2 ? PINK : NEON, x, 0.31, z, PI / 2, 0, 0, 5.4, 5.4, 0.3, 1.1);
    b.add('l', (GB), 0xfde047, x - 1.2, 0.32, z, 0, 0, 0, 0.4, 0.02, 3.2, 0.8); b.add('l', (GB), 0xfde047, x + 1.2, 0.32, z, 0, 0, 0, 0.4, 0.02, 3.2, 0.8); b.add('l', (GB), 0xfde047, x, 0.32, z, 0, 0, 0, 2.4, 0.02, 0.4, 0.8); });
  ODYN.pads = pads.map(([x, z]) => ({ x, z, y: 0.3 }));
  // control tower
  { const cx = PT.x + 46, cz = PT.z - 20; b.add('m', P.cyl, 0xe2e8f0, cx, 9, cz, 0, 0, 0, 2.4, 18, 2.4); b.add('g', P.cyl, 0x0ea5e9, cx, 19.6, cz, 0, 0, 0, 4.4, 3.2, 4.4); b.add('m', cone(24), 0x8b5cf6, cx, 22.4, cz, 0, 0, 0, 4.8, 2.4, 4.8);
    b.add('l', P.torus, NEON, cx, 17.8, cz, PI / 2, 0, 0, 2.5, 2.5, 0.3, 1.1); solid(cx - 2.6, cz - 2.6, cx + 2.6, cz + 2.6, 0, 20); }
  // parked display ships + cargo containers + fuel tanks
  for (const [x, z, ry, c] of [[PT.x + 24, PT.z - 24, -0.6, 0], [PT.x + 36, PT.z - 16, 1.2, 0]]) { const s = shipMesh(); s.position.set(x, 0.3, z); s.rotation.y = ry; if (c) s.scale.setScalar(c); scene.add(s); solid(x - 2.4, z - 2.4, x + 2.4, z + 2.4, 0, 1.6); }
  for (const [x, z] of [[PT.x + 24, PT.z - 24], [PT.x + 36, PT.z - 16]]) solid(x - 5.8, z - 5.8, x + 5.8, z + 5.8, 0, 4.2).camOnly = true;
  // north-west corner of the port (the old spot landed inside the Ratita branch)
  for (let i = 0; i < 6; i++) { const x = PT.x - 44 + (i % 3) * 3.2, z = PT.z - 29.5 + Math.floor(i / 3) * 3.0; b.add('m', P.rboxS, [0xef4444, 0x2563eb, 0xf59e0b][i % 3], x, 1.3 + (i === 4 ? 2.6 : 0), z, 0, 0, 0, 3.0, 2.6, 2.6); solid(x - 1.5, z - 1.3, x + 1.5, z + 1.3, 0, 2.6); }
  for (let i = 0; i < 3; i++) { const x = PT.x + 50, z = PT.z + 4 + i * 7; b.add('m', P.cyl, 0xf1f5f9, x, 4, z, 0, 0, 0, 2.4, 8, 2.4); b.add('l', P.cyl, NEON, x, 6.5, z, 0, 0, 0, 2.45, 0.3, 2.45, 0.8); solid(x - 2.5, z - 2.5, x + 2.5, z + 2.5, 0, 8); }
  // boarding pad: the player's hover ship
  const pad = ODYN.pads[0];
  const ship = shipMesh(); ship.position.set(pad.x, pad.y, pad.z); scene.add(ship); ODYN.ship = ship;
  ODYN.shipCol = solid(pad.x - 5.6, pad.z - 6.2, pad.x + 5.6, pad.z + 5.8, 0, 4.2); ODYN.shipCol.camOnly = true; // camera stays out of the parked hover ship
  ODYN.boardTrig = { x: pad.x, z: pad.z + 4.2, r: 2.6, label: '🛸 Board the hover ship', kind: 'board' }; OTRIG.push(ODYN.boardTrig);
  holo(scene, 'HOVER SHIP · BOARD HERE', pad.x - 7.6, 2.6, pad.z + 2.5, PI / 2, 5, 0.9); b.add('x', P.cyl, 0x475569, pad.x - 7.6, 1.1, pad.z + 2.5, 0, 0, 0, 0.08, 2.2, 0.08);
  // port fence (tidy), gap at the south entrance from the avenue
  for (const [x0, z0, x1, z1] of [[PT.x - 60, PT.z - 32, PT.x + 60, PT.z - 32], [PT.x - 60, PT.z - 32, PT.x - 60, PT.z + 32], [PT.x + 60, PT.z - 32, PT.x + 60, PT.z + 32], [PT.x - 60, PT.z + 32, PT.x - 6, PT.z + 32], [PT.x + 6, PT.z + 32, PT.x + 60, PT.z + 32]]) {
    const horiz = z0 === z1; b.add('m', (GB), 0x94a3b8, (x0 + x1) / 2, 0.7, (z0 + z1) / 2, 0, 0, 0, horiz ? x1 - x0 : 0.2, 1.4, horiz ? 0.2 : z1 - z0); solid(Math.min(x0, x1) - 0.15, Math.min(z0, z1) - 0.15, Math.max(x0, x1) + 0.15, Math.max(z0, z1) + 0.15, 0, 1.4); }
  holo(scene, 'SHIP PORT', PT.x, 4.2, PT.z + 32.4, 0, 6, 1.2, '#020617', '#f472b6');

  buildSecret(b, scene);
  buildBranch(b, scene);
  buildBonus(b, scene);

  // pet cameos in Optimus Land
  // city boundary hedges (outer)
  for (const [x, z, w, d] of [[(126 + O.x1) / 2 + 3, -100, O.x1 - 120, 1.2], [(126 + O.x1) / 2 + 3, 100, O.x1 - 120, 1.2], [O.x1 + 4, 0, 1.2, 202]]) { b.add('g', P.rboxS, 0x166534, x, 0.7, z, 0, 0, 0, w, 1.4, d); solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, 1.4); }
  b.finish(scene);
}

// ---------- SECRET: built here; no sign or UI points to it.
function buildSecret(b, scene) {
  const S = ODYN.secret = { open: false, valves: [false, false, false], order: [1, 2, 0], step: 0, plateT: 0, plateOk: false, door: null };
  const PT = OPT.port;
  // maintenance shed at the back-west corner of the port, with a floor hatch
  const sx = PT.x - 50, sz = PT.z - 24;
  S.shed = { x: sx, z: sz };
  b.add('m', P.rboxS, 0x64748b, sx, 1.8, sz - 3.4, 0, 0, 0, 9, 3.6, 0.4); solid(sx - 4.5, sz - 3.6, sx + 4.5, sz - 3.2, 0, 3.6);
  for (const s of [-1, 1]) { b.add('m', P.rboxS, 0x64748b, sx + s * 4.5, 1.8, sz, 0, 0, 0, 0.4, 3.6, 7); solid(sx + s * 4.5 - 0.2, sz - 3.5, sx + s * 4.5 + 0.2, sz + 3.5, 0, 3.6); }
  b.add('m', (GB), 0x475569, sx, 3.7, sz, 0, 0, 0, 9.6, 0.3, 7.6);
  // front wall with a doorway (door locked until the 3 valves are set)
  b.add('m', P.rboxS, 0x64748b, sx - 3, 1.8, sz + 3.4, 0, 0, 0, 3, 3.6, 0.4); b.add('m', P.rboxS, 0x64748b, sx + 3, 1.8, sz + 3.4, 0, 0, 0, 3, 3.6, 0.4);
  solid(sx - 4.5, sz + 3.2, sx - 1.5, sz + 3.6, 0, 3.6); solid(sx + 1.5, sz + 3.2, sx + 4.5, sz + 3.6, 0, 3.6);
  const door = new THREE.Mesh(new THREE.BoxGeometry(3, 3.2, 0.25), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.4 })); door.position.set(sx, 1.6, sz + 3.4); scene.add(door); S.doorMesh = door;
  S.doorCol = solid(sx - 1.5, sz + 3.2, sx + 1.5, sz + 3.6, 0, 3.4);
  // 3 valve wheels on the outside wall, each with a coloured lamp
  S.valvePos = [];
  [-3.2, 0, 3.2].forEach((dx, i) => { const vx = sx + dx + (i === 1 ? 0 : 0), vz = sz + 3.75; if (i === 1) { S.valvePos.push(null); return; } });
  S.valvePos = [];
  const vxs = [sx - 3.1, sx + 3.1, sx + 5.0];
  const cols = [0xef4444, 0x22c55e, 0x3b82f6];
  S.lamps = [];
  vxs.forEach((vx, i) => { const vz = i === 2 ? sz + 1.0 : sz + 3.75, side = i === 2; const grp = new THREE.Group();
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 20), new THREE.MeshStandardMaterial({ color: 0xf87171, metalness: 0.6, roughness: 0.3 })); grp.add(wheel);
    for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: 0xfca5a5 })); sp.rotation.z = k * PI / 3; grp.add(sp); }
    grp.position.set(side ? vx + 0.25 : vx, 1.5, side ? vz : vz); if (side) grp.rotation.y = PI / 2; scene.add(grp);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: 0.15 })); lamp.position.set(side ? vx + 0.25 : vx, 2.3, side ? vz : vz + 0.0); scene.add(lamp); S.lamps.push(lamp);
    OTRIG.push({ x: side ? vx + 1.2 : vx, z: side ? vz : vz + 1.1, r: 1.4, label: '🔧 Turn valve', kind: 'valve', arg: i });
    S.valvePos.push({ x: vx, z: vz }); });
  // inside the shed: floor hatch (opens when door opens) leading to ramp down
  S.hatch = { x: sx, z: sz - 1.2 };
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 2.4), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.4 })); hatch.position.set(sx, 0.08, sz - 1.2); scene.add(hatch); S.hatchMesh = hatch;
  // underground: the shaft drops to y=-7. Ramp from hatch going north down.
  // We model the underground as rooms below: corridor along -z then east to the chamber.
  const U = -7;
  S.U = U;
  const dark = 0x1f2937;
  // shaft walls
  const shaftX0 = sx - 1.4, shaftX1 = sx + 1.4;
  // ramp: from (sx, sz-1.2, 0) to (sx, sz-9, U)
  S.ramp = { x0: sx - 1.3, x1: sx + 1.3, z0: sz - 9, z1: sz - 1.2, yTop: 0, yBot: U };
  // underground corridor segments: A (north from ramp end), B (east), chamber
  const cz1 = sz - 9; // ramp bottom
  S.corr = { x: sx, zA: cz1, zB: cz1 - 26 };
  // floors
  ZONES_UNDER.push({ x0: sx - 1.4, x1: sx + 1.4, z0: cz1 - 26, z1: cz1, y: U, ramp: true });
  ZONES_UNDER.push({ x0: sx - 1.4, x1: sx + 34, z0: cz1 - 30, z1: cz1 - 26, y: U });
  ZONES_UNDER.push({ x0: sx + 30, x1: sx + 52, z0: cz1 - 40, z1: cz1 - 18, y: U });
  // visuals: floors, walls, ceiling for underground
  const fl = (x0, x1, z0, z1) => b.add('m', (GB), 0x111827, (x0 + x1) / 2, U - 0.2, (z0 + z1) / 2, 0, 0, 0, x1 - x0, 0.2, z1 - z0);
  fl(sx - 1.4, sx + 1.4, cz1 - 30, sz - 1.2); fl(sx - 1.4, sx + 34, cz1 - 30, cz1 - 26); fl(sx + 30, sx + 52, cz1 - 40, cz1 - 18);
  // ramp visual
  { const len = Math.hypot(7.8, 7); const rm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, len), new THREE.MeshStandardMaterial({ color: 0x374151 })); rm.position.set(sx, U / 2 - 0.1, sz - 5.1); rm.rotation.x = -Math.atan2(7, 7.8); scene.add(rm); }
  // corridor walls (underground colliders span y U..U+3.4)
  const wall = (x0, z0, x1, z1) => { b.add('m', (GB), dark, (x0 + x1) / 2, U + 1.7, (z0 + z1) / 2, 0, 0, 0, Math.max(0.3, x1 - x0), 3.4, Math.max(0.3, z1 - z0)); solid(x0, z0, x1, z1, U - 0.5, U + 3.4); };
  wall(sx - 1.8, cz1 - 26, sx - 1.4, sz - 1.2); // west wall of shaft+corridor A
  wall(sx + 1.4, cz1 - 26, sx + 1.8, sz - 3.4); // east wall (gap? no)
  wall(sx - 1.8, cz1 - 30.4, sx + 30, cz1 - 30); // south wall of corridor B
  wall(sx + 1.8, cz1 - 26, sx + 34, cz1 - 25.6 - 0.4 + 0.4); // north wall of B until chamber
  wall(sx + 29.6, cz1 - 25.6, sx + 30, cz1 - 18); wall(sx + 29.6, cz1 - 40, sx + 30, cz1 - 30.4);
  wall(sx + 30, cz1 - 40.4, sx + 52.4, cz1 - 40); wall(sx + 52, cz1 - 40, sx + 52.4, cz1 - 18); wall(sx + 30, cz1 - 18, sx + 52.4, cz1 - 17.6);
  // ceiling
  const ceil = (x0, x1, z0, z1) => b.add('m', (GB), 0x0b1120, (x0 + x1) / 2, U + 3.5, (z0 + z1) / 2, 0, 0, 0, x1 - x0, 0.2, z1 - z0);
  ceil(sx - 1.8, sx + 1.8, cz1 - 30, cz1); ceil(sx - 1.8, sx + 34, cz1 - 30.4, cz1 - 25.6); ceil(sx + 29.6, sx + 52.4, cz1 - 40.4, cz1 - 17.6);
  // dim emergency lights
  for (let i = 0; i < 5; i++) b.add('l', (GB), 0xf97316, sx, U + 3.3, cz1 - 2 - i * 5, 0, 0, 0, 0.5, 0.08, 0.3, 0.9);
  for (let i = 0; i < 6; i++) b.add('l', (GB), 0xf97316, sx + 4 + i * 4.5, U + 3.3, cz1 - 28, 0, 0, 0, 0.3, 0.08, 0.5, 0.9);
  // obstacles in corridor B: steam vents (timed) and a laser gate that switches off when you stand on a floor plate back in corridor A
  S.vents = [];
  for (let i = 0; i < 3; i++) { const vx = sx + 6 + i * 5, vz = cz1 - 28; S.vents.push({ x: vx, z: vz, ph: i * 1.3 });
    b.add('x', P.cyl, 0x6b7280, vx - 1.2, U + 0.3, vz - 1.7, 0, 0, 0, 0.18, 0.6, 0.18); }
  S.gate = { x: sx + 24, z: cz1 - 28, open: false };
  const gate = new THREE.Group(); for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 4), new THREE.MeshBasicMaterial({ color: 0xef4444 })); l.position.y = 0.4 + k * 0.6; gate.add(l); } gate.position.set(sx + 24, U, cz1 - 28); scene.add(gate); S.gateMesh = gate;
  S.gateCol = solid(sx + 23.8, cz1 - 30, sx + 24.2, cz1 - 26, U - 0.5, U + 3.4);
  S.plate = { x: sx, z: cz1 - 20 };
  b.add('l', P.cyl, 0x22c55e, sx, U + 0.03, cz1 - 20, 0, 0, 0, 0.9, 0.05, 0.9, 0.6);
  // crates and pipes in corridor (tidy, abandoned look)
  for (const [x, z] of [[sx - 0.8, cz1 - 8], [sx + 0.9, cz1 - 14]]) { b.add('m', (GB), 0x78350f, x, U + 0.45, z, 0, 0.3, 0, 0.9, 0.9, 0.9); solid(x - 0.5, z - 0.5, x + 0.5, z + 0.5, U - 0.5, U + 1); }
  for (const zz of [cz1 - 27.4]) b.add('x', P.cyl, 0x4b5563, sx + 14, U + 2.9, zz + 0.2, 0, 0, PI / 2, 0.16, 30, 0.16);
  // chamber: UFO + aliens
  const ux = sx + 41, uz = cz1 - 29;
  const ufo = new THREE.Group();
  const disc = new THREE.Mesh(lathe([[0, 0], [3.6, 0.2], [4.2, 0.6], [3.4, 1.0], [0, 1.1]], 40, 'ufo'), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 })); ufo.add(disc);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.7, 24, 16, 0, PI * 2, 0, PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x86efac, transparent: true, opacity: 0.6, roughness: 0.05 })); dome.position.y = 0.9; ufo.add(dome);
  for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; const l = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0xa3e635, emissiveIntensity: 1.4 })); l.position.set(Math.cos(a) * 3.7, 0.45, Math.sin(a) * 3.7); ufo.add(l); }
  ufo.position.set(ux, U + 1.3, uz); scene.add(ufo); ODYN.ufo = ufo;
  for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.05, 2.4, 8), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8 })); const an = i / 3 * PI * 2; a.position.set(ux + Math.cos(an) * 2.2, U + 0.9, uz + Math.sin(an) * 2.2); a.rotation.z = Math.cos(an) * 0.4; a.rotation.x = -Math.sin(an) * 0.4; scene.add(a); }
  solid(ux - 3.4, uz - 3.4, ux + 3.4, uz + 3.4, U - 0.5, U + 2.4);
  // aliens: small green guys with big heads and black eyes
  ODYN.aliens = [];
  [[ux - 6, uz + 5, 0.6], [ux + 6.5, uz + 4, -0.8], [ux - 5, uz - 6, 2.4], [ux + 5.5, uz - 6.5, -2.2]].forEach(([x, z, ry], i) => { const a = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: i % 2 ? 0x86efac : 0x4ade80, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.5, 6, 12), skin); body.position.y = 0.65; a.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), skin); head.scale.set(1, 1.15, 0.95); head.position.y = 1.55; a.add(head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.1 })); e.scale.set(0.8, 1.4, 0.5); e.position.set(s * 0.2, 1.6, 0.4); e.rotation.z = s * 0.4; a.add(e);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.45, 4, 8), skin); arm.position.set(s * 0.42, 0.75, 0); arm.rotation.z = s * 0.5; a.add(arm); }
    a.position.set(x, U, z); a.rotation.y = ry; scene.add(a); ODYN.aliens.push(a); solid(x - 0.4, z - 0.4, x + 0.4, z + 0.4, U - 0.5, U + 1.8); });
  // consoles and glowing crystals in the chamber
  for (let i = 0; i < 4; i++) { const x = sx + 32 + i * 6; b.add('m', P.rboxS, 0x334155, x, U + 0.6, cz1 - 38.6, 0, 0, 0, 2.2, 1.2, 1.0); b.add('l', (GB), 0x4ade80, x, U + 1.5, cz1 - 38.8, -0.4, 0, 0, 1.8, 0.7, 0.06, 0.9); solid(x - 1.1, cz1 - 39.2, x + 1.1, cz1 - 38, U - 0.5, U + 1.2); }
  for (const [x, z] of [[sx + 33, cz1 - 20], [sx + 49, cz1 - 21], [sx + 49.5, cz1 - 37]]) { b.add('l', new THREE.OctahedronGeometry(0.6, 0), 0xa78bfa, x, U + 1.0, z, 0, 0.3, 0, 1, 1.8, 1, 1.1); solid(x - 0.6, z - 0.6, x + 0.6, z + 0.6, U - 0.5, U + 1.6); }
  b.add('l', P.torus, 0x4ade80, ux, U + 0.04, uz, PI / 2, 0, 0, 6.5, 6.5, 0.3, 0.7);
}
function i_unused() { return false; }

// ---------- Ratita Industries branch (paid DLC, 75 tickets)
export const DLC_KEY = 'grokDLC.bothub.ratita_branch';
export function dlcOwned() { // locked until bought in the Grok Arcade DLC Shop (also in previews); same key + format as the shop writes
  try { if (localStorage.getItem(DLC_KEY)) return true; const l = JSON.parse(localStorage.getItem('grokDLC.owned') || '[]'); return Array.isArray(l) && l.indexOf(DLC_KEY) >= 0; } catch (e) { return false; } }
function buildBranch(b, scene) {
  const B = OPT.branch, w = 26, d = 20, h = 8;
  const owned = dlcOwned(); ODYN.dlcOwned = owned;
  b.add('m', P.rboxS, 0xf8fafc, B.x, h / 2, B.z - d / 2, 0, 0, 0, w, h, 0.4); solid(B.x - w / 2, B.z - d / 2 - 0.3, B.x + w / 2, B.z - d / 2 + 0.3, 0, h);
  for (const s of [-1, 1]) { b.add('m', P.rboxS, 0xf1f5f9, B.x + s * w / 2, h / 2, B.z, 0, 0, 0, 0.4, h, d); solid(B.x + s * w / 2 - 0.3, B.z - d / 2, B.x + s * w / 2 + 0.3, B.z + d / 2, 0, h);
    b.add('l', (GB), 0x38bdf8, B.x + s * (w / 2 - 0.25), 4.5, B.z, 0, 0, 0, 0.06, 1.6, d - 3, 0.5); }
  b.add('m', (GB), 0xe2e8f0, B.x, 0.02, B.z, 0, 0, 0, w, 0.05, d);
  b.add('m', (GB), 0x334155, B.x, h + 0.25, B.z, 0, 0, 0, w + 0.8, 0.5, d + 0.8);
  { const rc = solid(B.x - w / 2 - 0.4, B.z - d / 2 - 0.4, B.x + w / 2 + 0.4, B.z + d / 2 + 0.4, h, h + 0.5); rc.camOnly = true; rc.roof = true; }
  // front wall with entrance (south side, facing +z)
  for (const s of [-1, 1]) { b.add('m', P.rboxS, 0xf8fafc, B.x + s * 8, h / 2, B.z + d / 2, 0, 0, 0, 10, h, 0.4); solid(B.x + s * 8 - 5, B.z + d / 2 - 0.3, B.x + s * 8 + 5, B.z + d / 2 + 0.3, 0, h);
    b.add('g', (GB), 0xbae6fd, B.x + s * 8, 4.2, B.z + d / 2 + 0.22, 0, 0, 0, 7, 3.2, 0.05); }
  b.add('m', (GB), 0xf8fafc, B.x, h - 1.6, B.z + d / 2, 0, 0, 0, 6, 3.2, 0.4);
  holo(scene, 'RATITA INDUSTRIES', B.x, h - 1.6, B.z + d / 2 + 0.3, 0, 9, 1.5, '#7f1d1d', '#facc15');
  holo(scene, 'OPTIMUS LAND BRANCH · DLC', B.x, h - 3.0, B.z + d / 2 + 0.3, 0, 6.4, 0.8, '#1e1b4b', '#f472b6');
  { const lc = solid(B.x - 3.2, B.z + d / 2 - 0.35, B.x + 3.2, B.z + d / 2 + 0.45, 4.7, h); lc.camOnly = true; } // lintel + facade signs: camera never slips out over the door into the sign
  // big Ratita "R" logo block on the roof
  b.add('m', P.rboxS, 0xdc2626, B.x, h + 2.2, B.z - 4, 0, 0, 0, 4, 3.4, 0.8); b.add('l', (GB), 0xfacc15, B.x, h + 2.2, B.z - 3.55, 0, 0, 0, 2.6, 2.2, 0.05, 0.6);
  if (!owned) { const door = new THREE.Mesh(new THREE.BoxGeometry(6, 4.6, 0.3), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 })); door.position.set(B.x, 2.3, B.z + d / 2); scene.add(door);
    solid(B.x - 3, B.z + d / 2 - 0.3, B.x + 3, B.z + d / 2 + 0.3, 0, 4.6);
    OTRIG.push({ x: B.x, z: B.z + d / 2 + 1.6, r: 8.5, label: '🔒 Ratita Industries Branch (DLC · 75 🎟️) · open DLC Shop', kind: 'dlclocked' }); return; }
  // ---- interior, densely stocked
  const t = T(b, B.x, B.z);
  // reception desk
  t.add('m', P.rboxS, 0xdc2626, 0, 0.6, 5.5, 0, 0, 0, 6, 1.2, 1.4); t.add('l', (GB), 0xfacc15, 0, 0.9, 6.22, 0, 0, 0, 5.6, 0.08, 0.03, 0.7); solid(B.x - 3, B.z + 4.8, B.x + 3, B.z + 6.2, 0, 1.2); { const dc = solid(B.x - 3, B.z + 4.8, B.x + 3, B.z + 6.2, 1.2, 3.0); dc.camOnly = true; } // over the desk only: the strip behind the desk (where a player stands at the info desk) no longer jams the camera // reception desk + chair: camera stays on the entrance side instead of sitting behind the desk
  t.add('m', (GB), 0x0f172a, 0.8, 1.45, 5.4, 0, 0, 0, 1.0, 0.6, 0.06);
  // product shelves along the west wall: Ratita gadgets
  for (let r = 0; r < 3; r++) { const z = -7 + r * 5.2; t.add('m', (GB), 0x7c2d12, -w / 2 + 1.0, 1.5, z, 0, 0, 0, 1.2, 3.0, 4.4); solid(B.x - w / 2 + 0.4, B.z + z - 2.2, B.x - w / 2 + 1.6, B.z + z + 2.2, 0, 3);
    } // shelf products are real 3D gadgets, added by optimus-branch.js
  // gadget display cases in the middle (detailed 3D gadgets added by optimus-branch.js)
  // robot assembly line on the east side
  t.add('m', (GB), 0x334155, w / 2 - 3.2, 0.9, -2, 0, 0, 0, 1.6, 0.2, 13); for (const s of [-1, 1]) t.add('m', (GB), 0x64748b, w / 2 - 3.2 + s * 0.7, 0.45, -2, 0, 0, 0, 0.12, 0.9, 13);
  for (let i = 0; i < 2; i++) { const x = w / 2 - 3.2; t.add('m', (GB), 0xf59e0b, x, 3.4, -6 + i * 7, 0, 0, 0, 0.3, 2.6, 0.3); t.add('m', (GB), 0xf59e0b, x - 1.2, 4.6, -6 + i * 7, 0, 0, 0, 2.6, 0.3, 0.3); }
  for (let i = 0; i < 5; i++) { const z = -7.5 + i * 2.8; { const rx = w / 2 - 3.2, rb = 1.0, trim = [0x2563eb, 0xdc2626, 0x16a34a, 0x7c3aed, 0xea580c][i]; // assembly robot with real shape, facing the aisle (-x): legs, torso + chest panel, shoulders, arms, head with visor and antenna
    for (const s of [-1, 1]) { t.add('m', P.cyl, 0x475569, rx, rb, z + s * 0.17, 0, 0, 0, 0.09, 0.42, 0.09); t.add('m', P.rboxS, 0x334155, rx - 0.05, rb + 0.03, z + s * 0.17, 0, 0, 0, 0.32, 0.08, 0.2); }
    t.add('m', P.rboxS, 0xf1f5f9, rx, rb + 0.42, z, 0, 0, 0, 0.42, 0.62, 0.62); t.add('m', P.rboxS, trim, rx - 0.215, rb + 0.5, z, 0, 0, 0, 0.03, 0.3, 0.4); t.add('l', (GB), 0x22d3ee, rx - 0.235, rb + 0.5, z, 0, 0, 0, 0.02, 0.12, 0.12, 1);
    t.add('m', P.cyl, 0x64748b, rx, rb + 1.04, z, 0, 0, 0, 0.08, 0.1, 0.08);
    for (const s of [-1, 1]) { t.add('g', P.sphereLo, trim, rx, rb + 0.96, z + s * 0.38, 0, 0, 0, 0.12, 0.12, 0.12); t.add('m', P.cyl, 0xe2e8f0, rx - 0.06, rb + 0.7, z + s * 0.43, 0, 0, 0.5, 0.07, 0.46, 0.07); t.add('g', P.sphereLo, 0x334155, rx - 0.18, rb + 0.46, z + s * 0.46, 0, 0, 0, 0.09, 0.09, 0.09); }
    t.add('m', P.rboxS, 0xf8fafc, rx, rb + 1.12, z, 0, 0, 0, 0.42, 0.4, 0.5); t.add('m', P.rboxS, 0x0f172a, rx - 0.215, rb + 1.27, z, 0, 0, 0, 0.02, 0.16, 0.4); for (const s of [-1, 1]) t.add('l', (GB), 0x22d3ee, rx - 0.23, rb + 1.27, z + s * 0.1, 0, 0, 0, 0.01, 0.07, 0.07, 1);
    t.add('m', P.cyl, 0x64748b, rx, rb + 1.52, z, 0, 0, 0, 0.02, 0.16, 0.02); t.add('g', P.sphereLo, 0xf43f5e, rx, rb + 1.63, z, 0, 0, 0, 0.06, 0.06, 0.06); } }
  // back wall screens + server racks
  for (let i = 0; i < 3; i++) { t.add('m', (GB), 0x0f172a, -6 + i * 6, 4.6, -d / 2 + 0.3, 0, 0, 0, 4.6, 2.6, 0.1); }
  ['🐀 RATITA GADGETS\nNEW: HOVER PAL', 'ASSEMBLY LINE\nBOTS BUILT: 12,480', 'BRANCH MAP\nSHOWROOM · LAB · LOUNGE'].forEach((tx, i) => { const sc = sign(tx, 4.2, 2.2, { bg: ['#0c4a6e', '#312e81', '#064e3b'][i], border: ['#22d3ee', '#f472b6', '#4ade80'][i], glow: 0.7 }); sc.position.set(B.x - 6 + i * 6, 4.6, B.z - d / 2 + 0.38); scene.add(sc);
    for (let k = 0; k < 5; k++) b.add('l', (GB), [0x22d3ee, 0xf472b6, 0xfde047][(k + i) % 3], B.x - 7.6 + i * 6 + k * 0.8, 3.62 + 0.08 * k, B.z - d / 2 + 0.4, 0, 0, 0, 0.5, 0.1 + 0.1 * ((k + i) % 3), 0.02, 0.9); });
  for (let i = 0; i < 3; i++) { const x = B.x - 6 + i * 6; b.add('m', (GB), 0x475569, x, 2.9, B.z - d / 2 + 0.32, 0, 0, 0, 0.12, 0.9, 0.08); }
  for (let i = 0; i < 4; i++) { t.add('m', (GB), 0x1f2937, w / 2 - 1.0, 1.4, -8.4 + i * 0 + 0, 0, 0, 0, 0.1, 0.1, 0.1); }
  // lounge corner with couches and plants
  t.add('f', P.rboxS, 0x7c3aed, -8, 0.35, 7.6, 0, 0, 0, 3.2, 0.5, 1.1); t.add('f', P.rboxS, 0x7c3aed, -8, 0.8, 7.05, 0, 0, 0, 3.2, 0.8, 0.25); solid(B.x - 9.6, B.z + 7, B.x - 6.4, B.z + 8.2, 0, 1);
  for (const [x, z] of [[-11.5, 8.5], [11.5, 8.5], [11.5, -8.8]]) { t.add('m', rcyl(0.5, 0.6, 0.05, 16), 0xe7e5e4, x, 0, z); t.add('g', P.sphereLo, 0x22c55e, x, 1.1, z, 0, 0, 0, 0.7, 0.6, 0.7); solid(B.x + x - 0.5, B.z + z - 0.5, B.x + x + 0.5, B.z + z + 0.5, 0, 1.4); }
  // ticket booth / info counter
  OTRIG.push({ x: B.x, z: B.z + 3.4, r: 2.2, label: '🐀 Ratita Industries info desk', kind: 'ratinfo' });
  ODYN.branchIn = { x: B.x, z: B.z };
}

// ---------- new bonus cabinet: Orbit Defender
function buildBonus(b, scene) {
  const x = OPT.city.x + 12, z = OPT.city.z + 9;
  b.add('m', P.rboxS, 0x0f172a, x, 1.1, z, 0, -0.6, 0, 1.3, 2.2, 1.0); b.add('l', (GB), 0xa78bfa, x - 0.25, 1.55, z + 0.36, 0, -0.6, 0, 0.9, 0.7, 0.04, 0.9); b.add('l', (GB), 0xfde047, x, 2.35, z, 0, -0.6, 0, 1.35, 0.3, 1.05, 0.8);
  solid(x - 0.8, z - 0.7, x + 0.8, z + 0.7, 0, 2.3);
  holo(scene, '★ NEW BONUS: ORBIT DEFENDER', x, 3.2, z + 0.2, 0, 4.6, 0.7, '#1e1b4b', '#fde047');
  OTRIG.push({ x: x, z: z + 1.5, r: 1.9, label: '🛰️ Play Orbit Defender (NEW bonus)', kind: 'game', arg: 'orbit' });
}
