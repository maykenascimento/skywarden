const { chromium } = require('/tmp/pw/node_modules/playwright');
const fs=require('fs'); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const out=[]; const say=(k,v)=>out.push(k+' '+JSON.stringify(v));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.evaluate(()=>window.__DR.Game.start('enhanced','normal')); await sleep(1200);
await p.evaluate(()=>window.__DR.Boss.spawn(5)); await sleep(2000);
say('boss0',await p.evaluate(()=>({hp:window.__DR.Boss.hp,max:window.__DR.Boss.maxHp,ph:window.__DR.Boss.phase})));
await p.evaluate(()=>window.__DR.Boss.damage(99999)); await sleep(2500);
say('boss1',await p.evaluate(()=>({alive:window.__DR.Boss.e?window.__DR.Boss.e.alive:null,sc:window.__DR.G.score})));
// smart bomb with enemies present
await p.evaluate(()=>{const D=window.__DR; D.G.waveTime=99;
  for(let i=0;i<6;i++) D.EnemySys.spawn('lander', D.Player.x+300+i*120, 300, {});
  D.G.bombs=5;});
await sleep(1500);
const n0=await p.evaluate(()=>window.__DR.Game.enemies.filter(e=>e.alive).length);
await p.evaluate(()=>{window.__DR.Input.pressed.bomb=true; window.__DR.Input.keys.bomb=true;});
await sleep(2500);
say('bomb',{before:n0,after:await p.evaluate(()=>window.__DR.Game.enemies.filter(e=>e.alive).length),
  bombs:await p.evaluate(()=>window.__DR.G.bombs),kills:await p.evaluate(()=>window.__DR.G.kills)});
say('errs',[...new Set(errs)].slice(0,5));
fs.writeFileSync('/workspace/.dev/fin2.txt',out.join('\n'));
await b.close();})().catch(e=>fs.writeFileSync('/workspace/.dev/fin2.txt','FAIL '+String(e).split('\n')[0]));
