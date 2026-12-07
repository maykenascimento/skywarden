const { chromium } = require('/tmp/pw/node_modules/playwright');
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push((e.stack||e.message).split('\n').slice(0,3).join(' | ')));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.click('#titleBtns .btn[data-act="classic"]'); await p.waitForTimeout(2000);
console.log('pre  '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{alive:D.Player.alive,dead:D.Player.dead,fireCd:+D.Player.fireCd.toFixed(2),overheat:D.Player.overheat,heat:+D.Player.heat.toFixed(1),bul:D.Bullets.list.length,shots:D.G.shots};})));
// direct API fire
console.log('call '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;D.Player.fireCd=0;const r=D.Player.fire();return{ret:r===undefined?'undef':typeof r,bul:D.Bullets.list.filter(b=>b.alive).length,shots:D.G.shots};})));
await p.waitForTimeout(200);
console.log('after'+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{bul:D.Bullets.list.filter(b=>b.alive).length,shots:D.G.shots,meshCount:D.Bullets.mesh.count};})));
// now hold space
await p.keyboard.down('Space'); await p.waitForTimeout(500);
console.log('held '+JSON.stringify(await p.evaluate(()=>{const D=window.__DR;return{bul:D.Bullets.list.filter(b=>b.alive).length,shots:D.G.shots,down:D.Input.keys.fire,fireCd:+D.Player.fireCd.toFixed(2)};})));
await p.keyboard.up('Space');
console.log('errs '+JSON.stringify([...new Set(errs)].slice(0,4)));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
