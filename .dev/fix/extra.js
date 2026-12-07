/* bonus sweep: title-screen buttons + portrait, to be sure nothing else overflows */
const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const VPS=[{n:'740x360',w:740,h:360,t:true},{n:'844x390',w:844,h:390,t:true},{n:'667x375',w:667,h:375,t:true},
           {n:'1280x720',w:1280,h:720,t:false},{n:'390x844',w:390,h:844,t:true}];
(async()=>{
  const b=await chromium.launch({args:ARGS,executablePath:EXE});
  for(const vp of VPS){
    const ctx=await b.newContext({viewport:{width:vp.w,height:vp.h},isMobile:vp.t,hasTouch:vp.t,deviceScaleFactor:2});
    const page=await ctx.newPage(); const errs=[];
    page.on('pageerror',e=>errs.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,100));});
    await page.goto('http://localhost:8099/index.html',{waitUntil:'load'});
    await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
    await page.waitForTimeout(1500);
    const t=await page.evaluate(()=>{
      const p=document.querySelector('#ovTitle .panel')||document.querySelector('.ov.on .panel');
      if(!p) return {none:true};
      const pr=p.getBoundingClientRect();
      const inside=r=>r.left>=pr.left-0.5&&r.right<=pr.right+0.5&&r.top>=pr.top-0.5&&r.bottom<=pr.bottom+0.5;
      const btns=[...p.querySelectorAll('.btn')].map(e=>({t:e.textContent.trim().slice(0,14),in:inside(e.getBoundingClientRect()),
        l:+e.getBoundingClientRect().left.toFixed(1),r:+e.getBoundingClientRect().right.toFixed(1)}));
      return {panel:{l:+pr.left.toFixed(1),r:+pr.right.toFixed(1),w:+pr.width.toFixed(1),h:+pr.height.toFixed(1)},
        ovX:p.scrollWidth-p.clientWidth, ovY:p.scrollHeight-p.clientHeight, allIn:btns.every(x=>x.in), btns};
    });
    console.log(vp.n, 'TITLE', JSON.stringify(t), 'errs',errs.length);
    await ctx.close();
  }
  await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
