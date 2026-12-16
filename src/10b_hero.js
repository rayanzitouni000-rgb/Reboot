// ============================================================
// HERO — the armoured character from the Sarcelles game, with its full animation sheet,
// melee combo (jab, cross, hook, uppercut, smash, stomp) and mouse-aimed weapons
// (upper body aims in 9 angles over the legs, muzzle flash, casings, recoil).
// ============================================================
const HERO_S = 0.42, HERO_AX = 47, HERO_FOOT = 92, HCELL = 96, HROW = 16;
const MFPS = { idle: 7, stomp: 18, jab: 24, cross: 23, hook: 22, uppercut: 22, smash: 20, body: 22, dash: 22, dodge_rotative: 24, dodge_basse: 24, dodge_arriere: 24, pistol: 18, smg: 26, launcher: 16, hurt: 16, death: 12 };
const MMELEE = { stomp: { hit: 8, step: 0, shake: 3.5, k: 2.2 }, jab: { hit: 4, step: 70, shake: 0.7, k: 1 }, cross: { hit: 4, step: 95, shake: 1, k: 1.1 }, hook: { hit: 5, step: 80, shake: 1.2, k: 1.25 }, uppercut: { hit: 6, step: 60, shake: 1.6, k: 1.5 }, smash: { hit: 6, step: 110, shake: 3.2, k: 2.2 } };
const MCOMBO = ['jab', 'cross', 'hook', 'uppercut', 'smash'];
const HMA = MARINE.MA, HMFX = MARINE.MFX;
const hcell = (name, i) => { const a = HMA[name]; return a[0] + Math.max(0, Math.min(a[1] - 1, i | 0)); };
const HERO_IMG = new Image(); HERO_IMG.src = MARINE_SRC;

// ---------- armour colour per phase (MK-3 = the original blue armour) ----------
const HERO_RAMP = {
  1: ['#140c08', '#3e2416', '#6e4024', '#9c6232', '#c89a62'],
  2: ['#121418', '#363c44', '#646c76', '#98a2ac', '#d4dce2'],
  4: ['#1a202c', '#56667c', '#9cacc0', '#d2deea', '#ffffff'],
  5: ['#18161e', '#6a4e1c', '#c89a38', '#f2e2b0', '#ffffff']
};
const HERO_PH = {};
function heroAtlas(ph) {
  if (!HERO_IMG.complete || !HERO_IMG.naturalWidth) return null;
  ph = Math.max(1, Math.min(5, ph || 1)); if (HERO_PH[ph]) return HERO_PH[ph];
  const [c, x] = makeCanvas(HERO_IMG.naturalWidth, HERO_IMG.naturalHeight); x.drawImage(HERO_IMG, 0, 0);
  if (ph !== 3) {
    const img = x.getImageData(0, 0, c.width, c.height), d = img.data, ramp = HERO_RAMP[ph].map(hex2); const R = mulberry(77);
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue; const r = d[i], g = d[i + 1], b = d[i + 2];
      if (b > 150 && g > 140 && r < 140 && b - r > 60) continue;           // cyan visor & lights stay
      const lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255; if (lum < 0.1) continue; // outline stays
      let t = clamp((lum - 0.1) / 0.75, 0, 1) * 4; const k = Math.min(3, t | 0), f = t - k; const a = ramp[k], bb = ramp[k + 1];
      let nr = a[0] + (bb[0] - a[0]) * f, ng = a[1] + (bb[1] - a[1]) * f, nb = a[2] + (bb[2] - a[2]) * f;
      if (ph === 1 && R() < 0.07) { nr *= 0.72; ng *= 0.55; nb *= 0.45; }  // rust speckles
      d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
    }
    x.putImageData(img, 0, 0);
  }
  return (HERO_PH[ph] = c);
}
const HERO_TMP = makeCanvas(HCELL, HCELL);
function drawCell(ctx, atlas, idx, ox, oy, white) {
  const sx = (idx % HROW) * HCELL, sy = Math.floor(idx / HROW) * HCELL;
  if (!white) { ctx.drawImage(atlas, sx, sy, HCELL, HCELL, ox, oy, HCELL, HCELL); return; }
  const [c, x] = HERO_TMP; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, HCELL, HCELL); x.drawImage(atlas, sx, sy, HCELL, HCELL, 0, 0, HCELL, HCELL);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffffff'; x.fillRect(0, 0, HCELL, HCELL); x.globalCompositeOperation = 'source-over'; ctx.drawImage(c, ox, oy);
}
// draw one pose: { cell } or layered { low, up, ox, oy }
function drawHeroPose(ctx, pose, fx, fy, face, ph, o) {
  const atlas = heroAtlas(ph); if (!atlas) return; o = o || {}; const s = (o.scale || HERO_S);
  ctx.save(); ctx.imageSmoothingEnabled = true; if (o.alpha != null) ctx.globalAlpha = o.alpha;
  ctx.translate(Math.round(fx), Math.round(fy)); if (o.rot) ctx.rotate(o.rot); ctx.scale(face * s, s);
  if (pose.cell != null) drawCell(ctx, atlas, pose.cell, -HERO_AX, -HERO_FOOT, o.white);
  else { drawCell(ctx, atlas, pose.low, -HERO_AX, -HERO_FOOT, o.white); drawCell(ctx, atlas, pose.up, -HERO_AX + pose.ox - (o.kick || 0) * 2, -HERO_FOOT + pose.oy - (o.kick || 0) * 0.8, o.white); }
  ctx.restore();
}

