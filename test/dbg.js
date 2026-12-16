const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + '\n' + e.stack));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(600);
  await p.evaluate(() => { Save.data = Save.newGame(0); G.start(2, 0); Scenes.go('play'); });
  await p.waitForTimeout(500); await p.mouse.move(760, 250); await p.mouse.down(); await p.waitForTimeout(50);
  console.log(await p.evaluate(() => { const pl = G.player; const L = heroLayered(pl); return JSON.stringify({ md: Input.mouse.down, scene: Scenes.name, pause: !!SCENES.play.pause, cut: G.cutscene, shotCd: pl.shotCd, act: pl.act, aimT: pl.aimT, L, m: heroPoint(pl, L, 'muzzle'), wheel: HUSE.wheelOpen, dash: pl.dashT, rep: pl.repairT, en: pl.en, ending: G.ending, inv: SCENES.play.inv }); }));
  console.log(errs.join('\n')); await b.close();
})();
