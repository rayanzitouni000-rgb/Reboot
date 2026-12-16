const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message + e.stack));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(300);
  const url = await p.evaluate(() => {
    const poses = ['idle', 'run', 'run', 'run', 'run', 'jump', 'fall', 'land', 'dash', 'wall', 'attack', 'grapple', 'glide', 'shoot'];
    const [c, x] = makeCanvas(poses.length * 30, 5 * 36); x.fillStyle = '#6a8aa0'; x.fillRect(0, 0, c.width, c.height);
    for (let ph = 1; ph <= 5; ph++) poses.forEach((pose, i) => {
      const st = botState(); const fake = { vx: pose === 'run' ? 100 : pose === 'dash' ? 300 : 0, vy: pose === 'jump' ? -200 : pose === 'fall' ? 200 : 0, face: 1, atkT: 0.1, atkCombo: i % 3, chargeT: 0, shotCd: 0, cx: 0, y: 0, rope: null };
      for (let k = 0; k <= (pose === 'run' ? (i - 1) * 4 : 1); k++) drawBot(BOT_C[0], BOT_C[1], { phase: ph, ab: ph >= 3 ? { cannon: ph === 3, arm2: true } : {}, t: k / 60, pose, st, p: fake });
      renderBot(x, i * 30 + 6, (ph - 1) * 36 + 10, { face: 1, phase: ph, ab: ph >= 3 ? { cannon: ph === 3, arm2: true } : {}, t: 0.5, pose, st, p: fake });
    });
    const [c2, x2] = makeCanvas(c.width * 3, c.height * 3); x2.imageSmoothingEnabled = false; x2.drawImage(c, 0, 0, c2.width, c2.height); return c2.toDataURL();
  });
  require('fs').writeFileSync('shots/botsheet.png', Buffer.from(url.split(',')[1], 'base64'));
  console.log(errs.join('\n')); await b.close();
})();
