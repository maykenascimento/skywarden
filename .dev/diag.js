const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.click('#titleBtns .btn[data-act="classic"]'); await sleep(1500);
await p.evaluate(()=>{ const D=window.__DR; D.Player.x=1000; D.Player.y=400; D.Player.vx=0; D.Player.vy=0; D.Player.dir=1; D.Player.faceCur=0;
  const e=D.EnemySys.spawn('lander',1200,400,{dir:1}); window.__E=e; });
await p.keyboard.down('Space'); await sleep(100);
console.log('bul '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;
 return {alive:D.Bullets.pool.filter(b=>b.alive).map(b=>({x:Math.round(b.x),y:Math.round(b.y),vx:Math.round(b.vx),vy:Math.round(b.vy),len:b.len})),
 face:+D.Player.faceCur.toFixed(2),dir:D.Player.dir,px:Math.round(D.Player.x),py:Math.round(D.Player.y),
 inList:D.Game.enemies.indexOf(window.__E)>=0, eAlive:window.__E.alive, spawnT:+window.__E.spawnT.toFixed(2), er:window.__E.r, ex:Math.round(window.__E.x), ey:Math.round(window.__E.y)};})));
await sleep(400);
console.log('e2 '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{hp:window.__E.hp,alive:window.__E.alive,hits:D.G.hits,px:Math.round(D.Player.x),ex:Math.round(window.__E.x),spawnT:+window.__E.spawnT.toFixed(2)};})));
await p.keyboard.up('Space');
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
