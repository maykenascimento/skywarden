const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl',
  '--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const browser=await chromium.launch({args:ARGS,executablePath:EXE});
  const ctx=await browser.newContext({viewport:{width:1280,height:720}});
  const page=await ctx.newPage();
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await sleep(400);
  await page.evaluate(()=>{const D=window.__DR;D.UI.startGame('classic');D.Player.invuln=99999;D.G.waveTime=999;});
  await sleep(900);
  const o=await page.evaluate(()=>{const D=window.__DR;
    let mn=1e9,mx=-1e9;for(let i=0;i<400;i++){const x=D.G.camX-700+i*3.5;const h=D.Terrain.height(x);if(h<mn)mn=h;if(h>mx)mx=h;}
    const c=D.Pix.cam;
    return {terrainA:D.Terrain.a, rough:D.Terrain.rough, hmin:+mn.toFixed(1), hmax:+mx.toFixed(1),
      camFrame:JSON.parse(JSON.stringify(D.CamFrame||{})),
      ortho:{l:c.left,r:c.right,t:c.top,b:c.bottom,pos:[c.position.x,c.position.y,c.position.z]},
      camY:+D.G.camY.toFixed(1), playH:D.G.PLAY_H, groundY:D.G.GROUND_Y,
      pw:+D.Pix.pw.toFixed(3), art:D.Pix.ART_W+'x'+D.Pix.ART_H,
      playerY:+D.Player.y.toFixed(1)};});
  console.log(JSON.stringify(o,null,1));
  await browser.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
