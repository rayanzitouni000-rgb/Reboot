
// ============================================================
// SECONDARY OBJECTIVES + ENEMY CALLS FOR REINFORCEMENTS
//  · each world has a side objective (only the Scrapyard for now, it is the model world):
//    the Scrapyard has 3 enemy relay antennas. While one stands near you, the pods come
//    faster. Destroy all 3 for a big haul of materials and a calmer extraction.
//  · a robot that spots you may call for reinforcements: a red signal rises over its head
//    for a few seconds. Kill it before the end of the call or a drop pod comes down on you.
// ============================================================
const OBJECTIVES = {
  0: { kind: 'relay', n: 3, name: { fr: 'Antennes ennemies', en: 'Enemy antennas' }, brief: { fr: 'OBJECTIF SECONDAIRE : détruire les 3 antennes ennemies', en: 'SIDE OBJECTIVE: destroy the 3 enemy antennas' } }
};
const OBJ = { def: null, n: 0, done: 0, complete: false };
const CALL = { cd: 0, active: null };

// ---------------- placement ----------------
const _genObj = generateLevel;
generateLevel = function (wi, li, ng) {
  const d = _genObj(wi, li, ng), def = OBJECTIVES[wi];
  if (li === 5 || !def || def.kind !== 'relay') return d;
  const gy = 13, T_ = (x, y) => d.tiles[y * d.w + x], free = x => {
    for (let dx = -1; dx <= 1; dx++) for (let y = gy - 4; y < gy; y++) if (T_(x + dx, y) !== TILE.AIR) return false;
    return !d.ents.some(e => ['checkpoint', 'fragment', 'chest', 'health'].includes(e.t) && Math.abs(e.tx - x) < 4);
  };
  const len = d.w - 28;
  [0.27, 0.55, 0.8].slice(0, def.n).forEach((f, idx) => {
    let x = Math.round(len * f);
    for (let k = 0; k < 24; k++) { const c = x + (k % 2 ? 1 : -1) * Math.ceil(k / 2); if (c > 8 && c < d.w - 20 && free(c)) { x = c; break; } }
    d.ents.push({ t: 'relay', tx: x, ty: gy - 1, idx });
  });
  return d;
};

