// Ratita Industries branch: detailed display cases with real 3D gadgets, shelving, tool benches, conveyor rollers, parts bins.
import * as THREE from 'three';
import { Batch, solid, PI } from './kit.js';
import { P } from './geo.js';
import { rcyl, torus, cone } from './shapes.js';
import { OPT, ODYN } from './optimus.js';
const GB = new THREE.BoxGeometry(1, 1, 1);

function caseBase(b, x, z, w = 2.6, d = 1.8) { // wooden cabinet, glass case with thin frame, lit top
  b.add('m', P.rboxS, 0x7c2d12, x, 0.45, z, 0, 0, 0, w, 0.9, d);
  b.add('m', GB, 0xfacc15, x, 0.86, z + d / 2 + 0.01, 0, 0, 0, w - 0.3, 0.06, 0.03);
  b.add('l', GB, 0xe0f2fe, x, 0.93, z, 0, 0, 0, w - 0.2, 0.04, d - 0.2, 0.5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('x', GB, 0xcbd5e1, x + sx * (w / 2 - 0.06), 1.45, z + sz * (d / 2 - 0.06), 0, 0, 0, 0.06, 1.0, 0.06);
  for (const sz of [-1, 1]) { b.add('x', GB, 0xcbd5e1, x, 1.95, z + sz * (d / 2 - 0.06), 0, 0, 0, w, 0.05, 0.05); b.add('x', GB, 0xcbd5e1, x, 0.97, z + sz * (d / 2 - 0.06), 0, 0, 0, w, 0.04, 0.04); }
  for (const sx of [-1, 1]) b.add('x', GB, 0xcbd5e1, x + sx * (w / 2 - 0.06), 1.95, z, 0, 0, 0, 0.05, 0.05, d);
  b.add('m', GB, 0x1e293b, x, 2.0, z, 0, 0, 0, w, 0.06, d); b.add('l', GB, 0xfef9c3, x, 1.96, z, 0, 0, 0, w - 0.4, 0.02, 0.12, 1);
  solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, 2.0);
}
function hoverPal(b, x, y, z, c) { // small hovering companion bot on a stand
  b.add('x', P.cyl, 0x64748b, x, y + 0.15, z, 0, 0, 0, 0.05, 0.3, 0.05);
  b.add('m', P.sphereLo, c, x, y + 0.55, z, 0, 0, 0, 0.32, 0.26, 0.32);
  b.add('l', torus(0.12), 0x22d3ee, x, y + 0.5, z, PI / 2, 0, 0, 0.4, 0.4, 0.4, 0.9);
  b.add('m', P.sphereLo, 0xf8fafc, x, y + 0.82, z, 0, 0, 0, 0.2, 0.2, 0.2);
  b.add('l', GB, 0x0ea5e9, x, y + 0.84, z + 0.18, 0, 0, 0, 0.24, 0.07, 0.03, 1);
  for (const s of [-1, 1]) b.add('m', P.sphereLo, 0x94a3b8, x + s * 0.36, y + 0.55, z, 0, 0, 0, 0.1, 0.1, 0.1);
}
function roboArm(b, x, y, z, c) { // articulated robot arm on a base
  b.add('m', rcyl(0.26, 0.3, 0.03, 18), 0x334155, x, y, z, 0, 0, 0, 1, 0.14, 1);
  b.add('m', P.sphereLo, c, x, y + 0.2, z, 0, 0, 0, 0.16, 0.16, 0.16);
  b.add('m', P.capsule, c, x + 0.1, y + 0.48, z, 0, 0, -0.35, 0.18, 0.5, 0.18);
  b.add('m', P.sphereLo, 0x334155, x + 0.2, y + 0.72, z, 0, 0, 0, 0.12, 0.12, 0.12);
  b.add('m', P.capsule, c, x + 0.42, y + 0.82, z, 0, 0, -1.2, 0.15, 0.42, 0.15);
  for (const s of [-1, 1]) b.add('x', GB, 0x94a3b8, x + 0.66, y + 0.9 + s * 0.05, z + s * 0.06, 0, 0, 0.3, 0.16, 0.04, 0.04);
}
function droneGadget(b, x, y, z, c) {
  b.add('x', P.cyl, 0x64748b, x, y + 0.12, z, 0, 0, 0, 0.05, 0.24, 0.05);
  b.add('m', P.rboxS, c, x, y + 0.36, z, 0, 0.4, 0, 0.5, 0.16, 0.5);
  b.add('l', P.sphereLo, 0x22d3ee, x, y + 0.36, z + 0.26, 0, 0.4, 0, 0.07, 0.07, 0.04, 1);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.add('x', GB, 0x475569, x + sx * 0.3, y + 0.38, z + sz * 0.3, 0, 0.78 * sx * sz, 0, 0.36, 0.04, 0.05);
    b.add('m', P.cyl, 0x1e293b, x + sx * 0.46, y + 0.42, z + sz * 0.46, 0, 0, 0, 0.07, 0.08, 0.07); b.add('l', torus(0.12), 0xe2e8f0, x + sx * 0.46, y + 0.47, z + sz * 0.46, PI / 2, 0, 0, 0.2, 0.2, 0.2, 0.3); }
}
function miniBot(b, x, y, z, c) {
  b.add('m', rcyl(0.22, 0.26, 0.02, 16), 0x334155, x, y, z, 0, 0, 0, 1, 0.08, 1);
  b.add('x', P.cyl, 0x475569, x, y + 0.18, z, 0, 0, 0, 0.12, 0.2, 0.12);
  b.add('m', P.capsule, c, x, y + 0.5, z, 0, 0, 0, 0.42, 0.42, 0.36);
  b.add('m', P.sphereLo, 0xf8fafc, x, y + 0.92, z, 0, 0, 0, 0.22, 0.22, 0.22);
  b.add('l', GB, 0x22d3ee, x, y + 0.94, z + 0.2, 0, 0, 0, 0.28, 0.08, 0.03, 1);
  for (const s of [-1, 1]) { b.add('m', P.capsule, c, x + s * 0.28, y + 0.52, z, 0, 0, s * 0.3, 0.12, 0.36, 0.12); b.add('m', P.sphereLo, 0xfacc15, x + s * 0.34, y + 0.34, z, 0, 0, 0, 0.07, 0.07, 0.07); }
  b.add('x', P.cyl, 0x475569, x, y + 1.18, z, 0, 0, 0, 0.02, 0.18, 0.02); b.add('l', P.sphereLo, 0xef4444, x, y + 1.3, z, 0, 0, 0, 0.05, 0.05, 0.05, 1);
}
function priceTag(b, x, y, z, c) { b.add('m', GB, 0xfef3c7, x, y, z, -0.5, 0, 0, 0.34, 0.2, 0.02); b.add('l', GB, c, x, y, z + 0.012, -0.5, 0, 0, 0.22, 0.05, 0.01, 0.4); }

