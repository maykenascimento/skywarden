const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.evaluate(()=>document.querySelector('#titleBtns .btn[data-act="classic"]').click()); await sleep(2000);
// RESCUE via falling state on top of player
await p.evaluate(()=>{const D=window.__DR,h=D.Game.humans.find(x=>x.alive);
  h.state='falling'; h.x=D.Player.x; h.y=D.Player.y+4; h.vy=0; h.mesh.visible=true;});
await sleep(2000);
console.log('rescue '+JSON.stringify(await p.evaluate(()=>({rescued:window.__DR.G.rescued,carry:!!window.__DR.Player.carry,sc:window.__DR.G.score}))));
await sleep(2500);
console.log('rescue2 '+JSON.stringify(await p.evaluate(()=>({rescued:window.__DR.G.rescued,carry:!!window.__DR.Player.carry,sc:window.__DR.G.score}))));
// PICKUP valid kind
await p.evaluate(()=>{const D=window.__DR; D.Pickups.spawn(D.Player.x,D.Player.y,1);});
await sleep(2000);
console.log('pickup '+JSON.stringify(await p.evaluate(()=>({n:window.__DR.Pickups.list.filter(x=>x.alive).length,sc:window.__DR.G.score}))));
// MINE correct signature
await p.evaluate(()=>{const D=window.__DR; D.Mines.spawn(D.Player.x,D.Player.y,0,0,0);});
await sleep(2200);
console.log('mine '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{n:D.Mines.list.filter(x=>x.alive).length,alive:D.Player.alive,shield:D.Player.shield|0};})));
// ACE
await p.evaluate(()=>window.__DR.UI.toTitle()); await sleep(500);
await p.evaluate(()=>window.__DR.Game.start('classic','hard')); await sleep(1200);
console.log('ace '+JSON.stringify(await p.evaluate(()=>({lives:window.__DR.G.lives,diff:window.__DR.G.diff,name:window.__DR.DIFF[window.__DR.G.diff].name}))));
// BOSS
await p.evaluate(()=>window.__DR.UI.toTitle()); await sleep(500);
await p.evaluate(()=>window.__DR.Game.start('enhanced','normal')); await sleep(1200);
await p.evaluate(()=>window.__DR.Boss.spawn()); await sleep(2000);
console.log('boss0 '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{e:!!D.Boss.e,hp:D.Boss.e?D.Boss.e.hp:null,ph:D.Boss.phase,bar:!!D.Boss.e};})));
await p.evaluate(()=>{const D=window.__DR; if(D.Boss.e){D.Boss.e.hp=1; D.EnemySys.kill(D.Boss.e);}});
await sleep(3000);
console.log('boss1 '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{e:!!D.Boss.e,alive:D.Boss.e?D.Boss.e.alive:null,sc:D.G.score,kills:D.G.kills};})));
console.log('errs '+JSON.stringify([...new Set(errs)].slice(0,6)));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
