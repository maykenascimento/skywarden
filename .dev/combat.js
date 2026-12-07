const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const SHOT='/workspace/.dev/shots';
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
const S=async()=>await p.evaluate(()=>window.__DR.stats());
const R={};
await p.click('#titleBtns .btn[data-act="classic"]'); await sleep(2000);
// Place a lander directly ahead of the player and shoot it.
R.spawned=await p.evaluate(()=>{
  const D=window.__DR; D.Player.x=1000; D.Player.y=400; D.Player.vx=0; D.Player.vy=0; D.Player.dir=1;
  const e=D.EnemySys.spawn('lander',1400,400,{dir:-1});
  return e? {ok:true,hp:e.hp,type:e.type} : {ok:false};
});
// hold fire toward it
await p.keyboard.down('Space'); await sleep(600);
R.midShot=await S();
await sleep(900); await p.keyboard.up('Space');
R.afterKill=await S();
// bullet existence check right after one press
await p.evaluate(()=>{ const D=window.__DR; const e=D.EnemySys.spawn('lander',D.Player.x+500,D.Player.y,{dir:-1}); e.hp=999; e.maxHp=999; });
await p.keyboard.down('Space'); await sleep(120);
R.bulletLive=await p.evaluate(()=>window.__DR.Bullets.list.filter(b=>b.alive).length);
await p.keyboard.up('Space');
// wave progression: kill everything via API then wait
R.wavePre=await p.evaluate(()=>{ const D=window.__DR; D.Game.enemies.forEach(e=>{ if(e.alive){ e.alive=false; e.mesh.visible=false; } }); return D.stats().wave; });
await sleep(6000);
R.wavePost=await S();
await p.screenshot({path:SHOT+'/10_wave.png'});
// human rescue: put a lander carrying? simpler - force humanoid land + rescue
R.hum=await p.evaluate(()=>{ const D=window.__DR; const h=D.Humanoid.pool.find(x=>x.alive); if(!h) return 'none';
  h.x=D.Player.x; h.y=200; h.state='walk'; return {x:Math.round(h.x),state:h.state}; });
R.errs=[...new Set(errs)].slice(0,6);
for(const k in R){const v=R[k];
 if(v&&v.state) console.log(k.padEnd(11)+' st='+v.state+' sc='+v.score+' kill='+v.kills+' resc='+v.rescued+' en='+v.enemies+' bu='+v.bullets+' lv='+v.lives);
 else console.log(k.padEnd(11)+JSON.stringify(v));}
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
