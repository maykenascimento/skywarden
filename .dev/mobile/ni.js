const { chromium } = require('/tmp/pw/node_modules/playwright');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
(async()=>{
  const b=await chromium.launch({args:ARGS});
  const ctx=await b.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const p=await ctx.newPage();
  await p.goto('http://localhost:8099/index.html'); await p.waitForFunction('window.__DR && window.__DR.ready'); await p.waitForTimeout(1500);
  await p.evaluate(()=>{__DR.UI.hideAll();__DR.UI.startGame('classic');}); await p.waitForTimeout(800);
  await p.evaluate(()=>{__DR.G.score=999999;__DR.G.hi=0;__DR.Game.gameOver();}); await p.waitForTimeout(1500);
  console.log(await p.evaluate(()=>{
    const n=document.getElementById('nameInput'); const cs=getComputedStyle(n); const r=n.getBoundingClientRect();
    const ov=document.getElementById('ovOver'); const ocs=getComputedStyle(ov); const pn=ov.querySelector('.panel'); const pcs=getComputedStyle(pn);
    return JSON.stringify({coarse:matchMedia('(pointer:coarse)').matches, h:Math.round(r.height), pad:cs.padding, fs:cs.fontSize, lh:cs.lineHeight, box:cs.boxSizing,
      ovTransform:ocs.transform, panelTransform:pcs.transform, panelZoom:pcs.zoom, rowDisplay:getComputedStyle(document.getElementById('nameRow')).display},null,1);
  }));
  console.log(await p.evaluate(()=>{const n=document.getElementById('nameInput');n.style.minHeight='46px';const r=n.getBoundingClientRect();return 'with min-height 46 -> '+Math.round(r.height);}));
  console.log(await p.evaluate(()=>{const n=document.getElementById('nameInput');n.style.height='auto';n.style.padding='0';const r=n.getBoundingClientRect();return 'padding 0 -> '+Math.round(r.height);}));
  await b.close();
})();