// ---------- weapons ----------
const GUNS = [
  { id: 'pistol', name: { fr: 'Pistolet', en: 'Pistol' }, info: { fr: 'coup par coup', en: 'semi-auto' }, cd: 0.22, auto: false, cost: 3, need: null, up: 'U_pistol' },
  { id: 'shotgun', name: { fr: 'Fusil à pompe', en: 'Shotgun' }, info: { fr: '7 plombs', en: '7 pellets' }, cd: 0.75, auto: false, cost: 10, need: 'arm2', up: 'U_shotgun' },
  { id: 'smg', name: { fr: 'Mitraillette', en: 'SMG' }, info: { fr: 'automatique', en: 'full auto' }, cd: 0.08, auto: true, cost: 1.6, need: 'cannon', up: 'U_smg' },
  { id: 'launcher', name: { fr: 'Lance-missiles', en: 'Launcher' }, info: { fr: 'missiles guidés', en: 'homing missiles' }, cd: 1.1, auto: false, cost: 16, need: 'thrusters', up: 'U_launcher' },
  { id: 'laser', name: { fr: 'Laser oculaire', en: 'Eye laser' }, info: { fr: 'rayon continu', en: 'continuous beam' }, auto: true, cost: 16, need: 'hack', up: 'U_laser' }
];
const HUSE = { mouseT: -99, wheelOpen: false, wheelHover: 0, label: 0, fx: [] };
function gunMult(id) { const lv = ((Save.data && Save.data.gunLv) || {})[id] || 0; return 1 + 0.35 * lv; }
function gunOwned(g) { return !g.need || !!(Save.data && Save.data.abilities[g.need]); }
function curGun() { const i = (Save.data && Save.data.gun) || 0; const g = GUNS[i]; return g && gunOwned(g) ? g : GUNS[0]; }
function equipGun(i) { const g = GUNS[i]; if (!g || !gunOwned(g)) { Audio2.sfx('deny'); return; } Save.data.gun = i; HUSE.label = 1.6; Audio2.sfx('menu'); }
view.addEventListener('mousemove', () => { HUSE.mouseT = performance.now(); });
view.addEventListener('mousedown', e => { HUSE.mouseT = performance.now(); if (e.button === 2 && Scenes.name === 'play' && !SCENES.play.pause) { HUSE.wheelOpen = true; HUSE.wheelHover = Save.data.gun || 0; } });
window.addEventListener('mouseup', e => { if (e.button === 2 && HUSE.wheelOpen) { HUSE.wheelOpen = false; if (HUSE.wheelHover !== (Save.data.gun || 0)) equipGun(HUSE.wheelHover); } });
view.addEventListener('wheel', e => {
  if (Scenes.name !== 'play' || SCENES.play.pause) return; e.preventDefault();
  const cur = Save.data.gun || 0; for (let k = 1; k <= GUNS.length; k++) { const i = (cur + (e.deltaY > 0 ? k : GUNS.length * 4 - k)) % GUNS.length; if (gunOwned(GUNS[i])) { if (i !== cur) equipGun(i); break; } }
}, { passive: false });
window.addEventListener('keydown', e => { if (Scenes.name !== 'play' || SCENES.play.pause) return; const m = /^Digit([1-5])$/.exec(e.code); if (m) equipGun(+m[1] - 1); });
function mouseRecent() { return performance.now() - HUSE.mouseT < 4000; }
function aimTarget(p) { const cam = Cam.get(); if (mouseRecent()) return { x: Input.mouse.x + cam.x, y: Input.mouse.y + cam.y }; return { x: p.cx + p.face * 200, y: p.y + p.h - 50 * HERO_S }; }
function aimIndex(p, laser) { const t = aimTarget(p), sx = p.cx, sy = p.y + p.h - (laser ? 64 : 54) * HERO_S; const deg = Math.atan2(t.y - sy, Math.max(4, Math.abs(t.x - sx))) * 180 / Math.PI; return clamp(Math.round((deg + 80) / 20), 0, 8); }
function heroLayered(p) {
  const g = curGun(); let low, li;
  if (!p.ground) { low = 'L_jump'; li = p.vy < -150 ? 1 : p.vy < 0 ? 2 : p.vy < 160 ? 3 : 4; }
  else if (Math.abs(p.vx) > 15) { low = Math.abs(p.vx) > 70 ? 'L_run' : 'L_walk'; li = Math.floor(p.runPh || 0) % 15; }
  else { low = 'L_idle'; li = 0; }
  const up = g.up + (g.id !== 'laser' && p.recoilT > 0 ? '_r' : ''), ui = p.rope ? p.ropeAim : aimIndex(p, g.id === 'laser');
  const hl = HMFX[low][li].hip, hu = HMFX[up][ui].hip;
  return { low: HMA[low][0] + li, up: HMA[up][0] + ui, upName: up, ui, ox: hl[0] - hu[0], oy: hl[1] - hu[1] };
}
function heroPoint(p, L, key) { const q = HMFX[L.upName][L.ui]; let v = q && q[key]; if (!v && key === 'muzzle' && q && q.tubes) v = q.tubes[2]; if (!v && key === 'muzzle' && q) v = q.hand; if (!v) return null; return { x: p.cx + p.face * (v[0] + L.ox) * HERO_S, y: p.y + p.h + (v[1] + L.oy) * HERO_S }; }

