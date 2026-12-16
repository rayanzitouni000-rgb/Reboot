const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.on('pageerror', e => console.log('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.seenTips.basic = 1; G.start(1, 2); Scenes.go('play'); G.player.inv = 9999; HORDE.cd.orbital = 0; HORDE.next = 99; });
  await p.waitForTimeout(300);
  await p.mouse.move(800, 300); await p.waitForTimeout(100);
  console.log(await p.evaluate(() => { const q = G.player, t = aimTarget(q); throwBeacon('orbital'); const b = HORDE.beacons[0]; const r = ['p ' + (q.cx|0) + ',' + (q.y|0) + ' face' + q.face + ' aim ' + (t.x|0) + ',' + (t.y|0) + ' b0 ' + (b.x|0) + ',' + (b.y|0) + ' v ' + (b.vx|0) + ',' + (b.vy|0)];
    for (let i = 0; i < 60; i++) G.update(1/60); r.push('after1s ' + (b.x|0) + ',' + (b.y|0) + ' stuck ' + b.stuck); return r.join('\n'); }));
  await b.close();
})();
