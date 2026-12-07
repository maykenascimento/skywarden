const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
(async()=>{
  const b=await chromium.launch({args:ARGS,executablePath:EXE});
  const tag=process.argv[2]||'after';
  for(const vp of [{n:'740x360',w:740,h:360},{n:'667x375',w:667,h:375},{n:'1280x720',w:1280,h:720}]){
    const ctx=await b.newContext({viewport:{width:vp.w,height:vp.h},isMobile:vp.w<900,hasTouch:vp.w<900,deviceScaleFactor:1});
    const page=await ctx.newPage();
    await page.goto('http://localhost:8099/index.html',{waitUntil:'load'});
    await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
    await page.waitForTimeout(1000);
    await page.click('[data-act="classic"]'); await page.waitForTimeout(1600);
    fs.writeFileSync('.dev/fixshots/v_'+tag+'_mode_'+vp.n+'.png', await page.screenshot());
    await page.evaluate(()=>{ window.__DR.UI.startGame('classic'); });
    await page.waitForTimeout(2500);
    fs.writeFileSync('.dev/fixshots/v_'+tag+'_play_'+vp.n+'.png', await page.screenshot());
    await ctx.close();
  }
  await b.close(); console.log('ok');
})().catch(e=>{console.error(e);process.exit(1);});
