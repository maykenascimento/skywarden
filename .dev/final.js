const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.evaluate(()=>window.__DR.Game.start('enhanced','normal')); await sleep(1200);
await p.evaluate(()=>window.__DR.Boss.spawn(5)); await sleep(2000);
console.log('boss0 '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{hp:D.Boss.hp,max:D.Boss.maxHp,ph:D.Boss.phase};})));
await p.evaluate(()=>window.__DR.Boss.damage(99999)); await sleep(2500);
console.log('boss1 '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{alive:D.Boss.e?D.Boss.e.alive:null,sc:D.G.score,banner:document.getElementById('banner')?document.getElementById('banner').textContent.slice(0,40):null};})));
// wave progression: clear + force clock
await p.evaluate(()=>{const D=window.__DR; D.G.waveTime=99; D.Game.enemies.forEach(e=>{if(e.alive)D.EnemySys.kill(e);});});
await sleep(3000);
console.log('w1 '+JSON.stringify(await p.evaluate(()=>({ws:window.__DR.G.waveState,brk:+window.__DR.G.waveBreak.toFixed(1)}))));
await sleep(30000);
console.log('w2 '+JSON.stringify(await p.evaluate(()=>({wave:window.__DR.G.wave,ws:window.__DR.G.waveState,biome:window.__DR.G.biomeIdx,space:window.__DR.G.space}))));
// smart bomb
await p.evaluate(()=>{const D=window.__DR; D.G.bombs=5; D.G.waveTime=0;});
const n0=await p.evaluate(()=>window.__DR.Game.enemies.filter(e=>e.alive).length);
await p.keyboard.press('KeyX'); await sleep(2500);
console.log('bomb '+JSON.stringify(await p.evaluate(()=>({bombs:window.__DR.G.bombs,en:window.__DR.Game.enemies.filter(e=>e.alive).length,kills:window.__DR.G.kills})))+ ' before='+n0);
await p.screenshot({path:'/workspace/.dev/shots/50_final.png'});
console.log('errs '+JSON.stringify([...new Set(errs)].slice(0,6)));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
