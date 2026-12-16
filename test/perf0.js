const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.flyTip = 1; G.start(3, 3); Scenes.go('play'); G.player.inv = 999; Save.data.abilities.hack = true; Save.data.gun = 4; Save.data.ammo = Save.data.ammo || {}; Save.data.ammo.laser = 9999; for (const e of G.ents) if (e.enemy) e.dead = true; });
  await p.waitForTimeout(400);
  for (let k = 0; k < 0; k++) { await p.mouse.move(500 + (k % 10) * 30, 420 + (k % 3) * 20); await p.mouse.down(); await p.waitForTimeout(300); }
  await p.mouse.up();
  const r = await p.evaluate(() => { const t0 = performance.now(); for (let i = 0; i < 120; i++) { G.update(1 / 60); G.draw(); } return { ms: ((performance.now() - t0) / 120).toFixed(2), holes: (G.lv.holes||[]).length, rub: RUBBLE.list.length, burns: RUBBLE.burns.length, y: G.player.y | 0 }; });
  console.log(JSON.stringify(r)); await p.screenshot({ path: 'shots/perf.png' });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
