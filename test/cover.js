const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(400);
  const url = await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 630; c.height = 500; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    // background: world 1 layers scaled
    const bgc = document.createElement('canvas'); bgc.width = 315; bgc.height = 250; const bx = bgc.getContext('2d'); bx.imageSmoothingEnabled = false;
    bx.save(); bx.scale(315 / 480 * 1.25, 250 / 270); ART.drawBg(bx, 0, 140, 2); bx.restore();
    bx.fillStyle = '#0a161c'; bx.fillRect(0, 200, 315, 50); bx.fillStyle = '#1d3a44'; bx.fillRect(0, 200, 315, 2);
    // five phases lineup (small figure, monumental world)
    for (let i = 0; i < 5; i++) { const rx = 72 + i * 38, ry = 180; drawRobot(bx, rx, ry, { face: 1, phase: i + 1, t: 0, pose: 'idle', ab: i >= 2 ? { cannon: true, arm2: true, thrusters: i >= 3 } : i === 1 ? { arm2: true } : {} }); }
    bx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) glowDot(bx, 77 + i * 38, 192, 16, i === 4 ? '255,212,92' : '110,240,255', 0.35); bx.globalCompositeOperation = 'source-over';
    x.drawImage(bgc, 0, 0, 630, 500);
    // vignette
    const gr = x.createRadialGradient(315, 250, 120, 315, 250, 420); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)'); x.fillStyle = gr; x.fillRect(0, 0, 630, 500);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 112px "Trebuchet MS", sans-serif'; x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillText('REBOOT', 320, 128); x.fillStyle = '#e8f8ff'; x.fillText('REBOOT', 315, 122);
    x.font = '700 26px "Trebuchet MS", sans-serif'; x.fillStyle = '#7fe8f5'; x.fillText('THE LAST ROBOT', 315, 190);
    x.font = '600 17px "Trebuchet MS", sans-serif'; x.fillStyle = 'rgba(220,240,245,0.85)'; x.fillText('MK-1  →  MK-5', 315, 470);
    return c.toDataURL('image/png');
  });
  fs.writeFileSync('itch/cover.png', Buffer.from(url.split(',')[1], 'base64'));
  await b.close();
})();
