const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(600);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.tod = 0.5; G.start(0, 1); Scenes.go('play'); G.player.inv = 999; });
  await p.waitForTimeout(400);
  console.log(await p.evaluate(() => { const pl = G.player; const e = new Spider(pl.x + 50, pl.y + pl.h - 16, {}); G.ents.push(e); e.kill(); return G.ents.filter(e => e.type === 'coin').length; }));
  await p.waitForTimeout(300); await p.screenshot({ path: 'shots/coin1.png' });
  await p.waitForTimeout(1500); console.log(await p.evaluate(() => [Save.data.coins, G.ents.filter(e => e.type === 'coin').length]));
  console.log(errs.join('\n')); await b.close();
})();
