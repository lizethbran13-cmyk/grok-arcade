// Bothub robots: every Grok bot is a smooth, rounded 3D robot (no boxes, no billboards) with its own body, head, base,
// colours and signature accessory. A cheap far-LOD stand-in swaps in only when a bot is far away.
import * as THREE from 'three';
import { Builder, P } from './geo.js';
import { MATS } from './mats.js';
import { torus, cone, cyl, capsule, star, heart, leaf, lathe, rcyl } from './shapes.js';
const PI = Math.PI;
export const LOOKS = {
  'gamer-grok':            { c1: 0x6d28d9, c2: 0x22c55e, eye: 0x4ade80, body: 'egg', head: 'dome', base: 'legs', acc: ['headset', 'controller'] },
  'deal-bot':              { c1: 0x15803d, c2: 0xfacc15, eye: 0xfde047, body: 'barrel', head: 'sphere', base: 'legs', acc: ['tag', 'coin'] },
  'holiday-desk-director': { c1: 0xdc2626, c2: 0xf8fafc, eye: 0x7dd3fc, body: 'egg', head: 'sphere', base: 'legs', acc: ['santa', 'scarf'] },
  'scout-groky':           { c1: 0x65743a, c2: 0xd6b47a, eye: 0xfbbf24, body: 'capsule', head: 'dome', base: 'legs', acc: ['ranger', 'pack'] },
  'boss-bot-jr':           { c1: 0x1e3a8a, c2: 0xe2e8f0, eye: 0x38bdf8, body: 'capsule', head: 'tv', base: 'legs', acc: ['tie', 'clipboard', 'mic'] },
  'boss-chat':             { c1: 0x0f766e, c2: 0x99f6e4, eye: 0x5eead4, body: 'egg', head: 'tv', base: 'hover', acc: ['bubble'] },
  'interest-bot':          { c1: 0xdb2777, c2: 0xfde68a, eye: 0xf9a8d4, body: 'egg', head: 'sphere', base: 'hover', acc: ['star', 'heart'] },
  'pet-keeper':            { c1: 0xc2410c, c2: 0xfef3c7, eye: 0xfdba74, body: 'barrel', head: 'dome', base: 'legs', acc: ['paw', 'ears'] },
  'shop-bot':              { c1: 0xb91c1c, c2: 0xfafafa, eye: 0xfca5a5, body: 'barrel', head: 'tv', base: 'wheel', acc: ['basket'] },
  'super-chat':            { c1: 0x2563eb, c2: 0xfacc15, eye: 0x93c5fd, body: 'capsule', head: 'sphere', base: 'hover', acc: ['cape', 'bolt'] },
  'helper-bot':            { c1: 0xe2f5ec, c2: 0x34d399, eye: 0x6ee7b7, body: 'egg', head: 'sphere', base: 'wheel', acc: ['sprout', 'toolbelt', 'clipboard', 'wrench'] },
  'ceo-the-boss':          { c1: 0x18181b, c2: 0xeab308, eye: 0xfacc15, body: 'capsule', head: 'dome', base: 'legs', acc: ['crown', 'suit'] },
  'david':                 { c1: 0xf8fafc, c2: 0x0ea5e9, eye: 0x38bdf8, body: 'capsule', head: 'sphere', base: 'legs', acc: ['paddle', 'cap'] },
};
function B5() { return { m: new Builder(), g: new Builder(), x: new Builder(), l: new Builder(), f: new Builder() }; }
function grp(b, shadow = true) { const G = new THREE.Group(); for (const k of Object.keys(b)) { if (!b[k].parts.length) continue; const m = new THREE.Mesh(b[k].build(), MATS[k]); m.castShadow = shadow && k !== 'l'; m.receiveShadow = k !== 'l'; G.add(m); } return G; }
const shade = (c, k) => { const o = new THREE.Color(c); o.multiplyScalar(k); return o.getHex(); };
// name tag: a canvas sprite whose scale always matches the canvas aspect (never stretched)
export function nameTag(text, sub, col = '#a78bfa') {
  const c = document.createElement('canvas'); const g = c.getContext('2d'); const fs = 44; g.font = '900 ' + fs + 'px system-ui,-apple-system,sans-serif';
  const w1 = g.measureText(text).width; g.font = '700 30px system-ui,sans-serif'; const w2 = sub ? g.measureText(sub).width : 0;
  c.width = Math.ceil(Math.max(w1, w2) + 56); c.height = sub ? 104 : 70; const r = 26;
  g.fillStyle = 'rgba(15,23,42,0.86)'; g.beginPath(); g.roundRect(2, 2, c.width - 4, c.height - 4, r); g.fill(); g.lineWidth = 4; g.strokeStyle = col; g.stroke();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 ' + fs + 'px system-ui,-apple-system,sans-serif'; g.fillText(text, c.width / 2, sub ? 38 : c.height / 2 + 2);
  if (sub) { g.font = '700 30px system-ui,sans-serif'; g.fillStyle = '#86efac'; g.fillText(sub, c.width / 2, 78); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true, toneMapped: false }));
  const h = sub ? 0.42 : 0.3; s.scale.set(h * c.width / c.height, h, 1); s.renderOrder = 5; return s;
}
export function setTag(bot, sub) { if (bot.tagSub === sub) return; bot.tagSub = sub; const y = bot.tag.position.y; bot.root.remove(bot.tag); bot.tag.material.map.dispose(); bot.tag.material.dispose(); bot.tag = nameTag(bot.label, sub, bot.tagCol); bot.tag.position.y = y; bot.root.add(bot.tag); }
export function makeRobot(slug, label) {
  const L = LOOKS[slug] || LOOKS['helper-bot']; const A = L.acc; const root = new THREE.Group(); const rig = new THREE.Group(); root.add(rig);
  const hipY = L.base === 'legs' ? 0.62 : L.base === 'wheel' ? 0.46 : 0.55; const dark = shade(L.c1, 0.55), trim = 0x334155;
  // ---- base
  const legs = [];
  if (L.base === 'legs') { for (const sd of [-1, 1]) { const lg = new THREE.Group(); lg.position.set(sd * 0.17, hipY, 0); const b = B5();
      b.x.add(P.capsule, 0x94a3b8, 0, -0.28, 0, 0, 0, 0, 0.13, 0.42, 0.13); b.g.add(P.sphere, L.c2, 0, -0.03, 0, 0, 0, 0, 0.12);
      b.g.add(P.sphere, dark, 0, -0.56, 0.06, 0, 0, 0, 0.15, 0.08, 0.22); lg.add(grp(b)); rig.add(lg); legs.push(lg); } }
  else if (L.base === 'wheel') { const b = B5(); b.f.add(P.torus, 0x1f2937, 0, 0.22, 0, 0, PI / 2, 0, 0.17, 0.17, 0.25); b.x.add(P.sphere, 0xcbd5e1, 0, 0.22, 0, 0, 0, 0, 0.1, 0.1, 0.1); b.g.add(P.capsule, L.c2, 0, 0.36, 0, 0, 0, PI / 2, 0.11, 0.22, 0.11); rig.add(grp(b)); }
  else { const b = B5(); b.x.add(lathe([[0, 0.0], [0.2, 0.02], [0.27, 0.12], [0.22, 0.24], [0.1, 0.3], [0, 0.3]], 32, 'hoverbase'), 0x475569, 0, 0.16, 0); b.l.add(P.torus, L.eye, 0, 0.16, 0, PI / 2, 0, 0, 0.21, 0.21, 0.12, 1.2); rig.add(grp(b)); }
  // ---- torso
  const body = new THREE.Group(); body.position.y = hipY; rig.add(body); { const b = B5();
    if (L.body === 'egg') { b.g.add(P.sphere, L.c1, 0, 0.36, 0, 0, 0, 0, 0.36, 0.42, 0.32); b.g.add(P.sphere, L.c2, 0, 0.3, 0.15, 0, 0, 0, 0.24, 0.26, 0.2); }
    else if (L.body === 'barrel') { b.g.add(rcyl(0.36, 0.72, 0.14, 32), L.c1, 0, 0, 0, 0, 0, 0, 1, 1, 0.88); b.g.add(rcyl(0.37, 0.12, 0.05, 32), L.c2, 0, 0.3, 0, 0, 0, 0, 1, 1, 0.9); }
    else { b.g.add(P.capsule, L.c1, 0, 0.36, 0, 0, 0, 0, 0.6, 0.38, 0.5); b.g.add(P.sphere, L.c2, 0, 0.42, 0.16, 0, 0, 0, 0.2, 0.2, 0.12); }
    b.l.add(P.sphere, L.eye, 0, 0.44, L.body === 'barrel' ? 0.31 : 0.27, 0, 0, 0, 0.06, 0.06, 0.03, 1.4); // heart-light
    if (A.includes('toolbelt')) { b.f.add(P.torus, 0x92400e, 0, 0.12, 0, PI / 2, 0, 0, 0.35, 0.33, 0.35); b.g.add(P.rboxS, 0xfacc15, 0, 0.12, 0.33, 0, 0, 0, 0.1, 0.08, 0.03); for (const sx of [-1, 1]) { b.f.add(P.rbox, 0xb45309, sx * 0.25, 0.04, 0.2, 0, sx * 0.6, 0, 0.12, 0.16, 0.08); b.x.add(P.cyl, 0x94a3b8, sx * 0.27, 0.16, 0.22, 0, 0, sx * 0.2, 0.015, 0.12, 0.015); } }
    if (A.includes('tie')) { b.g.add(cone(16), 0xdc2626, 0, 0.62, 0.27, PI, 0, 0, 0.06, 0.34, 0.03); }
    if (A.includes('suit')) { b.f.add(P.capsule, 0x27272a, 0, 0.34, -0.02, 0, 0, 0, 0.64, 0.36, 0.52); b.g.add(P.sphere, 0xf8fafc, 0, 0.55, 0.2, 0, 0, 0, 0.12, 0.13, 0.08); b.g.add(cone(16), L.c2, 0, 0.6, 0.27, PI, 0, 0, 0.05, 0.3, 0.03); }
    if (A.includes('tag')) { b.g.add(P.rbox, 0xfde047, 0.12, 0.28, 0.33, 0, 0, 0.25, 0.22, 0.14, 0.03); b.l.add(P.sphere, 0x16a34a, 0.12, 0.28, 0.35, 0, 0, 0, 0.035, 0.035, 0.01, 0.2); }
    if (A.includes('scarf')) { b.f.add(P.torus, 0x16a34a, 0, 0.7, 0, PI / 2, 0, 0, 0.26, 0.26, 0.5); b.f.add(P.capsule, 0x16a34a, 0.12, 0.5, 0.27, 0, 0, 0.2, 0.09, 0.3, 0.05); }
    if (A.includes('pack')) { b.f.add(P.rbox, 0x7c5a32, 0, 0.38, -0.34, 0, 0, 0, 0.42, 0.46, 0.2); b.f.add(P.rbox, 0x5c4126, 0, 0.26, -0.45, 0, 0, 0, 0.3, 0.2, 0.06); }
    if (A.includes('paw')) { b.g.add(P.sphere, 0xfef3c7, 0, 0.42, 0.34, 0, 0, 0, 0.09, 0.08, 0.03); for (let i = 0; i < 4; i++) b.g.add(P.sphere, 0xfef3c7, (i - 1.5) * 0.06, 0.53 + (i === 0 || i === 3 ? -0.02 : 0), 0.33, 0, 0, 0, 0.03, 0.035, 0.02); }
    if (A.includes('heart')) b.l.add(heart(), 0xff6ba8, 0, 0.42, 0.3, 0, 0, 0, 0.12, 0.12, 0.12, 0.8);
    if (A.includes('bolt')) b.l.add(star(), 0xfde047, 0, 0.44, 0.27, 0, 0, 0, 0.12, 0.12, 0.12, 0.6);
    if (A.includes('cape')) { const cg = new THREE.CylinderGeometry(0.42, 0.6, 0.95, 24, 1, true, PI * 0.62, PI * 0.76); b.f.add(cg, 0xdc2626, 0, 0.32, 0.02); }
    body.add(grp(b)); }
  // ---- head
  const head = new THREE.Group(); head.position.y = hipY + 0.82; rig.add(head); { const b = B5(); const ey = 0.2;
    b.x.add(P.cyl, 0x64748b, 0, -0.02, 0, 0, 0, 0, 0.08, 0.12, 0.08);
    if (L.head === 'tv') { b.g.add(P.rbox, L.c1, 0, 0.22, 0, 0, 0, 0, 0.58, 0.42, 0.42); b.g.add(P.rbox, 0x0b1020, 0, 0.22, 0.18, 0, 0, 0, 0.48, 0.32, 0.1); }
    else if (L.head === 'dome') { b.g.add(P.sphere, L.c1, 0, 0.2, 0, 0, 0, 0, 0.3, 0.27, 0.28); b.g.add(rcyl(0.3, 0.1, 0.04, 32), L.c2, 0, 0.06, 0); b.g.add(P.sphere, 0x0b1020, 0, 0.2, 0.12, 0, 0, 0, 0.24, 0.16, 0.17); }
    else { b.g.add(P.sphere, L.c1, 0, 0.22, 0, 0, 0, 0, 0.3, 0.29, 0.29); b.g.add(P.sphere, 0x0b1020, 0, 0.22, 0.13, 0, 0, 0, 0.24, 0.17, 0.17); }
    const ez = L.head === 'tv' ? 0.235 : 0.27; for (const sd of [-1, 1]) b.l.add(P.capsule, L.eye, sd * 0.09, ey + 0.02, ez, 0, 0, 0, 0.065, 0.06, 0.03, 1.5);
    b.l.add(torus(0.25, 16, PI), L.eye, 0, ey - 0.07, ez, 0, 0, PI, 0.05, 0.035, 0.02, 1.2); // smile
    for (const sd of [-1, 1]) b.x.add(P.sphere, trim, sd * (L.head === 'tv' ? 0.3 : 0.3), 0.21, 0, 0, 0, 0, 0.05, 0.08, 0.08);
    if (!A.includes('santa') && !A.includes('crown') && !A.includes('ranger') && !A.includes('sprout') && !A.includes('cap')) { b.x.add(P.cyl, 0x94a3b8, 0, 0.47, 0, 0, 0, 0, 0.015, 0.16, 0.015); b.l.add(P.sphere, A.includes('coin') ? 0xfacc15 : L.eye, 0, 0.57, 0, 0, 0, 0, 0.045, 0.045, 0.045, 1.2); }
    if (A.includes('coin')) b.x.add(P.cyl, 0xeab308, 0, 0.62, 0, PI / 2, 0, 0, 0.09, 0.025, 0.09);
    if (A.includes('headset')) { b.g.add(torus(0.12, 32, PI), 0x111827, 0, 0.24, 0, 0, 0, 0, 0.33, 0.31, 0.3); for (const sd of [-1, 1]) b.g.add(P.sphere, 0x22c55e, sd * 0.33, 0.21, 0, 0, 0, 0, 0.07, 0.11, 0.11); b.g.add(P.capsule, 0x111827, 0.27, 0.1, 0.17, 0.9, 0, 0.3, 0.03, 0.22, 0.03); }
    if (A.includes('mic')) { b.g.add(P.capsule, 0x111827, -0.28, 0.12, 0.16, 0.9, 0, -0.3, 0.025, 0.2, 0.025); b.l.add(P.sphere, 0xef4444, -0.24, 0.05, 0.27, 0, 0, 0, 0.03, 0.03, 0.03, 1); }
    if (A.includes('santa')) { b.f.add(cone(24), 0xdc2626, 0.03, 0.36, -0.02, -0.25, 0, -0.18, 0.27, 0.5, 0.27); b.f.add(P.torus, 0xffffff, 0, 0.38, 0, PI / 2, 0, 0, 0.29, 0.29, 0.45); b.f.add(P.sphere, 0xffffff, 0.12, 0.8, -0.12, 0, 0, 0, 0.08); }
    if (A.includes('ranger')) { b.f.add(P.cyl, 0xa3824f, 0, 0.42, 0, 0, 0, 0, 0.46, 0.03, 0.46); b.f.add(lathe([[0.26, 0], [0.24, 0.12], [0.16, 0.2], [0, 0.22]], 24, 'ranger'), 0xb89462, 0, 0.42, 0); b.f.add(P.torus, 0x5c4126, 0, 0.46, 0, PI / 2, 0, 0, 0.255, 0.255, 0.15); }
    if (A.includes('crown')) { b.x.add(lathe([[0.2, 0], [0.22, 0.16], [0.18, 0.16], [0.17, 0.02], [0, 0.02]], 32, 'crown'), 0xeab308, 0, 0.44, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.x.add(cone(12), 0xeab308, Math.cos(a) * 0.2, 0.58, Math.sin(a) * 0.2, 0, 0, 0, 0.04, 0.12, 0.04); b.l.add(P.sphere, [0xef4444, 0x3b82f6, 0x22c55e][i % 3], Math.cos(a) * 0.21, 0.52, Math.sin(a) * 0.21, 0, 0, 0, 0.025, 0.025, 0.025, 0.5); } }
    if (A.includes('bubble')) { b.x.add(P.cyl, 0x94a3b8, 0, 0.47, 0, 0, 0, 0, 0.015, 0.2, 0.015); b.g.add(P.sphere, 0xf0fdfa, 0.05, 0.74, 0, 0, 0, 0, 0.2, 0.14, 0.08); b.g.add(cone(12), 0xf0fdfa, -0.07, 0.62, 0, PI * 0.8, 0, 0, 0.05, 0.1, 0.04); for (let i = -1; i <= 1; i++) b.l.add(P.sphere, 0x0f766e, i * 0.07 + 0.05, 0.74, 0.07, 0, 0, 0, 0.025, 0.025, 0.02, 0.3); }
    if (A.includes('star')) b.l.add(star(), 0xfde047, 0, 0.66, 0, 0, 0, 0, 0.11, 0.11, 0.11, 0.9);
    if (A.includes('ears')) for (const sd of [-1, 1]) { b.g.add(P.sphere, L.c1, sd * 0.24, 0.45, 0, 0, 0, sd * 0.3, 0.11, 0.13, 0.05); b.g.add(P.sphere, 0xfda4af, sd * 0.24, 0.45, 0.03, 0, 0, sd * 0.3, 0.07, 0.09, 0.03); }
    if (A.includes('sprout')) { b.g.add(P.cyl, 0x16a34a, 0, 0.5, 0, 0, 0, 0, 0.012, 0.14, 0.012); b.g.add(leaf(), 0x22c55e, 0, 0.56, 0, 0, 0, -1.0, 0.14, 0.14, 0.14); b.g.add(leaf(), 0x4ade80, 0, 0.56, 0, 0, PI, -1.0, 0.12, 0.12, 0.12); }
    if (A.includes('cap')) { b.f.add(P.sphere, 0x0ea5e9, 0, 0.32, 0, 0, 0, 0, 0.3, 0.18, 0.3); b.f.add(P.cyl, 0x0284c7, 0, 0.34, 0.2, -0.15, 0, 0, 0.2, 0.025, 0.16); }
    head.add(grp(b)); }
  // ---- arms (pivot at shoulder)
  const arms = []; for (const sd of [-1, 1]) { const a = new THREE.Group(); a.position.set(sd * (L.body === 'capsule' ? 0.34 : 0.4), hipY + 0.62, 0); const b = B5();
    b.g.add(P.sphere, L.c2, 0, 0, 0, 0, 0, 0, 0.1); b.x.add(P.capsule, 0x94a3b8, 0, -0.24, 0, 0, 0, 0, 0.09, 0.36, 0.09); b.g.add(P.sphere, L.c1, 0, -0.5, 0, 0, 0, 0, 0.1, 0.11, 0.1);
    if (sd === 1 && A.includes('controller')) { b.g.add(P.capsule, 0x1f2937, 0.02, -0.58, 0.12, 0, 0, PI / 2, 0.12, 0.2, 0.08); b.l.add(P.sphere, 0x22c55e, 0.08, -0.55, 0.18, 0, 0, 0, 0.025, 0.025, 0.02, 0.8); b.l.add(P.sphere, 0xef4444, -0.04, -0.55, 0.18, 0, 0, 0, 0.025, 0.025, 0.02, 0.8); }
    if (sd === -1 && A.includes('clipboard')) { b.m.add(P.rboxS, 0x92400e, 0, -0.58, 0.14, 0.3, 0, 0, 0.22, 0.3, 0.02); b.m.add(P.rboxS, 0xffffff, 0, -0.58, 0.155, 0.3, 0, 0, 0.18, 0.24, 0.01); }
    if (sd === 1 && A.includes('basket')) { b.g.add(lathe([[0.14, 0], [0.18, 0.16], [0.17, 0.17], [0.13, 0.01]], 24, 'basket'), 0xfacc15, 0, -0.78, 0.05); b.g.add(torus(0.08, 24, PI), 0xfacc15, 0, -0.62, 0.05, 0, PI / 2, 0, 0.17, 0.17, 0.17); for (let i = 0; i < 3; i++) b.g.add(P.sphere, [0xef4444, 0x22c55e, 0xf97316][i], (i - 1) * 0.08, -0.6, 0.05, 0, 0, 0, 0.06); }
    if (sd === 1 && A.includes('wrench')) { b.x.add(P.cyl, 0x94a3b8, 0, -0.66, 0.08, PI / 2, 0, 0, 0.022, 0.26, 0.022); b.x.add(P.torus, 0x94a3b8, 0, -0.66, 0.23, 0, 0, 0, 0.05, 0.05, 0.25); }
    if (sd === 1 && A.includes('paddle')) { b.g.add(P.cyl, 0x111827, 0, -0.62, 0.05, 0, 0, 0, 0.025, 0.14, 0.025); b.g.add(P.sphere, 0x0ea5e9, 0, -0.78, 0.05, 0, 0, 0, 0.14, 0.17, 0.025); }
    a.add(grp(b)); rig.add(a); arms.push(a); }
  // name tag
  const tag = nameTag(label, null, '#' + new THREE.Color(L.eye).getHexString()); tag.position.y = hipY + 1.65 + (A.includes('santa') || A.includes('bubble') ? 0.35 : 0.1); root.add(tag);
  // far LOD: 3 smooth low-poly parts in the bot's colours
  const far = new THREE.Group(); { const b = { g: new Builder(), l: new Builder() }; b.g.add(P.sphereLo, L.c1, 0, hipY + 0.36, 0, 0, 0, 0, 0.38, 0.45, 0.34); b.g.add(P.sphereLo, L.c1, 0, hipY + 1.02, 0, 0, 0, 0, 0.3); b.l.add(P.sphereLo, L.eye, 0, hipY + 1.04, 0.24, 0, 0, 0, 0.18, 0.07, 0.07, 1); b.g.add(P.capsuleLo, 0x94a3b8, 0, hipY * 0.5, 0, 0, 0, 0, 0.3, hipY * 0.7, 0.3); far.add(grp(b, false)); }
  far.visible = false; root.add(far);
  return { slug, label, look: L, root, rig, body, head, arms, legs, tag, tagCol: '#' + new THREE.Color(L.eye).getHexString(), far, hipY, t: Math.random() * 10, x: 0, z: 0, y: 0, yaw: 0, speed: 0, pose: 'stand', lod: 0 };
}
// pose: stand | walk | sit | swing | bounce | play | wave | cheer
export function animRobot(r, dt) {
  r.t += dt; const t = r.t, p = r.pose; const hover = r.look.base === 'hover'; const walk = p === 'walk' ? 1 : 0;
  r.root.position.set(r.x, r.y, r.z); r.root.rotation.y = r.yaw;
  if (r.lod) return; // far: no per-part animation
  let bob = Math.sin(t * 2.2) * 0.015 + (hover ? 0.06 + Math.sin(t * 2) * 0.05 : 0); if (walk && !hover) bob += Math.abs(Math.sin(t * 8)) * 0.04;
  r.rig.position.y = bob; r.body.rotation.x = walk * 0.08; r.head.rotation.y = walk ? 0 : Math.sin(t * 0.6) * 0.35; r.head.rotation.x = Math.sin(t * 1.3) * 0.04;
  const sw = Math.sin(t * 8) * 0.7 * walk;
  r.legs.forEach((l, i) => { l.rotation.x = p === 'sit' || p === 'swing' ? -1.45 : (i ? sw : -sw); });
  r.arms.forEach((a, i) => { const sd = i ? 1 : -1; a.rotation.z = sd * 0.12; a.rotation.x = i ? -sw : sw;
    if (p === 'sit') a.rotation.x = -0.5; if (p === 'swing') { a.rotation.x = -2.6; a.rotation.z = sd * 0.15; }
    if (p === 'play') a.rotation.x = -1.0 + Math.sin(t * 14 + i) * 0.08;
    if (p === 'wave' && i) { a.rotation.x = -2.7; a.rotation.z = 0.4 + Math.sin(t * 9) * 0.35; }
    if (p === 'cheer' || p === 'bounce') { a.rotation.x = -2.8; a.rotation.z = sd * (0.5 + Math.sin(t * 6) * 0.2); } });
  if (p === 'sit' || p === 'swing') r.rig.position.y = -r.hipY + 0.5 + (r.look.base === 'legs' ? 0 : 0.05);
}
export function lodRobot(r, d) { const want = d > 34 ? 1 : 0; if (want !== r.lod) { r.lod = want; r.rig.visible = !want; r.far.visible = !!want; } r.tag.visible = d < 30; }

