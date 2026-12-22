const BLADES = []; export const ARCH = []; // blade signs hide while the camera is right beside them, so they never fill the screen edges
// Optimus Land density pass: storefronts, street props, vehicles, citizens, a real ship port (cranes, gantries,
// cargo, docked ships, lights, crew) and a fully stocked Ratita Industries branch. Batched static geometry, instanced lamps.
import * as THREE from 'three';
import { Batch, solid, sign, PI } from './kit.js';
import { P } from './geo.js';
import { rcyl, torus, cone, lathe } from './shapes.js';
import { OPT, ODYN, OTRIG } from './optimus.js';

const GB = new THREE.BoxGeometry(1, 1, 1);
const NEON = 0x22d3ee, PURPLE = 0x8b5cf6, PINK = 0xf472b6, YEL = 0xfde047;
function holo(scene, text, x, y, z, ry, w = 6, h = 1.2, bg = '#020617', border = '#22d3ee') { const s = sign(text, w, h, { bg, border, glow: 0.9 }); s.position.set(x, y, z); s.rotation.y = ry; scene.add(s); return s; }

function storefront(b, scene, x, z, face, name, c, awn, seed) {
  // face: direction the front faces (0 = +z, PI = -z, PI/2 = +x, -PI/2 = -x)
  const w = 9, d = 7, h = 5.2; const cs = Math.cos(face), sn = Math.sin(face);
  const L = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  const box = (bk, col, lx, y, lz, ww, hh, dd, em = 0) => { const [wx, wz] = L(lx, lz); b.add(bk, P.rboxS, col, wx, y + hh / 2, wz, 0, face, 0, ww, hh, dd, em); };
  box('m', c, 0, 0, 0, w, h, d); solid(x - (Math.abs(cs) * w + Math.abs(sn) * d) / 2, z - (Math.abs(sn) * w + Math.abs(cs) * d) / 2, x + (Math.abs(cs) * w + Math.abs(sn) * d) / 2, z + (Math.abs(sn) * w + Math.abs(cs) * d) / 2, 0, h);
  // glass shop window with lit interior shelves
  box('g', 0xbae6fd, 0, 0.6, d / 2 + 0.03, w - 2.6, 2.8, 0.08);
  for (let i = 0; i < 4; i++) box('l', [0xf97316, 0x22c55e, 0xfacc15, 0xec4899][(i + seed) % 4], -2.4 + i * 1.6, 1.0 + (i % 2) * 0.8, d / 2 - 0.4, 0.7, 0.6, 0.5, 0.4);
  // door
  box('m', 0x334155, w / 2 - 1.0, 0, d / 2 + 0.04, 1.4, 3.0, 0.1); box('l', NEON, w / 2 - 1.0, 1.4, d / 2 + 0.1, 0.9, 1.4, 0.03, 0.5);
  // awning stripes
  for (let i = 0; i < 8; i++) box('f', i % 2 ? awn : 0xf8fafc, -w / 2 + 0.6 + i * (w - 1.2) / 8 + 0.4, 3.5, d / 2 + 0.7, (w - 1.2) / 8, 0.12, 1.5);
  // upper windows + roof trim + roof garden units
  for (let i = 0; i < 4; i++) box('l', 0x7dd3fc, -3.3 + i * 2.2, 4.0, d / 2 + 0.03, 1.4, 0.8, 0.05, 0.45);
  box('m', 0x334155, 0, h, 0, w + 0.5, 0.4, d + 0.5);
  box('m', 0x64748b, -2, h + 0.4, -1, 1.6, 1.0, 1.2); box('g', 0x22c55e, 2.2, h + 0.4, -1.2, 2.2, 0.7, 1.4);
  const [sx, sz] = L(0, d / 2 + 0.18);
  holo(scene, name, sx, 4.35, sz, face, 6.2, 0.9, '#0b1026', '#' + new THREE.Color(awn).getHexString());
  // sidewalk props in front: planter + bench or menu board
  const [px, pz] = L(-w / 2 - 1.0, d / 2 + 1.6); b.add('m', rcyl(0.6, 0.55, 0.06, 14), 0xcbd5e1, px, 0, pz, 0, 0, 0, 1, 1, 1); b.add('g', P.sphereLo, 0x22c55e, px, 0.95, pz, 0, 0, 0, 0.55, 0.45, 0.55);
  const [mx, mz] = L(w / 2 + 0.9, d / 2 + 1.3); b.add('m', GB, 0x1e293b, mx, 0.6, mz, 0, face, 0, 0.7, 1.2, 0.08); b.add('l', GB, YEL, mx, 0.7, mz, 0, face, 0, 0.5, 0.7, 0.1, 0.4);
}

