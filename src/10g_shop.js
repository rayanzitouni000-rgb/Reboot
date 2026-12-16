// ============================================================
// Shop (from the world map): spend the coins on weapon levels, robot upgrades,
// resurrection chips and armour paint jobs.
// ============================================================
const SHOP = {
  weapons: GUNS.map(g => ({ id: 'gun_' + g.id, gun: g.id, name: g.name, desc: { fr: '+35 % dégâts, tir plus rapide', en: '+35% damage, faster fire' }, max: 3, cost: [40, 100, 180].map(c => Math.round(c * ({ pistol: 0.8, shotgun: 1, smg: 1.1, launcher: 1.3, laser: 1.4 }[g.id]))) })),
  robot: [
    { id: 'hp', name: { fr: 'Blindage renforcé', en: 'Reinforced plating' }, desc: { fr: '+20 % de vie', en: '+20% health' }, max: 3, cost: [50, 110, 190] },
    { id: 'en', name: { fr: 'Super batterie', en: 'Super battery' }, desc: { fr: '+20 % d’énergie et de recharge', en: '+20% energy and recharge' }, max: 3, cost: [50, 110, 190] },
    { id: 'kit', name: { fr: 'Kit de réparation', en: 'Repair kit' }, desc: { fr: '+1 kit par niveau (touche R)', en: '+1 kit per level (R key)' }, max: 2, cost: [80, 160] },
    { id: 'magnet', name: { fr: 'Aimant à pièces', en: 'Coin magnet' }, desc: { fr: 'Attire les pièces de plus loin', en: 'Pulls coins from further away' }, max: 2, cost: [30, 70] },
    { id: 'luck', name: { fr: 'Détecteur de trésors', en: 'Treasure detector' }, desc: { fr: '+40 % de pièces lâchées', en: '+40% coins dropped' }, max: 2, cost: [120, 260] },
    { id: 'speed', name: { fr: 'Servomoteurs', en: 'Servo motors' }, desc: { fr: '+8 % de vitesse de course', en: '+8% run speed' }, max: 2, cost: [70, 150] },
    { id: 'revive', name: { fr: 'Puce de résurrection', en: 'Revival chip' }, desc: { fr: 'Te relève une fois à 50 % de vie (max 3)', en: 'Revives you once at 50% health (max 3)' }, consumable: true, max: 3, cost: [120] }
  ],
  skins: [
    { id: 'evo', name: { fr: 'Évolution MK', en: 'MK evolution' }, desc: { fr: 'La couleur suit ta phase', en: 'Colour follows your phase' }, cost: 0 },
    { id: 'crimson', name: { fr: 'Carmin', en: 'Crimson' }, desc: { fr: 'Rouge profond', en: 'Deep red' }, cost: 150, ramp: ['#160808', '#4a1416', '#8a2226', '#c8423a', '#f0a08a'] },
    { id: 'matte', name: { fr: 'Noir mat', en: 'Matte black' }, desc: { fr: 'Discret et élégant', en: 'Stealthy and sleek' }, cost: 150, ramp: ['#060608', '#141418', '#24262c', '#3a3e48', '#6a7080'] },
    { id: 'camo', name: { fr: 'Camouflage', en: 'Camouflage' }, desc: { fr: 'Taches kaki et vert forêt', en: 'Khaki and forest green' }, cost: 200, ramp: ['#10140a', '#2e3a1c', '#4e5e2c', '#7a8a48', '#b8c088'], ramp2: ['#14120a', '#3a3220', '#5e5236', '#8a7c54', '#c0b490'] },
    { id: 'neon', name: { fr: 'Néon', en: 'Neon' }, desc: { fr: 'Noir et bleu électrique', en: 'Black and electric blue' }, cost: 250, ramp: ['#04060c', '#0c1830', '#14305a', '#1e70c0', '#7ae8ff'] },
    { id: 'gold', name: { fr: 'Or pur', en: 'Pure gold' }, desc: { fr: 'Pour les plus riches', en: 'For the wealthiest' }, cost: 400, ramp: ['#1a1206', '#5a3e10', '#a87a20', '#e8c050', '#fff4c0'] }
  ]
};
function shopLv(id) { return ((Save.data.shop || {})[id]) || 0; }
// ---- effects ----
const _statsShop = playerStats;
playerStats = function () {
  const s = _statsShop(); s.maxHp = Math.round(s.maxHp * (1 + 0.2 * shopLv('hp'))); s.maxEn = Math.round(s.maxEn * (1 + 0.2 * shopLv('en'))); s.enRegen *= 1 + 0.2 * shopLv('en');
  s.kitsMax += shopLv('kit'); s.magnet += 45 * shopLv('magnet'); s.speed *= 1 + 0.08 * shopLv('speed'); return s;
};
const _coinsShop = spawnCoins;
spawnCoins = function (x, y, n) { return _coinsShop(x, y, n * (1 + 0.4 * shopLv('luck'))); };
const _dieShop = Player.prototype.die;
Player.prototype.die = function () {
  if ((Save.data.revives || 0) > 0) {
    Save.data.revives--; this.hp = Math.round(this.st.maxHp * 0.5); this.inv = 2.5; this.hurtT = 0;
    FX.blast(this.cx, this.y + this.h, 0.6, true); Parts.ring(this.cx, this.cy, 40, 'rgba(120,255,200,1)'); Parts.spark(this.cx, this.cy, 30, '#7fffd0', 200);
    Audio2.sfx('upgrade'); G.toast(L({ fr: 'Puce de résurrection utilisée !', en: 'Revival chip used!' }), '#7fffd0'); G.flash = 0.3; return;
  }
  return _dieShop.call(this);
};
// ---- armour paint jobs ----
function recolorAtlas(ramp, ramp2, rust) {
  const [c, x] = makeCanvas(HERO_IMG.naturalWidth, HERO_IMG.naturalHeight); x.drawImage(HERO_IMG, 0, 0);
  const img = x.getImageData(0, 0, c.width, c.height), d = img.data, r1 = ramp.map(hex2), r2 = ramp2 ? ramp2.map(hex2) : null, Wd = c.width;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue; const r = d[i], g = d[i + 1], b = d[i + 2];
    if (b > 150 && g > 140 && r < 140 && b - r > 60) continue; const lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255; if (lum < 0.1) continue;
    let rp = r1; if (r2) { const p = i / 4, px = p % Wd, py = (p / Wd) | 0; if (Math.sin(px * 0.55 + Math.sin(py * 0.4) * 2) + Math.cos(py * 0.5 + px * 0.13) > 0.6) rp = r2; }
    const t = clamp((lum - 0.1) / 0.75, 0, 1) * 4, k = Math.min(3, t | 0), f = t - k, a = rp[k], bb = rp[k + 1];
    d[i] = a[0] + (bb[0] - a[0]) * f; d[i + 1] = a[1] + (bb[1] - a[1]) * f; d[i + 2] = a[2] + (bb[2] - a[2]) * f;
  }
  x.putImageData(img, 0, 0); return c;
}
const _atlasShop = heroAtlas; const SKIN_CACHE = {};
heroAtlas = function (ph) {
  const sk = Save.data && Save.data.skin; const def = sk && sk !== 'evo' && SHOP.skins.find(s => s.id === sk);
  if (!def || !HERO_IMG.complete || !HERO_IMG.naturalWidth) return _atlasShop(ph);
  return SKIN_CACHE[sk] || (SKIN_CACHE[sk] = recolorAtlas(def.ramp, def.ramp2));
};