// ---------- player behaviour (melee combo, guns, animation clock) ----------
Player.prototype.updateMelee = function (dt) {
  const a = this.act;
  if (Input.hit('attack') && this.repairT <= 0) {
    if (!a) this.startMelee(!this.ground && Input.down('down') ? 'stomp' : 'jab');
    else if (a.name !== 'stomp') a.queue = true;
  }
  if (!a) { this.atkT = 0; this.comboT = Math.max(0, (this.comboT || 0) - dt); return; }
  a.t += dt; const fr = Math.floor(a.t * MFPS[a.name]); const M = MMELEE[a.name];
  this.atkT = Math.max(0.01, a.dur - a.t);
  if (a.name === 'stomp') { if (!this.ground) { this.vy = Math.max(this.vy, 420); a.t = Math.min(a.t, 7 / MFPS.stomp); } else if (!a.hitDone) { a.hitDone = true; this.stompWave(); } }
  else if (!a.hitDone && fr >= M.hit) { a.hitDone = true; this.meleeHitNow(a.name); }
  if (a.t >= a.dur) {
    const idx = MCOMBO.indexOf(a.name), max = Save.data.abilities.arm2 ? 5 : 3;
    this.act = null; this.atkT = 0;
    if (a.queue && idx >= 0 && idx + 1 < max) this.startMelee(MCOMBO[idx + 1]);
  }
};
Player.prototype.startMelee = function (name) {
  const fr = HMA[name][1]; this.act = { name, t: 0, dur: fr / MFPS[name], hitDone: false, queue: false };
  this.atkHit.clear(); this.atkCombo = MCOMBO.indexOf(name); this.vx = this.face * MMELEE[name].step * 0.7; Audio2.sfx('swing');
  if (name === 'stomp') { this.vy = -120; }
};
Player.prototype.meleeBox = function () { const reach = Save.data.abilities.arm2 ? 24 : 20; return { x: this.face > 0 ? this.x + this.w - 4 : this.x - reach + 4, y: this.y + 2, w: reach, h: this.h - 6 }; };
Player.prototype.meleeHitNow = function (name) {
  const hb = this.meleeBox(); const dmg = this.st.melee * MMELEE[name].k; let hit = false;
  for (const e of G.ents) { if (!e.hittable || e.dead || this.atkHit.has(e)) continue; if (overlap(hb, e)) { this.atkHit.add(e); G._hitGun = 'melee'; e.hurt(dmg, this.face, 'melee'); G._hitGun = null; hit = true; Parts.spark(e.cx, e.cy, 6, '#ffe8a0', 140); } }
  if (typeof Leviathan !== 'undefined' && G.boss instanceof Leviathan && G.boss.awake && !this.atkHit.has(G.boss)) { if (G.boss.hitEngine(hb, dmg)) { this.atkHit.add(G.boss); hit = true; } }
  const x0 = Math.floor(hb.x / TS), x1 = Math.floor((hb.x + hb.w) / TS), y0 = Math.floor(hb.y / TS), y1 = Math.floor((hb.y + hb.h - 1) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (G.lv.t(tx, ty) === TILE.BREAK) { hitBreakable(tx, ty, dmg); hit = true; }
  if (hit) { Cam.shake(MMELEE[name].shake * 0.6, 0.12); Audio2.sfx('hit'); G.hitstop = name === 'smash' ? 0.08 : 0.04; }
};
Player.prototype.stompWave = function () {
  const R = 38, dmg = this.st.melee * MMELEE.stomp.k; Cam.shake(4, 0.25); Audio2.sfx('press'); Parts.ring(this.cx, this.y + this.h, R, 'rgba(255,220,150,1)'); Parts.dust(this.cx - 10, this.y + this.h, 6); Parts.dust(this.cx + 10, this.y + this.h, 6);
  for (const e of G.ents) if (e.hittable && !e.dead && dist(e.cx, e.cy, this.cx, this.y + this.h) < R + e.w / 2) e.hurt(dmg, sign(e.cx - this.cx) || 1, 'blast');
  const ty = Math.floor((this.y + this.h + 2) / TS); for (let tx = Math.floor((this.x - 8) / TS); tx <= Math.floor((this.x + this.w + 8) / TS); tx++) if (G.lv.t(tx, ty) === TILE.BREAK) hitBreakable(tx, ty, dmg);
};
Player.prototype.updateGuns = function (dt) {
  const g = curGun(); this.recoilT = Math.max(0, (this.recoilT || 0) - dt); this.kick = Math.max(0, (this.kick || 0) - dt * 9); this.aimT = Math.max(0, (this.aimT || 0) - dt);
  this.lasering = false;
  if (HUSE.wheelOpen || this.act || this.dashT > 0 || this.repairT > 0) return;
  const mouseFire = Input.mouse.down && Scenes.name === 'play' && !SCENES.play.pause;
  const keyFire = Input.down('shoot');
  const firing = mouseFire || keyFire, pressed = (Input.mouse.clicked && mouseFire) || Input.hit('shoot');
  if (firing || mouseRecent() && Input.mouse.down) this.aimT = 0.6;
  if (!firing) return;
  if (g.id === 'laser') { if (ammoOf('laser') > 0) { this.lasering = true; useAmmo('laser', 10 * dt); this.fireLaser(dt); } else if (pressed) outOfAmmo(g); return; }
  if (this.shotCd > 0 || (!g.auto && !pressed)) return;
  if (ammoOf(g.id) < 1) { if (pressed) outOfAmmo(g); return; }
  this.faceAim(); const L = heroLayered(this); const m = heroPoint(this, L, 'muzzle'); if (!m) return;
  const t = aimTarget(this); let dx = t.x - m.x, dy = t.y - m.y; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  if (Math.sign(dx) !== this.face && Math.abs(dx) > 0.05) dx = this.face * Math.abs(dx);
  useAmmo(g.id, 1); this.shotCd = g.cd * (1 - 0.08 * (((Save.data.gunLv || {})[g.id]) || 0)); this.recoilT = 0.09; this.kick = g.id === 'shotgun' ? 1.6 : g.id === 'launcher' ? 1.2 : 0.7;
  const base = this.st.shot * gunMult(g.id), a0 = Math.atan2(dy, dx);
  if (g.id === 'launcher') {
    for (let k = 0; k < 3; k++) { const a = a0 + (k - 1) * 0.18; G.bullets.push({ x: m.x - 2, y: m.y - 2, w: 4, h: 4, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160 - 30, dmg: base * 2.2, friendly: true, life: 2.2, hit: new Set(), col: '#ffb24a', missile: true, gun: 'launcher', seekDelay: 0.12 + k * 0.05 }); }
    Audio2.sfx('shoot'); Audio2.noise(0.35, 0.12, 'bandpass', 900, 300);
  } else {
    const pellets = g.id === 'shotgun' ? 7 : 1, spread = g.id === 'shotgun' ? 0.22 : g.id === 'smg' ? 0.07 : 0.015, sp = g.id === 'shotgun' ? 520 : 620;
    const dmg = g.id === 'shotgun' ? base * 0.6 : g.id === 'smg' ? base * 0.5 : base;
    for (let k = 0; k < pellets; k++) { const a = a0 + (Math.random() - 0.5) * spread; G.bullets.push({ x: m.x - 1.5, y: m.y - 1, w: 3, h: 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg, friendly: true, life: g.id === 'shotgun' ? 0.28 : 0.6, pierce: this.st.pierce, hit: new Set(), col: this.st.pierce ? '#ff9af0' : '#ffe08a', tracer: true, gun: g.id }); }
    Audio2.sfx(g.id === 'shotgun' ? 'boom' : this.st.pierce ? 'laser' : 'shoot');
    const e = heroPoint(this, L, 'eject');
    if (e) { const eject = () => { const L2 = heroLayered(this); const q = heroPoint(this, L2, 'eject') || e; FX.casing(g.id, q.x, q.y, this.face); if (g.id === 'shotgun') this.kick = Math.max(this.kick || 0, 0.5); }; if (g.id === 'shotgun') G.later(0.3, eject); else eject(); }
  }
  FX.muzzle(g.id, m.x, m.y, dx, dy);
  this.vx -= dx * (g.id === 'shotgun' ? 70 : 12);
};
Player.prototype.faceAim = function () { const t = aimTarget(this); if (Math.abs(t.x - this.cx) > 3) this.face = t.x > this.cx ? 1 : -1; };
Player.prototype.fireLaser = function (dt) {
  this.faceAim(); this.aimT = 0.6; const L = heroLayered(this); const e = heroPoint(this, L, 'eye') || { x: this.cx + this.face * 4, y: this.y + 6 };
  const t = aimTarget(this); let dx = t.x - e.x, dy = t.y - e.y; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n; if (Math.sign(dx) !== this.face) dx = this.face * Math.abs(dx);
  let len = 0; const step = 3; for (; len < 230; len += step) { const x = e.x + dx * len, y = e.y + dy * len; if (G.lv.solidPx(x, y)) { if (G.lv.t(Math.floor(x / TS), Math.floor(y / TS)) === TILE.BREAK) hitBreakable(Math.floor(x / TS), Math.floor(y / TS), this.st.shot * 6 * dt); break; } }
  this.laser = { x: e.x, y: e.y, x2: e.x + dx * len, y2: e.y + dy * len };
  for (const en of G.ents) { if (!en.hittable || en.dead) continue; for (let s = 0; s < len; s += 6) { const x = e.x + dx * s, y = e.y + dy * s; if (x > en.x && x < en.x + en.w && y > en.y && y < en.y + en.h) { G._hitGun = 'laser'; en.hurt(this.st.shot * 5 * gunMult('laser') * dt, this.face, 'shot'); G._hitGun = null; if (Math.random() < 0.3) Parts.spark(x, y, 2, '#ffb0b0', 90); break; } } }
  if (Math.random() < 0.6) Parts.spark(this.laser.x2, this.laser.y2, 1, '#ffd0c0', 80);
  if (!this.laserSnd || this.laserSnd < 0) { Audio2.sfx('zap'); this.laserSnd = 0.12; } this.laserSnd -= dt;
};
// missiles: homing + explosion
const _ub = G.updateBullets;
G.updateBullets = function (dt) {
  const ms = this.bullets.filter(b => b.missile && b.life > 0);
  for (const b of ms) {
    b.seekDelay -= dt; let best = null, bd = 260;
    if (b.seekDelay <= 0) for (const e of this.ents) { if (!e.hittable || e.dead || !e.enemy && e.type !== 'boss') continue; const d = dist(e.cx, e.cy, b.x, b.y); if (d < bd) { bd = d; best = e; } }
    if (!best && this.boss && !this.boss.dead) best = this.boss;
    const sp = Math.min(360, Math.hypot(b.vx, b.vy) + 420 * dt);
    if (best) { const a = Math.atan2(best.cy - b.y, best.cx - b.x), ca = Math.atan2(b.vy, b.vx); let da = a - ca; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; const na = ca + clamp(da, -5 * dt, 5 * dt); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
    else { const k = sp / (Math.hypot(b.vx, b.vy) || 1); b.vx *= k; b.vy *= k; }
    if (Math.random() < 0.7) Parts.add({ x: b.x + 2, y: b.y + 2, vx: -b.vx * 0.05, vy: -b.vy * 0.05, life: 0.4, max: 0.4, col: 'rgba(200,200,200,0.4)', g: -10, size: 2, smoke: true });
  }
  _ub.call(this, dt);
  for (const b of ms) if (b.life <= 0 && !b.boomed) {
    b.boomed = true; const R = 26; FX.blast(b.x + 2, b.y + 6, 0.55);
    G._hitGun = 'blast'; for (const e of this.ents) if (e.hittable && !e.dead && !b.hit.has(e) && dist(e.cx, e.cy, b.x, b.y) < R + e.w / 2) e.hurt(b.dmg * 0.6, sign(e.cx - b.x) || 1, 'blast'); G._hitGun = null; G.crater(b.x + 2, b.y + 2, 20);
  }
};

// ---------- animation clock + pose selection ----------
function heroPose(p) {
  const t = p.animT || 0;
  if (p.dead) return { cell: hcell('death', p.deadT * MFPS.death) };
  if (p.hurtT > 0 && !p.act) return { cell: hcell('hurt', (0.25 - p.hurtT) * MFPS.hurt * 1.5) };
  if (p.act) return { cell: hcell(p.act.name, p.act.t * MFPS[p.act.name]) };
  if (p.dashT > 0) { const k = 1 - p.dashT / Math.max(0.05, p.st.dashLen); return { cell: hcell('dash', 3 + k * 6) }; }
  if (p.flipT > 0) { const k = 1 - p.flipT / 0.5; return { cell: hcell(p.flipBack ? 'flipBack' : 'flipFront', 2 + k * 11) }; }
  if (p.rope || p.aimT > 0 || p.lasering) return heroLayered(p);
  if (p.repairT > 0) return { cell: hcell('body', 2) };
  if (!p.ground) { if (p.wallDir) return { cell: hcell('jump', 4) }; return { cell: hcell('jump', p.vy < -150 ? 1 : p.vy < 0 ? 2 : p.vy < 160 ? 3 : 4) }; }
  if (p.landT > 0) return { cell: hcell('jump', 5) };
  if (Math.abs(p.vx) > 15) { const name = Math.abs(p.vx) > 70 ? 'run' : 'walk'; return { cell: HMA[name][0] + Math.floor(p.runPh || 0) % HMA[name][1] }; }
  return { cell: HMA.idle[0] + Math.floor(t * MFPS.idle) % HMA.idle[1] };
}
const _pUpdate = Player.prototype.update;
Player.prototype.update = function (dt) {
  const jumpsBefore = this.jumps;
  _pUpdate.call(this, dt);
  this.animT = (this.animT || 0) + dt;
  if (this.ground && Math.abs(this.vx) > 15) this.runPh = (this.runPh || 0) + Math.abs(this.vx) * dt * 0.16;
  if (this.jumps === 2 && jumpsBefore < 2 && !this.ground) { this.flipT = 0.5; this.flipBack = Math.abs(this.vx) > 20 && Math.sign(this.vx) !== this.face; } this.flipT = Math.max(0, (this.flipT || 0) - dt);
  if (this.ground) this.flipT = 0;
  if (this.rope) { this.ropeAim = clamp(Math.round((Math.atan2(this.rope.y - (this.y + this.h - 54 * HERO_S), Math.max(4, Math.abs(this.rope.x - this.cx))) * 180 / Math.PI + 80) / 20), 0, 8); }
  if (this.aimT > 0 && !this.act && !this.rope && this.hurtT <= 0 && this.dashT <= 0) this.faceAim();
  for (const f of HUSE.fx) f.t += dt; HUSE.fx = HUSE.fx.filter(f => f.t < f.life); HUSE.label = Math.max(0, HUSE.label - dt);
};

// ---------- drawing ----------
ART.drawPlayer = function (ctx, p, cam) {
  if (p.dead && p.deadT > 1.3) return;
  const blink = p.inv > 0 && !p.dead && Math.floor(p.inv * 20) % 2 === 0 && !p.dashT;
  const fx = p.cx - cam.x, fy = p.y + p.h - cam.y; const ph = Save.data.phase;
  if (p.ground && !p.dead) { const n = TOD.exterior(G.lv.world) ? TOD.colors(G.lv.wd.feature) : null; const off = n && n.night < 0.6 ? -Math.cos(n.sunA) * 5 : 0; ctx.fillStyle = 'rgba(10,8,18,0.35)'; ctx.beginPath(); ctx.ellipse(Math.round(fx + off), Math.round(fy) + 0.5, 9, 2, 0, 0, Math.PI * 2); ctx.fill(); }
  for (const tr of p.trail) drawHeroPose(ctx, { cell: hcell('dash', 6) }, tr.x + p.w / 2 - cam.x, tr.y + p.h - cam.y, tr.f, ph, { alpha: tr.a * 0.5, white: true });
  if (p.rope) { const L = heroLayered(p); const m = heroPoint(p, L, 'muzzle') || { x: p.cx, y: p.y }; ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(m.x - cam.x, m.y - cam.y); ctx.lineTo(p.rope.x - cam.x, p.rope.y - cam.y); ctx.stroke(); }
  if (blink) return;
  const pose = heroPose(p);
  const sq = p.squash || 0;
  drawHeroPose(ctx, pose, fx, fy, p.face, ph, { kick: p.kick, white: p.hurtT > 0 && Math.floor(p.hurtT * 30) % 2 === 0 });
  p._pose = pose;
  if (p.shield) { ctx.strokeStyle = 'rgba(120,230,255,0.85)'; ctx.lineWidth = 2; ctx.beginPath(); const cx = p.cx - cam.x, cy = p.cy - cam.y; ctx.arc(cx, cy, 20, p.face > 0 ? -1.2 : Math.PI - 1.2, p.face > 0 ? 1.2 : Math.PI + 1.2); ctx.stroke(); ctx.lineWidth = 1; }
  if (p.repairT > 0) { ctx.strokeStyle = '#7fffa0'; ctx.beginPath(); ctx.arc(p.cx - cam.x, p.cy - cam.y, 20, -Math.PI / 2, -Math.PI / 2 + (1 - p.repairT / 0.7) * Math.PI * 2); ctx.stroke(); }
};
ART.playerLight = function (ctx, p, cam) {
  if (p.dead) return; const col = Save.data.phase >= 5 ? '255,212,92' : '110,240,255';
  const pose = p._pose; let eye = null;
  if (pose && pose.up != null) eye = heroPoint(p, pose, 'eye');
  else if (pose) { const nm = Object.keys(HMA).find(k => pose.cell >= HMA[k][0] && pose.cell < HMA[k][0] + HMA[k][1] && HMFX[k]); if (nm) { const q = HMFX[nm][pose.cell - HMA[nm][0]]; if (q && q.eye) eye = { x: p.cx + p.face * q.eye[0] * HERO_S, y: p.y + p.h + q.eye[1] * HERO_S }; } }
  if (!eye) eye = { x: p.cx + p.face * 2, y: p.y + 4 };
  glowDot(ctx, eye.x - cam.x, eye.y - cam.y, 9, col, 0.55); glowDot(ctx, p.cx - cam.x, p.cy - cam.y, 34, col, 0.06);
  if (p.lasering && p.laser) { const L2 = p.laser; ctx.lineCap = 'round'; for (const [w, c] of [[5, 'rgba(255,60,60,0.25)'], [2.5, 'rgba(255,90,80,0.8)'], [1, 'rgba(255,240,230,1)']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(L2.x - cam.x, L2.y - cam.y); ctx.lineTo(L2.x2 - cam.x, L2.y2 - cam.y); ctx.stroke(); } ctx.lineWidth = 1; ctx.lineCap = 'butt'; glowDot(ctx, L2.x2 - cam.x, L2.y2 - cam.y, 14, '255,90,80', 0.6); }
  if (p.gliding || p.dashT > 0) glowDot(ctx, p.cx - cam.x - p.face * 6, p.y + p.h - 12 - cam.y, 14, '255,170,60', 0.5);
};
// menus, intro, ending, workshop portrait
drawRobot = function (ctx, x, y, o) { drawHeroPose(ctx, { cell: HMA.idle[0] + Math.floor((o.t || 0) * MFPS.idle) % HMA.idle[1] }, x + 5, y + 20, o.face || 1, o.phase || 1, { white: o.flash }); };
ART.drawRobotBig = function (ctx, cx, cy, scale, phase, t) { drawHeroPose(ctx, { cell: HMA.idle[0] + Math.floor((t || 0) * MFPS.idle) % HMA.idle[1] }, cx, cy + 17 * scale, 1, phase, { scale: scale * 0.46 }); };

// ---------- HUD: crosshair, current weapon, weapon wheel ----------
const _drawUI = G.drawUI;
G.drawUI = function () {
  _drawUI.call(this);
  const p = this.player; if (!p) return;
  const playing = Scenes.name === 'play' && !SCENES.play.pause;
  view.style.cursor = playing && mouseRecent() ? 'none' : 'default';
  const g = curGun();
  // weapon card
  const bx = W - 96, by = H - 26; UI.panel(bx, by, 88, 20, 'rgba(8,12,18,0.78)', 'rgba(226,68,46,0.35)', 5);
  UI.text(L(g.name), bx + 8, by + 7, 7, '#e8f8ff', 'left', 800); UI.text(L(g.info) + (HUSE.label > 0 ? '' : ''), bx + 8, by + 15, 5.5, 'rgba(180,220,235,0.75)', 'left');
  for (let i = 0; i < GUNS.length; i++) UI.rect(bx + 70 + (i % 3) * 5, by + 5 + Math.floor(i / 3) * 6, 4, 4, !gunOwned(GUNS[i]) ? 'rgba(80,90,100,0.4)' : GUNS[i] === g ? '#7ff4ff' : 'rgba(160,200,210,0.6)');
  if (HUSE.label > 0) UI.text(L(g.name), W / 2, H - 46, 10, 'rgba(232,248,255,' + Math.min(1, HUSE.label) + ')', 'center', 900);
  // crosshair
  if (playing && mouseRecent() && !HUSE.wheelOpen) {
    const x = Input.mouse.x, y = Input.mouse.y; vctx.strokeStyle = 'rgba(255,255,255,0.9)'; vctx.lineWidth = 0.6;
    vctx.beginPath(); vctx.arc(x, y, 3.2, 0, Math.PI * 2); vctx.moveTo(x - 6.5, y); vctx.lineTo(x - 4.2, y); vctx.moveTo(x + 4.2, y); vctx.lineTo(x + 6.5, y); vctx.moveTo(x, y - 6.5); vctx.lineTo(x, y - 4.2); vctx.moveTo(x, y + 4.2); vctx.lineTo(x, y + 6.5); vctx.stroke();
    vctx.fillStyle = ammoOf(g.id) < 1 ? '#ff6a5a' : '#7ff4ff'; vctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
  }
  // weapon wheel (hold right click)
  if (HUSE.wheelOpen) {
    UI.rect(0, 0, W, H, 'rgba(0,0,0,0.35)'); const cx = W / 2, cy = H / 2, n = GUNS.length;
    const dx = Input.mouse.x - cx, dy = Input.mouse.y - cy;
    if (dx * dx + dy * dy > 18 * 18) { const a = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2 + Math.PI / n) % (Math.PI * 2); HUSE.wheelHover = Math.floor(a / (Math.PI * 2) * n) % n; }
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / n, x = cx + Math.cos(a) * 58, y = cy + Math.sin(a) * 58; const own = gunOwned(GUNS[i]), hov = HUSE.wheelHover === i;
      UI.rect(x - 34, y - 13, 68, 26, hov ? 'rgba(30,70,90,0.92)' : 'rgba(8,14,20,0.88)', hov ? '#7ff4ff' : 'rgba(140,200,220,0.35)', 6);
      UI.text(own ? L(GUNS[i].name) : '???', x, y - 3, 7, own ? '#e8f8ff' : 'rgba(150,160,170,0.6)', 'center', 800);
      UI.text(own ? (i + 1) + ' · ' + L(GUNS[i].info) : L({ fr: 'verrouillé', en: 'locked' }), x, y + 6, 5.5, 'rgba(180,220,235,0.7)', 'center');
    }
    UI.text(L({ fr: 'Relâcher pour équiper', en: 'Release to equip' }), cx, cy, 6, 'rgba(220,240,250,0.8)', 'center');
  }
};
const _sceneGo = Scenes.go.bind(Scenes);
Scenes.go = function (name, arg) { if (name !== 'play') { view.style.cursor = 'default'; HUSE.wheelOpen = false; } return _sceneGo(name, arg); };
