const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.evaluate(()=>document.querySelector('#titleBtns .btn[data-act="classic"]').click()); await sleep(1500);
await sleep(11000); // pass waveMinTime
console.log('pre '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;
  return{wave:D.G.wave,t:+D.G.waveTime.toFixed(1),min:D.Game.waveMinTime,en:D.Game.enemies.filter(e=>e.alive).length,
  landers:D.Game.enemies.filter(e=>e.alive&&e.type==='lander').length,
  unsafe:D.Game.humans.filter(h=>h.alive&&h.state!=='walk').map(h=>h.state),humTotal:D.Game.humTotal,humLost:D.Game.humLost};})));
// clear all enemies properly
await p.evaluate(()=>{const D=window.__DR; D.Game.enemies.forEach(e=>{ if(e.alive) D.EnemySys.kill(e); });
  D.Game.humans.forEach(h=>{ if(h.alive&&h.state!=='walk') h.fall(); });});
await sleep(6000);
console.log('post '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;const s=D.stats();
  return{wave:s.wave,ws:s.waveState,sc:s.score,en:s.enemies,humTotal:D.Game.humTotal,unsafe:D.Game.humans.filter(h=>h.alive&&h.state!=='walk').length};})));
await sleep(6000);
console.log('post2 '+JSON.stringify(await p.evaluate(()=>{const s=window.__DR.stats();return{wave:s.wave,ws:s.waveState,sc:s.score};})));
console.log('errs '+JSON.stringify([...new Set(errs)].slice(0,4)));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
