// ============================================================
// level generator (pure, deterministic, also runs in node)
// tiles: 0 air, 1 solid, 2 one-way, 3 spikes, 4 ice, 5 lava, 6 conv R, 7 conv L, 8 breakable, 9 ceiling spikes
// ============================================================
const LH = 17;
const TILE = { AIR: 0, SOLID: 1, ONEWAY: 2, SPIKE: 3, ICE: 4, LAVA: 5, CONVR: 6, CONVL: 7, BREAK: 8, CSPIKE: 9 };
const WORLD_ABIL = [
  [], ['arm2', 'djump'], ['arm2', 'djump', 'cannon', 'dash', 'armor'], ['arm2', 'djump', 'cannon', 'dash', 'armor', 'grapple'],
  ['arm2', 'djump', 'cannon', 'dash', 'armor', 'grapple', 'wall', 'thrusters'], ['arm2', 'djump', 'cannon', 'dash', 'armor', 'grapple', 'wall', 'thrusters', 'shield'],
  ['arm2', 'djump', 'cannon', 'dash', 'armor', 'grapple', 'wall', 'thrusters', 'shield', 'glide'],
  ['arm2', 'djump', 'cannon', 'dash', 'armor', 'grapple', 'wall', 'thrusters', 'shield', 'glide', 'hack', 'reactor']
];
const FUTURE_SECRET = { 1: 'high', 2: 'gap', 3: 'grapple', 4: 'wall', 5: 'glide', 6: 'glide', 7: 'hack', 8: 'hack' };

