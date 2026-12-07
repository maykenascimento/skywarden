const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
(async()=>{
  const b=await chromium.launch({args:ARGS,executablePath:EXE});
  for(const url of ['http://localhost:8099/.dev/before.html','http://localhost:8099/index.html']){
    const ctx=await b.newContext({viewport:{width:740,height:360},isMobile:true,hasTouch:true,deviceScaleFactor:2});
    const page=await ctx.newPage();
    await page.goto(url,{waitUntil:'load',timeout:60000});
    await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
    await page.waitForTimeout(1000);
    await page.click('[data-act="classic"]'); await page.waitForTimeout(500);
    const r=await page.evaluate(()=>{
      const p=document.querySelector('#ovMode .panel');
      const cs=getComputedStyle(p);
      const probe=document.createElement('div');
      probe.style.cssText='width:92vw;position:absolute;top:-100px'; document.body.appendChild(probe);
      const vw92=probe.getBoundingClientRect().width; probe.remove();
      return {url:location.pathname, rectW:p.getBoundingClientRect().width, csWidth:cs.width, vw92:+vw92.toFixed(1),
        box:cs.boxSizing, pad:cs.paddingLeft+'/'+cs.paddingRight, maxW:cs.maxWidth, scrollW:p.scrollWidth, clientW:p.clientWidth, offsetW:p.offsetWidth,
        modeCardsW:document.getElementById('modeCards').getBoundingClientRect().width,
        btnRow:document.querySelector('#ovMode .menuBtns').getBoundingClientRect().width,
        bodyW:document.body.getBoundingClientRect().width, deW:document.documentElement.clientWidth};
    });
    console.log(JSON.stringify(r));
    await ctx.close();
  }
  await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
