const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(600);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.tod = 0.45; G.start(0, 0); Scenes.go('play'); });
  await p.waitForTimeout(700);
  await p.keyboard.down('ArrowRight'); await p.keyboard.down('Space'); await p.waitForTimeout(250); await p.keyboard.up('Space'); await p.waitForTimeout(60); await p.keyboard.down('Space');
  const frames = [];
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(70); const s = await p.evaluate(() => ({ j: G.player.jumps, f: +G.player.flipT.toFixed(2), x: G.player.x - Cam.get().x, y: G.player.y - Cam.get().y })); frames.push(s); await p.screenshot({ path: 'shots/flip_' + i + '.png', clip: { x: Math.max(0, s.x * 2 - 60), y: Math.max(0, s.y * 2 - 50), width: 140, height: 140 } }); }
  console.log(JSON.stringify(frames)); console.log(errs.join('\n')); await b.close();
})();
