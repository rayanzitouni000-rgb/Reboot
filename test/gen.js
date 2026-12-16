const fs=require('fs'); const vm=require('vm');
const ctx={console,Math,Uint8Array,module:{},Save:{settings:{lang:'fr'}}};
vm.createContext(ctx);
vm.runInContext(`function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }`,ctx);
vm.runInContext(fs.readFileSync('src/02_data.js','utf8').replace(/^const /gm,'var '),ctx);
vm.runInContext(fs.readFileSync('src/03_levelgen.js','utf8').replace(/^const /gm,'var '),ctx);
const out=[];
for(let w=0;w<8;w++)for(let l=0;l<6;l++){const lv=ctx.generateLevel(w,l,0); const fr=lv.ents.filter(e=>e.t==='fragment').length; const types={}; lv.ents.forEach(e=>types[e.t]=(types[e.t]||0)+1);
 out.push(`W${w+1}L${l+1} w=${lv.w} frags=${fr} exit=${types.exit||0} cp=${types.checkpoint||0} ents=${JSON.stringify(types)}`);
 if(process.argv[2]===`${w+1}-${l+1}`){ let s=''; for(let y=0;y<17;y++){let r='';for(let x=0;x<lv.w;x++){const t=lv.tiles[y*lv.w+x]; r+=' #=^IL><B v'[t]||'?';} s+=r+'\n';} const em={}; lv.ents.forEach(e=>{const ch={spider:'s',drone:'d',armored:'a',turret:'t',hunter:'h',titan:'T',fragment:'F',start:'S',exit:'E',checkpoint:'k',chest:'c',crate:'x',pickup:'$',health:'+',anchor:'O',door:'D',terminal:'K',target:'o',press:'P',gear:'G',mplat:'M',fplat:'f',block:'X',icicle:'i',firejet:'j',barrier:'|',laser:'-',wind:'w',arena:'A',boss:'B',bossgate:'g'}[e.t]||'?'; const rows=s.split('\n'); const row=rows[e.ty]; if(row&&e.tx<row.length){rows[e.ty]=row.slice(0,e.tx)+ch+row.slice(e.tx+1); s=rows.join('\n');}}); console.log(s);}
}
console.log(out.join('\n'));
