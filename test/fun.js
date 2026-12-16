const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(600);
  const counts = await p.evaluate(() => { const out = []; for (let w = 0; w < 8; w++) { const d = generateLevel(w, 1, 0); out.push(d.ents.filter(e => ENEMY_STATS[e.t]).length); } return out; });
  console.log('enemies per W?L2', counts);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.tod = 0.5; G.start(0, 1); Scenes.go('play'); G.player.inv = 999; });
  await p.waitForTimeout(500);
  await p.evaluate(() => { for (const e of G.ents) if (e.enemy && Math.abs(e.x - G.player.x) < 400) e.kill(); });
  await p.waitForTimeout(250); await p.screenshot({ path: 'shots/fun_coins.png' });
  await p.waitForTimeout(1500); console.log('coins', await p.evaluate(() => Save.data.coins));
  await p.mouse.move(600, 200); await p.mouse.down({ button: 'right' }); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/fun_wheel.png' }); console.log('ts', await p.evaluate(() => G.timeScale.toFixed(2))); await p.mouse.up({ button: 'right' });
  // boss
  await p.evaluate(() => { G.start(0, 5); Scenes.go('play'); G.player.inv = 999; G.player.x = G.boss.ax + 60; }); await p.waitForTimeout(2500);
  await p.evaluate(() => { G.boss.hurt(99999, 1, 'shot'); }); await p.waitForTimeout(1200); await p.screenshot({ path: 'shots/fun_boss1.png' }); await p.waitForTimeout(1200); await p.screenshot({ path: 'shots/fun_boss2.png' });
  await p.evaluate(() => { Scenes.go('hub'); }); console.log('hub->', await p.evaluate(() => Scenes.name)); await p.evaluate(() => { Scenes.go('hub'); }); console.log('map back->', await p.evaluate(() => Scenes.name));
  console.log(errs.join('\n')); await b.close();
})();