function generateLevel(worldIdx, levelIdx, ng) {
  // worldIdx 0..7, levelIdx 0..5 (5 = boss)
  const seed = 1000 + worldIdx * 97 + levelIdx * 13;
  const R = mulberry(seed);
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const ch = arr => arr[Math.floor(R() * arr.length)];
  const wd = WORLDS[worldIdx];
  const abil = new Set(['jump', ...WORLD_ABIL[worldIdx]]);
  const has = a => abil.has(a);
  const diff = Math.min(1, levelIdx / 4 * 0.6 + worldIdx / 7 * 0.5);
  const maxW = 520;
  const tiles = new Uint8Array(maxW * LH);
  const ents = [];
  let cx = 0, gy = 13;
  const set = (x, y, v) => { if (x >= 0 && x < maxW && y >= 0 && y < LH) tiles[y * maxW + x] = v; };
  const get = (x, y) => (x >= 0 && x < maxW && y >= 0 && y < LH) ? tiles[y * maxW + x] : 1;
  const groundTile = () => wd.feature === 'ice' && R() < 0.5 ? TILE.ICE : TILE.SOLID;
  const ground = (x0, x1, y, t) => { for (let x = x0; x < x1; x++) for (let yy = y; yy < LH; yy++) set(x, yy, yy === y ? (t || TILE.SOLID) : TILE.SOLID); };
  const ent = (t, tx, ty, p) => { const e = Object.assign({ t, tx, ty }, p || {}); ents.push(e); return e; };
  const maxRise = has('djump') ? 4 : 2;
  const maxGap = (hard) => (has('djump') ? 4 : 3) + (has('dash') ? 1 : 0) + (hard ? 1 : 0);
  const enemyPool = wd.enemies.filter(e => e !== 'titan');
  const placeEnemy = (x0, x1, y, air) => {
    let t = ch(enemyPool);
    if (air && t !== 'drone' && enemyPool.includes('drone')) t = 'drone';
    if (t === 'drone') ent('drone', ri(x0, x1 - 1), y - ri(4, 6));
    else ent(t, ri(x0, x1 - 1), y - 1);
  };
  const clampGy = v => Math.max(8, Math.min(14, v));

  // ---------- segments ----------
  const S = {};
  S.flat = (n, enemies) => {
    ground(cx, cx + n, gy, groundTile());
    if (enemies) for (let i = 0; i < enemies; i++) placeEnemy(cx + 2, cx + n - 1, gy);
    if (R() < 0.35) ent('crate', cx + ri(1, n - 2), gy - 1);
    cx += n;
  };
  S.start = () => { gy = 13; ground(cx, cx + 12, gy); ent('start', cx + 2, gy - 1); cx += 12; };
  S.exit = () => { ground(cx, cx + 14, gy); ent('exit', cx + 9, gy - 1); for (let y = 0; y < LH; y++) set(cx + 14, y, TILE.SOLID); cx += 15; };
  S.checkpoint = () => { ground(cx, cx + 8, gy); ent('checkpoint', cx + 4, gy - 1); if (R() < 0.6) ent('health', cx + 6, gy - 1); cx += 8; };
  S.steps = (k) => {
    for (let i = 0; i < k; i++) {
      const n = ri(4, 7); ground(cx, cx + n, gy, groundTile());
      if (R() < 0.3 + diff * 0.3) placeEnemy(cx + 1, cx + n - 1, gy);
      cx += n; gy = clampGy(gy + (R() < 0.5 ? -ri(1, Math.min(2, maxRise)) : ri(1, 2)));
    }
    S.flat(3);
  };
  S.gaps = (k, hard) => {
    for (let i = 0; i < k; i++) {
      const ng = clampGy(gy + ri(-Math.min(maxRise, 2), 2));
      const rise = Math.max(0, gy - ng);
      const gap = Math.max(2, Math.min(ri(2, maxGap(hard)), maxGap(hard) - rise));
      cx += gap; gy = ng;
      const n = ri(3, 6); ground(cx, cx + n, gy, groundTile());
      if (R() < 0.25) ent('pickup', cx + 1, gy - 2, { m: ch(wd.mats) });
      cx += n;
    }
    S.flat(3);
  };
  S.spikes = (k) => {
    S.flat(3);
    for (let i = 0; i < k; i++) {
      const w = ri(1, Math.max(1, maxGap() - 1));
      ground(cx, cx + w, gy); for (let x = cx; x < cx + w; x++) set(x, gy - 1, TILE.SPIKE);
      cx += w; S.flat(ri(2, 4));
    }
  };
  S.floating = (k, hard) => {
    S.flat(2);
    const baseGy = gy; let py = gy; let x = cx;
    const usesMoving = wd.hazards.includes('moving'), usesFalling = wd.hazards.includes('falling');
    for (let i = 0; i < k; i++) {
      const ny = Math.max(5, Math.min(13, py + ri(-Math.min(maxRise, 2), 2)));
      const rise = Math.max(0, py - ny);
      const gap = Math.max(2, Math.min(ri(2, maxGap(hard)), maxGap(hard) - rise));
      x += gap; py = ny;
      const w = ri(2, 4);
      const r = R();
      if (usesMoving && r < 0.35) { ent('mplat', x, py, { w: 3, dx: 3, dy: 0, sp: 1.2 + R() }); x += 3 + 3; continue; }
      if (usesFalling && r < 0.7) { ent('fplat', x, py, { w }); x += w; continue; }
      for (let j = 0; j < w; j++) set(x + j, py, TILE.ONEWAY);
      if (R() < 0.3) ent('pickup', x + 1, py - 1, { m: ch(wd.mats) });
      if (enemyPool.includes('drone') && R() < 0.3 * (0.5 + diff)) ent('drone', x + 1, py - 4);
      x += w;
    }
    // landing
    const rise = Math.max(0, py - baseGy);
    x += Math.max(2, Math.min(3, maxGap() - rise));
    cx = x; gy = clampGy(Math.max(py, baseGy - 1));
    S.flat(4);
  };
  S.arena = (n, count, lock) => {
    ground(cx - 1, cx + n, gy, groundTile());
    const a = ent('arena', cx, gy - 1, { w: n, lock: !!lock });
    for (let i = 0; i < 2; i++) { const px = cx + ri(3, n - 6), py = gy - ri(3, 4); for (let j = 0; j < 3; j++) set(px + j, py, TILE.ONEWAY); }
    const ids = [];
    for (let i = 0; i < count; i++) { const before = ents.length; placeEnemy(cx + 4, cx + n - 2, gy, i % 3 === 2); ents[ents.length - 1].arena = true; }
    if (wd.enemies.includes('titan') && levelIdx >= 3 && R() < 0.8) { ent('titan', cx + n - 5, gy - 1, { arena: true }); }
    if (lock) a.lock = true;
    ent('chest', cx + n - 2, gy - 1, { tier: 1 });
    cx += n;
  };
  S.tower = () => {
    S.flat(2);
    let py = gy, x = cx;
    const n = ri(3, 4);
    for (let i = 0; i < n; i++) { py = Math.max(4, py - ri(2, Math.min(maxRise, 3))); x += ri(1, 2); for (let j = 0; j < 3; j++) set(x + j, py, TILE.ONEWAY); x += 3; }
    // high plateau (solid pillar)
    x += 1; const top = Math.max(4, py - 1 + ri(0, 1));
    for (let xx = x; xx < x + 6; xx++) for (let yy = top; yy < LH; yy++) set(xx, yy, TILE.SOLID);
    ent('chest', x + 3, top - 1, { tier: 1 });
    if (R() < 0.6) placeEnemy(x + 1, x + 5, top);
    ground(cx, x, gy);
    cx = x + 6; // drop down after
    S.flat(4);
  };
  S.junk = () => { // world 1 flavor: bumpy junk piles
    for (let i = 0; i < 4; i++) {
      const n = ri(3, 5); const h = ri(0, 2);
      ground(cx, cx + n, clampGy(gy - h)); if (R() < 0.4) ent('crate', cx + 1, clampGy(gy - h) - 1);
      if (R() < 0.4) placeEnemy(cx, cx + n, clampGy(gy - h));
      cx += n;
    }
    S.flat(3);
  };
  S.conveyor = () => {
    const n = ri(14, 20); ground(cx, cx + n, gy);
    const dir = R() < 0.5 ? TILE.CONVR : TILE.CONVL;
    for (let x = cx; x < cx + n; x++) set(x, gy, dir);
    for (let k = 0; k < Math.floor(n / 6); k++) ent('press', cx + 3 + k * 6, gy - 1, { top: Math.max(1, gy - 7), period: 2.4, phase: k * 0.8 });
    cx += n; S.flat(3);
  };
  S.gears = () => {
    const n = ri(14, 18); ground(cx, cx + n, gy);
    for (let k = 0; k < 2; k++) ent('gear', cx + 4 + k * 7, gy - 1, { ax: cx + 2 + k * 7, bx: cx + 7 + k * 7, ay: gy - 1, by: gy - 1, sp: 0.5 + R() * 0.5, r: 10 });
    for (let j = 0; j < 4; j++) set(cx + 5 + j, gy - 4, TILE.ONEWAY);
    cx += n; S.flat(3);
  };
  S.highLedge = () => { // djump showcase
    S.flat(3);
    const ny = clampGy(gy - maxRise);
    const n = ri(6, 9); ground(cx, cx + n, ny); cx += n; gy = ny;
    if (R() < 0.5) placeEnemy(cx - n + 1, cx - 1, gy);
    S.flat(2);
  };
  S.pushBlock = () => { // needs arm2: ledge rise 5 with a heavy block
    S.flat(2); const bx = cx + 2; ent('block', bx, gy - 1);
    S.flat(8);
    const ny = Math.max(6, gy - 5); ground(cx, cx + 8, ny); ent('pickup', cx + 3, ny - 1, { m: 'steel' }); cx += 8; gy = ny; S.flat(2);
  };
  S.rooftops = () => {
    for (let i = 0; i < 4; i++) {
      const gap = Math.max(2, Math.min(ri(2, maxGap()), maxGap()));
      cx += gap; const ny = clampGy(gy + ri(-2, 2)); if (gy - ny > maxRise) gy = gy; else gy = ny;
      const n = ri(5, 9); ground(cx, cx + n, gy);
      if (R() < 0.5) ent('turret', cx + n - 2, gy - 1); else if (R() < 0.6) placeEnemy(cx + 1, cx + n - 1, gy);
      cx += n;
    }
    S.flat(3);
  };
  S.dashGap = () => { S.flat(3); cx += maxGap(true) + 1 >= 7 ? 7 : maxGap(true); ground(cx, cx + 6, gy); cx += 6; S.flat(2); };
  S.switchDoor = () => { // shoot the target to open the door
    S.flat(4); const dx = cx + 2;
    for (let y = gy - 4; y < gy; y++) set(dx, y, TILE.AIR);
    ent('door', dx, gy - 1, { h: 4, key: 'sw' + cx });
    ent('target', dx - 2, gy - 6, { key: 'sw' + cx });
    for (let y = 0; y < gy - 4; y++) set(dx, y, TILE.SOLID);
    ground(cx, cx + 6, gy); cx += 6; S.flat(3);
  };
  S.grappleChasm = (hard) => {
    S.flat(3); const n = hard ? ri(13, 16) : ri(10, 13);
    const ay = Math.max(2, gy - 6);
    const anchors = Math.ceil(n / 6);
    for (let i = 0; i < anchors; i++) ent('anchor', cx + Math.round((i + 0.5) * n / anchors), ay);
    if (enemyPool.includes('drone') && hard) ent('drone', cx + n / 2 | 0, ay + 2);
    cx += n; ground(cx, cx + 5, gy); cx += 5; S.flat(3);
  };
  S.wallShaft = () => {
    S.flat(3);
    const hy = Math.max(3, gy - 8);
    const ax = cx; // wall A at ax: rows hy..gy-3
    for (let y = hy; y <= gy - 3; y++) set(ax, y, TILE.SOLID);
    ground(cx, cx + 5, gy);
    const bx = cx + 4; // wall B: rows hy..bottom, top becomes new ground
    for (let x = bx; x < bx + 8; x++) for (let y = hy; y < LH; y++) set(x, y, TILE.SOLID);
    cx = bx + 8; gy = hy; ent('chest', cx - 3, gy - 1, { tier: 1 });
    // drop down
    const ng = clampGy(13); cx += 0; ground(cx, cx + 4, gy); cx += 4; gy = ng; S.flat(4);
  };
  S.icicles = () => {
    const n = ri(14, 18); ground(cx, cx + n, gy, TILE.ICE);
    const cy = Math.max(1, gy - 7);
    for (let x = cx; x < cx + n; x++) set(x, cy, TILE.SOLID);
    for (let k = 0; k < 3; k++) ent('icicle', cx + 3 + k * 4, cy + 1);
    cx += n; S.flat(3);
  };
  S.lavaPit = (hard) => {
    S.flat(2); const n = hard ? ri(10, 13) : ri(7, 10);
    for (let x = cx; x < cx + n; x++) { set(x, LH - 2, TILE.LAVA); set(x, LH - 1, TILE.SOLID); }
    let x = cx + 1;
    while (x < cx + n - 3) { if (R() < 0.5) { ent('mplat', x, gy - 1, { w: 3, dx: 0, dy: 2, sp: 1 + R() }); } else { for (let j = 0; j < 2; j++) set(x + j, gy - 1, TILE.ONEWAY); } x += ri(4, maxGap() + 1); }
    cx += n; ground(cx, cx + 4, gy); cx += 4;
    if (hard) ent('firejet', cx + 2, gy - 1, { period: 2, phase: 0 }); S.flat(3);
  };
  S.fireRun = () => { const n = ri(14, 18); ground(cx, cx + n, gy); for (let k = 0; k < 3; k++) ent('firejet', cx + 3 + k * 5, gy - 1, { period: 2.2, phase: k * 0.7 }); cx += n; S.flat(2); };
  S.electric = () => { const n = ri(12, 16); ground(cx, cx + n, gy); for (let k = 0; k < 2; k++) ent('barrier', cx + 4 + k * 6, gy - 1, { h: Math.min(gy - 1, 6), period: 2.6, phase: k }); cx += n; S.flat(2); };
  S.laserGrid = () => { const n = ri(14, 18); ground(cx, cx + n, gy); for (let k = 0; k < 3; k++) ent('laser', cx, gy - 1 - (k % 2) * 3, { w: n, period: 3, phase: k * 1.0, y2: gy - 1 - (k % 2) * 3 }); cx += n; S.flat(2); };
  S.wind = (hard) => {
    S.flat(2); const n = hard ? ri(12, 16) : ri(8, 11);
    const cols = Math.ceil(n / 5);
    for (let i = 0; i < cols; i++) ent('wind', cx + i * 5 + 1, 0, { w: 3, h: LH, force: 900 });
    cx += n; ground(cx, cx + 5, gy); cx += 5; S.flat(2);
  };
  S.glideGap = () => { S.flat(2); const top = gy; const n = 11; cx += n; gy = clampGy(top + 2); ground(cx, cx + 6, gy); cx += 6; S.flat(2); };
  S.hackDoor = () => { S.flat(4); const dx = cx + 1; for (let y = 0; y < gy - 4; y++) set(dx, y, TILE.SOLID); ent('door', dx, gy - 1, { h: 4, key: 'hk' + cx, hack: true }); ent('terminal', dx - 3, gy - 1, { key: 'hk' + cx }); ground(cx, cx + 6, gy); cx += 6; S.flat(3); };
  S.shieldCorridor = () => { const n = ri(16, 20); ground(cx, cx + n, gy); for (let y = 0; y < gy - 5; y++) for (let x = cx; x < cx + n; x++) set(x, y, TILE.SOLID); ent('turret', cx + n - 2, gy - 1); ent('turret', cx + n / 2 | 0, gy - 1, { ceil: true, ty2: gy - 5 }); cx += n; S.flat(3); };

  // ---------- secrets ----------
  let fragCount = 0;
  const frag = (tx, ty, req) => { ent('fragment', tx, ty, { idx: fragCount++, req }); };
  const plateauSecret = (dist, req) => { // steps up to a plateau at gy-6, far islet at same height: needs dash / glide
    const g0 = gy; ground(cx, cx + 3, g0); cx += 3;
    for (let j = 0; j < 2; j++) set(cx + j, g0 - 2, TILE.ONEWAY);
    for (let j = 0; j < 2; j++) set(cx + 3 + j, g0 - 4, TILE.ONEWAY);
    const px = cx + 6; for (let x = px; x < px + 4; x++) set(x, g0 - 6, TILE.SOLID);
    const isl = px + 4 + dist; for (let x = isl; x < isl + 3; x++) set(x, g0 - 6, TILE.SOLID);
    frag(isl + 1, g0 - 7, req);
    ground(cx, isl + 6, g0); cx = isl + 6;
  };
  const secret = (kind) => {
    switch (kind) {
      case 'break': { // chamber in a low block, behind a breakable wall
        S.flat(2); const x0 = cx;
        set(x0, gy - 3, TILE.ONEWAY); set(x0 + 1, gy - 3, TILE.ONEWAY);
        const bx = x0 + 3;
        for (let x = bx; x < bx + 7; x++) for (let y = gy - 4; y < gy; y++) set(x, y, TILE.SOLID);
        for (let x = bx + 1; x < bx + 6; x++) for (let y = gy - 3; y < gy; y++) set(x, y, TILE.AIR);
        set(bx, gy - 1, TILE.BREAK); set(bx, gy - 2, TILE.BREAK); set(bx, gy - 3, TILE.BREAK);
        frag(bx + 4, gy - 1); ent('pickup', bx + 2, gy - 1, { m: ch(wd.mats) });
        ground(x0, bx + 7, gy); cx = bx + 7; S.flat(3); break;
      }
      case 'high': { ground(cx, cx + 9, gy); const py = gy - 4; for (let x = cx + 3; x < cx + 7; x++) set(x, py, TILE.SOLID); frag(cx + 5, py - 1, 'djump'); cx += 9; break; }
      case 'gap': plateauSecret(10, 'dash'); break;
      case 'glide': plateauSecret(15, 'glide'); break;
      case 'grapple': { ground(cx, cx + 14, gy); const py = Math.max(3, gy - 8); for (let x = cx + 9; x < cx + 13; x++) set(x, py, TILE.SOLID); ent('anchor', cx + 6, Math.max(1, py - 2)); frag(cx + 11, py - 1, 'grapple'); cx += 14; break; }
      case 'wall': {
        ground(cx, cx + 10, gy); const hy = Math.max(2, gy - 9);
        for (let y = hy; y < gy; y++) { set(cx + 3, y, TILE.SOLID); set(cx + 7, y, TILE.SOLID); }
        set(cx + 3, gy - 1, TILE.AIR); set(cx + 3, gy - 2, TILE.AIR); set(cx + 7, gy - 1, TILE.AIR); set(cx + 7, gy - 2, TILE.AIR);
        for (let x = cx + 3; x <= cx + 7; x++) set(x, hy, TILE.SOLID);
        frag(cx + 5, hy + 1, 'wall'); cx += 10; break;
      }
      case 'hack': {
        ground(cx, cx + 11, gy); const bx = cx + 4;
        for (let x = bx; x < bx + 6; x++) for (let y = gy - 3; y < gy; y++) set(x, y, TILE.SOLID);
        for (let x = bx + 1; x < bx + 5; x++) for (let y = gy - 2; y < gy; y++) set(x, y, TILE.AIR);
        set(bx, gy - 1, TILE.AIR); set(bx, gy - 2, TILE.AIR);
        ent('door', bx, gy - 1, { h: 2, key: 'sec' + cx, hack: true }); ent('terminal', bx - 2, gy - 1, { key: 'sec' + cx });
        frag(bx + 3, gy - 1, 'hack'); cx += 11; break;
      }
      case 'tower': default: {
        let py = gy, x = cx; for (let i = 0; i < 3; i++) { py = Math.max(3, py - 2); x += 2; for (let j = 0; j < 2; j++) set(x + j, py, TILE.ONEWAY); x += 2; }
        frag(x - 1, py - 1); ground(cx, x + 2, gy); cx = x + 2; break;
      }
    }
  };

  // ---------- assemble ----------
  if (levelIdx === 5) return bossArena(worldIdx, wd, R);
  const feat = {
    junk: [() => S.junk(), () => S.spikes(ri(2, 3)), () => S.gaps(3)],
    factory: [() => S.conveyor(), () => S.gears(), () => S.highLedge(), () => S.pushBlock()],
    city: [() => S.rooftops(), () => S.dashGap(), () => S.switchDoor(), () => S.floating(4)],
    forest: [() => S.grappleChasm(), () => S.floating(4), () => S.gears(), () => S.grappleChasm(true)],
    ice: [() => S.icicles(), () => S.wallShaft(), () => S.spikes(3), () => S.floating(4)],
    reactor: [() => S.lavaPit(), () => S.fireRun(), () => S.electric(), () => S.shieldCorridor()],
    sky: [() => S.wind(), () => S.glideGap(), () => S.floating(5), () => S.wind(true)],
    core: [() => S.hackDoor(), () => S.laserGrid(), () => S.electric(), () => S.grappleChasm(true), () => S.wallShaft(), () => S.lavaPit(true)]
  }[wd.feature];
  const generic = [() => S.gaps(ri(2, 3)), () => S.steps(ri(2, 4)), () => S.floating(ri(3, 4)), () => S.spikes(ri(2, 3)), () => S.tower()];
  const mix = () => (R() < 0.55 ? ch(feat) : ch(generic))();
  const nEnemies = () => 1 + Math.round(diff * 2);

  S.start(); S.flat(4, 0);
  feat[levelIdx % feat.length]();             // new obstacle
  mix(); S.flat(6, nEnemies());
  S.arena(ri(18, 24), 2 + Math.round(diff * 3), worldIdx >= 1 && levelIdx >= 2);
  secret('break');
  S.checkpoint();
  mix(); mix(); S.flat(5, nEnemies());
  secret(R() < 0.5 ? 'tower' : 'break');
  feat[(levelIdx + 1) % feat.length]();
  S.checkpoint();
  if (levelIdx >= 2) { S.arena(ri(16, 22), 3 + Math.round(diff * 3), true); }
  mix();
  secret(FUTURE_SECRET[worldIdx + 1]);
  feat[(levelIdx + 2) % feat.length](); // trial
  mix();
  S.flat(4, 1);
  S.exit();
  // ensure exactly 3 fragments
  return finalize(tiles, maxW, cx, ents, worldIdx, levelIdx);
}

