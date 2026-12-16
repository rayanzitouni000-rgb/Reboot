// ============================================================
// engine: level runtime, collisions, particles, camera
// ============================================================
const SOLID_T = new Set([TILE.SOLID, TILE.ICE, TILE.CONVR, TILE.CONVL, TILE.BREAK]);
const GRAV = 980, MAX_FALL = 380;

class Level {
  constructor(data) {
    this.w = data.w; this.h = data.h; this.tiles = data.tiles; this.world = data.world; this.idx = data.level;
    this.pw = this.w * TS; this.ph = this.h * TS;
    this.breakHp = {}; this.ents = []; this.solids = []; this.parts = []; this.lights = []; this.texts = [];
    this.wd = WORLDS[data.world]; this.time = 0; this.raw = data;
  }
  t(tx, ty) { if (tx < 0 || tx >= this.w) return TILE.SOLID; if (ty < 0) return TILE.AIR; if (ty >= this.h) return TILE.AIR; return this.tiles[ty * this.w + tx]; }
  setT(tx, ty, v) { if (tx >= 0 && tx < this.w && ty >= 0 && ty < this.h) this.tiles[ty * this.w + tx] = v; }
  solidAt(tx, ty) { return SOLID_T.has(this.t(tx, ty)); }
  // rect vs solid tiles / solid entities
  rectHits(x, y, w, h, body) {
    const x0 = Math.floor(x / TS), x1 = Math.floor((x + w - 0.001) / TS), y0 = Math.floor(y / TS), y1 = Math.floor((y + h - 0.001) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (this.solidAt(tx, ty)) return true;
    for (const s of this.solids) { if (s.top || s === body || !s.active) continue; if (x < s.x + s.w && x + w > s.x && y < s.y + s.h && y + h > s.y) return true; }
    return false;
  }
}

// move an AABB body through the level. body: {x,y,w,h,vx,vy}. returns flags
function oneWayUnder(lv, b, footOld, footNew) {
  // returns landing y (top surface) if the body crosses a one-way surface going down
  const x0 = Math.floor(b.x / TS), x1 = Math.floor((b.x + b.w - 0.001) / TS);
  const r0 = Math.floor(footOld / TS + 0.0001), r1 = Math.floor(footNew / TS);
  for (let row = Math.max(0, r0); row <= r1; row++) {
    const top = row * TS; if (footOld > top + 0.01 || footNew < top) continue;
    for (let tx = x0; tx <= x1; tx++) if (lv.t(tx, row) === TILE.ONEWAY) return { y: top, p: null };
  }
  for (const p of lv.solids) { if (!p.top || !p.active) continue; if (b.x + b.w > p.x && b.x < p.x + p.w && footOld <= p.y + 0.6 && footNew >= p.y) return { y: p.y, p }; }
  return null;
}
function moveBody(lv, b, dt, opts) {
  opts = opts || {};
  const res = { hitX: 0, hitY: 0, ground: false, groundTile: 0, platform: null, ceil: false };
  let dx = b.vx * dt + (b.carry || 0); b.carry = 0;
  const sx = Math.sign(dx); let remX = Math.abs(dx);
  while (remX > 0.0001) {
    const s = Math.min(remX, 4) * sx;
    if (lv.rectHits(b.x + s, b.y, b.w, b.h, b)) {
      let k = 0; while (k < 4 && !lv.rectHits(b.x + sx, b.y, b.w, b.h, b)) { b.x += sx; k++; }
      res.hitX = sx; b.vx = 0; break;
    }
    b.x += s; remX -= Math.abs(s);
  }
  const dy = b.vy * dt; const sy = Math.sign(dy); let remY = Math.abs(dy);
  while (remY > 0.0001) {
    const s = Math.min(remY, 4) * sy;
    if (lv.rectHits(b.x, b.y + s, b.w, b.h, b)) {
      let k = 0; while (k < 4 && !lv.rectHits(b.x, b.y + sy, b.w, b.h, b)) { b.y += sy; k++; }
      if (sy > 0) res.ground = true; else res.ceil = true; res.hitY = sy; b.vy = 0; break;
    }
    if (sy > 0 && !opts.dropThrough) {
      const ow = oneWayUnder(lv, b, b.y + b.h, b.y + b.h + s);
      if (ow) { b.y = ow.y - b.h; res.ground = true; res.platform = ow.p; res.hitY = 1; b.vy = 0; break; }
    }
    b.y += s; remY -= Math.abs(s);
  }
  if (!res.ground && b.vy >= 0) {
    if (lv.rectHits(b.x, b.y + 1, b.w, b.h, b)) res.ground = true;
    else if (!opts.dropThrough) { const ow = oneWayUnder(lv, b, b.y + b.h - 0.5, b.y + b.h + 1); if (ow && Math.abs(ow.y - (b.y + b.h)) < 1.2) { res.ground = true; res.platform = ow.p; b.y = ow.y - b.h; } }
  }
  if (res.ground) {
    const ty = Math.floor((b.y + b.h + 1) / TS); const a = lv.t(Math.floor((b.x + 1) / TS), ty), c = lv.t(Math.floor((b.x + b.w - 1) / TS), ty);
    res.groundTile = (SOLID_T.has(a) || a === TILE.ONEWAY) ? a : c;
  }
  return res;
}

// ---------------- particles ----------------
const Parts = {
  list: [],
  add(p) { if (this.list.length < 700) this.list.push(p); return p; },
  spark(x, y, n, col, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = (sp || 120) * (0.3 + Math.random()); this.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.25 + Math.random() * 0.35, max: 0.6, col: col || '#ffd27a', g: 400, size: 1, glow: true }); } },
  smoke(x, y, n, col) { for (let i = 0; i < n; i++) this.add({ x: x + rnd(-4, 4), y: y + rnd(-4, 4), vx: rnd(-20, 20), vy: rnd(-40, -10), life: 0.6 + Math.random() * 0.6, max: 1.2, col: col || 'rgba(60,70,80,0.6)', g: -20, size: 3 + Math.random() * 4, smoke: true }); },
  debris(x, y, n, col) { for (let i = 0; i < n; i++) this.add({ x, y, vx: rnd(-130, 130), vy: rnd(-220, -60), life: 0.8 + Math.random() * 0.8, max: 1.6, col: col || '#6a7076', g: 700, size: 2 + (Math.random() * 2 | 0), bounce: true, rot: rnd(0, 6) }); },
  dust(x, y, n) { for (let i = 0; i < n; i++) this.add({ x: x + rnd(-5, 5), y, vx: rnd(-40, 40), vy: rnd(-30, -5), life: 0.3 + Math.random() * 0.2, max: 0.5, col: 'rgba(200,200,190,0.5)', g: 50, size: 2 }); },
  text(x, y, str, col) { this.add({ x, y, vx: 0, vy: -30, life: 1, max: 1, text: str, col: col || '#fff', g: 0 }); },
  ring(x, y, r, col) { this.add({ x, y, vx: 0, vy: 0, life: 0.35, max: 0.35, ring: r, col: col || 'rgba(140,240,255,1)', g: 0 }); },
  update(dt, lv) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i]; p.life -= dt; if (p.life <= 0) { L[i] = L[L.length - 1]; L.pop(); continue; }
      p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.bounce && lv && lv.solidAt(Math.floor(p.x / TS), Math.floor(p.y / TS))) { p.y -= p.vy * dt; p.vy *= -0.4; p.vx *= 0.6; }
      if (p.smoke) p.size += dt * 6;
    }
  },
  draw(ctx, cam) {
    for (const p of this.list) {
      const a = clamp(p.life / p.max, 0, 1); const x = p.x - cam.x, y = p.y - cam.y;
      if (p.text) { continue; }
      if (p.ring) { ctx.globalAlpha = a; ctx.strokeStyle = p.col; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, p.ring * (1.4 - a), 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; continue; }
      ctx.globalAlpha = p.smoke ? a * 0.7 : Math.min(1, a * 1.5);
      ctx.fillStyle = p.col; const s = p.size;
      if (p.smoke) { ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
    }
    ctx.globalAlpha = 1;
  },
  drawText(cam) { // on UI layer
    for (const p of this.list) if (p.text) { const a = clamp(p.life / p.max, 0, 1); vctx.globalAlpha = a; UI.text(p.text, p.x - cam.x, p.y - cam.y, 7, p.col, 'center', 700); vctx.globalAlpha = 1; }
  },
  glow(ctx, cam) {
    for (const p of this.list) if (p.glow) { const a = clamp(p.life / p.max, 0, 1); ctx.globalAlpha = a * 0.5; ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x - cam.x) - 1, Math.round(p.y - cam.y) - 1, 3, 3); }
    ctx.globalAlpha = 1;
  }
};