export function detailBranch(scene) {
  if (!ODYN.dlcOwned) return;
  const B = OPT.branch, b = new Batch();
  // four glass display cases, each with a different 3D gadget
  const spots = [[-4, -3, hoverPal, 0xf8fafc], [4, -3, roboArm, 0xf59e0b], [-4, 1.5, droneGadget, 0x8b5cf6], [4, 1.5, miniBot, 0x38bdf8]];
  for (const [dx, dz, fn, c] of spots) { const x = B.x + dx, z = B.z + dz; caseBase(b, x, z); fn(b, x, 0.95, z, c); priceTag(b, x + 0.8, 1.02, z + 0.6, 0xdc2626); }
  // tool bench + pegboard with hanging tools along the north-east, parts bins
  { const x = B.x + 11.6, z = B.z - 3;
    b.add('m', P.rboxS, 0x475569, x, 0.5, z, 0, 0, 0, 1.4, 1.0, 4.2); b.add('m', GB, 0xd6d3d1, x, 1.03, z, 0, 0, 0, 1.5, 0.08, 4.3);
    b.add('m', GB, 0x1e3a5f, x + 0.62, 2.4, z, 0, 0, 0, 0.06, 1.6, 4.0);
    for (let i = 0; i < 7; i++) { const zz = z - 1.7 + i * 0.55; b.add('x', GB, [0xf59e0b, 0xef4444, 0x94a3b8][i % 3], x + 0.56, 2.3 + (i % 2) * 0.3, zz, 0, 0, 0, 0.05, 0.5, 0.08); b.add('m', GB, 0x334155, x + 0.56, 2.6 + (i % 2) * 0.3, zz, 0, 0, 0, 0.06, 0.12, 0.14); }
    for (let i = 0; i < 4; i++) b.add('m', P.rboxS, [0xef4444, 0x2563eb, 0xfacc15, 0x22c55e][i], x - 0.2, 1.2, z - 1.5 + i * 1.0, 0, 0, 0, 0.6, 0.26, 0.7);
    b.add('m', P.rboxS, 0x0f172a, x - 0.1, 1.3, z + 1.9, 0, 0, 0, 0.7, 0.5, 0.05);
  }
  // conveyor rollers: make the belt read as a conveyor, with roller lines and side rails
  { const x = B.x + 13 - 3.2;
    for (let i = 0; i < 26; i++) b.add('x', P.cyl, 0x94a3b8, x, 1.01, B.z - 8.4 + i * 0.5, 0, 0, PI / 2, 0.05, 1.5, 0.05);
    for (const s of [-1, 1]) b.add('l', GB, 0xfacc15, x + s * 0.82, 1.12, B.z - 2, 0, 0, 0, 0.05, 0.05, 13, 0.6);
    // parts bins beside the line
    for (let i = 0; i < 4; i++) { const z = B.z - 7 + i * 3.2; b.add('m', P.rboxS, [0x2563eb, 0xef4444, 0xfacc15, 0x22c55e][i], B.x + 11.9, 0.35, z + 1.4, 0, 0, 0, 0.7, 0.7, 0.9);
      for (let k = 0; k < 3; k++) b.add('m', P.sphereLo, 0xcbd5e1, B.x + 11.9 + (k - 1) * 0.18, 0.76, z + 1.4, 0, 0, 0, 0.12, 0.1, 0.12); }
  }
  // west shelves: add shelf boards and price strips so products sit on real shelves
  for (let r = 0; r < 3; r++) { const z = B.z - 7 + r * 5.2; for (let s = 0; s < 3; s++) { b.add('m', GB, 0xfde68a, B.x - 13 + 1.62, 0.36 + s * 0.9, z, 0, 0, 0, 0.04, 0.08, 4.3); } }
  // floor: aisle runner already there; add tidy guide dots
  b.finish(scene);
}

