const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.on('pageerror', e => console.log('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(700);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.flyTip = 1; G.start(0, 1); Scenes.go('play'); G.player.inv = 999;
    const P = G.player; window.LOG = []; const u = P.update; P.update = function (dt) { if (Input.hit('jump')) LOG.push(JSON.stringify({ g: this.ground, c: +this.coyote.toFixed(2), w: this.wallDir, act: !!this.act, rep: this.repairT, j: this.jumps, en: this.en | 0, fly: !!this.fly })); return u.call(this, dt); }; });
  await p.waitForTimeout(300);
  for (let i = 0; i < 3; i++) { await p.keyboard.press('Space'); await p.waitForTimeout(150); }
  console.log(await p.evaluate(() => LOG.join('\n') + '\nfly=' + G.player.fly));
  await b.close();
})();