const Cam = {
  x: 0, y: 0, shakeT: 0, shakeA: 0, lx: 0,
  shake(a, t) { if (!Save.settings.shake) return; this.shakeA = Math.max(this.shakeA, a); this.shakeT = Math.max(this.shakeT, t || 0.25); },
  follow(lv, p, dt, snap) {
    const look = p.face * 40 + p.vx * 0.15; this.lx = snap ? look : lerp(this.lx, look, Math.min(1, dt * 2.5));
    let tx = p.x + p.w / 2 - W / 2 + this.lx, ty = p.y + p.h / 2 - H / 2 - 10;
    if (lv.camLock) { tx = lv.camLock.x; }
    tx = clamp(tx, 0, Math.max(0, lv.pw - W)); ty = clamp(ty, 0, Math.max(0, lv.ph - H));
    this.x = snap ? tx : lerp(this.x, tx, Math.min(1, dt * 8)); this.y = snap ? ty : lerp(this.y, ty, Math.min(1, dt * 6));
    if (this.shakeT > 0) { this.shakeT -= dt; }
  },
  get() { let sx = 0, sy = 0; if (this.shakeT > 0) { sx = rnd(-1, 1) * this.shakeA; sy = rnd(-1, 1) * this.shakeA; } else this.shakeA = 0; return { x: Math.round(this.x + sx), y: Math.round(this.y + sy) }; }
};
