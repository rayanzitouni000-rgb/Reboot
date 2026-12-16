const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + process.cwd() + '/build/full/index.html'); await p.waitForTimeout(400);
  const [w, l] = (process.argv[2] || '1-1').split('-').map(n => +n - 1);
  await p.evaluate(([w, l]) => {
    Save.data = Save.newGame(0); for (let i = 0; i < w; i++) { const g = BOSSES[WORLDS[i].boss].gives; (g.abilities || []).forEach(a => Save.data.abilities[a] = true); if (g.phase) Save.data.phase = g.phase; }
    G.start(w, l); Scenes.go('play');
    window.BOT = { log: [], stuckT: 0, lastX: 0, jumpHold: 0 };
    setInterval(() => {
      const P = G.player, lv = G.lv; if (!P || Scenes.name !== 'play') return; const H = Input.held;
      H.add('KeyD');
      const fx = Math.floor((P.x + P.w + 6) / 16), fy = Math.floor((P.y + P.h + 2) / 16), hy = Math.floor((P.y + 10) / 16);
      const wall = lv.solidAt(fx, hy) || lv.solidAt(fx, hy - 1) || G.lv.solids.some(s => s.active && !s.top && s.x < P.x + P.w + 10 && s.x + s.w > P.x + P.w && s.y < P.y + P.h && s.y + s.h > P.y);
      let gap = true; for (let k = 0; k < 2; k++) { const t = lv.t(fx + k, fy); if (SOLID_T.has(t) || t === 2) gap = false; }
      const spike = lv.t(fx, fy - 1) === 3 || lv.t(fx + 1, fy - 1) === 3;
      const enemy = G.ents.some(e => e.enemy && !e.dead && Math.abs(e.cx - P.cx) < 30 && Math.abs(e.cy - P.cy) < 24);
      if (enemy && Math.random() < 0.5) { Input.pressed.add('KeyJ'); }
      if (P.ground && (wall || gap || spike) && BOT.jumpHold <= 0) { Input.pressed.add('Space'); H.add('Space'); BOT.jumpHold = 22; }
      if (BOT.jumpHold > 0) { BOT.jumpHold--; if (BOT.jumpHold === 8 && !P.ground && Save.data.abilities.djump) Input.pressed.add('Space'); if (BOT.jumpHold === 0) H.delete('Space'); }
      if (Math.abs(P.x - BOT.lastX) < 0.5) BOT.stuckT++; else BOT.stuckT = 0; BOT.lastX = P.x;
      if (BOT.stuckT > 120) { BOT.stuckT = 0; Input.pressed.add('Space'); H.add('Space'); BOT.jumpHold = 22; }
    }, 1000 / 60);
  }, [w, l]);
  let lastTx = 0, sameN = 0;
  for (let s = 0; s < 120; s++) {
    await p.waitForTimeout(1000);
    const st = await p.evaluate(() => ({ x: Math.floor(G.player.x / 16), w: G.lv.w, hp: Math.round(G.player.hp), deaths: Save.data.stats.deaths, scene: Scenes.name, kills: G.kills, t: Math.round(G.time) }));
    if (s % 10 === 0 || st.scene !== 'play') console.log(JSON.stringify(st));
    if (st.scene !== 'play') break;
    if (st.x === lastTx) sameN++; else sameN = 0; lastTx = st.x;
    if (sameN > 15) { console.log('STUCK at', st.x); await p.screenshot({ path: 'shots/bot_stuck.png' }); break; }
  }
  console.log('errors', errs.join('\n'));
  await b.close();
})();
