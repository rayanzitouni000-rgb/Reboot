// ============================================================
// scenes & menus
// ============================================================
const Menu = {
  make(items, o) { return Object.assign({ items, idx: 0, rects: [], hover: -1 }, o || {}); },
  update(m, horiz) {
    const n = m.items.length; if (!n) return null;
    const prev = horiz ? 'left' : 'up', next = horiz ? 'right' : 'down';
    const step = d => { let k = m.idx; for (let i = 0; i < n; i++) { k = (k + d + n) % n; if (!m.items[k].skip) break; } if (k !== m.idx) { m.idx = k; Audio2.sfx('menu'); } };
    if (Input.hit(prev)) step(-1); if (Input.hit(next)) step(1);
    // mouse
    const mx = Input.mouse.x, my = Input.mouse.y;
    if (Input.mouse.moved || Input.mouse.clicked) m.rects.forEach((r, i) => { if (r && mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h && !m.items[i].skip) { m.idx = i; } });
    if (Input.hit('confirm')) return m.items[m.idx];
    if (Input.mouse.clicked) { const r = m.rects[m.idx]; if (r && mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) return m.items[m.idx]; }
    return null;
  },
  // military console look: a backing panel, each line on its own plate, the selected one
  // slides out with a yellow edge and a chevron
  draw(m, x, y, o) {
    o = o || {}; const lh = o.lh || 16, size = o.size || 9, w = o.w || 150; m.rects = [];
    const live = m.items.filter(it => !it.skip).length;
    if (o.panel !== false && live > 1) UI.panel(x - w / 2 - 8, y - lh / 2 - 6, w + 16, m.items.length * lh + 10, 'rgba(8,12,18,0.62)', 'rgba(226,68,46,0.22)', 5);
    m.items.forEach((it, i) => {
      const yy = y + i * lh; const sel = i === m.idx;
      if (it.skip) { m.rects.push(null); return; }
      const r = { x: x - w / 2, y: yy - lh / 2 + 1, w, h: lh - 2 }; m.rects.push(r);
      const off = sel ? 3 : 0;
      UI.panel(r.x + off, r.y, r.w, r.h, sel ? 'rgba(226,68,46,0.16)' : 'rgba(20,28,38,0.55)', sel ? 'rgba(226,68,46,0.85)' : 'rgba(150,180,200,0.18)', 3);
      if (sel) { UI.rect(r.x + off, r.y, 2.5, r.h, '#e2442e'); UI.text('›', r.x + off + 8, yy + 0.2, size + 2, '#e2442e', 'center', 800, false); }
      UI.text((it.label instanceof Function ? it.label() : it.label), x + off, yy + 0.5, size, it.disabled ? 'rgba(160,180,190,0.45)' : sel ? '#ffffff' : (it.col || '#c8dbe2'), 'center', sel ? 800 : 600);
    });
  }
};

const Scenes = {
  cur: null, name: '', t: 0,
  go(name, arg) { const s = SCENES[name]; if (!s) return; if (name !== 'play' && name !== 'settings' && typeof WX !== 'undefined') WX.silence(); this.name = name; this.cur = s; this.t = 0; if (s.enter) s.enter(arg); },
  update(dt) { this.t += dt; if (this.cur && this.cur.update) this.cur.update(dt); },
  draw() { if (this.cur && this.cur.draw) this.cur.draw(); }
};

