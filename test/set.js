const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } }); const errs=[]; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(400);
  await p.evaluate(() => { Save.settings.lang = 'fr'; Scenes.go('settings', 'title'); }); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/set.png' });
  await p.evaluate(() => { Save.settings.wx = false; Save.data = Save.newGame(0); G.start(2, 1); Scenes.go('play'); }); await p.waitForTimeout(1000); await p.screenshot({ path: 'shots/wxoff.png' });
  console.log('errs', errs); await b.close(); })();
