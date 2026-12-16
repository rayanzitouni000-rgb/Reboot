const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  console.log(await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.seenTips.basic = 1; G.start(1, 2); Scenes.go('play'); G.player.inv = 9999;
    const x = G.player.cx + 200; landPod({ x, y: groundBelow(x), n: 5 }); const h = G.ents.filter(e => e.horde); const r = [h.map(e => e.type + ':' + (e.x|0) + ',' + (e.y|0) + (e.dead?'D':'')).join(' ')];
    for (let i = 0; i < 120; i++) { G.player.inv = 9999; G.update(1 / 60); } r.push(h.map(e => e.type + ':' + (e.x|0) + ',' + (e.y|0) + (e.dead?'D':'') + ' hp' + e.hp).join(' ')); return r.join('\n'); }));
  await b.close();
})();
