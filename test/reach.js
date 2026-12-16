const fs=require('fs'); const vm=require('vm');
const ctx={console,Math,Uint8Array,Set,Map,JSON,Object,Array,module:{},Save:{settings:{lang:'fr'}},performance:{now:()=>Date.now()}};
vm.createContext(ctx);
vm.runInContext(`const W=480,H=270,TS=16; function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp=(v,a,b)=>v<a?a:v>b?b:v; const lerp=(a,b,t)=>a+(b-a)*t;`,ctx);
for(const f of ['02_data.js','03_levelgen.js']) vm.runInContext(fs.readFileSync('src/'+f,'utf8'),ctx);
let eng=fs.readFileSync('src/04_engine.js','utf8'); eng=eng.slice(0,eng.indexOf('// ---------------- particles'));
vm.runInContext(eng+`
function simulate(lv, x, y, prog, ab, winds){
  const b={x,y:y-(0),w:12,h:30,vx:prog.vx0,vy:0}; let t=0, jumps=0, dashT=0, dashed=false, ground=true, grav, landed=null;
  const dt=1/60; let started=false;
  for(let i=0;i<240;i++){
    t+=dt;
    // input
    const dir=prog.dir;
    if(dashT>0){dashT-=dt; b.vx=dir*310; b.vy=0;}
    else { const target=dir*104; const acc=ground?1300:850; if(b.vx<target)b.vx=Math.min(target,b.vx+acc*dt); else if(b.vx>target) b.vx=Math.max(target,b.vx-acc*dt);
      if(i===0 && prog.jump){ b.vy=-318; jumps=1; ground=false; started=true;}
      if(ab.djump && prog.dj && Math.abs(t-prog.dj)<dt/2 && jumps<2){ b.vy=-285; jumps=2; }
      if(ab.dash && prog.dash && Math.abs(t-prog.dash)<dt/2 && !dashed){ dashT=0.16; dashed=true; b.vy=0; }
      grav=980; if(b.vy<0 && t>prog.hold) grav*=2.4;
      b.vy=Math.min(b.vy+grav*dt,380);
      if(ab.glide && prog.glide && b.vy>0) b.vy=Math.min(b.vy,42);
      for(const wd of winds){ if(b.x+b.w>wd.x && b.x<wd.x+wd.w) b.vy=lerp(b.vy,-150,Math.min(1,dt*4)); }
    }
    const r=moveBody(lv,b,dt,{});
    if(r.ground && i>2){ landed={x:b.x,y:b.y}; break; }
    if(r.ground) ground=true; else ground=false;
    if(b.y>lv.ph+20) return null;
  }
  return landed;
}
;this.Level=Level;this.WORLD_ABIL=WORLD_ABIL;`,ctx);
function check(w,l){ if(process.env.DBG){ const data=ctx.generateLevel(w,l,0); const lv=new ctx.Level(data); for(let i=0;i<lv.tiles.length;i++) if(lv.tiles[i]===8) lv.tiles[i]=0; for(const x0 of [1306.9333,1310.93,1314.93]){ for(const jj of [false,true]){ const r=ctx.simulate(lv,x0,178,{dir:1,vx0:0,jump:jj,hold:0.15},{jump:true},[]); console.log("rest",jj,x0,r);} const r=ctx.simulate(lv,x0,178,{dir:1,vx0:104,jump:false,hold:0},{jump:true},[]); console.log('walk from',x0,'->',r); } process.exit(0); }
  const data=ctx.generateLevel(w,l,0); const lv=new ctx.Level(data);
  for(let i=0;i<lv.tiles.length;i++) if(lv.tiles[i]===8) lv.tiles[i]=0;
  const ab={}; for(const a of ['jump',...ctx.WORLD_ABIL[w]]) ab[a]=true;
  // static platforms from entities
  const winds=[]; let exit=null, start=null; const anchors=[]; const frags=[];
  for(const e of data.ents){
    if(e.t==='mplat'){ lv.solids.push({x:e.tx*16,y:e.ty*16,w:e.w*16,h:8,top:true,active:true}); lv.solids.push({x:e.tx*16+(e.dx||0)*16,y:e.ty*16+(e.dy||0)*16,w:e.w*16,h:8,top:true,active:true}); }
    if(e.t==='fplat') lv.solids.push({x:e.tx*16,y:e.ty*16,w:e.w*16,h:8,top:true,active:true});
    if(e.t==='block') lv.solids.push({x:e.tx*16-3+ (8*16),y:e.ty*16-6,w:22,h:22,active:true}); // assume pushed to ledge
    if(e.t==='wind') winds.push({x:e.tx*16,w:e.w*16});
    if(e.t==='exit') exit=e; if(e.t==='start') start=e; if(e.t==='anchor') anchors.push(e); if(e.t==='fragment') frags.push(e);
    if(e.t==='bossgate'||e.t==='door') {}
  }
  const progs=[];
  for(const dir of [-1,0,1]) for(const vx0 of [0,dir*104]) {
    progs.push({dir,vx0,jump:false,hold:0});
    for(const hold of [0.06,0.15,0.4]) { progs.push({dir,vx0,jump:true,hold}); if(ab.djump) for(const dj of [0.2,0.33,0.5]) progs.push({dir,vx0,jump:true,hold:dj+0.4,dj}); }
    if(ab.dash) { progs.push({dir,vx0,jump:true,hold:0.4,dash:0.3}); if(ab.djump) progs.push({dir,vx0,jump:true,hold:1,dj:0.33,dash:0.55}); progs.push({dir,vx0,jump:false,hold:0,dash:0.02}); }
    if(ab.glide) { progs.push({dir,vx0,jump:true,hold:1,dj:0.33,glide:true}); progs.push({dir,vx0,jump:true,hold:1,dj:0.33,glide:true,dash:0.7}); }
  }
  const key=(x,y)=>Math.round(x/8)+','+Math.round(y/4);
  const sx=start.tx*16+3, sy=(start.ty+1)*16-30;
  const seen=new Map(); const q=[[sx,sy]]; seen.set(key(sx,sy),1);
  let maxX=0; let found=false;
  while(q.length){ const [x,y]=q.shift(); maxX=Math.max(maxX,x);
    if(exit && Math.abs(x-exit.tx*16)<20 && Math.abs(y-(exit.ty*16-14))<28) { found=true; }
    for(const p of progs){ const r=ctx.simulate(lv,x,y,p,ab,winds); if(!r) continue; const k=key(r.x,r.y); if(seen.has(k)) continue; seen.set(k,1); q.push([r.x,r.y]); }
    // grapple edges: reach anchor, chain anchors, drop from swing positions
    if(ab.grapple) for(const a of anchors){ const ax=a.tx*16+8, ay=a.ty*16+8; if(Math.hypot(ax-x-6,ay-y-15)<135 && ay<y+23 && !a.got){ a.got=true; const chain=[a]; const stack=[a]; while(stack.length){ const c=stack.pop(); for(const o of anchors){ if(o.got) continue; if(Math.abs(o.tx-c.tx)*16<180 && Math.abs(o.ty-c.ty)*16<70){ o.got=true; chain.push(o); stack.push(o);} } }
      for(const c of chain){ const cx=c.tx*16+8, cy=c.ty*16+8; for(const dx of [-110,-80,-50,50,80,110]) for(const dy of [20,50]){ const b={x:cx+dx,y:cy+dy,w:12,h:30,vx:Math.sign(dx)*104,vy:-150}; if(lv.rectHits(b.x,b.y,12,30)) continue; for(let i=0;i<200;i++){ b.vy=Math.min(b.vy+980/60,380); const r=ctx.moveBody(lv,b,1/60,{}); if(r.ground){ const k=key(b.x,b.y); if(!seen.has(k)){seen.set(k,1); q.push([b.x,b.y]);} break;} if(b.y>lv.ph) break; } } } } }
    // wall climb: if has wall and a wall is adjacent, allow climbing up to its top inside shafts
    if(ab.wall){ for(const d of [-1,1]){ const tx=Math.floor((x+(d>0?14:-2))/16); const ty=Math.floor((y+15)/16); if(lv.solidAt(tx,ty)){ /* climb chimney: search upward for free stand spot */ for(let yy=y-16;yy>0;yy-=16){ const b={x,y:yy,w:12,h:30}; if(lv.rectHits(x,yy,12,30)) continue; for(const dx of [-24,24,-40,40]){ const b2={x:x+dx,y:yy,w:12,h:30,vx:0,vy:0}; if(lv.rectHits(b2.x,b2.y,12,30)) continue; for(let i=0;i<60;i++){ b2.vy=Math.min(b2.vy+980/60,380); const r=ctx.moveBody(lv,b2,1/60,{}); if(r.ground){ if(b2.y<y-40){ const k=key(b2.x,b2.y); if(!seen.has(k)){seen.set(k,1); q.push([b2.x,b2.y]);} } break;} } } } } } }
  }
  if(process.env.DBG2){ const xs=[...seen.keys()].map(k=>k.split(',').map(Number)).filter(([a,b])=>a*8>1280&&a*8<1440).map(([a,b])=>[a*8,b*4]); console.log(JSON.stringify(xs.slice(0,60))); console.log(frags.map(f=>[f.tx*16,f.ty*16])); }
  // fragments reachable?
  const fr=frags.map(f=>{ for(const k of seen.keys()){ const [kx,ky]=k.split(',').map(Number); if(Math.abs(kx*8-f.tx*16)<20 && Math.abs(ky*4+15-f.ty*16)<26) return 1; } return 0; });
  return {found, maxX:Math.round(maxX/16), w:data.w, frags:fr.join(''), nodes:seen.size};
}
const args=process.argv.slice(2);
const list=args.length?args.map(s=>s.split('-').map(n=>+n-1)):[].concat(...[0,1,2,3,4,5,6,7].map(w=>[0,1,2,3,4].map(l=>[w,l])));
for(const [w,l] of list){ const t0=Date.now(); const r=check(w,l); console.log(`W${w+1}L${l+1} exit=${r.found?'OK':'FAIL'} reach=${r.maxX}/${r.w} frags=${r.frags} nodes=${r.nodes} ${Date.now()-t0}ms`); }
