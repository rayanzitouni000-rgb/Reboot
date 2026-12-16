const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/demo/index.html'); await p.waitForTimeout(400);
  await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.screenshot({ path: 'shots/d_title.png' });
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.introSeen = true; Save.data.unlocked = { w: 0, l: 5 }; G.start(0, 5); Scenes.go('play'); });
  await p.waitForTimeout(300); await p.evaluate(() => { G.player.x = G.boss.ax + 60; G.player.inv = 99; }); await p.waitForTimeout(2500);
  await p.evaluate(() => { G.boss.hurt(99999, 1, 'shot'); }); await p.waitForTimeout(4200);
  await p.waitForTimeout(2000); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  await p.evaluate(() => { const e = G.ents.find(e => e.type === 'exit'); G.player.x = e.x + 4; G.player.y = e.y + 8; }); await p.waitForTimeout(2500);
  await p.keyboard.press('Enter'); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/d_end.png' }); console.log(await p.evaluate(() => Scenes.name));
  await p.evaluate(() => Scenes.go('map')); await p.waitForTimeout(200); await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/d_map.png' });
  await p.evaluate(() => Scenes.go('settings', 'title')); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/d_settings.png' });
  await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); await p.screenshot({ path: 'shots/d_keys.png' });
  console.log('errors', errs.join('\n')); await b.close();
})();
