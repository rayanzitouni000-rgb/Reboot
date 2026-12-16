// Side objective (3 relay antennas in the Scrapyard) and enemy reinforcement calls.
// node test/objectives.js  → shots/o_*.png, prints checks, exits 1 on failure
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message + ' ' + e.stack));
  await p.goto('file://' + process.cwd() + '/build/full/index.html');
  const W = ms => p.waitForTimeout(ms), shot = n => p.screenshot({ path: 'shots/o_' + n + '.png' });
  const fails = []; const check = (ok, msg) => { console.log((ok ? 'OK   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
  await W(500);
  await p.evaluate(() => { Save.data = Save.newGame(0); Save.data.seenTips.basic = 1; Save.data.hordeTip = 1; G.start(0, 1); Scenes.go('play'); });
  await W(3200); await shot('start');
  const info = await p.evaluate(() => ({ n: OBJ.n, relays: G.ents.filter(e => e.type === 'relay').map(e => Math.round(e.x)), w: G.lv.pw }));
  check(info.n === 3 && info.relays.length === 3, 'three antennas placed ' + JSON.stringify(info));
  // walk up to the first antenna and look at it
  await p.evaluate(() => { const r = G.ents.find(e => e.type === 'relay'); G.player.x = r.x - 70; G.player.inv = 99; for (const e of G.ents) if (e.enemy) e.dead = true; });
  await W(900); await shot('relay');
  // shoot it with the pistol
  await p.evaluate(() => { const r = G.ents.find(e => e.type === 'relay'); G.player.face = 1; });
  const hp0 = await p.evaluate(() => G.ents.find(e => e.type === 'relay').hp);
  await p.mouse.move(900, 300); await p.mouse.down(); await W(1500); await p.mouse.up();
  const hp1 = await p.evaluate(() => { const r = G.ents.find(e => e.type === 'relay' && e.x > G.player.x); return r ? r.hp : -1; });
  check(hp1 < hp0, 'pistol shots damage the antenna (' + hp0 + ' → ' + hp1 + ')');
  await shot('relay_hit');
  // destroy all three
  for (let i = 0; i < 3; i++) {
    await p.evaluate(() => { const r = G.ents.find(e => e.type === 'relay' && !e.dead); G.player.x = r.x - 60; r.hurt(9999, 1); });
    await W(i === 0 ? 400 : 700); if (i === 0) await shot('relay_boom');
  }
  await W(500); await shot('obj_done');
  const st = await p.evaluate(() => ({ done: OBJ.done, complete: OBJ.complete, wrecks: OBJ.wrecks.length }));
  check(st.done === 3 && st.complete && st.wrecks === 3, 'objective complete ' + JSON.stringify(st));
  // reinforcement call: place a drone in front of the player and wait
  const call = await p.evaluate(() => {
    CALL.cd = 0; CALL.active = null; HORDE.next = 99;
    const o = spawnEntity({ t: 'armored', tx: Math.floor((G.player.x + 120) / TS), ty: 12 }); G.ents.push(o);
    Math.random = (r => () => 0.1)(Math.random);
    return o.type;
  });
  await W(1200); await shot('call');
  const c1 = await p.evaluate(() => !!CALL.active);
  check(c1, 'an enemy that sees the player starts a call (' + call + ')');
  await W(2600);
  const c2 = await p.evaluate(() => ({ active: !!CALL.active, drops: HORDE.drops.length + HORDE.pods.length }));
  check(!c2.active && c2.drops > 0, 'the call ends with a drop pod ' + JSON.stringify(c2));
  // interrupted call
  await p.evaluate(() => { CALL.cd = 0; const o = spawnEntity({ t: 'armored', tx: Math.floor((G.player.x - 120) / TS), ty: 12 }); G.ents.push(o); });
  await W(800);
  const c3 = await p.evaluate(() => { const a = CALL.active; if (a) a.e.kill(); return !!a; });
  await W(300);
  const c4 = await p.evaluate(() => ({ active: !!CALL.active, cd: CALL.cd }));
  check(c3 && !c4.active && c4.cd > 0, 'killing the caller cuts the call');
  await shot('call_cut');
  // results screen shows the side objective
  await p.evaluate(() => { G.levelComplete(); });
  await W(2600); await shot('results');
  const res = await p.evaluate(() => ({ scene: Scenes.name, obj: G.result && G.result.obj }));
  check(res.scene === 'results' && res.obj && res.obj.done === 3, 'results show the side objective ' + JSON.stringify(res));
  // other worlds have no antennas yet, boss level neither
  const other = await p.evaluate(() => { G.start(1, 0); const a = G.ents.filter(e => e.type === 'relay').length; G.start(0, 5); return a + G.ents.filter(e => e.type === 'relay').length; });
  check(other === 0, 'no antennas outside the Scrapyard missions');
  check(errs.length === 0, 'no JS errors' + (errs.length ? ':\n' + errs.slice(0, 8).join('\n') : ''));
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
