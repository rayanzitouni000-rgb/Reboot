const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(600);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.phase = 5; for (const a of ['arm2','cannon','dash','thrusters','hack','djump','grapple']) Save.data.abilities[a] = true; Save.data.tod = 0.9; G.start(2, 0); Scenes.go('play'); G.player.inv = 999; });
  await p.waitForTimeout(700);
  const res = [];
  for (let gi = 0; gi < 5; gi++) {
    await p.keyboard.press('Digit' + (gi + 1)); await p.mouse.move(760, 250); await p.mouse.down(); await p.waitForTimeout(gi >= 2 ? 300 : 40);
    res.push(await p.evaluate(() => ({ gun: curGun().id, bullets: G.bullets.filter(b => b.friendly).length, laser: !!G.player.lasering, en: Math.round(G.player.en) })));
    await p.screenshot({ path: 'shots/fire_' + gi + '.png' }); await p.mouse.up(); await p.waitForTimeout(400);
  }
  await p.mouse.down({ button: 'right' }); await p.mouse.move(480, 150); await p.waitForTimeout(100); await p.screenshot({ path: 'shots/wheel.png' }); await p.mouse.up({ button: 'right' });
  console.log(JSON.stringify(res)); console.log(errs.join('\n')); await b.close();
})();
