const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.tod = 0.5; G.start(2, 1); Scenes.go('play'); G.player.inv = 999; G.player.en = 999; G.player.st.maxEn = 999; });
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const pl = G.player; const out = {};
    for (const sh of ['energy', 'armor', 'mirror']) {
      const res = {};
      for (const src of ['pistol', 'shotgun', 'smg', 'launcher', 'laser', 'melee', 'blast']) {
        const e = new Spider(pl.x + 40, pl.y + pl.h - 16, { shield: sh }); G.ents.push(e); const h0 = e.hp; G._hitGun = src; e.hurt(5, 1, src === 'melee' ? 'melee' : src === 'blast' ? 'blast' : 'shot'); G._hitGun = null; res[src] = e.hp < h0 ? 'hit' : 'immune'; e.dead = true;
      }
      out[sh] = res;
    }
    return out;
  });
  console.log(JSON.stringify(r));
  // shielded enemies visible
  await p.evaluate(() => { const pl = G.player; ['energy','armor','mirror'].forEach((sh, i) => { const e = spawnEntity({ t: i === 1 ? 'armored' : 'spider', tx: Math.floor(pl.x / 16) + 5 + i * 4, ty: Math.floor((pl.y + pl.h) / 16) - 1, shield: sh }); G.ents.push(e); }); });
  await p.waitForTimeout(600); await p.screenshot({ path: 'shots/r_shields.png' });
  // crater
  await p.evaluate(() => { const pl = G.player; const x = pl.x + 70, y = pl.y + pl.h; FX.blast(x, y, 0.8); G.crater(x, y + 2, 22); });
  await p.waitForTimeout(500); await p.screenshot({ path: 'shots/r_crater.png' });
  // jetpack
  await p.keyboard.down('Space'); await p.waitForTimeout(250); await p.keyboard.up('Space'); await p.waitForTimeout(40); await p.keyboard.down('Space'); await p.waitForTimeout(900);
  console.log(await p.evaluate(() => JSON.stringify({ jet: G.player.jet, fuel: G.player.fuel.toFixed(2), y: G.player.y.toFixed(0) }))); await p.screenshot({ path: 'shots/r_jet.png' }); await p.keyboard.up('Space');
  console.log(await p.evaluate(() => { let n = 0, s = {}; for (let w = 0; w < 8; w++) { const d = generateLevel(w, 2, 0); n += d.ents.filter(e => ENEMY_STATS[e.t]).length; for (const e of d.ents) if (e.shield) s[e.shield] = (s[e.shield] || 0) + 1; } return 'enemies L3 all worlds ' + n + ' ' + JSON.stringify(s); }));
  console.log(errs.join('\n')); await b.close();
})();
