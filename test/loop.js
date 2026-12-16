const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/' + (process.argv[2] || 'full') + '/index.html'); await p.waitForTimeout(600);
  const W = ms => p.waitForTimeout(ms); const sc = () => p.evaluate(() => Scenes.name);
  await p.keyboard.press('Enter'); await W(400); console.log(await sc());
  await p.keyboard.press('Enter'); await W(500); console.log('after new game', await sc());
  await p.keyboard.press('Escape'); await W(500); console.log('after intro skip', await sc()); await p.screenshot({ path: 'shots/loop_map.png' });
  await p.keyboard.press('Enter'); await W(800); console.log('after map enter', await sc());
  await p.evaluate(() => { const e = G.ents.find(e => e.type === 'exit'); G.player.x = e.x + 4; G.player.y = e.y + 2; }); await W(2500); console.log(await sc());
  await W(1500); await p.keyboard.press('Enter'); await W(600); console.log('after results', await sc());
  console.log(errs.join('\n')); await b.close();
})();