// ---- second density pass: shelf gadgets with depth, stocked back shelves, tool carts, staff workstations, tidy floor detail
function shelfGadget(b, x, y, z, kind, c, ry = 0) { // small 3D product standing on a shelf, facing ry
  const cs = Math.cos(ry), sn = Math.sin(ry); const L = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  if (kind === 0) { // mini bot
    b.add('m', P.capsule, c, x, y + 0.22, z, 0, ry, 0, 0.3, 0.26, 0.26); b.add('m', P.sphereLo, 0xf8fafc, x, y + 0.5, z, 0, 0, 0, 0.15, 0.15, 0.15);
    const [fx, fz] = L(0, 0.14); b.add('l', GB, 0x22d3ee, fx, y + 0.51, fz, 0, ry, 0, 0.18, 0.05, 0.02, 1);
    for (const s of [-1, 1]) { const [ax, az] = L(s * 0.19, 0); b.add('m', P.capsule, c, ax, y + 0.24, az, 0, 0, s * 0.3, 0.08, 0.22, 0.08); }
    b.add('x', P.cyl, 0x475569, x, y + 0.66, z, 0, 0, 0, 0.015, 0.12, 0.015); b.add('l', P.sphereLo, 0xef4444, x, y + 0.79, z, 0, 0, 0, 0.035, 0.035, 0.035, 1);
  } else if (kind === 1) { // drone
    b.add('m', P.rboxS, c, x, y + 0.16, z, 0, ry + 0.3, 0, 0.32, 0.1, 0.32);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const [ax, az] = L(sx * 0.2, sz * 0.2); b.add('x', GB, 0x475569, ax, y + 0.17, az, 0, 0.78 * sx * sz, 0, 0.22, 0.03, 0.04);
      const [rx, rz] = L(sx * 0.3, sz * 0.3); b.add('l', torus(0.14), 0xe2e8f0, rx, y + 0.2, rz, PI / 2, 0, 0, 0.12, 0.12, 0.12, 0.3); }
  } else if (kind === 2) { // hover pal orb with ring
    b.add('m', P.sphereLo, c, x, y + 0.24, z, 0, 0, 0, 0.2, 0.17, 0.2); b.add('l', torus(0.12), 0x22d3ee, x, y + 0.22, z, PI / 2, 0, 0, 0.26, 0.26, 0.26, 0.9);
    b.add('m', P.sphereLo, 0xf8fafc, x, y + 0.42, z, 0, 0, 0, 0.12, 0.12, 0.12); const [fx, fz] = L(0, 0.11); b.add('l', GB, 0x0ea5e9, fx, y + 0.43, fz, 0, ry, 0, 0.15, 0.04, 0.02, 1);
  } else if (kind === 3) { // boxed gadget kit with a window and a handle
    b.add('m', P.rboxS, c, x, y + 0.2, z, 0, ry, 0, 0.42, 0.4, 0.26); const [fx, fz] = L(0, 0.135); b.add('l', GB, 0xe0f2fe, fx, y + 0.22, fz, 0, ry, 0, 0.28, 0.22, 0.01, 0.3);
    const [gx, gz] = L(0, 0.14); b.add('m', P.sphereLo, 0x334155, gx, y + 0.22, gz, 0, 0, 0, 0.07, 0.07, 0.04);
    b.add('x', torus(0.15), 0x1e293b, x, y + 0.4, z, 0, ry, 0, 0.1, 0.08, 0.1);
  } else { // robot arm joint / motor
    b.add('m', rcyl(0.16, 0.2, 0.02, 14), 0x334155, x, y, z, 0, 0, 0, 1, 0.08, 1); b.add('m', P.capsule, c, x, y + 0.28, z, 0, 0, -0.4, 0.12, 0.3, 0.12);
    const [jx, jz] = L(0.1, 0); b.add('m', P.sphereLo, 0x94a3b8, jx, y + 0.46, jz, 0, 0, 0, 0.08, 0.08, 0.08);
    const [kx, kz] = L(0.26, 0); b.add('m', P.capsule, c, kx, y + 0.5, kz, 0, 0, -1.3, 0.1, 0.24, 0.1);
  }
}
function toolCart(b, x, z, ry, c) {
  b.add('m', P.rboxS, c, x, 0.55, z, 0, ry, 0, 1.1, 0.9, 0.7); for (let i = 0; i < 3; i++) b.add('x', GB, 0x1e293b, x, 0.3 + i * 0.25, z + Math.cos(ry) * 0.36, 0, ry, 0, 0.9, 0.03, 0.02);
  b.add('m', GB, 0xd6d3d1, x, 1.03, z, 0, ry, 0, 1.15, 0.05, 0.75);
  b.add('m', P.rboxS, 0xef4444, x - 0.25, 1.14, z, 0, ry, 0, 0.4, 0.18, 0.3); b.add('x', P.cyl, 0xf59e0b, x + 0.25, 1.06, z, PI / 2, ry, 0, 0.04, 0.4, 0.04);
  for (const sx of [-0.42, 0.42]) for (const sz of [-0.25, 0.25]) b.add('m', P.cyl, 0x0f172a, x + sx, 0.02, z + sz, PI / 2, 0, 0, 0.08, 0.06, 0.08);
  solid(x - 0.6, z - 0.45, x + 0.6, z + 0.45, 0, 1.1);
}
export function stockBranch(scene) {
  if (!ODYN.dlcOwned) return;
  const B = OPT.branch, b = new Batch(), cols = [0xf97316, 0x22c55e, 0x3b82f6, 0xfacc15, 0xec4899, 0x8b5cf6, 0x14b8a6];
  // west wall shelves: shelf boards + 3D gadgets facing the aisle (+x)
  for (let r = 0; r < 3; r++) { const z = B.z - 7 + r * 5.2;
    for (let s = 0; s < 3; s++) { const y = 0.32 + s * 0.9; b.add("m", GB, 0xa16207, B.x - 12.0 + 0.95, y, z, 0, 0, 0, 0.7, 0.05, 4.4);
      for (let i = 0; i < 5; i++) shelfGadget(b, B.x - 12.0 + 0.95, y + 0.03, z - 1.8 + i * 0.9, (i + s + r) % 5, cols[(i + s * 2 + r) % 7], PI / 2); } }
  // back wall shelves: gadgets facing the room (+z)
  for (const sx of [-1, 1]) { const x = B.x + sx * 10.5;
    for (let s = 0; s < 3; s++) for (let i = 0; i < 4; i++) shelfGadget(b, x - 1.2 + i * 0.8, 0.31 + s * 0.85, B.z - 10 + 0.95, (i + s + (sx > 0 ? 2 : 0)) % 5, cols[(i + s + (sx > 0 ? 3 : 1)) % 7], 0); }
  // tool carts near the assembly line and the work bench
  toolCart(b, B.x + 7.4, B.z - 7.6, 0, 0xdc2626); toolCart(b, B.x + 7.4, B.z + 3.6, PI, 0x2563eb);
  // parts crates stacked tidily by the conveyor end
  for (let i = 0; i < 2; i++) { b.add('m', P.rboxS, 0xb45309, B.x + 11.6, 0.4 + i * 0.8, B.z + 7.2, 0, 0, 0, 1.0, 0.8, 1.0); b.add('x', GB, 0x334155, B.x + 11.6, 0.4 + i * 0.8, B.z + 7.2, 0, 0, 0, 1.03, 0.08, 1.03); }
  solid(B.x + 11.1, B.z + 6.7, B.x + 12.1, B.z + 7.7, 0, 1.6);
  // charging docks for demo bots along the front, tidy cable trays
  for (const sx of [-1, 1]) { const x = B.x + sx * 6.5; b.add('m', P.rboxS, 0x334155, x, 0.5, B.z + 9.3, 0, 0, 0, 0.8, 1.0, 0.4); b.add('l', GB, 0x4ade80, x, 0.7, B.z + 9.08, 0, 0, 0, 0.4, 0.2, 0.02, 1); }
  // reception desk: monitor, ticket scanner, brochure stand, desk bell
  { const x = B.x, z = B.z + 5.5; b.add('m', GB, 0x475569, x + 0.8, 1.22, z, 0, 0, 0, 0.1, 0.1, 0.1);
    b.add('m', P.rboxS, 0x1e293b, x - 1.6, 1.28, z + 0.2, 0, 0.3, 0, 0.5, 0.12, 0.4); b.add('l', GB, 0x22d3ee, x - 1.6, 1.35, z + 0.2, 0, 0.3, 0, 0.36, 0.02, 0.26, 0.9);
    b.add('m', P.rboxS, 0xf8fafc, x + 2.2, 1.45, z - 0.2, -0.3, 0, 0, 0.6, 0.5, 0.08); for (let k = 0; k < 3; k++) b.add('l', GB, [0xf472b6, 0x22d3ee, 0xfacc15][k], x + 2.2, 1.55 - k * 0.12, z - 0.15, -0.3, 0, 0, 0.4, 0.05, 0.01, 0.4);
    b.add('m', P.sphereLo, 0xfacc15, x - 0.6, 1.26, z + 0.3, 0, 0, 0, 0.09, 0.06, 0.09); }
  // lounge: coffee table with a holo tablet and cups, side table lamp
  { const x = B.x - 8, z = B.z + 6.2; b.add('m', P.rboxS, 0x0f172a, x, 0.66, z, 0, 0.2, 0, 0.5, 0.03, 0.35); b.add('l', GB, 0x38bdf8, x, 0.68, z, 0, 0.2, 0, 0.44, 0.01, 0.3, 0.8);
    for (const s of [-1, 1]) { b.add('m', P.cyl, 0xf8fafc, x + s * 0.45, 0.62, z + 0.15, 0, 0, 0, 0.06, 0.1, 0.06); } }
  b.finish(scene);
}
