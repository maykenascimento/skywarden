const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.click('#titleBtns .btn[data-act="classic"]'); await sleep(1500);
// park an enemy 150px ahead, keep it pinned, fire
await p.evaluate(()=>{ const D=window.__DR; D.Player.x=1000; D.Player.y=400; D.Player.vx=0; D.Player.vy=0; D.Player.dir=1;
  const e=D.EnemySys.spawn('lander',1150,400,{dir:1}); window.__E=e; });
for(let i=0;i<12;i++){
  await p.evaluate(()=>{ const D=window.__DR; const e=window.__E; if(e&&e.alive){ e.x=D.Player.x+150; e.y=D.Player.y; e.vx=0; e.vy=0; } D.Player.x=1000; D.Player.y=400; D.Player.dir=1; });
  await p.keyboard.down('Space'); await sleep(120); await p.keyboard.up('Space'); await sleep(60);
}
const r=await p.evaluate(()=>{const D=window.__DR;return{ehp:window.__E?window.__E.hp:null,ead:window.__E?window.__E.alive:null,shots:D.G.shots,hits:D.G.hits,score:D.G.score,kills:D.G.kills,combo:D.G.combo};});
console.log('COLLISION '+JSON.stringify(r));
console.log('errs '+JSON.stringify([...new Set(errs)].slice(0,3)));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