function backdrop(wi, t, dim) {
  g.setTransform(1, 0, 0, 1, 0, 0); ART.drawBg(g, wi, t * 18, t);
  g.fillStyle = 'rgba(4,10,14,' + (dim == null ? 0.35 : dim) + ')'; g.fillRect(0, 0, W, H);
}
function blit() { vctx.setTransform(1, 0, 0, 1, 0, 0); vctx.fillStyle = '#000'; vctx.fillRect(0, 0, view.width, view.height); vctx.imageSmoothingEnabled = false; vctx.drawImage(buf, Screen.ox, Screen.oy, W * Screen.scale, H * Screen.scale); }
function openBuy() { try { window.open(CONFIG.buyUrl, '_blank', 'noopener'); } catch (e) {} }
function hasSave() { return !!(Save.data && (Save.data.introSeen || Object.keys(Save.data.levels).length)); }
function fmtTime(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function costText(cost) { return Object.entries(cost).map(([m, n]) => ({ m, n, ok: (Save.data.mats[m] || 0) >= n })); }
function canPay(cost) { return Object.entries(cost).every(([m, n]) => (Save.data.mats[m] || 0) >= n); }
function pay(cost) { for (const [m, n] of Object.entries(cost)) Save.data.mats[m] -= n; }
function drawCost(cost, x, y, size) { let xx = x; for (const c of costText(cost)) { UI.rect(xx, y - 3, 6, 6, MAT[c.m].col, null, 1); xx += 8; const s = String(c.n); UI.text(s, xx, y, size || 7, c.ok ? '#dff' : '#ff7a6a', 'left', 700); xx += UI.width(s, size || 7, 700) + 6; } return xx; }

const SCENES = {};

// ---------------- language (first launch) ----------------
SCENES.lang = {
  enter() { this.m = Menu.make([{ label: 'Français', v: 'fr' }, { label: 'English', v: 'en' }]); this.m.idx = Save.settings.lang === 'fr' ? 0 : 1; },
  update() { const r = Menu.update(this.m); if (r) { Save.settings.lang = r.v; Save.settings.azerty = r.v === 'fr'; Save.write(); Audio2.sfx('select'); Scenes.go('title'); } },
  draw() { backdrop(0, Scenes.t, 0.5); blit(); UI.begin(); UI.text('REBOOT', W / 2, 70, 34, '#e8f8ff', 'center', 900); UI.text('Langue / Language', W / 2, 120, 10, '#9cc', 'center'); Menu.draw(this.m, W / 2, 150, { w: 140 }); UI.end(); }
};

// ---------------- title ----------------
SCENES.title = {
  enter() {
    const items = [];
    if (hasSave()) items.push({ label: () => T('cont'), act: 'cont' });
    items.push({ label: () => T('newGame'), act: 'new' }, { label: () => T('settings'), act: 'set' }, { label: () => T('achievements'), act: 'ach' });
    if (!CONFIG.full) items.push({ label: () => T('getFull'), act: 'buy', col: '#ffd45c' });
    this.m = Menu.make(items); this.confirm = null; Audio2.playMusic('menu');
  },
  update(dt) {
    if (this.confirm) { const r = Menu.update(this.confirm); if (r) { if (r.v) this.newGame(); this.confirm = null; } if (Input.hit('back')) this.confirm = null; return; }
    const r = Menu.update(this.m); if (!r) return; Audio2.sfx('select');
    if (r.act === 'cont') Scenes.go(Save.data.introSeen ? 'hub' : 'intro');
    if (r.act === 'new') { if (hasSave()) this.confirm = Menu.make([{ label: () => T('no'), v: false }, { label: () => T('yes'), v: true }]); else this.newGame(); }
    if (r.act === 'set') Scenes.go('settings', 'title'); if (r.act === 'ach') Scenes.go('achievements'); if (r.act === 'buy') openBuy();
  },
  newGame() { const keep = Save.data ? { achievements: Save.data.achievements, endingsSeen: Save.data.endingsSeen } : {}; Save.data = Save.newGame(0); Object.assign(Save.data, keep.achievements ? { achievements: keep.achievements } : {}, keep.endingsSeen ? { endingsSeen: keep.endingsSeen } : {}); Save.write(); Scenes.go('intro'); },
  draw() {
    const t = Scenes.t; backdrop(0, t, 0.15);
    // ground strip + tiny robot (the reference: small figure, monumental world)
    g.fillStyle = '#0a161c'; g.fillRect(0, 222, W, 48); g.fillStyle = '#1d3a44'; g.fillRect(0, 222, W, 2);
    drawRobot(g, 232, 202, { face: 1, phase: 1, t, pose: 'idle' }); glowDot(g, 237, 205, 10, '110,240,255', 0.4);
    blit(); UI.begin();
    const gl = Math.sin(t * 13) > 0.96 ? rnd(-2, 2) : 0;
    UI.text('REBOOT', W / 2 + gl, 58, 44, '#e8f8ff', 'center', 900);
    UI.text(T('subtitle'), W / 2, 88, 10, '#7fe8f5', 'center', 700);
    Menu.draw(this.m, W / 2, 118, { w: 160, lh: 17 });
    UI.text((CONFIG.full ? '' : 'DEMO · ') + 'gamesffun · v1.0', W - 6, H - 6, 6, 'rgba(180,220,230,0.5)', 'right');
    if (this.confirm) { UI.rect(130, 90, 220, 90, 'rgba(6,14,20,0.95)', 'rgba(140,220,235,0.5)', 6); UI.text(T('confirmNew'), W / 2, 112, 9, '#fff', 'center', 700); Menu.draw(this.confirm, W / 2, 140, { w: 120 }); }
    UI.end();
  }
};

// ---------------- intro ----------------
SCENES.intro = {
  enter() { this.i = 0; this.ct = 0; Audio2.playMusic('end'); },
  update(dt) {
    this.ct += dt;
    if (Input.hit('confirm') || Input.mouse.clicked || Input.hit('attack')) { if (this.ct < 1) this.ct = 1.5; else { this.i++; this.ct = 0; Audio2.sfx('menu'); } }
    if (Input.hit('back')) this.i = INTRO.length;
    if (this.i >= INTRO.length) { Save.data.introSeen = true; Save.write(); Scenes.go('hub'); }
  },
  draw() {
    const t = Scenes.t; backdrop(0, t * 0.3, 0.55 + Math.max(0, 0.4 - t * 0.1));
    g.fillStyle = '#0a161c'; g.fillRect(0, 222, W, 48);
    const boot = Math.min(1, t / 6); const blink = (Math.sin(t * 9) > 0.3 || t > 5);
    drawRobot(g, 235, 202 + (t < 3 ? 2 : 0), { face: 1, phase: 1, t: t > 4 ? t : 0, pose: 'idle', hurt: !blink }); if (blink) glowDot(g, 240, 205, 12 * boot, '110,240,255', 0.6);
    blit(); UI.begin();
    const s = L(INTRO[Math.min(this.i, INTRO.length - 1)]); const n = Math.floor(this.ct * 40);
    UI.rect(60, 40, 360, 70, 'rgba(4,10,14,0.7)', 'rgba(110,240,255,0.3)', 6);
    UI.wrap(s.slice(0, n), W / 2, 62, 330, 10, '#cff', 15, 'center');
    UI.text('▶ ' + T('continueKey') + '   ·   ' + T('esc') + ' ' + T('skip'), W / 2, H - 10, 6.5, 'rgba(180,220,230,0.6)', 'center');
    UI.end();
  }
};

// ---------------- hub / workshop ----------------
SCENES.hub = {
  enter() { this.tab = 0; this.sel = 0; this.msg = null; Audio2.playMusic('hub'); this.tabs = ['rebuild', 'recycle', 'archives', 'play']; Save.write(); },
  tier() { const n = Object.keys(Save.data.bosses).length; return n < 2 ? 0 : n < 5 ? 1 : 2; },
  list() {
    if (this.tab === 0) return UPGRADES; if (this.tab === 1) return RECIPES; if (this.tab === 2) return WORLDS; return [];
  },
  update(dt) {
    if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
    if (Input.hit('left')) { this.tab = (this.tab + 3) % 4; this.sel = 0; Audio2.sfx('menu'); }
    if (Input.hit('right')) { this.tab = (this.tab + 1) % 4; this.sel = 0; Audio2.sfx('menu'); }
    const L2 = this.list(); const n = this.tab === 3 ? 1 : L2.length;
    if (Input.hit('up')) { this.sel = (this.sel + n - 1) % n; Audio2.sfx('menu'); }
    if (Input.hit('down')) { this.sel = (this.sel + 1) % n; Audio2.sfx('menu'); }
    // mouse: tabs & rows
    const mx = Input.mouse.x, my = Input.mouse.y; let clickedRow = false;
    if (Input.mouse.clicked) {
      for (let i = 0; i < 4; i++) { const x = 182 + i * 72; if (mx > x && mx < x + 68 && my > 30 && my < 46) { this.tab = i; this.sel = 0; Audio2.sfx('menu'); return; } }
      if (this.rows) this.rows.forEach((r, i) => { if (mx > r.x && mx < r.x + r.w && my > r.y && my < r.y + r.h) { if (this.sel === i) clickedRow = true; this.sel = i; } });
      if (this.playBtn && mx > this.playBtn.x && mx < this.playBtn.x + this.playBtn.w && my > this.playBtn.y && my < this.playBtn.y + this.playBtn.h) { Scenes.go('map'); return; }
      if (this.backBtn && mx > this.backBtn.x && mx < this.backBtn.x + this.backBtn.w && my > this.backBtn.y && my < this.backBtn.y + this.backBtn.h) { Scenes.go('title'); return; }
    }
    if (Input.hit('back')) { Scenes.go('title'); return; }
    if (Input.hit('confirm') || clickedRow) this.act();
  },
  act() {
    const d = Save.data;
    if (this.tab === 3) { Scenes.go('map'); return; }
    if (this.tab === 0) {
      const u = UPGRADES[this.sel]; const lvl = d.upgrades[u.id] || 0;
      if (lvl >= u.max) return; if (u.req && !d.abilities[u.req]) { Audio2.sfx('deny'); this.msg = { text: T('needs') + ' ' + L(ABILITIES[u.req].name), t: 2 }; return; }
      const cost = u.cost[lvl]; if (!canPay(cost)) { Audio2.sfx('deny'); this.msg = { text: T('notEnough'), t: 1.5 }; return; }
      pay(cost); d.upgrades[u.id] = lvl + 1; Audio2.sfx('upgrade'); this.msg = { text: T('upgraded') + ' : ' + L(u.name), t: 2, ok: true }; this.flash = 0.4;
      if (UPGRADES.every(x => (d.upgrades[x.id] || 0) >= x.max)) unlockAch('allup');
      Save.write();
    }
    if (this.tab === 1) { const r = RECIPES[this.sel]; if (!canPay(r.from)) { Audio2.sfx('deny'); this.msg = { text: T('notEnough'), t: 1.5 }; return; } pay(r.from); for (const [m, n] of Object.entries(r.to)) d.mats[m] += n; Audio2.sfx('pickup'); Save.write(); }
  },
  draw() {
    const t = Scenes.t; const tier = this.tier(); const d = Save.data;
    // workshop backdrop
    g.setTransform(1, 0, 0, 1, 0, 0);
    const bgc = ['#1a1612', '#121a22', '#0c1622'][tier]; g.fillStyle = bgc; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) { g.fillStyle = ['#241e18', '#18222c', '#122030'][tier]; g.fillRect(i * 44 + 4, 20, 36, 180); }
    if (tier === 0) { g.fillStyle = '#3a2a1c'; for (let i = 0; i < 30; i++) g.fillRect((i * 53) % W, 190 + (i * 7) % 20, 10, 4); g.fillStyle = 'rgba(255,170,80,0.12)'; g.fillRect(40, 0, 3, 200); }
    if (tier >= 1) { g.fillStyle = 'rgba(110,240,255,0.12)'; for (let i = 0; i < 6; i++) g.fillRect(20 + i * 80, 30, 50, 2); }
    if (tier === 2) { g.fillStyle = 'rgba(110,240,255,0.22)'; for (let i = 0; i < 10; i++) g.fillRect(i * 48, 205, 30, 1); g.fillStyle = 'rgba(255,212,92,0.15)'; g.fillRect(0, 0, W, 2); }
    g.fillStyle = ['#2a2018', '#1e2a34', '#182a3a'][tier]; g.fillRect(0, 205, W, 65); g.fillStyle = ['#4a3a2a', '#3a5060', '#4a7a90'][tier]; g.fillRect(0, 205, W, 2);
    // repair bay frame around robot
    g.fillStyle = '#2a3036'; g.fillRect(36, 60, 6, 145); g.fillRect(126, 60, 6, 145); g.fillRect(36, 56, 96, 6); g.fillStyle = 'rgba(110,240,255,0.1)'; g.fillRect(42, 62, 84, 143);
    // assistants
    for (let i = 0; i < Math.min(3, Object.keys(d.bosses).length); i++) { const ax = 150 + i * 14, ay = 190 + Math.sin(t * 2 + i) * 2; g.fillStyle = '#5a6a74'; g.fillRect(ax, ay, 8, 8); g.fillStyle = '#6ff0ff'; g.fillRect(ax + 2, ay + 2, 2, 1); g.fillRect(ax + 5, ay + 2, 1, 1); }
    blit(); UI.begin();
    ART.drawRobotBig(vctx, 84, 140, 5, d.phase, t, d.abilities);
    if (this.flash) { this.flash = Math.max(0, this.flash - 1 / 60); UI.rect(42, 62, 84, 143, 'rgba(200,255,255,' + this.flash + ')'); }
    UI.text(T('workshop'), 84, 16, 12, '#e8f8ff', 'center', 900);
    UI.text('R-01 · MK-' + d.phase + (d.ng ? '  ' + T('ngTag') : ''), 84, 32, 8, d.phase >= 5 ? '#ffd45c' : '#8ef', 'center', 800);
    // abilities icons
    const abl = Object.keys(ABILITIES).filter(a => d.abilities[a] && a !== 'jump');
    UI.text(T('abilities'), 84, 216, 7, '#9cc', 'center', 700);
    abl.forEach((a, i) => { const x = 10 + (i % 2) * 78, y = 226 + Math.floor(i / 2) * 7.5; UI.text('• ' + L(ABILITIES[a].name), x, y, 5.5, '#cff', 'left', 600); });
    // materials strip
    let mx = 172; MATS.forEach(m => { UI.rect(mx, 12, 6, 6, m.col, null, 1); UI.text(String(d.mats[m.id] || 0), mx + 8, 15.5, 6.5, '#dff', 'left', 700); mx += 38; });
    // tabs
    const names = [T('rebuild'), T('recycle'), T('archives'), T('play')];
    for (let i = 0; i < 4; i++) { const x = 182 + i * 72; const on = i === this.tab; UI.rect(x, 30, 68, 16, on ? 'rgba(110,240,255,0.2)' : 'rgba(10,20,26,0.7)', on ? 'rgba(110,240,255,0.7)' : 'rgba(110,160,180,0.3)', 3); UI.text(names[i], x + 34, 38.5, 7, on ? '#fff' : '#9bc', 'center', on ? 800 : 600); }
    UI.text('◀ ' + Input.label('left') + '   ' + Input.label('right') + ' ▶', 326, 52, 5.5, 'rgba(160,200,210,0.6)', 'center');
    UI.rect(176, 58, 298, 190, 'rgba(6,14,20,0.72)', 'rgba(110,160,180,0.3)', 5);
    this.rows = []; this.playBtn = null;
    if (this.tab === 0) {
      const per = 9; const start = clamp(this.sel - 4, 0, Math.max(0, UPGRADES.length - per));
      for (let k = 0; k < per && start + k < UPGRADES.length; k++) {
        const i = start + k, u = UPGRADES[i], y = 64 + k * 20, lvl = d.upgrades[u.id] || 0, sel = i === this.sel; const r = { x: 180, y, w: 290, h: 18 }; this.rows[i] = r;
        if (sel) UI.rect(r.x, r.y, r.w, r.h, 'rgba(110,240,255,0.12)', 'rgba(110,240,255,0.5)', 3);
        const locked = u.req && !d.abilities[u.req];
        UI.text(L(u.name), 186, y + 6, 7.5, locked ? '#789' : '#eaf', 'left', 700);
        for (let j = 0; j < u.max; j++) UI.rect(186 + j * 6, y + 11, 4, 4, j < lvl ? '#6ff0ff' : 'rgba(110,160,180,0.3)', null, 1);
        UI.text(L(u.desc), 210, y + 13, 5.5, '#9bc', 'left', 500);
        if (lvl >= u.max) UI.text(T('maxed'), 464, y + 9, 7, '#7fffa0', 'right', 800);
        else if (locked) UI.text('🔒 ' + L(ABILITIES[u.req].name), 464, y + 9, 6, '#a88', 'right', 600);
        else drawCost(u.cost[lvl], 330, y + 9, 6.5);
      }
      UI.text(Input.label('confirm') + ' · ' + T('build'), 325, 240, 6.5, 'rgba(180,220,230,0.7)', 'center');
    } else if (this.tab === 1) {
      UI.wrap(T('recycleHint'), 325, 70, 280, 7, '#9cc', 10, 'center');
      RECIPES.forEach((rc, i) => { const y = 88 + i * 20, sel = i === this.sel; const r = { x: 180, y, w: 290, h: 18 }; this.rows[i] = r; if (sel) UI.rect(r.x, r.y, r.w, r.h, 'rgba(110,240,255,0.12)', 'rgba(110,240,255,0.5)', 3); const xe = drawCost(rc.from, 196, y + 9, 7); UI.text('→', xe + 6, y + 9, 8, '#8ef', 'left', 800); const [m, n] = Object.entries(rc.to)[0]; UI.rect(xe + 22, y + 6, 6, 6, MAT[m].col, null, 1); UI.text(n + ' ' + L(MAT[m].name), xe + 31, y + 9, 7, canPay(rc.from) ? '#fff' : '#789', 'left', 700); });
    } else if (this.tab === 2) {
      const w = this.sel; const wd = WORLDS[w]; const nf = worldFrags(w);
      WORLDS.forEach((wd2, i) => { const x = 184 + i * 36, y = 64; const r = { x, y, w: 34, h: 14 }; this.rows[i] = r; UI.rect(x, y, 34, 14, i === w ? 'rgba(110,240,255,0.2)' : 'rgba(10,20,26,0.7)', i === w ? 'rgba(110,240,255,0.7)' : 'rgba(110,160,180,0.3)', 3); UI.text(String(i + 1), x + 17, y + 7.5, 7, '#cff', 'center', 700); });
      UI.text(L(wd.name) + ' — ' + T('fragments') + ' ' + nf + '/15', 325, 90, 8, '#eaf', 'center', 800);
      const th = [3, 8, 13]; let y = 104;
      LOGS[w].forEach((lg, i) => { if (nf >= th[i]) y = UI.wrap('▸ ' + L(lg), 186, y + 4, 280, 6.8, '#cff', 10) + 2; else { UI.text('▸ ??? (' + th[i] + ' ' + T('fragments').toLowerCase() + ')', 186, y + 4, 6.8, '#567', 'left'); y += 16; } });
      UI.text('▲▼ ' + T('world'), 325, 240, 6, 'rgba(180,220,230,0.6)', 'center');
    } else {
      const nb = Object.keys(d.bosses).length; UI.text(T('map'), 325, 80, 10, '#eaf', 'center', 800);
      const lw = d.unlocked.w; UI.text(T('world') + ' ' + (lw + 1) + ' · ' + L(WORLDS[lw].name), 325, 100, 8, '#9cc', 'center', 700);
      this.playBtn = { x: 255, y: 140, w: 140, h: 26 }; UI.rect(255, 140, 140, 26, 'rgba(110,240,255,0.25)', 'rgba(110,240,255,0.9)', 5); UI.text(T('play'), 325, 153.5, 10, '#fff', 'center', 900);
      UI.text(T('bosses') === 'bosses' ? '' : '', 325, 180, 7, '#9cc', 'center'); UI.text(T('boss') + ' : ' + nb + '/8', 325, 186, 7, '#9cc', 'center', 600);
    }
    this.backBtn = { x: 6, y: 250, w: 50, h: 14 }; UI.text('◀ ' + T('back'), 10, 257, 6.5, 'rgba(180,220,230,0.7)', 'left', 600);
    if (this.msg) UI.text(this.msg.text, 325, 228, 8, this.msg.ok ? '#7fffa0' : '#ff8a7a', 'center', 800);
    UI.end();
  }
};