// ---------------- the relay antenna ----------------
class Relay extends Ent {
  constructor(tx, ty, o) {
    super('relay', tx * TS + 1, (ty + 1) * TS - 44, 14, 44);
    this.hittable = true; this.idx = o.idx; this.maxHp = this.hp = Math.round(64 * (1 + 0.2 * G.lv.world)); this.flash = 0; this.pulse = 0; this.alwaysUpdate = true;
  }
  near() { const p = G.player; return p && !p.dead && Math.abs(p.cx - this.cx) < 380; }
  update(dt) {
    this.t += dt; this.flash = Math.max(0, this.flash - dt);
    if (this.near()) { this.pulse += dt; if (this.pulse > 1.6) { this.pulse = 0; if (this.onScreen(Cam, 1)) Audio2.tone('sine', 1320, 990, 0.08, 0.025); } }
  }
  hurt(d, dir) {
    if (this.dead) return;
    this.hp -= d; this.flash = 0.12; Audio2.sfx('clank'); Parts.spark(this.cx, this.y + 8 + Math.random() * 30, 5, '#ffd27a');
    Parts.text(this.cx, this.y - 4, Math.round(d) + '', '#ffe9a0');
    if (this.hp <= 0) this.destroy();
  }
  destroy() {
    this.dead = true;
    const x = this.cx, y = this.y + this.h;
    FX.blast(x, this.y + 6, 0.9); FX.blast(x, y - 10, 0.6); shockRing(x, this.y + 10, 50, '255,190,90');
    Parts.debris(x, this.y + 20, 26, '#5a4a40'); Parts.smoke(x, this.y + 10, 10); Parts.spark(x, this.y + 4, 24, '#ff6a4a');
    if (typeof spawnRubble === 'function') spawnRubble(x, y - 4, 8, 160);
    Cam.shake(5, 0.35); Audio2.sfx('bigboom');
    OBJ.wrecks.push({ x, y, t: 0 });
    objDone();
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y), hit = this.flash > 0;
    const dark = '#1a1418', steel = hit ? '#fff' : '#5a4e52', lite = hit ? '#fff' : '#8a7a7a', red = hit ? '#fff' : '#c83a2e';
    // base block
    R_(ctx, x - 2, y + 38, 18, 6, dark); R_(ctx, x - 1, y + 39, 16, 4, steel); R_(ctx, x - 1, y + 39, 16, 1, lite);
    R_(ctx, x + 1, y + 41, 12, 1, red);
    // lattice mast
    R_(ctx, x + 3, y + 8, 2, 31, dark); R_(ctx, x + 9, y + 8, 2, 31, dark);
    R_(ctx, x + 3, y + 8, 1, 31, steel); R_(ctx, x + 9, y + 8, 1, 31, steel);
    for (let i = 0; i < 6; i++) { const yy = y + 10 + i * 5; R_(ctx, x + 4, yy, 6, 1, steel); R_(ctx, x + 4 + (i % 2 ? 0 : 4), yy + 1, 2, 2, steel); R_(ctx, x + 6, yy + 2, 2, 1, steel); }
    // warning stripes
    for (let i = 0; i < 3; i++) R_(ctx, x + 3, y + 30 + i * 3, 8, 1, i % 2 ? '#e8c040' : red);
    // dish
    R_(ctx, x - 3, y + 6, 10, 3, dark); R_(ctx, x - 2, y + 6, 8, 2, lite); R_(ctx, x + 6, y + 5, 2, 4, steel);
    R_(ctx, x + 9, y + 3, 6, 2, dark); R_(ctx, x + 10, y + 3, 4, 1, lite);
    // top spike + beacon
    R_(ctx, x + 6, y, 2, 8, dark); R_(ctx, x + 6, y, 1, 8, steel);
    const on = Math.sin(this.t * 6) > 0; R_(ctx, x + 5, y - 2, 4, 3, on ? '#ff5a3a' : '#5a1a14');
    // signal rings while it transmits
    if (this.near()) for (let k = 0; k < 2; k++) {
      const r = ((this.t * 0.9 + k * 0.5) % 1); ctx.strokeStyle = 'rgba(255,90,60,' + (0.5 * (1 - r)) + ')'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x + 7, y - 1, 4 + r * 22, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
    // health bar once damaged
    if (this.hp < this.maxHp) { R_(ctx, x - 1, y - 7, 16, 2, '#200'); R_(ctx, x - 1, y - 7, Math.ceil(16 * this.hp / this.maxHp), 2, '#ffd27a'); }
  }
  light(ctx, cam) { glowDot(ctx, this.cx - cam.x, this.y - 1 - cam.y, 14 + 4 * Math.sin(this.t * 6), '255,80,50', 0.55); }
}
const _spawnObj = spawnEntity;
spawnEntity = function (e) { if (e.t === 'relay') return new Relay(e.tx, e.ty, e); return _spawnObj(e); };

function objDone() {
  OBJ.done++;
  const def = OBJ.def;
  if (OBJ.done < OBJ.n) { G.toast(L({ fr: 'ANTENNE DÉTRUITE', en: 'ANTENNA DESTROYED' }) + ' ' + OBJ.done + '/' + OBJ.n, '#ffd27a'); Audio2.sfx('select'); return; }
  OBJ.complete = true;
  G.toast(L({ fr: 'OBJECTIF SECONDAIRE ACCOMPLI', en: 'SIDE OBJECTIVE COMPLETE' }), '#ffd27a'); Audio2.sfx('win');
  G.score += 1500; HORDE.heat = Math.max(0, HORDE.heat - 0.6);
  const p = G.player, m = G.lv.wd.mats;
  dropLoot(p.cx, p.y - 10, [['scrap', 8], [m[m.length - 1], 2], [m[m.length - 2], 2]]);
  G.ents.push(new Pickup(p.cx, p.y - 10, 'health', true));
  Save.data.sideObj = Save.data.sideObj || {}; Save.data.sideObj[G.wi + '-' + G.li] = 1;
}
function relaysNear() { let n = 0; for (const e of G.ents) if (e.type === 'relay' && !e.dead && e.near()) n++; return n; }

