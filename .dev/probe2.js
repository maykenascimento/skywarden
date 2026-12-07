const { chromium } = require('/tmp/pw/node_modules/playwright');
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
console.log(await p.evaluate(()=>{
  const A=window.__DR.UI? null:null;
  const out={};
  try{ const t=window.__DR.THREE; }catch(e){}
  const tpl = window.__DR.Art ? null : null;
  // access Art via a known clone
  const c = window.__DR.Humanoid.pool.length? null : null;
  const h = window.__DR.Humanoid.get();
  out.humanKeys = h && h.mesh ? Object.keys(h.mesh.userData) : 'no mesh';
  const ship = window.__DR.Player.mesh;
  out.shipKeys = ship? Object.keys(ship.userData):'none';
  return JSON.stringify(out);
}));
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