// ---------------- map ----------------
SCENES.map = {
  enter() { const u = Save.data.unlocked; this.w = (Save.data.lastLevel && Save.data.lastLevel.w <= u.w) ? Save.data.lastLevel.w : u.w; this.l = this.w === u.w ? u.l : 0; this.focus = 1; Audio2.playMusic('hub'); },
  avail(w, l) { const u = Save.data.unlocked; if (!CONFIG.full && w > 0) return false; return w < u.w || (w === u.w && l <= u.l); },
  update(dt) {
    if (Input.hit('back')) { if (this.focus === 1) this.focus = 0; else Scenes.go('hub'); Audio2.sfx('menu'); return; }
    if (this.focus === 0) {
      if (Input.hit('left')) { this.w = (this.w + 7) % 8; Audio2.sfx('menu'); } if (Input.hit('right')) { this.w = (this.w + 1) % 8; Audio2.sfx('menu'); }
      if (Input.hit('confirm') || Input.hit('down')) { if (this.avail(this.w, 0)) { this.focus = 1; this.l = 0; Audio2.sfx('select'); } else if (!CONFIG.full && this.w > 0 && Input.hit('confirm')) openBuy(); else Audio2.sfx('deny'); }
    } else {
      if (Input.hit('left')) { this.l = (this.l + 5) % 6; Audio2.sfx('menu'); } if (Input.hit('right')) { this.l = (this.l + 1) % 6; Audio2.sfx('menu'); }
      if (Input.hit('up')) { this.focus = 0; Audio2.sfx('menu'); }
      if (Input.hit('confirm')) this.launch();
    }
    if (Input.mouse.clicked) {
      const mx = Input.mouse.x, my = Input.mouse.y;
      for (let i = 0; i < 8; i++) { const x = 30 + i * 56, y = 46; if (mx > x - 20 && mx < x + 20 && my > y - 14 && my < y + 14) { if (this.w === i && this.avail(i, 0)) this.focus = 1; this.w = i; this.l = 0; Audio2.sfx('menu'); if (!CONFIG.full && i > 0 && this.w === i) { } return; } }
      for (let i = 0; i < 6; i++) { const x = 70 + i * 68, y = 150; if (mx > x - 26 && mx < x + 26 && my > y - 18 && my < y + 18) { if (this.l === i && this.focus === 1) this.launch(); this.l = i; this.focus = 1; Audio2.sfx('menu'); return; } }
      if (this.buyBtn && mx > this.buyBtn.x && mx < this.buyBtn.x + this.buyBtn.w && my > this.buyBtn.y && my < this.buyBtn.y + this.buyBtn.h) openBuy();
      if (mx < 60 && my > 245) Scenes.go('hub');
    }
  },
  launch() { if (!this.avail(this.w, this.l)) { Audio2.sfx('deny'); return; } Audio2.sfx('select'); G.start(this.w, this.l); Scenes.go('play'); },
  draw() {
    const t = Scenes.t; backdrop(this.w, t, 0.45); blit(); UI.begin(); const d = Save.data;
    UI.text(T('map'), W / 2, 14, 11, '#e8f8ff', 'center', 900);
    // world nodes
    for (let i = 0; i < 8; i++) {
      const x = 30 + i * 56, y = 46; const open = this.avail(i, 0); const sel = i === this.w; const beaten = d.bosses[WORLDS[i].boss];
      if (i < 7) UI.rect(x + 14, y - 1, 28, 2, open && this.avail(i + 1, 0) ? 'rgba(110,240,255,0.6)' : 'rgba(80,100,110,0.4)');
      UI.rect(x - 14, y - 12, 28, 24, sel ? 'rgba(110,240,255,0.25)' : 'rgba(6,14,20,0.8)', sel ? (this.focus === 0 ? '#fff' : 'rgba(110,240,255,0.8)') : 'rgba(110,160,180,0.35)', 4);
      UI.text(open ? String(i + 1) : '🔒', x, y + 0.5, open ? 10 : 8, beaten ? '#7fffa0' : open ? '#fff' : '#678', 'center', 800);
    }
    const wd = WORLDS[this.w]; const wOpen = this.avail(this.w, 0);
    UI.text(L(wd.name), W / 2, 76, 12, '#fff', 'center', 900); UI.text(L(wd.desc) + '  ·  ' + T('fragments') + ' ' + worldFrags(this.w) + '/15  ·  ' + T('boss') + ' : ' + L(BOSSES[wd.boss].name), W / 2, 92, 7, '#9cc', 'center', 600);
    this.buyBtn = null;
    if (!CONFIG.full && this.w > 0) {
      UI.text(T('fullOnly'), W / 2, 130, 11, '#ffd45c', 'center', 900); this.buyBtn = { x: W / 2 - 70, y: 145, w: 140, h: 22 };
      UI.rect(W / 2 - 70, 145, 140, 22, 'rgba(255,212,92,0.2)', '#ffd45c', 5); UI.text(T('getFull'), W / 2, 156.5, 8.5, '#fff', 'center', 800);
    } else if (!wOpen) { UI.text('🔒 ' + T('lockedWorld'), W / 2, 150, 9, '#9ab', 'center', 700); }
    else for (let i = 0; i < 6; i++) {
      const x = 70 + i * 68, y = 150; const open = this.avail(this.w, i); const sel = i === this.l && this.focus === 1; const info = d.levels[this.w + '-' + i];
      UI.rect(x - 26, y - 18, 52, 36, sel ? 'rgba(110,240,255,0.25)' : 'rgba(6,14,20,0.8)', sel ? '#fff' : open ? 'rgba(110,240,255,0.5)' : 'rgba(80,100,110,0.4)', 5);
      UI.text(i < 5 ? String(i + 1) : '☠', x, y - 5, i < 5 ? 12 : 12, open ? (i === 5 ? '#ff8a7a' : '#fff') : '#567', 'center', 900);
      if (i < 5) { const fr = d.fragments[this.w + '-' + i] || []; for (let k = 0; k < 3; k++) UI.rect(x - 11 + k * 8, y + 8, 6, 5, fr[k] ? '#6ff0ff' : 'rgba(80,110,130,0.5)', null, 1); }
      if (info && info.rank) UI.text(info.rank, x + 20, y - 12, 7, info.rank === 'S' ? '#ffd45c' : '#cff', 'center', 900);
    }
    if (wOpen && (CONFIG.full || this.w === 0)) {
      const info = d.levels[this.w + '-' + this.l];
      UI.text((this.l < 5 ? T('level') + ' ' + (this.l + 1) : T('boss') + ' : ' + L(BOSSES[wd.boss].name)) + (info ? '  ·  ' + T('bestTime') + ' ' + fmtTime(info.best) + '  ·  ' + T('rank') + ' ' + info.rank : ''), W / 2, 196, 8, '#dff', 'center', 700);
      UI.text(Input.label('confirm') + ' · ' + T('play'), W / 2, 214, 7, 'rgba(180,220,230,0.7)', 'center', 600);
    }
    UI.text('◀ ' + T('back'), 10, 257, 6.5, 'rgba(180,220,230,0.7)', 'left', 600);
    UI.end();
  }
};

