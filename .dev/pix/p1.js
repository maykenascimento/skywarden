const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl',
  '--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const URL='http://localhost:8099/index.html';
const OUT='/workspace/.dev/pix/shots/';
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
  const browser=await chromium.launch({args:ARGS,executablePath:'/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell'});
  const ctx=await browser.newContext({viewport:{width:1280,height:720}});
  const page=await ctx.newPage();
  const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
  page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text().slice(0,200));});
  await page.goto(URL,{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.waitForFunction('window.__DR.Sprites.loaded===true',null,{timeout:60000}).catch(()=>errs.push('sprites not loaded'));
  await sleep(800);
  const boot=await page.evaluate(()=>{const D=window.__DR;return{
    pixOn:D.PIX_ON, sprOn:D.Sprites.on, aw:D.Pix.ART_W, ah:D.Pix.ART_H, pw:+D.Pix.pw.toFixed(3),
    baked:D.Pix.baked, cls:document.body.className, pr:D.PostFX.pr,
    bgVis:D.World.bgGroup.visible, starVis:D.World.starGroups.map(g=>g.visible),
    astVis:D.World.asteroids?D.World.asteroids.visible:null,
    groundVis:D.Pix.groot.visible, mtnVis:D.Pix.mtn.visible,
    terrainKids:D.World.terrainGroup.children.filter(c=>c!==D.Pix.groot).map(c=>c.type+':'+c.visible).slice(0,6),
    vig:getComputedStyle(document.getElementById('vig')).display};});
  console.log('BOOT',JSON.stringify(boot));
  // start a run, populate, fire, explode
  await page.evaluate(()=>{const D=window.__DR;D.UI.startGame('classic');D.Player.invuln=99999;D.G.waveTime=999;});
  await sleep(1200);
  await page.evaluate(()=>{const D=window.__DR;
    const names=['lander','swarm','mutant','bomber','pod','baiter','turret'];
    for(let i=0;i<7;i++) D.EnemySys.spawn(names[i%names.length], D.Player.x-500+i*180, D.Player.y+60+((i*53)%180), {});
    D.G.score=12450; D.G.combo=3; D.G.bombs=4;});
  await sleep(900);
  // fire a laser to the right and let it fly
  await page.evaluate(()=>{const D=window.__DR;
    for(let i=0;i<6;i++) D.Bullets.fire(D.Player.x+30, D.Player.y+ i*8, 900, 0, D.Player.wpn||D.WEAPONS[0], 'player');
    D.FX.explode(D.Player.x+300, D.Player.y+120, 0, 1.6, 0xffc447, {});
    D.FX.explode(D.Player.x-260, D.Player.y+40, 0, 1.0, 0xff2f6d, {});});
  await sleep(120);
  const st=await page.evaluate(()=>{const D=window.__DR;return{
    bullets:D.Bullets.pool.filter(b=>b.alive).length, ebul:D.Bullets.epool.filter(b=>b.alive).length,
    rects:D.Pix.rects.count, shards:D.Pix.shPool.filter(s=>s.on).length,
    drawCalls:D.renderer.info.render.calls, tris:D.renderer.info.render.triangles,
    fps:D.G.fps, state:D.G.state};});
  console.log('STATE',JSON.stringify(st));
  // frame timing: 120 manual steps
  const t=await page.evaluate(()=>{const D=window.__DR;const t0=performance.now();
    for(let i=0;i<120;i++){ D.step(1/120); }
    return +(performance.now()-t0).toFixed(1);});
  console.log('SIM120 ms',t);
  const b64=await page.screenshot({encoding:'base64'});
  fs.writeFileSync(OUT+'p1280.png',Buffer.from(b64,'base64'));
  console.log('ERRS',JSON.stringify(errs.slice(0,8)));
  await browser.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