function streetLight(b, x, z) { b.add('x', P.cyl, 0x334155, x, 2.6, z, 0, 0, 0, 0.09, 5.2, 0.09); b.add('x', GB, 0x334155, x + 0.6, 5.1, z, 0, 0, 0, 1.3, 0.1, 0.1); b.add('l', GB, 0xe0f2fe, x + 1.15, 5.02, z, 0, 0, 0, 0.5, 0.08, 0.22, 1.2); solid(x - 0.2, z - 0.2, x + 0.2, z + 0.2, 0, 5); }
function hoverCar(b, x, z, ry, c) { const cs = Math.cos(ry), sn = Math.sin(ry);
  b.add('g', P.capsule, c, x, 0.8, z, PI / 2, ry, 0, 1.7, 3.6, 0.75); b.add('g', P.sphereLo, 0x0f172a, x - 0.1 * sn, 1.18, z - 0.1 * cs, 0, ry, 0, 0.78, 0.42, 1.25);
  b.add('l', GB, NEON, x, 0.45, z, 0, ry, 0, 1.5, 0.05, 3.0, 1.1); b.add('l', GB, 0xfef9c3, x + 0.45 * cs, 0.85, z - 0.45 * sn + 0, 0, ry, 0, 0.25, 0.12, 0.05, 1);
  const ex = Math.abs(cs) * 1.1 + Math.abs(sn) * 1.9, ez = Math.abs(sn) * 1.1 + Math.abs(cs) * 1.9; solid(x - ex, z - ez, x + ex, z + ez, 0, 1.5); }
function kioskShop(b, scene, x, z, ry, name, c) { b.add('m', P.rboxS, c, x, 1.4, z, 0, ry, 0, 3.2, 2.8, 2.4); b.add('g', GB, 0xbae6fd, x + Math.sin(ry) * 1.22, 1.5, z + Math.cos(ry) * 1.22, 0, ry, 0, 2.4, 1.2, 0.05);
  b.add('f', GB, 0xf8fafc, x + Math.sin(ry) * 1.6, 2.9, z + Math.cos(ry) * 1.6, 0.25, ry, 0, 3.4, 0.08, 1.0); b.add('m', GB, 0x334155, x, 2.95, z, 0, ry, 0, 3.5, 0.25, 2.7);
  solid(x - 1.7, z - 1.3, x + 1.7, z + 1.3, 0, 3); holo(scene, name, x + Math.sin(ry) * 1.45, 3.5, z + Math.cos(ry) * 1.45, ry, 3.0, 0.7, '#0b1026', '#fde047'); }
function crate(b, x, y, z, c, s = 1) { b.add('m', P.rboxS, c, x, y + 0.65 * s, z, 0, 0, 0, 1.3 * s, 1.3 * s, 1.3 * s); b.add('x', GB, 0x334155, x, y + 0.65 * s, z, 0, 0, 0, 1.34 * s, 0.12, 1.34 * s); }
function crane(b, x, z, ry, h = 16) { // gantry crane
  const cs = Math.cos(ry), sn = Math.sin(ry); const L = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const [px, pz] = L(sx * 4, sz * 3); b.add('m', GB, 0xf59e0b, px, h / 2, pz, 0, ry, 0, 0.6, h, 0.6); solid(px - 0.4, pz - 0.4, px + 0.4, pz + 0.4, 0, h); }
  for (const sz of [-1, 1]) { const [px, pz] = L(0, sz * 3); b.add('m', GB, 0xf59e0b, px, h, pz, 0, ry, 0, 9.2, 0.9, 0.6); }
  for (const sx of [-1, 1]) { const [px, pz] = L(sx * 4, 0); b.add('m', GB, 0xf59e0b, px, h - 0.6, pz, 0, ry, 0, 0.6, 0.6, 6.6); }
  b.add('m', GB, 0x334155, x, h - 1.3, z, 0, ry, 0, 1.6, 1.0, 1.4); b.add('x', P.cyl, 0x94a3b8, x, h - 4.2, z, 0, 0, 0, 0.05, 5, 0.05); b.add('m', GB, 0xfacc15, x, h - 7, z, 0, ry, 0, 0.8, 0.6, 0.5);
  b.add('l', P.sphereLo, 0xef4444, x, h + 0.7, z, 0, 0, 0, 0.25, 0.25, 0.25, 1.5);
}

