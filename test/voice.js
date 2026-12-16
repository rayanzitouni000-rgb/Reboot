const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(800);
  await p.mouse.click(400, 300); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  const r = await p.evaluate(async () => { if (!Audio2.ctx && Audio2.init) Audio2.init(); VOICE.load(); await new Promise(r => setTimeout(r, 1500)); return { ctx: !!Audio2.ctx, keys: Object.keys(window.REBOOT_VOICE), loaded: Object.keys(VOICE.buf).map(k => k + ':' + VOICE.buf[k].duration.toFixed(2)) }; });
  console.log(JSON.stringify(r)); console.log(errs.join('\n') || 'no errors'); await b.close();
})();