function finalize(tiles, maxW, width, ents, worldIdx, levelIdx) {
  const w = Math.min(maxW, width + 1);
  const t2 = new Uint8Array(w * LH);
  for (let y = 0; y < LH; y++) for (let x = 0; x < w; x++) t2[y * w + x] = tiles[y * maxW + x];
  // left wall
  for (let y = 0; y < LH; y++) t2[y * w] = TILE.SOLID;
  return { w, h: LH, tiles: t2, ents: ents.filter(e => e.tx < w), world: worldIdx, level: levelIdx };
}

function bossArena(worldIdx, wd, R) {
  const maxW = 60; const tiles = new Uint8Array(maxW * LH); const ents = [];
  const set = (x, y, v) => { if (x >= 0 && x < maxW && y >= 0 && y < LH) tiles[y * maxW + x] = v; };
  const gy = 14;
  for (let x = 0; x < maxW; x++) for (let y = gy; y < LH; y++) set(x, y, TILE.SOLID);
  for (let y = 0; y < LH; y++) { set(0, y, TILE.SOLID); set(maxW - 1, y, TILE.SOLID); }
  ents.push({ t: 'start', tx: 3, ty: gy - 1 }); ents.push({ t: 'checkpoint', tx: 6, ty: gy - 1 }); ents.push({ t: 'health', tx: 8, ty: gy - 1 });
  // arena from x=12 to 41 (30 tiles = 480px)
  const ax = 12, aw = 30;
  for (let y = 0; y < gy - 4; y++) set(ax - 1, y, TILE.SOLID);
  ents.push({ t: 'bossgate', tx: ax - 1, ty: gy - 1, h: 4 });
  for (let x = ax + aw; x < maxW; x++) for (let y = 0; y < LH; y++) set(x, y, TILE.SOLID);
  for (let x = ax - 1; x < ax + aw + 1; x++) set(x, 0, TILE.SOLID);
  const boss = wd.boss;
  const plat = (x, y, w) => { for (let i = 0; i < w; i++) set(x + i, y, TILE.ONEWAY); };
  switch (boss) {
    case 'compactor': plat(ax + 3, 10, 4); plat(ax + aw - 7, 10, 4); break;
    case 'guardian': plat(ax + 2, 10, 4); plat(ax + aw - 6, 10, 4); plat(ax + 13, 8, 4); for (let x = ax; x < ax + aw; x++) set(x, gy, TILE.CONVR); break;
    case 'sentinel': plat(ax + 3, 10, 5); plat(ax + 12, 7, 6); plat(ax + aw - 8, 10, 5); break;
    case 'colossus': plat(ax + 2, 10, 4); plat(ax + 9, 7, 4); ents.push({ t: 'anchor', tx: ax + 13, ty: 3 }); ents.push({ t: 'anchor', tx: ax + 19, ty: 3 }); break;
    case 'cryo': for (let x = ax; x < ax + aw; x++) set(x, gy, TILE.ICE); plat(ax + 4, 10, 4); plat(ax + aw - 8, 10, 4); plat(ax + 13, 7, 4); break;
    case 'fusion': plat(ax + 2, 11, 4); plat(ax + 9, 9, 4); plat(ax + 17, 9, 4); plat(ax + aw - 6, 11, 4); plat(ax + 13, 6, 4); break;
    case 'leviathan': for (let x = ax + 4; x < ax + aw - 4; x++) for (let y = gy; y < LH; y++) set(x, y, TILE.AIR); plat(ax + 6, 11, 3); plat(ax + 12, 9, 3); plat(ax + 18, 11, 3); plat(ax + 22, 8, 3); ents.push({ t: 'wind', tx: ax + 10, ty: 0, w: 2, h: LH, force: 900 }); ents.push({ t: 'wind', tx: ax + 21, ty: 0, w: 2, h: LH, force: 900 }); break;
    case 'omega': plat(ax + 3, 10, 4); plat(ax + aw - 7, 10, 4); plat(ax + 11, 7, 8); ents.push({ t: 'terminal', tx: ax + 4, ty: 9, key: 'omega1', boss: true }); ents.push({ t: 'terminal', tx: ax + aw - 5, ty: 9, key: 'omega2', boss: true }); break;
  }
  ents.push({ t: 'boss', tx: ax + aw - 6, ty: gy - 1, id: boss, ax, aw });
  ents.push({ t: 'exit', tx: ax + aw - 3, ty: gy - 1, hidden: true });
  return finalize(tiles, maxW, maxW, ents, worldIdx, 5);
}

if (typeof module !== 'undefined') module.exports = { generateLevel, TILE, LH, WORLD_ABIL };