// ---------------- play ----------------
SCENES.play = {
  enter() { this.pause = null; this.inv = false; },
  update(dt) {
    if (this.pause) { this.updatePause(); return; }
    if (Input.hit('pause')) { this.openPause(); return; }
    if (this.inv) return;
    G.update(dt);
  },
  openPause() { this.pause = Menu.make([{ label: () => T('resume'), act: 'r' }, { label: () => T('restart'), act: 'restart' }, { label: () => T('settings'), act: 's' }, { label: () => T('quitHub'), act: 'hub' }]); Audio2.sfx('menu'); },
  updatePause() {
    const r = Menu.update(this.pause); if (Input.hit('pause') && !r) { this.pause = null; return; }
    if (!r) return; Audio2.sfx('select');
    if (r.act === 'r') this.pause = null;
    if (r.act === 'restart') { this.pause = null; G.start(G.wi, G.li); }
    if (r.act === 's') Scenes.go('settings', 'play');
    if (r.act === 'hub') { Save.write(); this.pause = null; Scenes.go('hub'); }
  },
  draw() {
    G.draw(); blit(); UI.begin(); G.drawUI();
    if (this.inv) drawInventory();
    if (this.pause) { UI.rect(0, 0, W, H, 'rgba(0,0,0,0.55)'); UI.text('PAUSE', W / 2, 70, 16, '#fff', 'center', 900); Menu.draw(this.pause, W / 2, 105, { w: 170, lh: 18 }); drawControlsHelp(W / 2, 190); }
    UI.end();
  }
};
SCENES.play.leave = () => {};