export function densifyOptimus(scene) {
  const b = new Batch(40);
  const C = OPT.city, PT = OPT.port, B = OPT.branch;
  // ---------- storefronts along the avenues (fronts face the street)
  const shops = [
    [186, 27.5, PI, 'NEON NOODLES', 0xfef3c7, 0xef4444], [206, 27.5, PI, 'BOT PARTS CO.', 0xe0f2fe, 0x2563eb],
    [238, 27.5, PI, 'HOLO GAMES', 0xf3e8ff, 0x8b5cf6], [257, 27.5, PI, 'STARBUCKS? NO: STAR-BOT CAFÉ', 0xdcfce7, 0x16a34a],
    [288, 27.5, PI, 'GADGET GALAXY', 0xffedd5, 0xf97316], [307, 27.5, PI, 'PIXEL PETS', 0xfce7f3, 0xdb2777], [339, 27.5, PI, 'OPTIMUS BOOKS', 0xe0f2fe, 0x0891b2],
    [186, 12.5, 0, 'ROBO FASHION', 0xfae8ff, 0xa21caf], [206, 12.5, 0, 'SKY SNACKS', 0xfef9c3, 0xca8a04],
    [238, 64, 0, 'TURBO TOYS', 0xe0f2fe, 0x0284c7], [256, 64, 0, 'COMET CANDY', 0xfce7f3, 0xbe185d], [288, 64, 0, 'HOVER BOARDS', 0xecfccb, 0x4d7c0f], [308, 64, 0, 'MOON BAKERY', 0xffedd5, 0xb45309],
    [238, 48.5, PI, 'DATA DONUTS', 0xfef3c7, 0xd97706], [257, 48.5, PI, 'LASER TAG LAB', 0xe0e7ff, 0x4338ca], [288, 12.5, 0, 'OPTIMUS BANK', 0xf1f5f9, 0x0f766e], [307, 12.5, 0, 'ROCKET REPAIRS', 0xfee2e2, 0xb91c1c],
  ];
  shops.forEach((s, i) => storefront(b, scene, s[0], s[1], s[2], s[3], s[4], s[5], i));
  // projecting blade signs on the street-side shop corners, facing along Optimus Ave so walkers down the street can read the shop names
  for (const s of shops) { const [x, z, face, name, c, awn] = s; if (Math.abs(z - 20) > 9) continue;
    const dir = face === PI ? -1 : 1, fz = z + dir * 3.5, bz = 20 - dir * 1.75, hex = '#' + new THREE.Color(awn).getHexString();
    b.add('m', GB, 0x1e293b, x + 3.6, 4.75, (fz + bz) / 2, 0, 0, 0, 0.08, 0.08, Math.abs(fz - bz) + 0.2);
    b.add('m', GB, 0x334155, x + 3.6, 4.15, fz + dir * 0.06, 0, 0, 0, 0.12, 2.3, 0.12);
    for (const ry of [PI / 2, -PI / 2]) { const hs = holo(scene, name, x + 3.6 + (ry > 0 ? 0.04 : -0.04), 4.0, 20 - dir * 1.85, ry, 2.5, 0.95, '#0b1026', hex); BLADES.push(hs); } }
  // sensible street detail on Optimus Ave: zebra crossing, delivery crates stacked by the shop doors, a bench and a street bot stop
  for (let i = 0; i < 7; i++) b.add('m', GB, 0xf1f5f9, 222, 0.03, 16.2 + i * 1.25, 0, 0, 0, 2.2, 0.02, 0.6);
  for (const [cx, cz, cc] of [[201.5, 23.6, 0xb45309], [210.5, 23.6, 0x2563eb], [201.5, 16.4, 0xca8a04], [210.5, 16.4, 0x16a34a]]) { b.add('m', P.rboxS, cc, cx, 0.32, cz, 0, 0, 0, 0.9, 0.64, 0.8); b.add('x', GB, 0xf1f5f9, cx, 0.34, cz, 0, 0, 0, 0.93, 0.1, 0.83); b.add('m', P.rboxS, 0x92400e, cx + 0.05, 0.86, cz, 0, 0.3, 0, 0.6, 0.44, 0.55); }
  for (const [bx, bz] of [[214, 24.2], [214, 15.8]]) { b.add('m', P.rboxS, 0x92400e, bx, 0.5, bz, 0, 0, 0, 1.8, 0.1, 0.5); for (const e of [-0.7, 0.7]) b.add('m', GB, 0x334155, bx + e, 0.22, bz, 0, 0, 0, 0.1, 0.45, 0.45); b.add('m', P.rboxS, 0x92400e, bx, 0.85, bz + (bz > 20 ? 0.22 : -0.22), 0, 0, 0, 1.8, 0.5, 0.08); }

  // ---------- kiosks on the central plaza ring
  kioskShop(b, scene, C.x - 13, C.z + 8, PI * 0.8, 'SMOOTHIES', 0x22d3ee);
  kioskShop(b, scene, C.x + 13, C.z + 8, -PI * 0.8, 'INFO BOT', 0xa78bfa);
  kioskShop(b, scene, C.x + 16.5, C.z, -PI / 2, 'TICKETS', 0xf472b6);
  // ---------- street lights, trees, benches, bins along sidewalks
  for (const z of [-20, 20, 56]) for (let x = 158; x <= 366; x += 10) { if ([172, 222, 272, 322].some((a) => Math.abs(a - x) < 6)) continue; if (x > B.x - 8 && x < B.x + 8 && z + 6.2 > B.z + 9 && z + 6.2 < B.z + 19) continue; streetLight(b, x, z + 6.2); } // no lamp post in front of the branch sign
  for (const x of [172, 222, 272, 322]) for (let z = -16; z <= 92; z += 12) { if ([-20, 20, 56].some((a) => Math.abs(a - z) < 7)) continue; if (x === 222 && z < -10) continue; streetLight(b, x + 6.2, z); }
  // trees in planters along the main road sidewalks
  for (let x = 160; x <= 364; x += 12) { if ([172, 222, 272, 322].some((a) => Math.abs(a - x) < 7)) continue; for (const z of [13.2, 26.8]) { if (shops.some((s) => Math.abs(s[0] - x) < 5.5 && Math.abs(s[1] - z) < 5)) continue;
      b.add('m', rcyl(0.7, 0.4, 0.05, 12), 0xcbd5e1, x, 0, z, 0, 0, 0, 1, 1, 1); b.add('x', P.cyl, 0x7c4a2a, x, 1.4, z, 0, 0, 0, 0.14, 2.2, 0.14); b.add('g', P.sphereLo, 0x2f9e44, x, 3.0, z, 0, 0, 0, 1.1, 1.0, 1.1); solid(x - 0.7, z - 0.7, x + 0.7, z + 0.7, 0, 1); } }
  // parked hover cars in tidy rows along the curbs
  const cars = [[166, 24.2, PI / 2, 0xf43f5e], [166, -15.8, PI / 2, 0x38bdf8], [214, 24.2, PI / 2, 0xfacc15], [230, -24.2, PI / 2, 0xa78bfa], [264, 24.2, PI / 2, 0x34d399], [280, -15.8, PI / 2, 0xfb923c], [314, 24.2, PI / 2, 0xf8fafc], [330, -24.2, PI / 2, 0xec4899], [178.2, 44, 0, 0x22d3ee], [178.2, 70, 0, 0xf97316], [316.2, 8, 0, 0x84cc16], [316.2, 70, 0, 0x8b5cf6], [266, 60.2, PI / 2, 0xef4444], [196, 60.2, PI / 2, 0x06b6d4]];
  cars.forEach((c) => hoverCar(b, ...c));
  // hover bus at a bus stop
  { const x = 300, z = -15.6; b.add('g', P.rboxS, 0x0ea5e9, x, 1.7, z, 0, PI / 2, 0, 2.4, 2.6, 8); for (let i = 0; i < 5; i++) b.add('g', GB, 0xbae6fd, x - 1.22, 2.1, z - 3 + i * 1.5, 0, 0, 0, 0.04, 1.0, 1.1); b.add('l', GB, NEON, x, 0.45, z, 0, 0, 0, 2.2, 0.05, 7.6, 1.1); solid(x - 1.3, z - 4.1, x + 1.3, z + 4.1, 0, 3);
    b.add('m', P.rboxS, 0x64748b, x + 4.5, 1.3, z - 6.5, 0, 0, 0, 4, 0.15, 1.2); for (const s of [-1, 1]) b.add('x', GB, 0x475569, x + 4.5 + s * 1.9, 1.4, z - 7, 0, 0, 0, 0.12, 2.8, 0.12); b.add('g', GB, 0xbae6fd, x + 4.5, 1.6, z - 7.05, 0, 0, 0, 3.9, 2.0, 0.06); solid(x + 2.4, z - 7.2, x + 6.6, z - 5.8, 0, 2.5);
    holo(scene, 'OPTIMUS TRANSIT · BUS STOP', x + 4.5, 3.2, z - 7.1, 0, 4.2, 0.7); }
  // direction signs
  holo(scene, '↑ SHIP PORT', PT.x + 7, 3.2, -20 + 6.5, PI, 4.2, 0.8, '#0b1026', '#f472b6');
  holo(scene, 'RATITA INDUSTRIES →', B.x + 13.5, 3.2, -20 + 6.5, 0, 5.4, 0.8, '#0b1026', '#facc15');
  for (const [x, z] of [[PT.x + 7, -13.5], [B.x + 13.5, -13.5]]) b.add('x', P.cyl, 0x475569, x, 1.4, z, 0, 0, 0, 0.08, 2.8, 0.08);

  // ---------- SHIP PORT detail
  // docked ships on two pads
  // gantry cranes
  crane(b, PT.x - 24, PT.z + 26, 0, 14); // moved off the open apron so its legs never stand in front of the player 
  crane(b, PT.x + 44, PT.z + 16, PI / 2, 16);
  // cargo yard: stacked containers in tidy rows
  const cc = [0xef4444, 0x2563eb, 0xf59e0b, 0x16a34a, 0x8b5cf6];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const x = PT.x + 30 + i * 6.4, z = PT.z + 22 + r * 3.2; const hgt = 1 + ((i + r) % 3);
    for (let k = 0; k < hgt; k++) { b.add('m', P.rboxS, cc[(i + r + k) % 5], x, 1.3 + k * 2.6, z, 0, 0, 0, 6.0, 2.6, 2.6); for (let g2 = 0; g2 < 6; g2++) b.add('x', GB, 0x0f172a, x - 2.5 + g2, 1.3 + k * 2.6, z + 1.32, 0, 0, 0, 0.06, 2.3, 0.03); } }
  for (let r = 0; r < 3; r++) solid(PT.x + 27, PT.z + 20.7 + r * 3.2, PT.x + 52.2, PT.z + 23.3 + r * 3.2, 0, 7.8);
  // cargo crates near hangar
  for (let i = 0; i < 6; i++) crate(b, PT.x - 44 + (i % 3) * 1.6, i >= 3 ? 1.3 : 0, PT.z + 8 + Math.floor(i / 3) * 1.6 - (i >= 3 ? 0 : 0), [0xb45309, 0x94a3b8, 0x0ea5e9][i % 3]);
  solid(PT.x - 44.8, PT.z + 7.2, PT.x - 39.6, PT.z + 10.4, 0, 2.6);
  // fuel pipes from tanks to pads
  for (let i = 0; i < 3; i++) b.add('x', P.cyl, 0x94a3b8, PT.x + 44, 0.5, PT.z + 4 + i * 7, 0, 0, PI / 2, 0.18, 10, 0.18);
  // floodlight masts
  for (const [x, z] of [[PT.x - 72, PT.z + 28], [PT.x + 56, PT.z + 28], [PT.x - 56, PT.z - 28], [PT.x + 56, PT.z - 28]]) { b.add('x', P.cyl, 0x475569, x, 6, z, 0, 0, 0, 0.18, 12, 0.18); b.add('x', GB, 0x334155, x, 12.1, z, 0, 0, 0, 2.2, 0.4, 0.5);
    for (let i = 0; i < 3; i++) b.add('l', GB, 0xfef9c3, x - 0.7 + i * 0.7, 11.95, z + 0.2, 0.4, 0, 0, 0.5, 0.3, 0.08, 1.4); solid(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 0, 12); }
  // pad edge lights + painted guide lines from entrance to pads
  for (const p of ODYN.pads) for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.add('l', P.sphereLo, YEL, p.x + Math.cos(a) * 6.2, 0.2, p.z + Math.sin(a) * 6.2, 0, 0, 0, 0.14, 0.14, 0.14, 1.2); }
  for (let z = PT.z + 32; z > PT.z + 14; z -= 2.5) b.add('l', GB, NEON, PT.x, 0.07, z, 0, 0, 0, 0.25, 0.02, 1.2, 0.8);
  // service carts and tool benches on the apron
  for (const [x, z, c] of [[PT.x - 4, PT.z + 20, 0xfacc15], [PT.x + 18, PT.z + 22, 0xf97316]]) { b.add('g', P.rboxS, c, x, 0.7, z, 0, 0, 0, 1.6, 1.0, 2.6); b.add('g', GB, 0x0f172a, x, 1.5, z - 0.6, 0, 0, 0, 1.4, 0.7, 0.06); solid(x - 0.9, z - 1.4, x + 0.9, z + 1.4, 0, 1.6);
    for (let i = 0; i < 2; i++) crate(b, x - 0.4 + i * 0.8, 1.2, z + 0.5, 0xb45309, 0.5); }
  // control tower base annex + radar dish
  { const cx = PT.x + 46, cz = PT.z - 20; b.add('m', P.rboxS, 0xe2e8f0, cx - 6, 1.8, cz + 1, 0, 0, 0, 7, 3.6, 6); b.add('g', GB, 0xbae6fd, cx - 6, 2.2, cz + 4.02, 0, 0, 0, 5.6, 1.4, 0.05); solid(cx - 9.5, cz - 2, cx - 2.5, cz + 4, 0, 3.6);
    holo(scene, 'PORT CONTROL', cx - 6, 4.2, cz + 4.1, 0, 4.6, 0.8);
    b.add('m', lathe([[0, 0], [1.6, 0.5], [1.7, 0.6], [0, 0.2]], 24, 'dish'), 0xf1f5f9, cx, 23.6, cz, -0.6, 0, 0, 1, 1, 1); }
  // port entry arch
  for (const s of [-1, 1]) { b.add('m', P.cyl, 0x8b5cf6, PT.x + s * 6.5, 2.8, PT.z + 32, 0, 0, 0, 0.3, 5.6, 0.3); }
  b.add('m', GB, 0x1e1b4b, PT.x, 5.4, PT.z + 32, 0, 0, 0, 13.6, 0.5, 0.5);

  // ---------- Ratita Industries branch: stock it densely
  if (ODYN.dlcOwned) {
    const w = 26, d = 20;
    // hanging aisle signs
    holo(scene, 'GADGET AISLE', B.x - 9, 4.2, B.z - 2, PI / 2, 3.4, 0.6, '#7f1d1d', '#facc15');
    holo(scene, 'ROBOT ASSEMBLY', B.x + 12.6, 5.0, B.z - 2, -PI / 2, 4.2, 0.8, '#7f1d1d', '#facc15');
    holo(scene, 'ROBOT ASSEMBLY', B.x + 7.5, 4.6, B.z - 9.6, 0, 4.0, 0.75, '#7f1d1d', '#facc15'); // second assembly sign on the back wall, faces the aisle so side views read it whole
    // Ratita logo on the back wall top
    // extra shelving along back wall sides
    for (const sx of [-1, 1]) { const x = B.x + sx * 10.5; b.add('m', GB, 0x7c2d12, x, 1.4, B.z - d / 2 + 0.9, 0, 0, 0, 3.2, 2.8, 0.9); solid(x - 1.6, B.z - d / 2 + 0.4, x + 1.6, B.z - d / 2 + 1.4, 0, 2.8);
      for (let s = 0; s < 3; s++) b.add('m', GB, 0xa16207, x, 0.28 + s * 0.85, B.z - d / 2 + 0.9, 0, 0, 0, 3.2, 0.06, 0.95); } // products: 3D gadgets from optimus-branch.js
    // office desks with monitors and chairs on the right front
    for (let i = 0; i < 3; i++) { const x = B.x + 5 + i * 2.6, z = B.z + 6.8; b.add('m', P.rboxS, 0xf1f5f9, x, 0.75, z, 0, 0, 0, 2.2, 0.08, 1.0); b.add('x', GB, 0x64748b, x, 0.37, z, 0, 0, 0, 2.0, 0.74, 0.08);
      b.add('m', GB, 0x0f172a, x, 1.15, z - 0.25, 0, 0, 0, 1.1, 0.66, 0.06); b.add('l', GB, [0x38bdf8, 0xa78bfa, 0x34d399][i], x, 1.15, z - 0.21, 0, 0, 0, 1.0, 0.56, 0.02, 0.6);
      b.add('m', GB, 0x1e293b, x - 0.6, 0.82, z + 0.2, 0, 0, 0, 0.6, 0.05, 0.2); b.add('f', P.rboxS, 0x334155, x, 0.5, z + 1.0, 0, 0, 0, 0.55, 0.1, 0.55); b.add('f', P.rboxS, 0x334155, x, 0.9, z + 1.25, 0, 0, 0, 0.55, 0.7, 0.1);
      solid(x - 1.1, z - 0.5, x + 1.1, z + 0.5, 0, 1); }
    // demo robot pedestals near entrance
    for (const sx of [-1, 1]) { const x = B.x + sx * 6.5, z = B.z + 8.2; b.add('m', rcyl(0.8, 0.7, 0.05, 20), 0x1e293b, x, 0, z, 0, 0, 0, 1, 1, 1); b.add('l', P.torus, YEL, x, 0.72, z, PI / 2, 0, 0, 0.75, 0.75, 0.75, 1);
      b.add('g', P.capsule, 0xe2e8f0, x, 1.35, z, 0, 0, 0, 0.8, 0.8, 0.7); b.add('g', P.sphereLo, 0xf8fafc, x, 2.0, z, 0, 0, 0, 0.42, 0.42, 0.42); b.add('l', GB, NEON, x, 2.02, z + 0.38, 0, 0, 0, 0.5, 0.12, 0.04, 1); solid(x - 0.85, z - 0.85, x + 0.85, z + 0.85, 0, 2.2); }
    // glass display cases with gadgets in the middle rows, extra props: crates, charging stations, vending
    for (const [x, z] of [[B.x - 8.5, B.z + 3], [B.x + 8.5, B.z + 2.5]]) { // open display: plinth, corner posts, thin glass edges, gadget on a lit stand
      b.add('g', GB, 0xe0f2fe, x, 0.73, z, 0, 0, 0, 1.5, 0.05, 1.5);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('m', GB, 0x334155, x + sx * 0.78, 1.2, z + sz * 0.78, 0, 0, 0, 0.08, 1.0, 0.08);
      b.add('m', GB, 0x1e293b, x, 1.74, z, 0, 0, 0, 1.7, 0.08, 1.7); b.add('l', GB, NEON, x, 0.72, z, 0, 0, 0, 1.5, 0.04, 1.5, 0.8);
      b.add('g', P.sphereLo, 0xf43f5e, x, 1.2, z, 0, 0, 0, 0.35, 0.35, 0.35); b.add('x', P.cyl, 0x94a3b8, x, 0.9, z, 0, 0, 0, 0.12, 0.4, 0.12);
      if (false) b.add('g', GB, 0xbae6fd, x, 1.2, z, 0, 0, 0, 1.6, 1.0, 1.6); b.add('m', P.rboxS, 0x334155, x, 0.35, z, 0, 0, 0, 1.8, 0.7, 1.8); b.add('g', P.rboxS, 0xf43f5e, x, 0.95, z, 0, 0.4, 0, 0.6, 0.5, 0.6); solid(x - 0.9, z - 0.9, x + 0.9, z + 0.9, 0, 1.7); }
    b.add('m', P.rboxS, 0xdc2626, B.x + 11.8, 1.05, B.z + 6, 0, 0, 0, 1.1, 2.1, 0.9); b.add('l', GB, 0xfacc15, B.x + 11.8, 1.5, B.z + 6.47, 0, 0, 0, 0.8, 0.7, 0.03, 0.6); solid(B.x + 11.2, B.z + 5.5, B.x + 12.4, B.z + 6.5, 0, 2.1);
    // wall screens get real content: frames, charts, icons (no flat colour panels)
    for (const [wx, wz, ry, i] of [[B.x - w / 2 + 0.25, B.z - 4, PI / 2, 0], [B.x - w / 2 + 0.25, B.z + 2, PI / 2, 1], [B.x + w / 2 - 0.25, B.z + 1, -PI / 2, 2]]) {
      const cs = Math.cos(ry), sn = Math.sin(ry); const L = (lx, ly) => [wx + lx * cs, wz - lx * sn];
      const put = (bk, col, lx, y, lz, ww, hh, dd, em = 0) => { const [px, pz] = L(lx, 0); b.add(bk, GB, col, px + lz * sn, y, pz + lz * cs, 0, ry, 0, ww, hh, dd, em); };
      put('m', 0x0f172a, 0, 3.6, 0.0, 4.2, 2.5, 0.12); put('m', 0x1e293b, 0, 3.6, 0.07, 3.9, 2.2, 0.04);
      put('l', [0x0c4a6e, 0x312e81, 0x064e3b][i], 0, 3.6, 0.1, 3.8, 2.1, 0.02, 0.5);
      for (let k = 0; k < 6; k++) { const hgt = 0.35 + ((k * 7 + i * 3) % 5) * 0.25; put('l', [0x22d3ee, 0xf472b6, 0xfde047][(k + i) % 3], -1.5 + k * 0.6, 2.75 + hgt / 2, 0.12, 0.36, hgt, 0.02, 0.9); }
      put('l', 0xf8fafc, -0.6, 4.35, 0.12, 2.2, 0.12, 0.02, 0.8); put('l', 0xf8fafc, -1.0, 4.1, 0.12, 1.4, 0.08, 0.02, 0.6);
      b.add('m', GB, 0x475569, wx, 2.2, wz, 0, 0, 0, 0.1, 0.1, 0.1);
    }
    // ceiling beams with hanging strip lights, wall trim, floor lanes
    for (const zz of [-6, 0, 6]) b.add('m', GB, 0x334155, B.x, 7.55, B.z + zz, 0, 0, 0, w - 0.8, 0.25, 0.3);
    for (const xx of [-8, 0, 8]) b.add('l', GB, 0xe0f2fe, B.x + xx, 7.35, B.z, 0, 0, 0, 0.25, 0.06, d - 2, 1);
    b.add('l', GB, 0xdc2626, B.x, 0.8, B.z - d / 2 + 0.24, 0, 0, 0, w - 1, 0.18, 0.04, 0.5);
    for (const sx of [-1, 1]) b.add('l', GB, 0xdc2626, B.x + sx * (w / 2 - 0.24), 0.8, B.z, 0, 0, 0, 0.04, 0.18, d - 1, 0.5);
    b.add('m', GB, 0xcbd5e1, B.x, 0.05, B.z + 2, 0, 0, 0, 2.2, 0.01, 14);
    // ceiling light panels
    for (const [x, z] of [[-6, -4], [6, -4], [-6, 4], [6, 4], [0, 0]]) b.add('l', GB, 0xf8fafc, B.x + x, 7.7, B.z + z, 0, 0, 0, 3.2, 0.06, 0.8, 0.9);
    // waiting benches and a coffee table in the lounge corner
    b.add('m', rcyl(0.6, 0.45, 0.04, 20), 0x8b5a2b, B.x - 8, 0, B.z + 6.2, 0, 0, 0, 1, 1, 1);
  }
  b.finish(scene);
}

export function updateBlades(camera) { const cx = camera.position.x; for (const s of BLADES) s.visible = Math.abs(cx - s.position.x) > 11; for (const s of ARCH) s.visible = Math.abs(cx - s.position.x) > 10.6; } // close up, these signs along the street spill past the screen edges / top, so they show only from a readable distance
