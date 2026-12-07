const { chromium } = require('/tmp/pw/node_modules/playwright');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
const S=()=>p.evaluate(()=>window.__DR.stats());
for(let i=0;i<6;i++){ await sleep(5000); const s=await S();
  console.log(`t=${(i+1)*5}s st=${s.state} at=${s.attract} sc=${s.score} kill=${s.kills} resc=${s.rescued} en=${s.enemies} bu=${s.bullets} hu=${s.hums}`); }
await p.screenshot({path:'/workspace/.dev/shots/11_attract.png'});
console.log('errs '+JSON.stringify([...new Set(errs)].slice(0,4)));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
