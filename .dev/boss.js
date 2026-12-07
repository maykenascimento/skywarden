const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push(e.stack||e.message));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.evaluate(()=>window.__DR.Game.start('enhanced','normal')); await sleep(1200);
await p.evaluate(()=>window.__DR.Boss.spawn()); await sleep(2500);
console.log('boss state '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;const e=D.Boss.e;
 return{hp:e.hp,max:e.maxHp,ph:D.Boss.phase,name:e.name,keys:Object.keys(e).join(',')};})));
await p.evaluate(()=>{const D=window.__DR; D.Boss.e.hp=1; D.EnemySys.kill(D.Boss.e);});
await sleep(3000);
console.log('after '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{e:!!D.Boss.e,sc:D.G.score,ws:D.G.waveState,st:D.G.state};})));
console.log('ERRS:\n'+[...new Set(errs)].slice(0,2).join('\n---\n'));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
