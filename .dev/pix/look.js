const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl',
  '--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const OUT='/workspace/.dev/pix/shots/'; fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const W=+(process.argv[2]||1280), H=+(process.argv[3]||720), TAG=process.argv[4]||'d';

(async()=>{
  const browser=await chromium.launch({args:ARGS,executablePath:EXE});
  const ctx=await browser.newContext({viewport:{width:W,height:H}});
  const page=await ctx.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
  page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text().slice(0,160));});
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.waitForFunction('window.__DR.Sprites.loaded===true',null,{timeout:60000}).catch(()=>errs.push('sprites not loaded'));
  await sleep(600);
  const info=await page.evaluate(()=>{const D=window.__DR;return{art:D.Pix.ART_W+'x'+D.Pix.ART_H,pw:+D.Pix.pw.toFixed(3),
    scale:+((window.innerHeight/D.Pix.ART_H)).toFixed(3),pixOn:D.PIX_ON};});
  console.log('INFO',JSON.stringify(info));
  await page.evaluate(()=>{const D=window.__DR;D.UI.startGame('classic');D.Player.invuln=99999;D.G.waveTime=999;});
  await sleep(1400);
  await page.evaluate(()=>{const D=window.__DR;
    const names=['lander','swarm','mutant','bomber','pod','baiter','turret'];
    for(let i=0;i<7;i++) D.EnemySys.spawn(names[i%names.length], D.Player.x-420+i*150, D.Player.y+40+((i*67)%200), {});
    D.G.score=12450; D.G.combo=3; D.G.bombs=4;});
  await sleep(1000);
  await page.evaluate(()=>{const D=window.__DR;
    for(let i=0;i<5;i++) D.Bullets.fire(D.Player.x+34, D.Player.y+26+i*9, 1500, 0, D.WEAPONS[0], 'player');
    D.FX.explode(D.Player.x+300, D.Player.y+150, 0, 1.7, 0xffc447, {});
    D.FX.explode(D.Player.x-240, D.Player.y+60, 0, 1.1, 0xff2f6d, {});});
  await sleep(90);
  await page.evaluate(()=>{document.querySelector('#crtSeg button[data-c="0"]').click();});
  await sleep(260);
  fs.writeFileSync(OUT+'flat'+TAG+W+'.png',Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));
  await page.evaluate(()=>{document.querySelector('#crtSeg button[data-c="1"]').click();});
  await sleep(260);
  fs.writeFileSync(OUT+'crt'+TAG+W+'.png',Buffer.from(await page.screenshot({encoding:'base64'}),'base64'));
  // enemy bullets on screen? fire a few from enemies by spawning a bomber and waiting
  const st=await page.evaluate(()=>{const D=window.__DR;const s=D.stats();return{
    state:s.state, wave:s.wave, enemies:s.enemies, byType:s.byType,
    ebul:s.ebullets, rects:D.Pix.rects.count,
    shards:D.Pix.shPool.filter(s=>s.on).length,
    calls:(()=>{const r=D.renderer,P=D.Pix; r.setRenderTarget(P.rt); r.clear(true,true,false); r.render(D.scene,P.cam);
      const i={calls:r.info.render.calls,tris:r.info.render.triangles}; r.setRenderTarget(null); return i;})()};});
  console.log('STATE',JSON.stringify(st));
  console.log('ERRS',JSON.stringify(errs.slice(0,6)));
  await browser.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