function drawInventory() {
  const d = Save.data, st = G.player.st;
  UI.rect(60, 30, 360, 210, 'rgba(4,10,14,0.92)', 'rgba(110,240,255,0.5)', 6);
  UI.text(T('inventory'), W / 2, 44, 11, '#fff', 'center', 900);
  UI.text(T('materials'), 80, 62, 8, '#8ef', 'left', 800);
  MATS.forEach((m, i) => { const y = 76 + i * 13; UI.rect(80, y - 3, 6, 6, m.col, null, 1); UI.text(L(m.name), 90, y, 7, '#dff', 'left', 600); UI.text(String(d.mats[m.id] || 0), 200, y, 7, '#fff', 'right', 800); UI.text(L(RARITY[m.rar]), 206, y, 5.5, '#789', 'left'); });
  UI.text(T('abilities'), 270, 62, 8, '#8ef', 'left', 800);
  Object.keys(ABILITIES).filter(a => d.abilities[a]).forEach((a, i) => { const y = 76 + i * 12; UI.text(L(ABILITIES[a].name), 270, y, 7, '#dff', 'left', 600); const k = ABILITIES[a].key; if (k) UI.text(Input.label(k), 400, y, 6.5, '#9bc', 'right', 700); });
  UI.text(T('integrity') + ' ' + st.maxHp + '  ·  ' + T('energy') + ' ' + st.maxEn + '  ·  ' + T('kits') + ' ' + G.player.kits + '/' + st.kitsMax, W / 2, 228, 7, '#9cc', 'center', 600);
}
function drawControlsHelp(x, y) {
  const acts = ['jump', 'attack', 'dash', 'shoot', 'grapple', 'shield', 'interact', 'repair'].filter(a => ['jump', 'attack', 'interact', 'repair'].includes(a) || Object.values(ABILITIES).some(b => b.key === a && Object.keys(Save.data.abilities).some(k => Save.data.abilities[k] && ABILITIES[k].key === a)));
  const parts = acts.map(a => Input.label(a) + ' ' + T('a_' + a));
  const half = Math.ceil(parts.length / 2);
  UI.text(parts.slice(0, half).join('   ·   '), x, y, 6.5, 'rgba(190,230,240,0.75)', 'center', 600);
  UI.text(parts.slice(half).join('   ·   '), x, y + 11, 6.5, 'rgba(190,230,240,0.75)', 'center', 600);
  UI.text(Input.label('left') + Input.label('right') + ' ' + T('tipMove'), x, y + 22, 6.5, 'rgba(190,230,240,0.6)', 'center', 600);
}

