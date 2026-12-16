// ============================================================
// game session (G) - one level being played
// ============================================================
const G = {
  lv: null, player: null, ents: [], bullets: [], warnings: [], boss: null, time: 0, damage: 0, kills: 0, score: 0, loot: {},
  fragState: [false, false, false], newFrags: 0, respawn: null, cutscene: false, toasts: [], prompt: null, flash: 0, ending: false,
  lvState: { chests: {} }, secretMsg: false, paused: false, inv: false, wi: 0, li: 0, fade: 0, lastLoot: null,
  key(kind, tx) { return this.wi + '-' + this.li + '-' + kind + '-' + tx; },
  start(wi, li) {
    this.wi = wi; this.li = li;
    const data = generateLevel(wi, li, Save.data.ng);
    this.lv = new Level(data); this.ents = []; this.bullets = []; this.warnings = []; this.boss = null; Parts.list.length = 0;
    this.timers = []; this.time = 0; this.damage = 0; this.kills = 0; this.score = 0; this.loot = {}; this.newFrags = 0; this.cutscene = false; this.toasts = []; this.flash = 0; this.ending = false; this.secretMsg = false; this.paused = false; this.inv = false; this.fade = 1; this.bossStartDmg = 0;
    Save.data.chests = Save.data.chests || {}; this.lvState = { chests: Save.data.chests };
    const fk = wi + '-' + li; Save.data.fragments[fk] = Save.data.fragments[fk] || [false, false, false]; this.fragState = Save.data.fragments[fk];
    this.levelFragsBefore = this.fragState.filter(Boolean).length;
    let start = { tx: 2, ty: 12 };
    for (const e of data.ents) { if (e.t === 'start') { start = e; continue; } const o = spawnEntity(e); if (o) this.ents.push(o); }
    // draw order: hazards & decor first, then objects, then enemies
    const order = { wind: 0, arena: 0, anchor: 1, door: 1, mplat: 1, fplat: 1, press: 2, gear: 2, barrier: 2, laser: 2, firejet: 2, icicle: 2, block: 2, terminal: 2, target: 2, checkpoint: 2, exit: 1, chest: 3, crate: 3, pickup: 4, fragment: 4, bossgate: 2 };
    this.ents.sort((a, b) => (order[a.type] ?? 5) - (order[b.type] ?? 5));
    this.player = new Player(start.tx * TS + 2, (start.ty + 1) * TS - 30);
    this.respawn = { x: this.player.x, y: this.player.y };
    Cam.follow(this.lv, this.player, 0, true); Cam.x = clamp(this.player.x - 100, 0, this.lv.pw - W);
    Audio2.playMusic(WORLDS[wi].music);
    Save.data.lastLevel = { w: wi, l: li };
    if (wi === 0 && li === 0 && !Save.data.seenTips.basic) { Save.data.seenTips.basic = 1; this.tutorial = 0.01; } else this.tutorial = 0;
  },
  later(t, fn) { this.timers.push({ t, fn }); },
  runTimers(dt) { for (const q of this.timers) { q.t -= dt; if (q.t <= 0 && !q.done) { q.done = true; q.fn(); } } this.timers = this.timers.filter(q => !q.done); },
  toast(text, col) { this.toasts.push({ text, col: col || '#fff', t: 2.6 }); if (this.toasts.length > 3) this.toasts.shift(); },
  commit() { Save.write(); },
  levelComplete() {
    if (this.ending) return; this.ending = true; Audio2.sfx('win'); Parts.ring(this.player.cx, this.player.cy, 30);
    const d = Save.data; const k = this.wi + '-' + this.li; const prev = d.levels[k] || {};
    const par = this.li === 5 ? 150 : Math.round(this.lv.w * 0.42);
    const frags = this.fragState.filter(Boolean).length; const res = Object.values(this.loot).reduce((a, b) => a + b, 0);
    let pts = 0; if (this.time <= par) pts++; if (this.damage <= 30) pts++; if (this.li === 5 ? this.damage <= 60 : frags === 3) pts++;
    const rank = ['C', 'B', 'A', 'S'][pts];
    this.score += Math.max(0, Math.round((par - this.time) * 20)) + Math.max(0, 1500 - this.damage * 10);
    d.levels[k] = { done: true, best: prev.best ? Math.min(prev.best, this.time) : this.time, rank: rankMax(prev.rank, rank), score: Math.max(prev.score || 0, this.score) };
    if (rank === 'S') unlockAch('rankS');
    // unlock next
    const nextL = this.li < 5 ? { w: this.wi, l: this.li + 1 } : { w: this.wi + 1, l: 0 };
    if (nextL.w < 8 && (nextL.w > d.unlocked.w || (nextL.w === d.unlocked.w && nextL.l > d.unlocked.l))) d.unlocked = { w: nextL.w, l: nextL.l };
    checkFragAch();
    Save.write();
    this.result = { time: this.time, par, damage: this.damage, frags, res, score: this.score, rank, loot: Object.assign({}, this.loot), boss: this.li === 5, wi: this.wi, li: this.li, newFrags: this.newFrags };
    this.later(0.9, () => Scenes.go('results'));
  },
  bossDefeated(b) {
    const d = Save.data; d.bosses[b.id] = 1; const gives = b.def.gives; const newAb = [];
    for (const a of gives.abilities || []) if (!d.abilities[a]) { d.abilities[a] = true; newAb.push(a); }
    const oldPhase = d.phase; if (gives.phase && gives.phase > d.phase) d.phase = gives.phase;
    if (this.damage - (this.bossStartDmg || 0) === 0) unlockAch('nodmg');
    const achMap = { compactor: 'w1', guardian: 'w2', colossus: 'w4', leviathan: 'w7' }; if (achMap[b.id]) unlockAch(achMap[b.id]); if (d.phase >= 5) unlockAch('mk5');
    this.player.st = playerStats(); this.player.hp = this.player.st.maxHp; this.player.en = this.player.st.maxEn;
    Save.write();
    if (b.id === 'omega') { this.later(1.5, () => Scenes.go('ending')); return; }
    for (const e of this.ents) if (e.type === 'exit') e.hidden = false;
    this.lv.camLock = null; Audio2.playMusic(WORLDS[this.wi].music);
    if (newAb.length || d.phase !== oldPhase) { this.moduleInfo = { abilities: newAb, oldPhase, phase: d.phase, boss: b.id }; this.later(1.2, () => Scenes.go('module')); }
  },
  update(dt) {
    const p = this.player;
    if (this.fade > 0) this.fade = Math.max(0, this.fade - dt * 2);
    this.runTimers(dt);
    if (this.ending) { p.vx *= 0.9; return; }
    this.time += dt; this.lv.time += dt;
    if (this.tutorial) this.tutorial += dt;
    p.update(dt);
    if (p.dead && p.deadT > 1.6) this.respawnPlayer();
    for (const e of this.ents) { if (!e.dead && (e.alwaysUpdate || e.type === 'boss' || e.onScreen(Cam, 260))) e.update(dt); }
    this.ents = this.ents.filter(e => !e.dead || e.type === 'boss' && !e.done);
    this.updateBullets(dt);
    for (const w of this.warnings) w.t -= dt; this.warnings = this.warnings.filter(w => w.t > 0);
    Parts.update(dt, this.lv);
    Cam.follow(this.lv, p, dt);
    WX.update(dt, this.lv, Cam.get());
    if (TOD.exterior(this.wi)) TOD.advance(dt);
    LIFE.update(dt, this.lv, Cam.get());
    for (const t of this.toasts) t.t -= dt; this.toasts = this.toasts.filter(t => t.t > 0);
    if (this.lastLoot) { this.lastLoot.t -= dt; if (this.lastLoot.t <= 0) this.lastLoot = null; }
    this.flash = Math.max(0, this.flash - dt);
    Save.data.playTime += dt;
  },
  respawnPlayer() {
    if (this.li === 5) { // boss: restart the fight
      Save.write(); this.start(this.wi, this.li); this.toast(T('retry'), '#8ff'); return;
    }
    const p = new Player(this.respawn.x, this.respawn.y); p.inv = 1.5; this.player = p; Cam.follow(this.lv, p, 0, true);
    this.bullets = []; Parts.ring(p.cx, p.cy, 24); this.toast(T('retry'), '#8ff'); Audio2.sfx('checkpoint');
  },
  updateBullets(dt) {
    const p = this.player, lv = this.lv;
    for (const b of this.bullets) {
      b.life -= dt; if (b.life <= 0) continue;
      if (b.homing && !p.dead) { const a = Math.atan2(p.cy - b.y, p.cx - b.x); const sp = Math.hypot(b.vx, b.vy) || 100; const ca = Math.atan2(b.vy, b.vx); let da = a - ca; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; const na = ca + clamp(da, -b.homing * dt, b.homing * dt); const ns = Math.min(170, sp + 40 * dt); b.vx = Math.cos(na) * ns; b.vy = Math.sin(na) * ns; if (Math.random() < 0.4) Parts.add({ x: b.x + 2, y: b.y + 2, vx: 0, vy: 0, life: 0.3, max: 0.3, col: 'rgba(160,160,160,0.5)', g: -10, size: 2, smoke: true }); }
      if (b.grav) b.vy += b.grav * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      const tx = Math.floor((b.x + b.w / 2) / TS), ty = Math.floor((b.y + b.h / 2) / TS);
      if (b.wave) { const below = lv.t(tx, Math.floor((b.y + b.h + 2) / TS)); if (lv.solidAt(tx, ty) || !(SOLID_T.has(below) || below === TILE.ONEWAY)) { b.life = 0; Parts.dust(b.x, b.y + b.h, 4); continue; } if (Math.random() < 0.5) Parts.dust(b.x + b.w / 2, b.y + b.h, 1); }
      else if (!b.ghost && (lv.solidPx ? lv.solidPx(b.x + b.w / 2, b.y + b.h / 2) : lv.solidAt(tx, ty))) {
        if (b.friendly && lv.t(tx, ty) === TILE.BREAK) hitBreakable(tx, ty, b.dmg);
        if (b.piston || b.rock) { Cam.shake(2, 0.15); Parts.debris(b.x + b.w / 2, b.y + b.h, 6, '#8a8a8a'); }
        b.life = 0; Parts.spark(b.x + b.w / 2, b.y + b.h / 2, 4, b.col); continue;
      }
      if (b.friendly) {
        if (this.boss instanceof Leviathan && this.boss.awake && !this.boss.dying && this.boss.hitEngine(b, b.dmg)) { if (!b.pierce) { b.life = 0; continue; } }
        for (const e of this.ents) {
          if (!e.hittable || e.dead || b.hit.has(e) || !overlap(b, e)) continue;
          b.hit.add(e); e.hurt(b.dmg, sign(b.vx) || 1, 'shot'); if (!b.pierce) { b.life = 0; break; }
        }
      } else if (!p.dead && overlap(b, p)) {
        const blocked = p.shield && sign(b.x - p.cx) === p.face;
        p.hurt(b.dmg, b.x + b.w / 2);
        if (!b.ghost && (blocked || p.inv > 0.9)) { b.life = 0; Parts.spark(b.x, b.y, 4, b.col); }
      }
      if (b.y > lv.ph + 50 || b.x < this.lv.camLock ? false : false) b.life = 0;
      if (Math.abs(b.x - p.x) > 700) b.life = 0;
    }
    this.bullets = this.bullets.filter(b => b.life > 0);
  },
  draw() {
    const cam = Cam.get(); const lv = this.lv; const t = lv.time;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (WX.lv !== lv) WX.init(lv);
    g.clearRect(0, 0, W, H);
    ART.drawDecor(g, lv, cam, t, 'back');
    ART.drawTiles(g, lv, cam, t);
    ART.drawWetGround(g, lv, cam, t);
    if (ART.drawScorch) ART.drawScorch(g, lv, cam);
    LIFE.drawFlora(g, lv, cam, t);
    LIFE.drawCritters(g, cam, t);
    ART.drawDecor(g, lv, cam, t, 'mid');
    for (const e of this.ents) if (!e.dead && e.type !== 'boss' && !e.enemy && e.onScreen(cam)) e.draw(g, cam);
    for (const e of this.ents) if (!e.dead && e.enemy && e.onScreen(cam)) e.draw(g, cam);
    if (this.boss && !this.boss.dead) this.boss.draw(g, cam);
    ART.drawPlayer(g, this.player, cam);
    ART.drawDecor(g, lv, cam, t, 'front');
    // warnings
    for (const w of this.warnings) { const a = (Math.sin(w.t * 30) > 0 ? 0.35 : 0.15); g.fillStyle = 'rgba(' + w.col + ',' + a + ')'; g.fillRect(Math.round(w.x - cam.x), Math.round(w.y - cam.y), w.w, w.h); }
    // bullets
    for (const b of this.bullets) {
      if (b.friendly && (b.tracer || b.missile)) continue;
      const x = Math.round(b.x - cam.x), y = Math.round(b.y - cam.y);
      if (b.pillar || b.beam) { g.fillStyle = b.col; g.globalAlpha = 0.85; g.fillRect(x, y, b.w, b.h); g.globalAlpha = 1; g.fillStyle = '#fff'; if (b.pillar) g.fillRect(x + b.w / 2 - 2, y, 4, b.h); else g.fillRect(x, y + b.h / 2 - 1, b.w, 2); continue; }
      if (b.vine) { g.fillStyle = b.col; g.fillRect(x, y, b.w, b.h); g.fillStyle = '#8acb4a'; for (let i = 0; i < b.h; i += 6) g.fillRect(x + (i % 12 ? 2 : b.w - 5), y + i, 3, 3); continue; }
      if (b.spike) { g.fillStyle = b.col; g.beginPath(); g.moveTo(x, y + b.h); g.lineTo(x + b.w / 2, y); g.lineTo(x + b.w, y + b.h); g.fill(); continue; }
      g.fillStyle = b.col; g.fillRect(x, y, b.w, b.h); g.fillStyle = '#fff'; g.fillRect(x + 1, y + 1, Math.max(1, b.w - 3), Math.max(1, b.h - 3));
    }
    Parts.draw(g, cam);
    FX.drawWorld(g, cam);
    ART.drawWeather(g, lv.world, cam, t);
    // daylight / night ambient on the world, then the painted sky + landscape behind it
    const amb = ART.ambient(lv.world);
    if (amb) { const [mc, mx] = MASKC; mx.clearRect(0, 0, W, H); mx.drawImage(buf, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = amb; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-in'; g.drawImage(mc, 0, 0); }
    { const [bc, bx] = BGC; ART._inGame = true; ART._lift = clamp(lv.ph - H - cam.y, 0, 400) < 1 ? 70 : 70 - Math.min(70, (lv.ph - H - cam.y) * 0.15); ART.drawBg(bx, lv.world, cam.x, t); ART._inGame = false; g.globalCompositeOperation = 'destination-over'; g.drawImage(bc, 0, 0); g.globalCompositeOperation = 'source-over'; }
    // lights
    g.globalCompositeOperation = 'lighter';
    for (const e of this.ents) if (!e.dead && e.onScreen(cam)) e.light(g, cam);
    ART.playerLight(g, this.player, cam);
    for (const b of this.bullets) if (!b.pillar && !b.beam && !b.vine && !(b.friendly && (b.tracer || b.missile))) glowDot(g, b.x + b.w / 2 - cam.x, b.y + b.h / 2 - cam.y, b.tracer ? 7 : 10, b.friendly ? (b.tracer || b.missile ? '255,200,120' : '120,240,255') : '255,120,80', 0.4);
    Parts.glow(g, cam); FX.drawLights(g, cam); ART.lavaGlow(g, lv, cam); ART.decorLights(g, lv, cam, t); LIFE.drawGlow(g, cam, t); ART.nightLamp(g, this.player, cam, lv);
    g.globalCompositeOperation = 'source-over';
    // atmosphere: reflections of the finished frame in puddles, then fog, rain, bloom & grain
    ART.drawPuddles(g, lv, cam, t);
    ART.drawFog(g, lv, cam, t);
    LIFE.drawLeaves(g, cam, t);
    ART.drawFront(g, lv, cam, t);
    ART.drawRain(g, cam, t);
    ART.postFX(g, lv, t);
    ART.drawVignette(g, lv.wd.pal);
    if (this.flash > 0 && Save.settings.flashes) { g.fillStyle = 'rgba(255,255,255,' + (this.flash * 1.6) + ')'; g.fillRect(0, 0, W, H); }
    if (this.player.dead) { g.fillStyle = 'rgba(0,0,0,' + Math.min(0.7, this.player.deadT * 0.5) + ')'; g.fillRect(0, 0, W, H); }
    if (this.fade > 0) { g.fillStyle = 'rgba(0,0,0,' + this.fade + ')'; g.fillRect(0, 0, W, H); }
    if (this.ending) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 0, W, H); }
  },
  drawUI() {
    const p = this.player, st = p.st, cam = Cam.get();
    Parts.drawText(cam);
    // HUD
    UI.panel(6, 6, 132, 36, 'rgba(8,12,18,0.72)', 'rgba(226,68,46,0.35)', 5); UI.rect(6, 9, 2, 30, '#e2442e');
    UI.text('MK-' + Save.data.phase, 12, 15, 8, Save.data.phase >= 5 ? '#ffd45c' : '#8ef', 'left', 800);
    UI.bar(36, 10, 96, 9, p.hp / st.maxHp, p.hp / st.maxHp < 0.3 ? '#ff5a4a' : '#7fe08a');
    UI.text(Math.ceil(p.hp) + '/' + st.maxHp, 84, 14.6, 6.5, '#fff', 'center', 'mono');
    UI.bar(36, 22, 96, 6, p.en / st.maxEn, '#5ad8ff');
    for (let i = 0; i < st.kitsMax; i++) UI.rect(12 + i * 9, 32, 7, 7, i < p.kits ? '#7fffa0' : 'rgba(120,140,150,0.4)', null, 1.5);
    UI.text(Input.label('repair'), 12 + st.kitsMax * 9 + 2, 35.5, 6, '#9ab', 'left', 600);
    // fragments
    if (this.li < 5) for (let i = 0; i < 3; i++) UI.rect(108 + i * 9, 32, 7, 7, this.fragState[i] ? '#6ff0ff' : 'rgba(80,110,130,0.5)', null, 1);
    // materials (right)
    UI.text(L(WORLDS[this.wi].name) + ' · ' + (this.li < 5 ? T('level') + ' ' + (this.li + 1) : T('boss')), W - 8, 24, 6.5, 'rgba(200,230,240,0.7)', 'right', 600);
    // boss bar
    const b = this.boss; if (b && b.awake && !b.dead) {
      UI.rect(90, H - 20, 300, 12, 'rgba(10,6,10,0.75)', 'rgba(255,120,120,0.4)', 3); UI.rect(92, H - 18, 296 * clamp(b.hp / b.maxHp, 0, 1), 8, b.phase2 ? '#ff4a5a' : '#ff8a5a', null, 2);
      UI.text(L(b.def.name), 240, H - 26, 8, '#ffd0d0', 'center', 800);
    }
    // prompt
    if (this.prompt) { const pr = this.prompt; UI.text(pr.text, pr.x - cam.x, pr.y - cam.y, 6.5, '#fff', 'center', 700); this.prompt = null; }
    // toasts
    this.toasts.forEach((t, i) => { const a = Math.min(1, t.t * 2); vctx.globalAlpha = a; UI.text(t.text, W / 2, 50 + i * 13, 9, t.col, 'center', 800); vctx.globalAlpha = 1; });
    // tutorial
    if (this.tutorial && this.tutorial < 26) {
      const k = this.tutorial; const tips = [[0, 6, Input.label('left') + ' ' + Input.label('right') + ' · ' + T('tipMove')], [3, 11, Input.label('jump') + ' · ' + T('tipJump')], [8, 16, Input.label('attack') + ' · ' + T('tipAttack')], [12, 20, L({ fr: 'Souris : viser · Clic G : tirer · Molette / Clic D : armes', en: 'Mouse: aim · L-Click: shoot · Wheel / R-Click: weapons' })], [17, 25, Input.label('repair') + ' · ' + T('tipRepair')]];
      let y = H - 40; for (const [a, z, s] of tips) if (k > a && k < z) { vctx.globalAlpha = Math.min(1, (k - a) * 2, (z - k) * 2); UI.rect(W / 2 - 90, y - 8, 180, 16, 'rgba(6,14,20,0.7)', 'rgba(140,220,235,0.3)', 4); UI.text(s, W / 2, y, 8, '#dff', 'center', 700); vctx.globalAlpha = 1; y -= 20; }
    }
    if (this.player.dead && this.player.deadT > 0.4) UI.text(T('destroyed'), W / 2, H / 2, 16, '#ff7a6a', 'center', 900);
    if (Save.settings.assist) UI.text(T('assistOn'), 8, H - 8, 6, 'rgba(160,220,230,0.6)', 'left', 600);
  }
};
function rankMax(a, b) { const o = ['C', 'B', 'A', 'S']; if (!a) return b; return o.indexOf(a) > o.indexOf(b) ? a : b; }
function unlockAch(id) { const d = Save.data; if (d.achievements[id]) return; d.achievements[id] = 1; const a = ACHIEVEMENTS.find(x => x.id === id); if (a) { if (G.lv) G.toast('★ ' + L(a.name), '#ffd45c'); Audio2.sfx('upgrade'); } }
function checkFragAch() {
  const d = Save.data; let total = 0;
  for (let w = 0; w < 8; w++) { let n = 0; for (let l = 0; l < 5; l++) n += (d.fragments[w + '-' + l] || []).filter(Boolean).length; total += n; if (n >= 15) unlockAch('frag15'); }
  if (total >= 60) unlockAch('frag'); if (d.stats.kills >= 300) unlockAch('kills');
  return total;
}
function worldFrags(w) { let n = 0; for (let l = 0; l < 5; l++) n += (Save.data.fragments[w + '-' + l] || []).filter(Boolean).length; return n; }

ART.vigCache = null;
ART.drawVignette = function (ctx, pal) {
  if (!ART.vigCache) { const [c, x] = makeCanvas(W, H); const gr = x.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); ART.vigCache = c; }
  const gr = ctx.createLinearGradient(0, H - 60, 0, H); gr.addColorStop(0, 'rgba(' + pal.mist + ',0)'); gr.addColorStop(1, 'rgba(' + pal.mist + ',0.10)'); ctx.fillStyle = gr; ctx.fillRect(0, H - 60, W, 60);
  ctx.drawImage(ART.vigCache, 0, 0);
};

const MASKC = makeCanvas(W, H), BGC = makeCanvas(W, H);