// ---------------------------------------------------------------- prize-shop cosmetics (worn by David's robot)
export const COSMETICS = [
  { id: 'party', slot: 'hat', name: 'Party hat', emoji: '🎉', price: 15 },
  { id: 'shades', slot: 'face', name: 'Cool shades', emoji: '🕶️', price: 20 },
  { id: 'scarf', slot: 'neck', name: 'Cozy scarf', emoji: '🧣', price: 20 },
  { id: 'cowboy', slot: 'hat', name: 'Cowboy hat', emoji: '🤠', price: 30 },
  { id: 'tophat', slot: 'hat', name: 'Top hat', emoji: '🎩', price: 35 },
  { id: 'rat', slot: 'buddy', name: 'Chinchino shoulder rat', emoji: '🐀', price: 45 },
  { id: 'halo', slot: 'hat', name: 'Glow halo', emoji: '😇', price: 50 },
  { id: 'gold', slot: 'paint', name: 'Gold paint job', emoji: '🟡', price: 60, c1: 0xf5c542 },
  { id: 'galaxy', slot: 'paint', name: 'Galaxy paint job', emoji: '🟣', price: 60, c1: 0x6d28d9 },
  { id: 'crown', slot: 'hat', name: 'Gold crown', emoji: '👑', price: 80 },
];
// builds the 3D model of one cosmetic into Builders b (m/g/x/l/f); y is relative to the head or body group
export function cosmeticGeo(id, b, where) {
  if (where === 'head') {
    if (id === 'party') { b.g.add(cone(24), 0xec4899, 0, 0.42, 0, 0, 0, 0, 0.17, 0.36, 0.17); b.g.add(P.torus, 0xfacc15, 0, 0.43, 0, PI / 2, 0, 0, 0.16, 0.16, 0.2); b.l.add(P.sphere, 0xfde047, 0, 0.79, 0, 0, 0, 0, 0.05, 0.05, 0.05, 0.8); }
    if (id === 'cowboy') { b.f.add(rcyl(0.44, 0.04, 0.02, 32), 0x8b5a2b, 0, 0.42, 0); b.f.add(lathe([[0.22, 0], [0.21, 0.16], [0.15, 0.22], [0, 0.2]], 24, 'cowboy'), 0xa16207, 0, 0.44, 0); b.f.add(P.torus, 0x3f1d0b, 0, 0.47, 0, PI / 2, 0, 0, 0.215, 0.215, 0.15); }
    if (id === 'tophat') { b.f.add(rcyl(0.36, 0.03, 0.015, 32), 0x111827, 0, 0.44, 0); b.f.add(rcyl(0.2, 0.36, 0.03, 32), 0x111827, 0, 0.46, 0); b.f.add(P.torus, 0xdc2626, 0, 0.52, 0, PI / 2, 0, 0, 0.2, 0.2, 0.2); }
    if (id === 'halo') b.l.add(P.torus, 0xfde68a, 0, 0.66, 0, PI / 2, 0, 0, 0.22, 0.22, 0.18, 1.4);
    if (id === 'crown') { b.g.add(rcyl(0.2, 0.13, 0.02, 32), 0xfacc15, 0, 0.44, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.g.add(cone(12), 0xfacc15, Math.sin(a) * 0.18, 0.62, Math.cos(a) * 0.18, 0, 0, 0, 0.05, 0.12, 0.05); b.l.add(P.sphere, [0xef4444, 0x3b82f6, 0x22c55e][i % 3], Math.sin(a) * 0.2, 0.5, Math.cos(a) * 0.2, 0, 0, 0, 0.03, 0.03, 0.02, 0.6); } }
    if (id === 'shades') { for (const sx of [-1, 1]) b.g.add(P.capsule, 0x0b1020, sx * 0.11, 0.21, 0.28, 0, 0, PI / 2, 0.08, 0.13, 0.04); b.x.add(P.cyl, 0x111827, 0, 0.23, 0.29, 0, 0, PI / 2, 0.012, 0.1, 0.012); }
  } else {
    if (id === 'scarf') { b.f.add(P.torus, 0xdc2626, 0, 0.72, 0, PI / 2, 0, 0, 0.25, 0.25, 0.55); b.f.add(P.capsule, 0xdc2626, -0.12, 0.52, 0.26, 0, 0, -0.2, 0.09, 0.3, 0.05); b.f.add(P.capsule, 0xffffff, -0.15, 0.4, 0.27, 0, 0, -0.2, 0.091, 0.05, 0.051); }
    if (id === 'rat') { const x = 0.3, y = 0.8, z = -0.02; b.f.add(P.sphere, 0xf8fafc, x, y, z, 0, 0, 0, 0.1, 0.08, 0.14); b.f.add(P.sphere, 0xf8fafc, x, y + 0.03, z + 0.13, 0, 0, 0, 0.06, 0.055, 0.07); b.g.add(P.sphere, 0xf9a8d4, x, y + 0.03, z + 0.2, 0, 0, 0, 0.018);
      for (const sx of [-1, 1]) { b.g.add(P.sphere, 0xfbcfe8, x + sx * 0.045, y + 0.09, z + 0.1, 0, 0, 0, 0.03, 0.03, 0.012); b.g.add(P.sphere, 0x111827, x + sx * 0.03, y + 0.05, z + 0.18, 0, 0, 0, 0.012); } b.g.add(P.capsule, 0xfbcfe8, x, y - 0.05, z - 0.2, 1.0, 0, 0, 0.02, 0.2, 0.02); }
  }
}
// puts worn cosmetics on a robot (replaces any it had); ids = list of cosmetic ids
export function wearCosmetics(r, ids) { for (const k of ['_cosH', '_cosB']) if (r[k]) { r[k].parent.remove(r[k]); r[k].traverse((o) => o.geometry && o.geometry.dispose()); r[k] = null; }
  if (!ids || !ids.length) return; const bh = B5(), bb = B5(); for (const id of ids) { cosmeticGeo(id, bh, 'head'); cosmeticGeo(id, bb, 'body'); }
  r._cosH = grp(bh); r.head.add(r._cosH); r._cosB = grp(bb); r.body.add(r._cosB); }