// ---------------- results ----------------
SCENES.results = {
  enter() { this.r = G.result; Audio2.playMusic('hub'); this.ct = 0; },
  update(dt) { this.ct += dt; if (this.ct > 0.8 && (Input.hit('confirm') || Input.mouse.clicked || Input.hit('back'))) { Audio2.sfx('select'); if (!CONFIG.full && this.r.wi === 0 && this.r.li === 5) Scenes.go('demoEnd'); else Scenes.go('hub'); } },
  draw() {
    const r = this.r; backdrop(r.wi, Scenes.t, 0.6); blit(); UI.begin();
    UI.text(r.boss ? T('bossDone') : T('levelDone'), W / 2, 34, 16, '#e8f8ff', 'center', 900);
    UI.text(L(WORLDS[r.wi].name) + ' · ' + (r.boss ? T('boss') : T('level') + ' ' + (r.li + 1)), W / 2, 54, 8, '#8ef', 'center', 700);
    const rows = [[T('time'), fmtTime(r.time) + '  (' + fmtTime(r.par) + ')', r.time <= r.par], [T('damage'), String(r.damage), r.damage <= 30]];
    if (!r.boss) rows.push([T('secrets'), r.frags + '/3', r.frags === 3]);
    rows.push([T('resources'), String(r.res), true], [T('score'), String(r.score), true]);
    rows.forEach(([k, v, ok], i) => { const y = 80 + i * 16; const show = this.ct > 0.2 + i * 0.15; if (!show) return; UI.text(k, 150, y, 8, '#9cc', 'left', 600); UI.text(v, 300, y, 8, ok ? '#fff' : '#ffb0a0', 'right', 800); });
    if (this.ct > 1.1) { UI.text(T('rank'), 370, 84, 8, '#9cc', 'center', 700); UI.text(r.rank, 370, 112, 34, r.rank === 'S' ? '#ffd45c' : r.rank === 'A' ? '#7fffa0' : '#cff', 'center', 900); }
    let x = 140; const ents = Object.entries(r.loot); if (ents.length) UI.text(T('materials'), W / 2, 176, 7, '#9cc', 'center', 700);
    x = W / 2 - ents.length * 22; ents.forEach(([m, n]) => { UI.rect(x, 186, 6, 6, MAT[m].col, null, 1); UI.text('+' + n, x + 8, 189, 7, '#fff', 'left', 700); x += 44; });
    if (this.ct > 0.8) UI.text('▶ ' + T('continueKey'), W / 2, 240, 8, '#cff', 'center', 700);
    UI.end();
  }
};

