const { chromium } = require('/tmp/pw/node_modules/playwright');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const ok=(c,m)=>console.log((c?'  PASS ':'  FAIL ')+m);
(async()=>{
 for(const mob of [true,false]){
  const b=await chromium.launch({args:ARGS});
  const ctx=await b.newContext(mob?{viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:3}:{viewport:{width:1280,height:720}});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8099/index.html');
  await p.waitForFunction('window.__DR && window.__DR.ready'); await p.waitForTimeout(1500);
  console.log('\n--- '+(mob?'mobile 844x390 dpr3':'desktop 1280x720')+' ---');
  console.log('  boot quality='+await p.evaluate('document.querySelector("#qSeg button.on").dataset.q')+
    '  autoQuality='+await p.evaluate('__DR.G.autoQuality')+
    '  pr='+await p.evaluate('__DR.PostFX.pr')+
    '  devicePR='+await p.evaluate('devicePixelRatio')+
    '  particles='+await p.evaluate('__DR.FX.max'));
  if(mob){
    ok(await p.evaluate('document.querySelector("#qSeg button.on").dataset.q')==='medium','touch devices default to MEDIUM quality');
    ok(await p.evaluate('__DR.G.autoQuality')===true,'auto-quality watchdog armed on touch');
    ok(await p.evaluate('__DR.PostFX.pr')<=1.5,'pixel ratio capped at 1.5 (got '+await p.evaluate('__DR.PostFX.pr')+')');
    await p.evaluate(()=>{__DR.UI.hideAll();__DR.UI.startGame('classic');});
    await p.waitForTimeout(12000);
    const st=await p.evaluate(()=>({q:document.querySelector('#qSeg button.on').dataset.q,pr:__DR.PostFX.pr,fps:__DR.G.fps,parts:__DR.FX.max,state:__DR.G.state}));
    console.log('  after 12s of load: '+JSON.stringify(st));
    ok(st.q!=='medium','watchdog stepped quality down: medium -> '+st.q);
    ok(st.pr<=0.75,'adaptive resolution reduced pr to '+st.pr);
  } else {
    ok(await p.evaluate('document.querySelector("#qSeg button.on").dataset.q')==='high','desktop default stays HIGH');
    ok(await p.evaluate('__DR.G.autoQuality')===false,'desktop auto-quality stays off');
    const w=await p.evaluate(()=>{const b=document.querySelector('#titleBtns .btn');return getComputedStyle(b).minWidth+' rendered='+Math.round(b.getBoundingClientRect().width);});
    console.log('  .btn min-width: '+w);
    ok(/340px/.test(w)&&/=340$/.test(w),'desktop .btn still renders 340px wide');
  }
  ok(errs.length===0,'zero page errors '+JSON.stringify(errs.slice(0,2)));
  await b.close();
 }
})();
