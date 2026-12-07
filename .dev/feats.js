const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.evaluate(()=>document.querySelector('#titleBtns .btn[data-act="classic"]').click()); await sleep(2000);
// 1) RESCUE: put a humanoid in float state on top of the player
await p.evaluate(()=>{const D=window.__DR,h=D.Game.humans.find(x=>x.alive);
  h.state='float'; h.x=D.Player.x; h.y=D.Player.y; h.mesh.visible=true;});
await sleep(2500);
console.log('rescue '+JSON.stringify(await p.evaluate(()=>({rescued:window.__DR.G.rescued,sc:window.__DR.G.score,combo:window.__DR.G.combo}))));
// 2) PICKUP
console.log('pickup kinds '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;
  const before=D.Pickups.list.length; D.Pickups.spawn(D.Player.x,D.Player.y,'power'); return {before,after:D.Pickups.list.length};})));
await sleep(2500);
console.log('pickup2 '+JSON.stringify(await p.evaluate(()=>({n:window.__DR.Pickups.list.length,wpn:window.__DR.Player.weapon?window.__DR.Player.weapon().name:null}))));
// 3) MINE
await p.evaluate(()=>{const D=window.__DR; const n0=D.Mines.list.length;
  try{ D.Mines.spawn(D.Player.x,D.Player.y,0);}catch(e){ return 'spawnerr:'+e.message; }
  return {n0,n1:D.Mines.list.length};});
await sleep(2500);
console.log('mine '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{n:D.Mines.list.length,alive:D.Player.alive,shield:D.Player.shield|0,hp:D.Player.hp};})));
// 4) ACE lives
await p.evaluate(()=>window.__DR.UI.toTitle()); await sleep(600);
await p.evaluate(()=>{const D=window.__DR; D.G.diff='hard'; D.Game.start('classic');}); await sleep(1200);
console.log('ace '+JSON.stringify(await p.evaluate(()=>({lives:window.__DR.G.lives,diff:window.__DR.G.diff,name:window.__DR.DIFF.hard.name}))));
// 5) BOSS defeat
await p.evaluate(()=>window.__DR.UI.toTitle()); await sleep(600);
await p.evaluate(()=>{const D=window.__DR; D.G.diff='normal'; D.Game.start('enhanced');}); await sleep(1200);
await p.evaluate(()=>{const D=window.__DR; D.Boss.spawn();}); await sleep(2000);
console.log('boss0 '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{e:!!D.Boss.e,hp:D.Boss.e?D.Boss.e.hp:null,max:D.Boss.maxHp,ph:D.Boss.phase};})));
await p.evaluate(()=>{const D=window.__DR; if(D.Boss.e){ D.Boss.e.hp=1; D.EnemySys.kill(D.Boss.e); }});
await sleep(3000);
console.log('boss1 '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{e:!!D.Boss.e,alive:D.Boss.e?D.Boss.e.alive:null,sc:D.G.score,kills:D.G.kills};})));
await p.screenshot({path:'/workspace/.dev/shots/40_feats.png'});
console.log('errs '+JSON.stringify([...new Set(errs)].slice(0,6)));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
