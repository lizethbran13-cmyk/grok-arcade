// Third-person follow camera: drag to orbit, eases back behind you while you move, pulls in so walls never block the view.
import * as THREE from 'three';
import { IN } from './input.js';
import { E } from './engine.js';
import { COL } from './kit.js';
const _d = new THREE.Vector3(), _o = new THREE.Vector3(), _s = new THREE.Vector3();
export class FollowCam {
  constructor() { this.yaw = Math.PI; this.pitch = 0.32; this.dist = 6.5; this.want = 6.5; this.cur = 6.5; this.snap = true; this.tx = 0; this.ty = 0; this.tz = 0; this.hgt = 1.45; }
  update(dt, t, w, o = {}) { // t: {x,y,z,yaw,speed}
    const sens = o.sens || 1; if (IN.camDX || IN.camDY) { this.yaw -= IN.camDX * 0.0065 * sens; this.pitch = Math.max(-0.15, Math.min(1.25, this.pitch + IN.camDY * 0.0045)); IN.camDX = IN.camDY = 0; }
    const idle = performance.now() - IN.lastCam > 1400;
    if (idle && t.speed > 1.2 && !o.noAuto) { let d = (t.yaw + Math.PI) - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 1.6); }
    const k = this.snap ? 1 : 1 - Math.exp(-12 * dt); this.tx += (t.x - this.tx) * k; this.ty += (t.y + this.hgt - this.ty) * k; this.tz += (t.z - this.tz) * k;
    const want = o.dist || this.want;
    const f = (s) => !s.nocam && !s.floor && !(this.driving && s.y0 > 2.2);
    const clearAt = (pp) => { // longest clear boom at pitch pp, checking the centre ray and offset rays for the camera body
      _d.set(Math.sin(this.yaw) * Math.cos(pp), Math.sin(pp), Math.cos(this.yaw) * Math.cos(pp)).normalize();
      let lim = want; const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
      _o.set(this.tx, this.ty, this.tz); const h0 = w ? w.ray(_o, _d, want + 0.4, f) : want + 1; if (h0 < want + 0.4) lim = Math.max(0.25, h0 - 0.4);
      if (w) { const R = 0.45; for (const [ox, oy] of [[R, 0], [-R, 0], [0, R * 0.8], [0, -R * 0.6]]) {
        _o.set(this.tx + rx * ox, this.ty + oy, this.tz + rz * ox); const h = w.ray(_o, _d, want + 0.4, f); if (h < want + 0.4) lim = Math.min(lim, Math.max(0.25, h - 0.45)); } }
      return lim; };
    // pick the pitch that gives the longest clear view: the player's pitch, or raised over props / walls behind
    let bestP = this.pitch, bestD = clearAt(this.pitch);
    if (w && bestD < want - 0.05) { for (const pp of [this.pitch + 0.18, this.pitch + 0.36, this.pitch + 0.55, this.pitch + 0.75, 1.05, 1.25]) { if (pp > 1.3) break; if (this.noOverhead && pp > Math.max(this.pitch, 0.5)) break; const dd = clearAt(pp); if (dd > bestD + 0.6) { bestD = dd; bestP = pp; } if (bestD >= want - 0.05) break; } }
    const sm = this.snap ? 1 : Math.min(1, dt * 5);
    this.lift = (this.lift ?? bestP) + (bestP - (this.lift ?? bestP)) * sm; let pit = Math.max(this.pitch, this.lift);
    let dd = clearAt(pit);
    this.cur = this.snap ? dd : (dd < this.cur ? dd : this.cur + (dd - this.cur) * Math.min(1, dt * 3)); this.snap = false;
    if (w) { // never leave the lens inside a prop, wall, ship or roof
      const inside = (x, y, z, m) => COL.boxes.some((b) => !b.off && !b.nocam && !b.floor && (!b.g || b.g.visible) && x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m && y > b.y0 - m && y < b.y1 + m);
      let guard = 0; while (this.cur > 0.6 && guard++ < 40 && inside(this.tx + _d.x * this.cur, this.ty + _d.y * this.cur, this.tz + _d.z * this.cur, 0.25)) this.cur -= 0.2;
      this.blocked = inside(this.tx + _d.x * this.cur, this.ty + _d.y * this.cur, this.tz + _d.z * this.cur, 0.2); }
    // boxed in behind (wall, ship, prop): swing the camera round to the side that has the longest clear view
    const clearYaw = (yy, pp) => { const sy = this.yaw; this.yaw = yy; const v = clearAt(pp); this.yaw = sy; return v; };
    let wantSide = 0;
    if (w && this.cur < 2.8) { let bestS = 0, bestL = this.cur;
      for (const off of [0.5, -0.5, 0.9, -0.9, 1.3, -1.3, 1.7, -1.7, 2.2, -2.2]) { const L = clearYaw(this.yaw + off, Math.min(this.pitch + 0.1, 0.45)); if (L > bestL + 1.0 && L > 3.0) { bestL = L; bestS = off; if (L >= want - 0.05) break; } }
      wantSide = bestS; }
    const ss = this.snap || this.noOverhead ? 1 : Math.min(1, dt * 4); this.side = (this.side || 0) + (wantSide - (this.side || 0)) * ss; // inside the branch the side swing applies at once, so the player is never hidden while the camera eases round
    if (Math.abs(this.side) > 0.05) { const sy = this.yaw; this.yaw += this.side; const L = clearAt(Math.min(this.pitch + 0.1, 0.45)); this.yaw = sy;
      if (L > this.cur + 0.5 || (this.noOverhead && this.sideYaw != null && Math.abs(this.side - (this.sideYaw - sy)) < 0.3 && L > 2.5)) { this.sideYaw = sy + this.side; this.cur = Math.min(L, want); this.sidePit = Math.min(this.pitch + 0.1, 0.45); } else this.sideYaw = null; } else this.sideYaw = null;
    if (this.asmView && !o.fly) { // assembly aisle: a display case stands between the usual behind-camera and the player, so swing the camera along the aisle
      const t0 = this.asmT ?? 0; this.asmT = this.snap ? 1 : t0 + (1 - t0) * Math.min(1, dt * 3);
      const sy = this.yaw; let ay = this.yaw - 0.62 * this.asmT; this.yaw = ay; let L = clearAt(Math.min(Math.max(this.pitch, 0.12), 0.35)); this.yaw = sy;
      if (L < 3.5) { // the usual aisle swing is jammed between the display cases: swing to the north-west instead, which keeps the player and ROBOT ASSEMBLY in view
        for (const cand of [-1.2, -1.0, -1.4]) { this.yaw = cand; const L2 = clearAt(Math.min(Math.max(this.pitch, 0.12), 0.35)); this.yaw = sy; if (L2 > L + 1.0 && L2 > 3.5) { ay = cand; L = L2; break; } } }
      if (L < 3.0) { for (const c of [-1.6, -1.9, -2.2, -0.4, -0.7, 1.57, 1.9, 1.2]) { this.yaw = c; const L3 = clearAt(Math.min(Math.max(this.pitch, 0.12), 0.35)); this.yaw = sy; if (L3 > L + 0.8 && L3 > 2.6) { ay = c; L = L3; break; } } } // still jammed (east side of the aisle): try other directions that still look toward the assembly line and its sign, never the reverse view
      if (Math.abs(ay + 1.2) < 0.03 && t.x >= 202.3 && t.z <= -31.4 && t.z >= -32.8) ay = -1.35; // east end of the aisle: the -1.2 swing leaves ROBOT ASSEMBLY cut off at the right edge, so swing a little further
      this.sideYaw = ay; this.sidePit = Math.min(Math.max(this.pitch, 0.12), 0.35); this.cur = Math.min(L, Math.max(want, 6.5));
    } else if (this.asmT) { this.asmT = 0; }
    this.overhead = null;
    const c = E.camera;
    if (this.sideYaw != null) { const pp = this.sidePit; _d.set(Math.sin(this.sideYaw) * Math.cos(pp), Math.sin(pp), Math.cos(this.sideYaw) * Math.cos(pp)).normalize(); }
    if (o.fly && w) { // flight camera: stay well behind and above the ship, rise over anything behind instead of being pulled into the hull
      const pit = Math.max(this.pitch, 0.3); _d.set(Math.sin(this.yaw) * Math.cos(pit), Math.sin(pit), Math.cos(this.yaw) * Math.cos(pit)).normalize();
      let L = want; for (let k = 0; k < 6; k++) { const x = this.tx + _d.x * L, y = this.ty + _d.y * L, z = this.tz + _d.z * L;
        const bad = COL.boxes.some((b) => !b.off && !b.nocam && !b.floor && (!b.g || b.g.visible) && x > b.x0 - 0.6 && x < b.x1 + 0.6 && z > b.z0 - 0.6 && z < b.z1 + 0.6 && y > b.y0 - 0.6 && y < b.y1 + 0.6);
        if (!bad && L >= 9) break; if (bad && L > 9) { L -= 0.5; continue; } break; }
      this.cur = Math.max(L, 9); this.sideYaw = null;
      // if still inside something, lift straight up
      let g3 = 0; while (g3++ < 16 && COL.boxes.some((b) => !b.off && !b.nocam && !b.floor && (!b.g || b.g.visible) && this.tx + _d.x * this.cur > b.x0 - 0.5 && this.tx + _d.x * this.cur < b.x1 + 0.5 && this.tz + _d.z * this.cur > b.z0 - 0.5 && this.tz + _d.z * this.cur < b.z1 + 0.5 && this.ty + _d.y * this.cur > b.y0 - 0.5 && this.ty + _d.y * this.cur < b.y1 + 0.5)) { _d.y += 0.12; _d.normalize(); }
    }
    c.position.set(this.tx + _d.x * this.cur, this.ty + _d.y * this.cur, this.tz + _d.z * this.cur); if (c.near !== 0.08) { c.near = 0.08; c.updateProjectionMatrix(); } c.lookAt(this.tx, this.ty + 0.1, this.tz);
    if (c.fov !== E.baseFov) { c.fov = E.baseFov; c.updateProjectionMatrix(); }
  }
  // camera-relative forward yaw used by the stick (stick up = away from the camera)
  get moveYaw() { return this.yaw + Math.PI; }
}