// ---- shop screen ----
SCENES.shop = {
  enter() { this.tab = 0; this.idx = 0; this.msg = null; this.msgT = 0; Audio2.sfx('menu'); },
  list() { return this.tab === 0 ? SHOP.weapons : this.tab === 1 ? SHOP.robot : SHOP.skins; },
  price(it) { if (this.tab === 2) return Save.data.skins && Save.data.skins[it.id] || it.cost === 0 ? 0 : it.cost; if (it.consumable) return (Save.data.revives || 0) >= it.max ? null : it.cost[0]; const lv = it.gun ? ((Save.data.gunLv || {})[it.gun] || 0) : shopLv(it.id); return lv >= it.max ? null : it.cost[lv]; },
  level(it) { if (it.consumable) return Save.data.revives || 0; return it.gun ? ((Save.data.gunLv || {})[it.gun] || 0) : shopLv(it.id); },
  buy() {
    const it = this.list()[this.idx]; if (!it) return; const d = Save.data;
    if (this.tab === 2) {
      d.skins = d.skins || {}; const owned = it.cost === 0 || d.skins[it.id];
      if (!owned) { if ((d.coins || 0) < it.cost) return this.say(L({ fr: 'Pas assez de pièces', en: 'Not enough coins' }), false); d.coins -= it.cost; d.skins[it.id] = 1; }
      d.skin = it.id; Save.write(); return this.say(L({ fr: 'Peinture appliquée !', en: 'Paint job applied!' }), true);
    }
    const p = this.price(it); if (p == null) return this.say(L({ fr: 'Niveau maximum', en: 'Maxed out' }), false);
    if ((d.coins || 0) < p) return this.say(L({ fr: 'Pas assez de pièces', en: 'Not enough coins' }), false);
    d.coins -= p;
    if (it.consumable) d.revives = (d.revives || 0) + 1;
    else if (it.gun) { d.gunLv = d.gunLv || {}; d.gunLv[it.gun] = (d.gunLv[it.gun] || 0) + 1; }
    else { d.shop = d.shop || {}; d.shop[it.id] = (d.shop[it.id] || 0) + 1; }
    Save.write(); this.say(L({ fr: 'Acheté !', en: 'Purchased!' }), true);
  },
  say(m, ok) { this.msg = m; this.msgT = 1.6; this.msgOk = ok; Audio2.sfx(ok ? 'upgrade' : 'deny'); if (ok) { this.burst = 0.5; } },
  update(dt) {
    this.msgT = Math.max(0, this.msgT - dt); this.burst = Math.max(0, (this.burst || 0) - dt); const n = this.list().length;
    if (Input.hit('back')) { Audio2.sfx('menu'); Scenes.go('map'); return; }
    if (Input.hit('left')) { this.tab = (this.tab + 2) % 3; this.idx = 0; Audio2.sfx('menu'); }
    if (Input.hit('right')) { this.tab = (this.tab + 1) % 3; this.idx = 0; Audio2.sfx('menu'); }
    if (Input.hit('up')) { this.idx = (this.idx + n - 1) % n; Audio2.sfx('menu'); }
    if (Input.hit('down')) { this.idx = (this.idx + 1) % n; Audio2.sfx('menu'); }
    if (Input.hit('confirm')) this.buy();
    const mx = Input.mouse.x, my = Input.mouse.y;
    for (let i = 0; i < 3; i++) { const x = 150 + i * 102; if (mx > x && mx < x + 96 && my > 26 && my < 42) { if (Input.mouse.clicked) { this.tab = i; this.idx = 0; Audio2.sfx('menu'); } } }
    for (let i = 0; i < n; i++) { const y = 52 + i * 26; if (mx > 150 && mx < 456 && my > y && my < y + 23) { if (Input.mouse.moved) this.idx = i; if (Input.mouse.clicked) { if (this.idx === i) this.buy(); this.idx = i; } } }
    if (Input.mouse.clicked && mx < 60 && my > 245) { Scenes.go('map'); }
  },
  draw() {
    const t = Scenes.t; backdrop(0, t, 0.65); blit(); UI.begin(); const d = Save.data;
    UI.text(L({ fr: 'BOUTIQUE', en: 'SHOP' }), 20, 16, 13, '#ffe08a', 'left', 900);
    UI.rect(W - 74, 8, 66, 16, 'rgba(6,12,18,0.85)', 'rgba(255,210,90,0.6)', 4); UI.rect(W - 68, 12, 6, 8, '#f0b830'); UI.text(String(d.coins || 0), W - 14, 16, 8.5, '#ffe08a', 'right', 900);
    // hero preview
    UI.rect(14, 34, 124, 200, 'rgba(6,12,18,0.7)', 'rgba(140,220,240,0.3)', 6);
    UI.end(); const sc = Screen.scale; vctx.save(); vctx.setTransform(sc, 0, 0, sc, Screen.ox, Screen.oy);
    let prevSkin = d.skin; if (this.tab === 2) { const it = this.list()[this.idx]; if (it && (it.cost === 0 || (d.skins && d.skins[it.id]) || true)) d.skin = it.id; }
    drawHeroPose(vctx, { cell: HMA.idle[0] + Math.floor(t * MFPS.idle) % HMA.idle[1] }, 76, 200, 1, d.phase, { scale: 1.8 });
    d.skin = prevSkin; vctx.restore(); UI.begin();
    UI.text('R-01 · MK-' + d.phase, 76, 214, 8, '#cfefff', 'center', 800);
    UI.text(L({ fr: 'Puces de résurrection : ', en: 'Revival chips: ' }) + (d.revives || 0), 76, 226, 6, '#7fffd0', 'center', 700);
    // tabs
    const tabs = [L({ fr: 'Armes', en: 'Weapons' }), L({ fr: 'Robot', en: 'Robot' }), L({ fr: 'Peintures', en: 'Paint' })];
    tabs.forEach((s, i) => { const x = 150 + i * 102; UI.rect(x, 26, 96, 16, i === this.tab ? 'rgba(255,210,90,0.25)' : 'rgba(6,12,18,0.8)', i === this.tab ? '#ffd45c' : 'rgba(140,200,220,0.3)', 4); UI.text(s, x + 48, 34, 7.5, i === this.tab ? '#fff' : '#9bc', 'center', 800); });
    // items
    this.list().forEach((it, i) => {
      const y = 52 + i * 26, sel = i === this.idx, price = this.price(it), lv = this.level(it);
      UI.rect(150, y, 306, 23, sel ? 'rgba(40,70,90,0.9)' : 'rgba(6,12,18,0.82)', sel ? '#7ff4ff' : 'rgba(140,200,220,0.25)', 4);
      UI.text(L(it.name), 158, y + 8, 7.5, '#e8f8ff', 'left', 800); UI.text(L(it.desc), 158, y + 17, 5.8, 'rgba(180,220,235,0.75)', 'left', 600);
      if (this.tab !== 2) { const mx = it.max; for (let k = 0; k < mx; k++) UI.rect(330 + k * 9, y + 6, 7, 4, k < lv ? (it.consumable ? '#7fffd0' : '#7ff4ff') : 'rgba(90,110,120,0.5)', null, 1); }
      let label, col;
      if (this.tab === 2) { const owned = it.cost === 0 || (d.skins && d.skins[it.id]); label = d.skin === it.id || (!d.skin && it.id === 'evo') ? L({ fr: 'ÉQUIPÉ', en: 'EQUIPPED' }) : owned ? L({ fr: 'Équiper', en: 'Equip' }) : String(it.cost); col = owned ? '#7fffa0' : (d.coins || 0) >= it.cost ? '#ffe08a' : '#a87060'; }
      else { label = price == null ? 'MAX' : String(price); col = price == null ? '#7fffa0' : (d.coins || 0) >= price ? '#ffe08a' : '#a87060'; }
      if (!isNaN(+label) && label !== '') UI.rect(406, y + 8, 5, 7, '#f0b830');
      UI.text(label, 450, y + 12, 7.5, col, 'right', 900);
    });
    if (this.msgT > 0) UI.text(this.msg, 303, 246, 9, this.msgOk ? '#7fffa0' : '#ff9a8a', 'center', 900);
    UI.text(L({ fr: '◀ ▶ onglets · ▲ ▼ choisir · Entrée / clic : acheter', en: '◀ ▶ tabs · ▲ ▼ select · Enter / click: buy' }), 303, 258, 5.8, 'rgba(180,220,230,0.6)', 'center', 600);
    UI.text('◀ ' + T('back'), 10, 257, 6.5, 'rgba(180,220,230,0.7)', 'left', 600);
    UI.end();
  }
};
// ---- shop button on the world map ----
const _mapUpd = SCENES.map.update, _mapDraw = SCENES.map.draw;
SCENES.map.update = function (dt) {
  const mx = Input.mouse.x, my = Input.mouse.y;
  if (Input.held.has('KeyB') && !this._bHeld) { this._bHeld = true; Scenes.go('shop'); return; } if (!Input.held.has('KeyB')) this._bHeld = false;
  if (Input.mouse.clicked && mx > W - 92 && mx < W - 8 && my > 6 && my < 24) { Scenes.go('shop'); return; }
  return _mapUpd.call(this, dt);
};
SCENES.map.draw = function () {
  _mapDraw.call(this); UI.begin(); const d = Save.data; const pulse = 0.6 + Math.sin(Scenes.t * 4) * 0.2;
  UI.rect(W - 92, 6, 84, 18, 'rgba(60,40,10,0.85)', 'rgba(255,212,92,' + pulse + ')', 5);
  UI.rect(W - 86, 11, 6, 8, '#f0b830'); UI.text(String(d.coins || 0), W - 76, 15, 7, '#ffe08a', 'left', 900);
  UI.text(L({ fr: 'Boutique [B]', en: 'Shop [B]' }), W - 12, 15, 6.5, '#fff', 'right', 800); UI.end();
};
// ---- HUD: revival chips ----
const _uiShop = G.drawUI;
G.drawUI = function () { _uiShop.call(this); const r = Save.data.revives || 0; if (r > 0) { UI.rect(8, 46, 40, 11, 'rgba(6,12,18,0.72)', 'rgba(120,255,200,0.45)', 4); UI.text('✚ ×' + r, 28, 51.5, 6.5, '#7fffd0', 'center', 900); } };
