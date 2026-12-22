// Optimus Land fill pass 2: street traffic, overhead gantries with signs that face down the street,
// plaza seating, port apron clutter (docked ships, cargo loaders, crew carts, painted markings). Batched static geometry.
import * as THREE from 'three';
import { Batch, solid, sign, PI } from './kit.js';
import { P } from './geo.js';
import { rcyl, cone } from './shapes.js';
import { OPT, ODYN } from './optimus.js';
import { ARCH } from './optimus-detail.js';

const GB = new THREE.BoxGeometry(1, 1, 1);
const NEON = 0x22d3ee, PINK = 0xf472b6, YEL = 0xfde047;

function trafficCar(b, x, z, ry, c) { // hover car driving/parked in a lane, nose along ry
  const cs = Math.cos(ry), sn = Math.sin(ry);
  b.add('g', P.capsule, c, x, 0.85, z, PI / 2, ry, 0, 1.8, 3.8, 0.8);
  b.add('g', P.sphereLo, 0x0f172a, x - 0.1 * sn, 1.25, z - 0.1 * cs, 0, ry, 0, 0.8, 0.45, 1.3);
  b.add('l', GB, NEON, x, 0.42, z, 0, ry, 0, 1.6, 0.06, 3.2, 1.2);
  b.add('l', GB, 0xfef9c3, x + 0.5 * cs + 1.8 * sn, 0.9, z - 0.5 * sn + 1.8 * cs, 0, ry, 0, 0.3, 0.12, 0.06, 1.2);
  b.add('l', GB, 0xfef9c3, x - 0.5 * cs + 1.8 * sn, 0.9, z + 0.5 * sn + 1.8 * cs, 0, ry, 0, 0.3, 0.12, 0.06, 1.2);
  b.add('l', GB, 0xef4444, x + 1.85 * -sn, 0.9, z - 1.85 * cs, 0, ry, 0, 1.2, 0.1, 0.05, 1);
  const ex = Math.abs(cs) * 1.1 + Math.abs(sn) * 2.0, ez = Math.abs(sn) * 1.1 + Math.abs(cs) * 2.0;
  solid(x - ex, z - ez, x + ex, z + ez, 0, 1.6);
}
function gantry(b, scene, x, z, text, along) { // overhead sign gantry across an E-W avenue (along='x') — sign faces along the street
  for (const s of [-1, 1]) { const px = x, pz = z + s * 5.6; b.add('m', GB, 0x334155, px, 3.4, pz, 0, 0, 0, 0.35, 6.8, 0.35); solid(px - 0.25, pz - 0.25, px + 0.25, pz + 0.25, 0, 6.8); }
  b.add('m', GB, 0x334155, x, 6.7, z, 0, 0, 0, 0.4, 0.4, 11.6);
  b.add('l', GB, NEON, x, 6.45, z, 0, 0, 0, 0.12, 0.08, 11.2, 1);
  for (const ry of [PI / 2, -PI / 2]) { const s = sign(text, 5.6, 1.0, { bg: '#052e16', border: '#4ade80', glow: 0.8 }); ; s.rotation.y = ry; scene.add(s); s.position.set(x + (ry > 0 ? 0.28 : -0.28), 5.6, z); if (text.indexOf('OPTIMUS AVE') === 0) ARCH.push(s); }
}
function bench2(b, x, z, ry) { const cs = Math.cos(ry), sn = Math.sin(ry);
  b.add('m', P.rboxS, 0x475569, x, 0.45, z, 0, ry, 0, 2.2, 0.12, 0.6); b.add('m', P.rboxS, 0x475569, x - 0.28 * sn, 0.85, z - 0.28 * cs, 0, ry, 0, 2.2, 0.7, 0.1);
  solid(x - 1.2, z - 0.5, x + 1.2, z + 0.5, 0, 1); }