// ---------------- enemy calls for reinforcements ----------------
const NO_CALL = { swarm: 1, roller: 1, titan: 1, spider: 1 };
function callUpdate(dt) {
  const p = G.player; CALL.cd = Math.max(0, CALL.cd - dt);
  const c = CALL.active;
  if (c) {
    const e = c.e;
    if (e.dead) {
      CALL.active = null; CALL.cd = 6;
      G.toast(L({ fr: 'Appel de renforts coupé', en: 'Reinforcement call cut' }), '#ffd27a'); G.score += 150; Audio2.sfx('select');
      return;
    }
    c.t += dt;
    if (Math.floor(c.t * 4) !== Math.floor((c.t - dt) * 4)) Audio2.tone('square', 520 + c.t * 120, 520 + c.t * 120, 0.05, 0.035);
    if (c.t >= c.dur) {
      CALL.active = null; CALL.cd = 14;
      const x = e.cx + sign(p.cx - e.cx) * rnd(40, 90);
      callDrop(x, 3 + Math.floor(HORDE.heat), false);
      G.toast(L({ fr: 'Un robot a appelé des renforts !', en: 'A robot called reinforcements!' }), '#ff7a6a');
    }
    return;
  }
  if (CALL.cd > 0 || p.dead) return;
  for (const e of G.ents) {
    if (!e.enemy || e.dead || e.horde || e.called || NO_CALL[e.type]) continue;
    if (Math.abs(p.cx - e.cx) > 230 || Math.abs(p.cy - e.cy) > 90 || !e.onScreen(Cam, -8)) continue;
    e.called = true;
    if (Math.random() < 0.55) { CALL.active = { e, t: 0, dur: 3 }; Audio2.tone('sawtooth', 300, 700, 0.25, 0.05); }
    break;
  }
}

// ---------------- hooks ----------------
const _objStart = G.start;
G.start = function (wi, li) {
  const def = li !== 5 ? OBJECTIVES[wi] : null;
  Object.assign(OBJ, { def: def || null, n: def ? def.n : 0, done: 0, complete: false, wrecks: [] });
  CALL.cd = 8; CALL.active = null;
  const r = _objStart.call(this, wi, li);
  // relays are scenery-sized: draw them behind everything else
  const rel = this.ents.filter(e => e.type === 'relay'); this.ents = rel.concat(this.ents.filter(e => e.type !== 'relay'));
  OBJ.n = rel.length || OBJ.n;
  if (def && rel.length) this.later(2.6, () => this.toast(L(def.brief), '#ffd27a'));
  return r;
};
const _objHorde = hordeUpdate;
hordeUpdate = function (dt) {
  // standing relays near you make the pods come faster
  if (HORDE.on && !G.ending && G.player && !G.player.dead) { const n = relaysNear(); if (n) HORDE.next -= dt * 0.6 * n; }
  _objHorde(dt);
  if (HORDE.on && !G.ending && !G.cutscene) callUpdate(dt);
  if (OBJ.wrecks) for (const w of OBJ.wrecks) w.t += dt;
};
const _objComplete = G.levelComplete;
G.levelComplete = function () {
  const was = this.ending; const r = _objComplete.call(this);
  if (!was && this.result && OBJ.n) this.result.obj = { done: OBJ.done, n: OBJ.n, name: OBJ.def && OBJ.def.name };
  return r;
};