// ---------------- module / transformation ----------------
SCENES.module = {
  enter() { this.m = G.moduleInfo; this.ct = 0; Audio2.sfx('upgrade'); },
  update(dt) { this.ct += dt; if (this.ct > 1.8 && (Input.hit('confirm') || Input.mouse.clicked || Input.hit('attack'))) { Audio2.sfx('select'); Scenes.go('play'); SCENES.play.pause = null; } },
  draw() {
    G.draw(); blit(); UI.begin(); const m = this.m; const k = this.ct;
    UI.rect(0, 0, W, H, 'rgba(0,6,10,' + Math.min(0.85, k * 2) + ')');
    const ph = k < 1.1 ? m.oldPhase : m.phase; const flash = k > 0.9 && k < 1.3 ? (1 - Math.abs(k - 1.1) * 5) : 0;
    ART.drawRobotBig(vctx, W / 2, 112, 5, ph, Scenes.t, Save.data.abilities);
    if (flash > 0) UI.rect(0, 0, W, H, 'rgba(200,255,255,' + flash + ')');
    if (m.phase !== m.oldPhase && k > 1.2) UI.text(T('phase') + ' MK-' + m.phase, W / 2, 32, 16, m.phase >= 5 ? '#ffd45c' : '#8ef', 'center', 900);
    else UI.text(T('newModule'), W / 2, 32, 14, '#8ef', 'center', 900);
    if (k > 1.3) m.abilities.forEach((a, i) => { const y = 192 + i * 18; const ab = ABILITIES[a]; UI.text(L(ab.name) + (ab.key ? '  [' + Input.label(ab.key) + ']' : ''), W / 2, y, 9, '#fff', 'center', 800); UI.text(L(ab.desc || ''), W / 2, y + 9, 6.5, '#9cc', 'center', 600); });
    if (k > 1.8) UI.text('▶ ' + T('continueKey'), W / 2, H - 8, 7, '#cff', 'center', 700);
    UI.end();
  }
};

// ---------------- ending ----------------
SCENES.ending = {
  enter() { this.stage = 'choose'; this.m = Menu.make(ENDINGS.map(e => ({ label: () => L(e.name) + ' — ' + L(e.sub), e }))); this.slide = 0; this.ct = 0; Audio2.playMusic('end'); },
  update(dt) {
    this.ct += dt;
    if (this.stage === 'choose') { const r = Menu.update(this.m); if (r) { this.end = r.e; this.stage = 'text'; this.slide = 0; this.ct = 0; Audio2.sfx('select'); const d = Save.data; d.ending = r.e.id; d.endingsSeen = d.endingsSeen || []; if (!d.endingsSeen.includes(r.e.id)) d.endingsSeen.push(r.e.id); unlockAch('end'); if (d.endingsSeen.length >= 3) unlockAch('ends'); Save.write(); } return; }
    if (this.ct > 0.6 && (Input.hit('confirm') || Input.mouse.clicked)) {
      this.ct = 0; Audio2.sfx('menu');
      if (this.stage === 'text') { this.slide++; if (this.slide >= this.end.text.length) this.stage = 'credits'; }
      else if (this.stage === 'credits') { this.ngPlus(); }
    }
  },
  ngPlus() {
    const old = Save.data; const n = Save.newGame((old.ng || 0) + 1);
    n.upgrades = old.upgrades; n.mats = old.mats; n.achievements = old.achievements; n.endingsSeen = old.endingsSeen; n.introSeen = true; n.fragments = old.fragments; n.stats = old.stats; n.playTime = old.playTime;
    Save.data = n; Save.write(); Scenes.go('title');
  },
  draw() {
    const t = Scenes.t; backdrop(this.stage === 'choose' ? 7 : 0, t * 0.5, 0.55); g.fillStyle = '#0a161c'; g.fillRect(0, 222, W, 48);
    if (this.stage !== 'choose') { drawRobot(g, 230, 202, { face: 1, phase: 5, t, pose: 'idle', ab: Save.data.abilities }); glowDot(g, 235, 205, 14, '255,212,92', 0.5); }
    blit(); UI.begin();
    if (this.stage === 'choose') { UI.text('OMEGA', W / 2, 40, 18, '#ff8aaa', 'center', 900); UI.text(L({ fr: '« Que vas-tu faire du réseau, petit frère ? »', en: '"What will you do with the network, little brother?"' }), W / 2, 64, 8, '#fcd', 'center', 600); UI.text(T('choose'), W / 2, 92, 8, '#9cc', 'center', 700); Menu.draw(this.m, W / 2, 116, { w: 300, lh: 22, size: 8.5 }); }
    else if (this.stage === 'text') { UI.text(T('ending') + ' — ' + L(this.end.name), W / 2, 30, 12, '#ffd45c', 'center', 900); UI.rect(50, 60, 380, 90, 'rgba(4,10,14,0.7)', 'rgba(255,212,92,0.3)', 6); const s = L(this.end.text[this.slide]); UI.wrap(s.slice(0, Math.floor(this.ct * 45)), W / 2, 84, 350, 9.5, '#fff', 15, 'center'); UI.text('▶', W / 2, 166, 8, '#cff', 'center'); }
    else { UI.text('REBOOT', W / 2, 50, 30, '#e8f8ff', 'center', 900); UI.text(T('subtitle'), W / 2, 74, 9, '#7fe8f5', 'center', 700); UI.text(T('credits'), W / 2, 104, 9, '#fff', 'center', 700); UI.text(T('thanks'), W / 2, 124, 9, '#cff', 'center', 600); UI.text(T('ngplus'), W / 2, 150, 9, '#ffd45c', 'center', 800); UI.text(T('time') + ' ' + fmtTime(Save.data.playTime), W / 2, 168, 7, '#9cc', 'center'); UI.text('▶ ' + T('continueKey'), W / 2, 190, 7, '#cff', 'center'); }
    UI.end();
  }
};

// ---------------- demo end ----------------
SCENES.demoEnd = {
  enter() { this.m = Menu.make([{ label: () => T('getFull'), act: 'buy', col: '#ffd45c' }, { label: () => T('quitHub'), act: 'hub' }]); },
  update() { const r = Menu.update(this.m); if (r) { if (r.act === 'buy') openBuy(); else Scenes.go('hub'); } },
  draw() { backdrop(1, Scenes.t, 0.5); blit(); UI.begin(); UI.text(T('demoEnd'), W / 2, 50, 18, '#ffd45c', 'center', 900); UI.wrap(T('demoText'), W / 2, 84, 330, 9, '#dff', 14, 'center'); ART.drawRobotBig(vctx, W / 2, 140, 3, 3, Scenes.t, { cannon: true, arm2: true }); Menu.draw(this.m, W / 2, 196, { w: 190, lh: 20 }); UI.end(); }
};

