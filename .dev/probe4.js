const { chromium } = require('/tmp/pw/node_modules/playwright');
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.evaluate(()=>{window.__KD=[];addEventListener('keydown',e=>window.__KD.push(e.code),true);addEventListener('keyup',e=>window.__KD.push('UP:'+e.code),true);addEventListener('blur',()=>window.__KD.push('BLUR'),true);});
await p.click('#titleBtns .btn[data-act="classic"]'); await p.waitForTimeout(1500);
await p.keyboard.down('Space'); await p.waitForTimeout(400);
console.log('A '+JSON.stringify(await p.evaluate(()=>({keys:window.__DR.Input.keys,shots:window.__DR.G.shots,st:window.__DR.G.state,events:window.__KD.slice(-6),active:document.activeElement.tagName}))));
await p.waitForTimeout(400); await p.keyboard.up('Space');
console.log('B '+JSON.stringify(await p.evaluate(()=>({shots:window.__DR.G.shots,bul:window.__DR.Bullets.pool.filter(b=>b.alive).length,mesh:window.__DR.Bullets.mesh.count}))));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