// ---------------- drawing ----------------
const _objDrawWorld = FX.drawWorld;
FX.drawWorld = function (ctx, cam) {
  // wrecked relays stay on the ground
  if (OBJ.wrecks) for (const w of OBJ.wrecks) {
    const x = Math.round(w.x - cam.x), y = Math.round(w.y - cam.y);
    R_(ctx, x - 9, y - 5, 18, 5, '#1a1418'); R_(ctx, x - 8, y - 4, 16, 3, '#4a3e40'); R_(ctx, x - 3, y - 12, 3, 8, '#1a1418'); R_(ctx, x + 2, y - 9, 9, 2, '#1a1418'); R_(ctx, x + 2, y - 9, 8, 1, '#4a3e40');
    if (w.t < 12 && Math.random() < 0.3) Parts.smoke(w.x + rnd(-4, 4), w.y - 8, 1);
  }
  const r = _objDrawWorld.call(this, ctx, cam);
  const c = CALL.active;
  if (c && !c.e.dead) {
    const e = c.e, x = Math.round(e.cx - cam.x), y = Math.round(e.y - cam.y) - 12, k = c.t / c.dur;
    R_(ctx, x - 9, y - 1, 18, 9, 'rgba(10,4,4,0.8)');
    R_(ctx, x - 8, y + 5, Math.ceil(16 * k), 2, '#ff4a3a');
    const on = Math.sin(c.t * 18) > 0; R_(ctx, x - 1, y, 2, 3, on ? '#fff' : '#ff4a3a'); R_(ctx, x - 1, y + 4 - 1, 2, 1, on ? '#fff' : '#ff4a3a');
    for (let i = 0; i < 2; i++) { const rr = (c.t * 1.6 + i * 0.5) % 1; ctx.strokeStyle = 'rgba(255,70,50,' + (0.7 * (1 - rr)) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y + 2, 6 + rr * 16, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  }
  return r;
};
const _objLights = FX.drawLights;
FX.drawLights = function (ctx, cam) {
  _objLights.call(this, ctx, cam);
  const c = CALL.active; if (c && !c.e.dead) glowDot(ctx, c.e.cx - cam.x, c.e.y - 10 - cam.y, 18 + 6 * Math.sin(c.t * 18), '255,60,40', 0.7);
};
const _objUI = G.drawUI;
G.drawUI = function () {
  _objUI.call(this);
  if (!this.player || Scenes.name !== 'play' || !OBJ.n || this.li === 5) return;
  const y = HORDE.extract ? 27 : 6, w = 132, bx = W / 2 - w / 2, ok = OBJ.complete;
  UI.panel(bx, y, w, 14, 'rgba(20,14,6,0.72)', ok ? 'rgba(127,255,160,0.6)' : 'rgba(255,210,120,0.45)', 3);
  UI.text((ok ? '✓ ' : '') + L(OBJ.def.name).toUpperCase() + '  ' + OBJ.done + '/' + OBJ.n, W / 2, y + 7.5, 6.5, ok ? '#7fffa0' : '#ffd27a', 'center', 800);
  // arrow towards the nearest standing relay when it is off screen
  if (ok) return;
  const p = this.player, cam = Cam.get(); let best = null, bd = 1e9;
  for (const e of this.ents) if (e.type === 'relay' && !e.dead) { const d = Math.abs(e.cx - p.cx); if (d < bd) { bd = d; best = e; } }
  if (!best || best.onScreen(cam, -4)) return;
  const right = best.cx > cam.x + W / 2, ax = right ? W - 14 : 14, ay = clamp(best.y + 6 - cam.y, 60, H - 50), a = 0.6 + 0.4 * Math.sin(G.time * 5);
  vctx.globalAlpha = a; vctx.fillStyle = '#ffd27a'; vctx.beginPath();
  if (right) { vctx.moveTo(ax + 6, ay); vctx.lineTo(ax - 2, ay - 6); vctx.lineTo(ax - 2, ay + 6); } else { vctx.moveTo(ax - 6, ay); vctx.lineTo(ax + 2, ay - 6); vctx.lineTo(ax + 2, ay + 6); }
  vctx.fill(); vctx.globalAlpha = 1;
  UI.text(Math.round(bd / TS) + ' m', right ? ax - 6 : ax + 6, ay + 11, 5.5, '#ffd27a', right ? 'right' : 'left', 700);
};
const _objResDraw = SCENES.results.draw;
SCENES.results.draw = function () {
  _objResDraw.call(this);
  const o = this.r && this.r.obj; if (!o || this.ct < 1) return;
  UI.begin();
  UI.text(L({ fr: 'Objectif secondaire', en: 'Side objective' }), 150, 160, 8, '#9cc', 'left', 600);
  UI.text(o.done + '/' + o.n, 300, 160, 8, o.done >= o.n ? '#ffd27a' : '#ffb0a0', 'right', 800);
  UI.end();
};