// ---------------- achievements ----------------
SCENES.achievements = {
  update() { if (Input.hit('back') || Input.hit('confirm') || Input.mouse.clicked) Scenes.go('title'); },
  draw() {
    backdrop(2, Scenes.t, 0.6); blit(); UI.begin(); const d = Save.data || { achievements: {} };
    UI.text(T('achievements'), W / 2, 20, 12, '#fff', 'center', 900);
    ACHIEVEMENTS.forEach((a, i) => { const col = i % 2, row = Math.floor(i / 2); const x = 30 + col * 215, y = 40 + row * 30; const on = d.achievements && d.achievements[a.id]; UI.rect(x, y, 205, 26, on ? 'rgba(255,212,92,0.15)' : 'rgba(6,14,20,0.7)', on ? 'rgba(255,212,92,0.6)' : 'rgba(110,160,180,0.3)', 4); UI.text((on ? '★ ' : '☆ ') + L(a.name), x + 8, y + 9, 8, on ? '#ffd45c' : '#9ab', 'left', 800); UI.text(L(a.desc), x + 8, y + 19, 6.5, '#9cc', 'left', 500); });
    UI.text('◀ ' + T('back'), 10, 257, 6.5, 'rgba(180,220,230,0.7)', 'left', 600); UI.end();
  }
};

// ---------------- settings ----------------
SCENES.settings = {
  enter(from) {
    this.from = from || this.from || 'title'; this.rebind = false;
    const s = Save.settings; const pct = v => Math.round(v * 100) + ' %';
    this.m = Menu.make([
      { label: () => T('language') + ' : ' + (s.lang === 'fr' ? 'Français' : 'English'), act: 'lang' },
      { label: () => L({ fr: 'Luminosité', en: 'Brightness' }) + ' : ' + pct(s.bright == null ? 1 : s.bright), act: 'bright' },
      { label: () => T('sfx') + ' : ' + pct(s.sfx), act: 'sfx' },
      { label: () => T('layout') + ' : ' + (s.azerty ? 'AZERTY' : 'QWERTY'), act: 'az' },
      { label: () => T('shake') + ' : ' + (s.shake ? T('on') : T('off')), act: 'shake' },
      { label: () => T('flashes') + ' : ' + (s.flashes ? T('on') : T('off')), act: 'flash' },
      { label: () => T('wxfx') + ' : ' + (s.wx !== false ? T('on') : T('off')), act: 'wx' },
      { label: () => T('assist') + ' : ' + (s.assist ? T('on') : T('off')), act: 'assist' },
      { label: () => T('fullscreen'), act: 'fs' },
      { label: () => T('controls'), act: 'keys' },
      { label: () => T('back'), act: 'back' }
    ]);
  },
  change(act, dir) {
    const s = Save.settings;
    if (act === 'lang') s.lang = s.lang === 'fr' ? 'en' : 'fr';
    if (act === 'bright') { const b = s.bright == null ? 1 : s.bright; s.bright = Math.round(clamp(b + 0.1 * (dir || 1), 0.6, 1.6) * 10) / 10; if (!dir && b >= 1.6) s.bright = 0.6; }
    if (act === 'music') { s.music = clamp(Math.round((s.music + 0.1 * (dir || 1)) * 10) / 10, 0, 1); if (!dir && s.music >= 1) s.music = 0; Audio2.applyVol(); }
    if (act === 'sfx') { s.sfx = clamp(Math.round((s.sfx + 0.1 * (dir || 1)) * 10) / 10, 0, 1); if (!dir && s.sfx >= 1) s.sfx = 0; Audio2.applyVol(); Audio2.sfx('pickup'); }
    if (act === 'az') s.azerty = !s.azerty; if (act === 'shake') s.shake = !s.shake; if (act === 'flash') s.flashes = !s.flashes; if (act === 'assist') s.assist = !s.assist; if (act === 'wx') s.wx = s.wx === false;
    Save.write();
  },
  update() {
    if (this.rebind) { this.updateRebind(); return; }
    const it = this.m.items[this.m.idx];
    if (Input.hit('left')) this.change(it.act, -1); else if (Input.hit('right')) this.change(it.act, 1);
    const r = Menu.update(this.m); if (Input.hit('back') && !r) { this.leave(); return; }
    if (!r) return; Audio2.sfx('select');
    if (r.act === 'back') this.leave(); else if (r.act === 'fs') { try { if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else document.exitFullscreen(); } catch (e) {} }
    else if (r.act === 'keys') { this.rebind = true; this.rm = Menu.make(['left', 'right', 'up', 'down', 'jump', 'dash', 'attack', 'shoot', 'grapple', 'shield', 'interact', 'repair', 'pause'].map(a => ({ label: () => T('a_' + a) + ' : ' + (Input.binds[a] || []).map(c => Input.codeLabel(c)).join(' / '), a })).concat([{ label: () => T('resetKeys'), a: '_reset' }, { label: () => T('back'), a: '_back' }])); }
    else this.change(r.act, 0);
  },
  updateRebind() {
    if (this.waiting) return;
    const r = Menu.update(this.rm); if (Input.hit('back') && !r) { this.rebind = false; return; }
    if (!r) return;
    if (r.a === '_back') { this.rebind = false; return; }
    if (r.a === '_reset') { Input.binds = JSON.parse(JSON.stringify(DEFAULT_BINDS)); Save.settings.binds = null; Save.write(); Audio2.sfx('select'); return; }
    this.waiting = r.a; setTimeout(() => {
      Input.rebinding = code => { const a = this.waiting; this.waiting = null; if (code === 'Escape') return; const list = Input.binds[a] || []; Input.binds[a] = [code].concat(list.filter(c => c !== code)).slice(0, 2); Save.settings.binds = Input.binds; Save.write(); Audio2.sfx('select'); };
    }, 80);
  },
  leave() { Save.write(); if (this.from === 'play') { Scenes.go('play'); SCENES.play.openPause(); } else Scenes.go(this.from); },
  draw() {
    if (this.from === 'play') { G.draw(); blit(); UI.begin(); UI.rect(0, 0, W, H, 'rgba(0,0,0,0.75)'); }
    else { backdrop(4, Scenes.t, 0.6); blit(); UI.begin(); }
    UI.text(T('settings'), W / 2, 22, 13, '#fff', 'center', 900);
    if (!this.rebind) { Menu.draw(this.m, W / 2, 44, { w: 260, lh: 17, size: 8.5 }); UI.text('◀ ▶', W / 2, 250, 7, 'rgba(180,220,230,0.6)', 'center'); }
    else { Menu.draw(this.rm, W / 2, 40, { w: 250, lh: 13.2, size: 7 }); if (this.waiting) { UI.rect(140, 110, 200, 40, 'rgba(4,10,14,0.95)', '#8ef', 6); UI.text(T('pressKey'), W / 2, 130, 9, '#fff', 'center', 800); } }
    UI.end();
  }
};
