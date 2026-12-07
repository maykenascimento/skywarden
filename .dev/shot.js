const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.evaluate(()=>document.querySelector('#titleBtns .btn[data-act="enhanced"]').click()); await sleep(2500);
await p.evaluate(()=>{const D=window.__DR; D.G.waveTime=99;
  for(let i=0;i<7;i++) D.EnemySys.spawn(['lander','swarm','mutant','bomber','pod'][i%5], D.Player.x+300+i*160, D.Player.y+40+((i*37)%120), {});
  D.Player.invuln=999; D.G.score=12450; D.G.combo=4; D.G.bombs=4;});
await sleep(1200);
await p.keyboard.down('Space'); await sleep(900); await p.keyboard.up('Space'); await sleep(700);
await p.screenshot({path:'/workspace/.dev/shots/60_final_play.png'});
console.log('shot ok');
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
