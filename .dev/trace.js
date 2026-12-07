const { chromium } = require('/tmp/pw/node_modules/playwright');
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const seen=new Set();
p.on('pageerror',e=>{ const k=(e.stack||'').split('\n').slice(0,3).join(' | '); if(!seen.has(k)){seen.add(k); console.log('ERR>> '+(e.stack||e.message).split('\n').slice(0,4).join('\n        '));} });
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.click('#titleBtns .btn[data-act="classic"]'); await p.waitForTimeout(1500);
await p.keyboard.press('Space'); await p.waitForTimeout(800);
await p.keyboard.press('Escape'); await p.waitForTimeout(600);
console.log('unique errors: '+seen.size);
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
