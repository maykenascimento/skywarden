const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SHOT='/workspace/.dev/shots';
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.evaluate(()=>document.querySelector('#titleBtns .btn[data-act="classic"]').click()); await sleep(1500);
await p.evaluate(()=>{ window.__DR.AI.on=true; });   // autopilot plays for real
let last='';
for(let i=0;i<18;i++){
  await sleep(5000);
  const s=await p.evaluate(()=>window.__DR.stats());
  const line=`w${s.wave}/${s.waveState} sc=${s.score} lv=${s.lives} kill=${s.kills} resc=${s.rescued} lost=${s.lost} en=${s.enemies} hu=${s.hums} bi=${s.biome} boss=${s.boss} fps=${s.fps}`;
  if(line!==last){ console.log(`t=${(i+1)*5}s ${line}`); last=line; }
  if(i===4) await p.screenshot({path:SHOT+'/20_soak_a.png'});
  if(s.state==='over'){ console.log('GAME OVER reached at t='+((i+1)*5)+'s'); break; }
}
await p.screenshot({path:SHOT+'/21_soak_end.png'});
console.log('final '+JSON.stringify(await p.evaluate(()=>window.__DR.stats())));
console.log('errs '+JSON.stringify([...new Set(errs)].slice(0,6)));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
