const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.evaluate(()=>document.querySelector('#titleBtns .btn[data-act="classic"]').click()); await sleep(1500);
// force: clear enemies, push wave clock past minimum
await p.evaluate(()=>{const D=window.__DR; D.G.waveTime=99;
  D.Game.enemies.forEach(e=>{ if(e.alive) D.EnemySys.kill(e); });});
await sleep(4000);
console.log('clear1 '+JSON.stringify(await p.evaluate(()=>{const s=window.__DR.stats();return{wave:s.wave,ws:s.waveState,sc:s.score};})));
await sleep(5000);
console.log('clear2 '+JSON.stringify(await p.evaluate(()=>{const s=window.__DR.stats();return{wave:s.wave,ws:s.waveState,sc:s.score,en:s.enemies,biome:s.biome};})));
// force planet destruction (all humans lost)
await p.evaluate(()=>{const D=window.__DR; D.Game.humans.forEach(h=>{ if(h.alive) h.lost(); });});
await sleep(5000);
console.log('destruct '+JSON.stringify(await p.evaluate(()=>{const s=window.__DR.stats();return{st:s.state,wave:s.wave,sc:s.score,lost:s.lost};})));
await p.screenshot({path:'/workspace/.dev/shots/22_destruct.png'});
await sleep(6000);
console.log('after  '+JSON.stringify(await p.evaluate(()=>{const s=window.__DR.stats();return{st:s.state,wave:s.wave,sc:s.score,biome:s.biome};})));
// game over path
await p.evaluate(()=>{const D=window.__DR; D.G.lives=0; D.Player.lives=0; if(D.Player.alive) D.Player.crash();});
await sleep(6000);
console.log('over   '+JSON.stringify(await p.evaluate(()=>{const s=window.__DR.stats();return{st:s.state,sc:s.score,over:window.__DR.G.gameOver};})));
await p.screenshot({path:'/workspace/.dev/shots/23_over.png'});
console.log('errs '+JSON.stringify([...new Set(errs)].slice(0,5)));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