function crate(b, x, y, z, c, s = 1) { b.add('m', P.rboxS, c, x, y + 0.65 * s, z, 0, 0, 0, 1.3 * s, 1.3 * s, 1.3 * s); b.add('x', GB, 0x334155, x, y + 0.65 * s, z, 0, 0, 0, 1.34 * s, 0.12, 1.34 * s); }

export function fillOptimus(scene, shipMesh) {
  const b = new Batch(40);
  const C = OPT.city, PT = OPT.port;
  // ---------- street traffic on the avenues (two lanes, tidy rows)
  const cols = [0xf43f5e, 0xfacc15, 0x38bdf8, 0xa78bfa, 0x34d399, 0xfb923c, 0xf8fafc, 0xec4899];
  let ci = 0;
  for (const z of [20, -20, 56]) for (const x of [166, 190, 214, 236, 262, 286, 310, 334, 356]) {
    if ([172, 222, 272, 322].some((a) => Math.abs(a - x) < 8)) continue;
    if (z === 20 && Math.abs(x - C.x) < 17) continue; // plaza
    const lane = (ci % 2) ? 2.2 : -2.2; trafficCar(b, x, z + lane, lane > 0 ? PI / 2 : -PI / 2, cols[ci++ % cols.length]); }
  for (const x of [172, 272, 322]) for (const z of [-8, 6, 32, 44, 70, 84]) { const lane = (ci % 2) ? 2.2 : -2.2; trafficCar(b, x + lane, z, lane > 0 ? 0 : PI, cols[ci++ % cols.length]); }
  for (const z of [36, 48, 66, 80]) { trafficCar(b, 222 + ((ci % 2) ? 2.2 : -2.2), z, 0, cols[ci++ % cols.length]); }
  // crosswalks at intersections
  for (const ax of [172, 222, 272, 322]) for (const az of [20, -20, 56]) for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) {
    b.add('m', GB, 0xe2e8f0, ax + i * 1.1, 0.045, az + s * 6.2, 0, 0, 0, 0.55, 0.01, 2.2);
    b.add('m', GB, 0xe2e8f0, ax + s * 6.2, 0.045, az + i * 1.1, 0, 0, 0, 2.2, 0.01, 0.55); }
  // overhead gantries with street signs facing down the avenue
  gantry(b, scene, 191, 20, 'OPTIMUS AVE · SHOPS');
  gantry(b, scene, 300, 20, 'CENTRAL PLAZA ← · PORT');
  gantry(b, scene, 246, 56, 'NORTH PROMENADE');
  gantry(b, scene, 233, -20, 'SHIP PORT ↑ · RATITA →'); // moved off the port entrance so its legs never sit beside the camera
  // sidewalk vending machines, bike racks, news stands
  for (const [x, z, c] of [[180, 26.6, 0xef4444], [214, 13.4, 0x2563eb], [262, 26.6, 0x16a34a], [296, 13.4, 0xf59e0b], [330, 26.6, 0x8b5cf6], [200, 62.2, 0xec4899], [318, 49.8, 0x0ea5e9]]) {
    b.add('m', P.rboxS, c, x, 1.1, z, 0, 0, 0, 1.1, 2.2, 0.9); b.add('l', GB, 0xe0f2fe, x, 1.45, z + (z > 20 ? -0.47 : 0.47), 0, 0, 0, 0.8, 0.9, 0.03, 0.6); solid(x - 0.6, z - 0.5, x + 0.6, z + 0.5, 0, 2.2); }
  // ---------- street life: parked hover cars along the kerbs, delivery bots' crates, planters, bins, charging posts (tidy rows on the sidewalks)
  const kerbCols = [0x2563eb, 0xf97316, 0x14b8a6, 0xe11d48, 0xfacc15, 0x8b5cf6];
  const inFrontOfBranch = (x, z) => x > OPT.branch.x - 12 && x < OPT.branch.x + 12 && z > OPT.branch.z + 9 && z < OPT.branch.z + 19; // keep the branch entrance approach clear
  let ki = 0;
  const parked = (x, z, ry, c) => { trafficCar(b, x, z, ry, c); };
  for (const z of [20, -20, 56]) for (let x = 160; x <= 362; x += 9) {
    if ([172, 222, 272, 322].some((a) => Math.abs(a - x) < 8)) continue;
    if (z === 20 && Math.abs(x - C.x) < 18) continue;
    for (const s of [-1, 1]) { if ((Math.floor(x / 9) + (s > 0 ? 1 : 0)) % 3 === 0) continue; const px = x + (s > 0 ? 4 : 0); if (inFrontOfBranch(px, z + s * 4.3)) continue; if (z === -20 && Math.abs(px - OPT.port.x) < 14) continue; // keep the ship port entrance approach clear (no car in the camera foreground)
      parked(px, z + s * 4.3, PI / 2, kerbCols[ki++ % kerbCols.length]); }
  }
  for (const x of [172, 222, 272, 322]) for (let z = -90; z <= 92; z += 9) {
    if ([-20, 20, 56].some((a) => Math.abs(a - z) < 8)) continue;
    if (z < -28 && z > -86 && x > OPT.port.x - 62 && x < OPT.port.x + 62) continue; // no parked cars on the ship port tarmac
    for (const s of [-1, 1]) { if ((Math.floor(z / 9) + (s > 0 ? 1 : 0)) % 3 === 0) continue; parked(x + s * 4.3, z, 0, kerbCols[ki++ % kerbCols.length]); }
  }
  // sidewalk planters with shrubs, bins and charging posts between the shop fronts
  for (const z of [20, -20, 56]) for (let x = 164; x <= 360; x += 7) {
    if ([172, 222, 272, 322].some((a) => Math.abs(a - x) < 7)) continue;
    for (const s of [-1, 1]) { const zz = z + s * 6.6; const k = (Math.floor(x / 7) + (s > 0 ? 1 : 0)) % 3;
      if (k === 0) { b.add('m', rcyl(0.55, 0.5, 0.05, 14), 0xe7e5e4, x, 0, zz, 0, 0, 0, 1, 1.2, 1); b.add('g', P.sphereLo, 0x22c55e, x, 0.95, zz, 0, 0, 0, 0.75, 0.6, 0.75); b.add('g', P.sphereLo, 0x4ade80, x + 0.25, 1.25, zz, 0, 0, 0, 0.4, 0.35, 0.4); solid(x - 0.55, zz - 0.55, x + 0.55, zz + 0.55, 0, 1.2); }
      else if (k === 1) { b.add('m', P.cyl, 0x334155, x, 0.5, zz, 0, 0, 0, 0.32, 1.0, 0.32); b.add('l', P.cyl, NEON, x, 0.95, zz, 0, 0, 0, 0.34, 0.08, 0.34, 0.9); solid(x - 0.35, zz - 0.35, x + 0.35, zz + 0.35, 0, 1); }
      else { b.add('m', P.rboxS, 0xf8fafc, x, 0.8, zz, 0, 0, 0, 0.45, 1.6, 0.4); b.add('l', GB, 0x4ade80, x, 1.25, zz - s * 0.21, 0, 0, 0, 0.3, 0.25, 0.03, 1); solid(x - 0.3, zz - 0.25, x + 0.3, zz + 0.25, 0, 1.6); }
    }
  }
  // kerbside details that read in the foreground: parked scooters, delivery crates, sandwich boards, benches facing the street
  for (const z of [20, -20, 56]) for (let x = 162; x <= 362; x += 11) {
    if ([172, 222, 272, 322].some((a) => Math.abs(a - x) < 7)) continue;
    for (const s of [-1, 1]) { if (z === -20 && s < 0 && Math.abs(x - OPT.port.x) < 12) continue; // no bench/props right behind the camera at the ship port entrance
      const zz = z + s * 5.3; const k = (Math.floor(x / 11) + (s > 0 ? 1 : 0)) % 4;
      if (k === 0) { // hover scooter parked at the kerb
        b.add('g', P.capsule, [0xf472b6, 0x38bdf8, 0xfacc15][Math.floor(x / 11) % 3], x, 0.55, zz, PI / 2, PI / 2, 0, 0.35, 1.6, 0.3); b.add('m', GB, 0x334155, x - 0.6, 0.95, zz, 0, 0, 0, 0.06, 0.8, 0.06); b.add('m', GB, 0x334155, x - 0.6, 1.35, zz, 0, 0, 0, 0.5, 0.06, 0.08); b.add('m', P.rboxS, 0x1e293b, x + 0.3, 0.85, zz, 0, 0, 0, 0.5, 0.1, 0.35); solid(x - 0.9, zz - 0.4, x + 0.9, zz + 0.4, 0, 1.3); }
      else if (k === 1) { // stack of delivery crates
        crate(b, x, 0, zz, 0xb45309, 0.8); crate(b, x + 1.0, 0, zz, 0x0ea5e9, 0.8); crate(b, x + 0.5, 1.04, zz, 0xf59e0b, 0.7); solid(x - 0.7, zz - 0.6, x + 1.7, zz + 0.6, 0, 1.9); }
      else if (k === 2) { // bench facing the street
        bench2(b, x, zz + s * 0.6, s > 0 ? PI : 0); }
      else { // sandwich board + bollards
        b.add('m', GB, 0x1e293b, x, 0.6, zz, 0.0, 0, 0, 0.7, 1.1, 0.08); b.add('l', GB, 0xfde047, x, 0.65, zz - s * 0.05, 0, s > 0 ? PI : 0, 0, 0.55, 0.8, 0.02, 0.5);
        for (const q of [-1.6, 1.6]) { b.add('m', P.cyl, 0x475569, x + q, 0.45, zz - s * 0.6, 0, 0, 0, 0.12, 0.9, 0.12); b.add('l', P.cyl, NEON, x + q, 0.8, zz - s * 0.6, 0, 0, 0, 0.13, 0.08, 0.13, 1); } }
    }
  }
  // ---------- plaza: cafe tables with umbrellas, benches, planters, holo fountain
  for (let i = 0; i < 6; i++) { const an = i / 6 * PI * 2 + PI / 6; const x = C.x + Math.cos(an) * 12.6, z = C.z + Math.sin(an) * 12.6;
    if (z > C.z + 10 && Math.abs(x - C.x) < 4) continue;
    b.add('m', P.cyl, 0xf8fafc, x, 0.72, z, 0, 0, 0, 0.8, 0.08, 0.8); b.add('x', P.cyl, 0x64748b, x, 0.36, z, 0, 0, 0, 0.08, 0.72, 0.08);
    b.add('x', P.cyl, 0x94a3b8, x, 1.4, z, 0, 0, 0, 0.05, 2.6, 0.05); b.add('f', cone(12), i % 2 ? PINK : NEON, x, 2.55, z, 0, 0, 0, 1.8, 0.6, 1.8);
    for (const s of [-1, 1]) b.add('m', P.cyl, 0x334155, x + s * 1.2, 0.4, z, 0, 0, 0, 0.35, 0.8, 0.35);
    solid(x - 1.5, z - 1.5, x + 1.5, z + 1.5, 0, 1); }
  // ---------- SHIP PORT apron fill
  // extra docked ships on the open apron (west and north-east), with boarding stairs and fuel hoses
  const docked = [[PT.x - 24, PT.z + 14, 0.5, 0x22d3ee], [PT.x - 8, PT.z - 22, -0.3, 0xf59e0b], [PT.x + 22, PT.z + 24, PI, 0xf472b6], [PT.x + 46, PT.z + 4, -PI / 2, 0x34d399]];
  for (const [x, z, ry, tint] of docked) {
    b.add('m', rcyl(6.4, 0.22, 0.05, 40), 0x1e293b, x, 0, z, 0, 0, 0, 1); b.add('l', P.torus, NEON, x, 0.23, z, PI / 2, 0, 0, 5.8, 5.8, 0.25, 1.1);
    const s = shipMesh(tint, 2.0); s.position.set(x, 0.22, z); s.rotation.y = ry; scene.add(s);
    solid(x - 3.4, z - 3.4, x + 3.4, z + 3.4, 0, 2.4);
    solid(x - 5.8, z - 5.8, x + 5.8, z + 5.8, 0, 4.2).camOnly = true;
    // stairs
    for (let k = 0; k < 4; k++) b.add('m', GB, 0xcbd5e1, x + Math.sin(ry + PI / 2) * (4.2 + k * 0.45), 0.2 + (3 - k) * 0.25, z + Math.cos(ry + PI / 2) * (4.2 + k * 0.45), 0, ry, 0, 1.2, 0.2 + (3 - k) * 0.0, 0.45);
  }
  // cargo loaders (forklift-like hover tugs) with crate stacks
  for (const [x, z, ry] of [[PT.x - 36, PT.z + 20, 0.3], [PT.x + 8, PT.z + 26, -0.4], [PT.x + 40, PT.z - 4, 1.2], [PT.x - 14, PT.z - 6, 2.4]]) {
    b.add('g', P.rboxS, 0xf59e0b, x, 0.8, z, 0, ry, 0, 1.6, 1.2, 2.6); b.add('g', GB, 0x0f172a, x, 1.9, z - 0.3, 0, ry, 0, 1.4, 0.08, 1.4);
    for (const sx of [-0.6, 0.6]) b.add('x', GB, 0x475569, x + sx * Math.cos(ry) + 1.5 * Math.sin(ry), 1.6, z - sx * Math.sin(ry) + 1.5 * Math.cos(ry), 0, ry, 0, 0.1, 2.6, 0.1);
    crate(b, x + 2.2 * Math.sin(ry), 0.9, z + 2.2 * Math.cos(ry), 0xb45309, 0.9);
    solid(x - 1.6, z - 1.8, x + 1.6, z + 1.8, 0, 2.2); }
  // fuel hose reels and charging pylons beside pads
  for (const p of ODYN.pads) { const x = p.x + 6.8, z = p.z - 3.5;
    b.add('m', P.rboxS, 0x334155, x, 0.7, z, 0, 0, 0, 0.9, 1.4, 0.9); b.add('l', GB, 0x4ade80, x, 1.1, z + 0.46, 0, 0, 0, 0.5, 0.3, 0.03, 1); solid(x - 0.5, z - 0.5, x + 0.5, z + 0.5, 0, 1.4); }
  // painted taxiway markings across the apron
  for (let x = PT.x - 50; x <= PT.x + 50; x += 4) b.add('l', GB, YEL, x, 0.065, PT.z + 2, 0, 0, 0, 2.2, 0.01, 0.3, 0.5);
  for (let z = PT.z - 26; z <= PT.z + 26; z += 4) b.add('l', GB, YEL, PT.x + 2, 0.065, z, 0, 0, 0, 0.3, 0.01, 2.2, 0.5);
  // cargo pallets scattered tidily along the west fence and south fence
  for (let i = 0; i < 8; i++) { const x = PT.x - 56, z = PT.z - 20 + i * 4.2; crate(b, x, 0, z, [0xb45309, 0x64748b, 0x0ea5e9][i % 3], 1.2); if (i % 2) crate(b, x, 1.56, z, 0xb45309, 1.2); solid(x - 0.9, z - 0.9, x + 0.9, z + 0.9, 0, 3); }
  for (let i = 0; i < 6; i++) { const x = PT.x - 44 + i * 5, z = PT.z + 28.5; if (Math.abs(x - PT.x) < 8) continue; crate(b, x, 0, z, [0xef4444, 0x2563eb, 0xf59e0b][i % 3], 1.1); solid(x - 0.8, z - 0.8, x + 0.8, z + 0.8, 0, 1.6); }
  // apron service detail on the open tarmac: low carts, crates, cones and ground lights placed where the follow camera sees the foreground
  const cart = (x, z, ry, c) => { const cs = Math.cos(ry), sn = Math.sin(ry); // luggage/cargo cart: deck, 4 wheels, handle, stacked cases
    b.add('m', P.rboxS, c, x, 0.5, z, 0, ry, 0, 1.2, 0.14, 2.0);
    for (const sx of [-0.45, 0.45]) for (const sz of [-0.7, 0.7]) b.add('x', P.cyl, 0x1e293b, x + sx * cs + sz * sn, 0.22, z - sx * sn + sz * cs, 0, ry, PI / 2, 0.2, 0.12, 0.2);
    b.add('x', GB, 0x94a3b8, x - 1.1 * sn, 0.95, z - 1.1 * cs, 0, ry, 0, 1.1, 0.07, 0.07); for (const sx of [-0.5, 0.5]) b.add('x', GB, 0x94a3b8, x + sx * cs - 1.05 * sn, 0.72, z - sx * sn - 1.05 * cs, 0, ry, 0, 0.06, 0.5, 0.06);
    b.add('m', P.rboxS, 0xdc2626, x + 0.1 * sn, 0.8, z + 0.1 * cs, 0, ry + 0.1, 0, 0.75, 0.46, 0.55); b.add('m', P.rboxS, 0x2563eb, x - 0.45 * sn, 0.78, z - 0.45 * cs, 0, ry - 0.15, 0, 0.7, 0.42, 0.5); b.add('m', P.rboxS, 0xf59e0b, x - 0.15 * sn, 1.22, z - 0.15 * cs, 0, ry, 0, 0.55, 0.36, 0.42);
    solid(x - 0.9, z - 1.2, x + 0.9, z + 1.2, 0, 1.4); };
  const cone1 = (x, z) => { b.add('m', cone(12), 0xf97316, x, 0.05, z, 0, 0, 0, 0.26, 0.8, 0.26); b.add('l', P.cyl, 0xf8fafc, x, 0.42, z, 0, 0, 0, 0.2, 0.1, 0.2, 0.4); b.add('m', GB, 0x1e293b, x, 0.04, z, 0, 0, 0, 0.6, 0.06, 0.6); };
  const glight = (x, z) => { b.add('m', P.cyl, 0x334155, x, 0.12, z, 0, 0, 0, 0.16, 0.18, 0.16); b.add('l', P.sphereLo, 0x22d3ee, x, 0.26, z, 0, 0, 0, 0.13, 0.1, 0.13, 1.2); };
  // south entrance lane (port view from (250,-30))
  cart(248.6, -26.3, 0.1, 0xf59e0b); cone1(251.3, -26.6); cone1(251.6, -27.6);
  crate(b, 251.4, 0, -25.2, 0x2563eb, 0.7); glight(248.9, -28.2); glight(251.1, -28.4);
  // port side view from (236,-36)
  crate(b, 236.9, 0, -33.6, 0xb45309, 0.75); crate(b, 237.8, 0, -33.6, 0xef4444, 0.75); solid(236.3, -34.2, 238.4, -33.0, 0, 1.1);
  cone1(238.9, -33.9); glight(237.2, -34.2);
  // boarding pad surroundings
  // boarding pad cargo moved off the side-exit landed view's foreground (was a cart + crates filling the bottom-left corner)
  cart(258.6, -46.2, 0.4, 0x0ea5e9); crate(b, 257.6, 0, -46.8, 0xef4444, 0.7); crate(b, 258.2, 0, -47.4, 0x2563eb, 0.7); solid(257.1, -47.9, 259.2, -45.7, 0, 1.0);
  cone1(259.5, -47.6); glight(257.2, -45.4);
  // more apron detail in the foreground of the review views: painted service bays, fuel drums, tool chests, pallet stacks and a hose reel
  const paint = (x, z, w, d, c = YEL) => b.add('l', GB, c, x, 0.062, z, 0, 0, 0, w, 0.01, d, 0.45);
  const bay = (x, z, w, d) => { paint(x, z - d / 2, w, 0.16); paint(x, z + d / 2, w, 0.16); paint(x - w / 2, z, 0.16, d); paint(x + w / 2, z, 0.16, d); }; // outlined ground-service bay
  const drum = (x, z, c) => { b.add('m', P.cyl, c, x, 0.55, z, 0, 0, 0, 0.38, 1.1, 0.38); for (const y of [0.3, 0.8]) b.add('x', P.cyl, 0x1e293b, x, y, z, 0, 0, 0, 0.4, 0.07, 0.4); b.add('m', P.cyl, 0xcbd5e1, x, 1.11, z, 0, 0, 0, 0.36, 0.03, 0.36); solid(x - 0.42, z - 0.42, x + 0.42, z + 0.42, 0, 1.1); };
  const chest = (x, z, ry, c) => { const cs = Math.cos(ry), sn = Math.sin(ry); b.add('m', P.rboxS, c, x, 0.55, z, 0, ry, 0, 1.1, 1.0, 0.6); for (const y of [0.42, 0.72]) b.add('x', GB, 0x1e293b, x + 0.31 * sn, y, z + 0.31 * cs, 0, ry, 0, 1.0, 0.05, 0.02);
    b.add('x', GB, 0xcbd5e1, x + 0.32 * sn, 0.58, z + 0.32 * cs, 0, ry, 0, 0.22, 0.06, 0.03); for (const sx of [-0.4, 0.4]) b.add('x', P.cyl, 0x0f172a, x + sx * cs - 0.2 * sn, 0.07, z - sx * sn - 0.2 * cs, PI / 2, ry, 0, 0.08, 0.1, 0.08); solid(x - 0.6, z - 0.45, x + 0.6, z + 0.45, 0, 1.1); };
  const pallet = (x, z, ry, cols) => { const cs = Math.cos(ry), sn = Math.sin(ry); b.add('m', GB, 0xa16207, x, 0.08, z, 0, ry, 0, 1.5, 0.14, 1.3);
    cols.forEach((c, i) => { const lx = ((i % 2) - 0.5) * 0.68, lz = (Math.floor(i / 2) % 2 - 0.5) * 0.58, ly = 0.15 + Math.floor(i / 4) * 0.5; b.add('m', P.rboxS, c, x + lx * cs + lz * sn, ly + 0.25, z - lx * sn + lz * cs, 0, ry, 0, 0.62, 0.48, 0.52); });
    solid(x - 0.8, z - 0.75, x + 0.8, z + 0.75, 0, 1.2); };
  const reel = (x, z) => { b.add('m', P.rboxS, 0x334155, x, 0.08, z, 0, 0, 0, 0.9, 0.12, 0.7); b.add('m', P.cyl, 0xfacc15, x, 0.62, z, 0, 0, PI / 2, 0.45, 0.5, 0.45); for (const sx of [-0.28, 0.28]) b.add('x', P.cyl, 0x475569, x + sx, 0.62, z, 0, 0, PI / 2, 0.55, 0.05, 0.55); for (const sx of [-0.38, 0.38]) b.add('x', GB, 0x475569, x + sx, 0.35, z, 0, 0, 0, 0.06, 0.6, 0.06); solid(x - 0.5, z - 0.4, x + 0.5, z + 0.4, 0, 1.1); };
  const hose = (x0, z0, x1, z1) => { const n = 6; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t + Math.sin(t * 6) * 0.25, z = z0 + (z1 - z0) * t; b.add('m', P.cyl, 0x0f172a, x, 0.06, z, PI / 2, Math.atan2(x1 - x0, z1 - z0), 0, 0.06, Math.hypot(x1 - x0, z1 - z0) / n + 0.05, 0.06); } };
  // landed-ship view (exit spot (260.5,-38.4), camera near (262.9,-33.4)): service bay behind the player, drums, tool chest, reel
  bay(262.3, -36.3, 3.6, 2.6);
  drum(259.2, -37.6, 0xdc2626); drum(258.6, -38.1, 0x2563eb); // moved to the left, past the player: between the camera and the player they filled the bottom foreground
  chest(263.3, -37.2, -0.6, 0xef4444); reel(259.0, -36.2); hose(259.4, -36.4, 260.9, -37.3);
  pallet(264.6, -36.4, 0.3, [0xb45309, 0x0ea5e9, 0xf59e0b, 0x64748b, 0xef4444]);
  cone1(258.3, -37.0); glight(263.9, -35.2); glight(259.6, -35.3);
  // flat ground detail on the bare pad floor in front of the camera in the rear landed view: painted safety box + edge lights (flat, so nothing blocks the player or ship)
  bay(260.5, -35.6, 4.2, 1.6); for (const x of [258.2, 259.3, 261.7, 262.8]) glight(x, -35.0);
  // side-exit landed view (player (262,-46.5), camera (264.3,-41.5)): painted taxi guide lines + edge lights on the bare floor in front of the camera (flat)
  paint(262.9, -44.9, 1.2, 0.16); paint(262.9, -44.4, 1.2, 0.16); paint(262.9, -43.9, 1.2, 0.16); glight(263.8, -44.2);
  // port view (250,-30): service bays and equipment on both sides of the taxiway behind the player
  bay(248.1, -26.9, 2.4, 2.2); bay(252.0, -27.0, 2.4, 2.2);
  drum(247.7, -26.6, 0x2563eb); drum(248.45, -26.5, 0xfacc15); chest(252.4, -26.9, 2.6, 0x16a34a);
  pallet(252.0, -25.6, 0.1, [0xef4444, 0xb45309, 0x2563eb, 0xf59e0b]); reel(247.9, -27.8);
  // port side view (236,-36): equipment along the near edge behind the player
  drum(239.3, -32.6, 0xfacc15); drum(239.9, -33.1, 0xdc2626); chest(236.2, -32.4, 1.0, 0x2563eb);
  pallet(240.2, -31.6, 0.5, [0x0ea5e9, 0xb45309, 0xef4444, 0x64748b]); bay(237.6, -32.2, 3.2, 2.4); reel(235.4, -33.4);
  // landed-ship view, other exit side (player near (256,-48.5), camera near (259.3,-42.4)): service bay with drums, pallet and cones behind the player
  bay(257.9, -45.3, 3.2, 2.2);
  drum(257.4, -45.0, 0xfacc15); drum(258.2, -45.1, 0xdc2626); pallet(258.7, -45.9, 0.4, [0x0ea5e9, 0xb45309, 0xef4444, 0x64748b]);
  cone1(256.6, -44.8); glight(259.6, -44.8);
  // landed-ship view, side exit: props that sat between the camera and the player were removed (they filled the foreground and hid the player)
  // crew break shelter + benches near the entrance
  { const x = PT.x - 16, z = PT.z + 26; b.add('m', GB, 0x475569, x, 3.0, z, 0, 0, 0, 7, 0.2, 3.4); for (const sx of [-3.2, 3.2]) b.add('x', GB, 0x475569, x + sx, 1.5, z, 0, 0, 0, 0.15, 3, 0.15);
    b.add('l', GB, NEON, x, 2.85, z + 1.7, 0, 0, 0, 7, 0.08, 0.08, 1); bench2(b, x - 1.6, z, 0); bench2(b, x + 1.6, z, 0); }
// landed-ship side exit, measured foreground (player ~(263.9,-47.5), camera ~(266.3,-42.4)): lower-left open tarmac is around x 264.2-264.6, z -45.6..-44.6
// measured lower-left open tarmac of the side-exit landed view (player (262.9,-45.7), camera (265.2,-40.8)): x 262.8-263.4, z -43.9..-43.2
  b.finish(scene);
}

