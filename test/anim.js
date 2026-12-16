const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(400);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.abilities.arm2 = true; Save.data.abilities.djump = true; Save.data.phase = 2; Save.data.tod = 0.72; G.start(3, 0); Scenes.go('play'); G.player.inv = 999; });
  await p.waitForTimeout(800); await p.keyboard.down('ArrowRight'); const frames = [];
  for (let i = 0; i < 16; i++) { if (i === 6) await p.keyboard.press('Space'); if (i === 10) await p.keyboard.press('KeyJ'); await p.waitForTimeout(70); const box = await p.evaluate(() => { const c = Cam.get(); return [G.player.x - c.x, G.player.y - c.y]; }); frames.push(await p.screenshot({ clip: { x: Math.max(0, box[0] * 2 - 80), y: Math.max(0, box[1] * 2 - 70), width: 180, height: 140 } })); }
  await p.keyboard.up('ArrowRight');
  frames.forEach((f, i) => require('fs').writeFileSync('shots/an_' + String(i).padStart(2, '0') + '.png', f));
  console.log(errs.join('\n')); await b.close();
})();
