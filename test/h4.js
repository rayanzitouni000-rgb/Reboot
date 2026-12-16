const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.on('pageerror', e => console.log('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  console.log(await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.seenTips.basic = 1; G.start(4, 4); Scenes.go('play'); G.player.inv = 9999;
    for (let k = 0; k < 6; k++) { const x = G.player.cx + 120 + k * 40; landPod({ x, y: groundBelow(x), n: 6 }); }
    for (let i = 0; i < 60; i++) G.update(1/60);
    const t0 = performance.now(); for (let i = 0; i < 120; i++) { G.player.inv = 9999; G.update(1 / 60); G.draw(); } return 'ms ' + ((performance.now() - t0) / 120).toFixed(2) + ' enemies ' + G.ents.filter(e => e.enemy && !e.dead).length; }));
  await b.close();
})();
