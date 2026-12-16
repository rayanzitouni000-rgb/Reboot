const fs=require('fs'); const vm=require('vm');
const ctx={console,Math,Uint8Array,Set,Map,JSON,Object,Array,module:{},Save:{settings:{lang:'fr'}},performance:{now:()=>Date.now()}};
vm.createContext(ctx);
vm.runInContext(`const W=480,H=270,TS=16; function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp=(v,a,b)=>v<a?a:v>b?b:v; const lerp=(a,b,t)=>a+(b-a)*t;`,ctx);
for(const f of ['02_data.js','03_levelgen.js']) vm.runInContext(fs.readFileSync('src/'+f,'utf8'),ctx);
const [w,l,x0,x1]=process.argv.slice(2).map(Number);
const d=ctx.generateLevel(w-1,l-1,0); const ch={0:'.',1:'#',2:'=',3:'^',4:'I',5:'~',6:'>',7:'<',8:'B',9:'v'};
const em={}; for(const e of d.ents) em[e.tx+','+e.ty]=e.t[0].toUpperCase();
for(let y=0;y<d.h;y++){ let s=''; for(let x=x0;x<x1;x++) s+=em[x+','+y]||ch[d.tiles[y*d.w+x]]; console.log(String(y).padStart(2),s); }
