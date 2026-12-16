// ============================================================
// Fixes: an arena that locked its gates must reopen when the player respawns outside it
// (otherwise the red barrier blocks the way forever), and never stay locked for too long.
// ============================================================
function reopenArenas() {
  for (const e of G.ents) if (e.type === 'arena' && e.state === 'locked') {
    for (const g2 of e.gates) g2.active = false; G.lv.solids = G.lv.solids.filter(s => !e.gates.includes(s)); e.gates = []; e.state = 'idle'; e.lockT = 0;
    for (const en of G.ents) if (en.arena && en.enemy && !en.dead) { en.alert = 0; en.state = 'patrol'; if (en.home) { en.x = en.home.x; en.y = en.home.y; en.vx = 0; en.vy = 0; } }
  }
}
const _respawnFix = G.respawnPlayer;
G.respawnPlayer = function () { reopenArenas(); return _respawnFix.call(this); };
const _arenaUpd = Arena.prototype.update;
Arena.prototype.update = function (dt) {
  _arenaUpd.call(this, dt);
  if (this.state === 'locked') {
    this.lockT = (this.lockT || 0) + dt; const p = G.player;
    const inside = p.x > this.x - 4 && p.x < this.x + this.w + 4;
    // the player ended up outside (knockback, respawn...) or the fight dragged on: open up
    if (!inside || this.lockT > 60) { const st = this.state; reopenArenas(); if (this.lockT > 60) this.state = 'done'; }
  }
};
