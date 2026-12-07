const { chromium } = require('/tmp/pw/node_modules/playwright');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const ok=(c,m)=>console.log((c?'  PASS ':'  FAIL ')+m);
const held=()=>[];
(async()=>{
  const b=await chromium.launch({args:ARGS});
  const ctx=await b.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8099/index.html'); await p.waitForFunction('window.__DR && window.__DR.ready'); await p.waitForTimeout(1500);
  await p.evaluate(()=>{__DR.UI.hideAll();__DR.UI.startGame('classic');}); await p.waitForTimeout(1200);
  const cdp=await ctx.newCDPSession(p);
  const T=(t,pts)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:pts});
  const geo=id=>p.evaluate(i=>{const r=document.getElementById(i).getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};},id);
  const f=await geo('tFire'), bo=await geo('tBomb');
  const snap=()=>p.evaluate(()=>({keys:Object.keys(__DR.Input.keys).filter(k=>__DR.Input.keys[k]),tx:__DR.Input.tx,ty:__DR.Input.ty,lit:[...document.querySelectorAll('.tbtn.lit')].map(e=>e.id),state:__DR.G.state,paused:__DR.G.paused}));
  console.log('=== forced release paths ===');
  await T('touchStart',[{x:f.x,y:f.y,id:1},{x:bo.x,y:bo.y,id:2},{x:150,y:250,id:3}]); await p.waitForTimeout(250);
  console.log('  held: '+JSON.stringify(await snap()));
  await T('touchCancel',[]); await p.waitForTimeout(300);
  let s=await snap(); ok(s.keys.length===0&&s.tx===0&&s.lit.length===0,'touchCancel releases every key '+JSON.stringify(s));
  // window blur while holding
  await T('touchStart',[{x:f.x,y:f.y,id:1},{x:150,y:250,id:2}]); await p.waitForTimeout(250);
  await p.evaluate(()=>window.dispatchEvent(new Event('blur'))); await p.waitForTimeout(400);
  s=await snap(); ok(s.keys.length===0&&s.tx===0&&s.lit.length===0,'blur releases every key '+JSON.stringify(s));
  ok(s.paused===true||s.state!=='playing','blur auto-pauses');
  // resume, then visibilitychange (tab/app switch) while holding
  await p.evaluate(()=>{__DR.UI.pause(false);}); await p.waitForTimeout(500);
  await T('touchStart',[{x:f.x,y:f.y,id:1}]); await p.waitForTimeout(250);
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
  await p.waitForTimeout(400);
  s=await snap(); ok(s.keys.length===0&&s.lit.length===0,'visibilitychange(hidden) releases keys '+JSON.stringify(s));
  ok(s.paused===true||s.state!=='playing','hidden auto-pauses');
  // pagehide
  await p.evaluate(()=>{__DR.UI.pause(false);}); await p.waitForTimeout(400);
  await T('touchStart',[{x:f.x,y:f.y,id:1}]); await p.waitForTimeout(250);
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide'))); await p.waitForTimeout(300);
  s=await snap(); ok(s.keys.length===0&&s.lit.length===0,'pagehide releases keys '+JSON.stringify(s));
  ok(errs.length===0,'zero page errors '+JSON.stringify(errs.slice(0,2)));
  await b.close();
})();
