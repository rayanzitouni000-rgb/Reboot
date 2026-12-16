const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 700 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 480; c.height = 200; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.fillStyle = '#1d4a55'; x.fillRect(0, 0, 480, 200);
    const poses = ['idle', 'run', 'run', 'run', 'jump', 'fall', 'attack', 'grapple'];
    for (let ph = 1; ph <= 5; ph++) { const ab = ph >= 3 ? { cannon: ph >= 3, arm2: true, thrusters: ph >= 4 } : ph === 2 ? { arm2: true } : {}; poses.forEach((po, i) => drawRobot(x, 12 + i * 28, 10 + (ph - 1) * 36, { face: 1, phase: ph, t: i * 0.09, pose: po, ab: po === 'attack' || po === 'grapple' ? Object.assign({}, ab, { cannon: false }) : ab })); }
    const ex = 250; const fake = { x: 0, y: 0, t: 0, face: 1, vx: 0, flash: 0, hp: 1, maxHp: 1, w: 16, h: 10, drawHp() {}, state: '' };
    ESPR.spider.draw(x, ex, 20, 0, 1); ESPR.drone.draw(x, ex + 30, 16, 0, 1); ESPR.armored.draw(x, ex + 60, 10, 0, 1); ESPR.hunter.draw(x, ex + 95, 14, 0, 1); ESPR.titan.draw(x, ex + 120, 2, 0, 1); ESPR.turret.draw(x, ex + 160, 24, 0, 1);
    let px = 250; for (const k of Object.keys(PROP_ART)) { const s = propSprite(k, 0); x.drawImage(s, px, 120 - s.height + 40); px += s.width + 3; if (px > 470) break; }
    const big = document.createElement('canvas'); big.width = 1920; big.height = 640; const bx = big.getContext("2d"); bx.imageSmoothingEnabled = false; bx.drawImage(c, 0, 0, 240, 80, 0, 0, 1920, 640);
    document.body.innerHTML = ''; document.body.appendChild(big); big.style.cssText = 'position:fixed;left:0;top:0;width:1920px;height:640px';
  });
  await p.waitForTimeout(200); await p.screenshot({ path: 'shots/zoom.png', clip: { x: 0, y: 0, width: 1920, height: 640 } });
  console.log(errs.join('\n')); await b.close();
})();
