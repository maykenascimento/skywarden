const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs');
const ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio','--autoplay-policy=no-user-gesture-required'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const OUT='/workspace/.dev/pix/shots/'; fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const shot=async(p,n)=>{fs.writeFileSync(OUT+n+'.png',Buffer.from(await p.screenshot({encoding:'base64'}),'base64'));};
const grab=`(()=>{const D=window.__DR,P=D.Player;let h=null,best=1e9;
  for(const x of D.Humanoid.pool) if(x.alive&&x.state==='walk'){const d=Math.abs(x.x-P.x);if(d<best){best=d;h=x;}}
  if(!h) return 'no humanoid';
  if(best>200){ h.x=P.x+110; h.y=Math.max(20,h.y); }
  const e=D.EnemySys.spawn('lander',h.x+6,h.y+70,{}); e.vx=0;e.vy=0;e.state='grab';e.carry=h;h.abducted(e);e.grabT=0.05;
  return {d:Math.round(best),hx:Math.round(h.x),px:Math.round(P.x)};})()`;
const probe=`(()=>{const D=window.__DR;let L=0,beam=0,carry=0;
  for(const e of D.Game.enemies) if(e.alive&&e.type==='lander'){L++;if(e.carry)carry++;const b=e.mesh.userData.beam;if(b&&b.visible)beam++;}
  let gvis=0; for(const c of D.World.terrainGroup.children) if(c.visible) gvis++;
  return {pix:D.PIX_ON,landers:L,beamVisible:beam,carrying:carry,terrainKidsVisible:gvis,
    rects:(D.Pix.rects&&D.Pix.rects.count),shards:(D.Pix.shPool?D.Pix.shPool.filter(s=>s.on).length:-1)};})()`;
(async()=>{
  const browser=await chromium.launch({args:ARGS,executablePath:EXE});
  const page=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage();
  const errs=[]; page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
  page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text().slice(0,140));});
  await page.goto('http://127.0.0.1:8099/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.waitForFunction('window.__DR.Sprites.loaded===true',null,{timeout:60000}).catch(()=>{});
  await sleep(700);
  await page.evaluate(()=>{const D=window.__DR;D.UI.startGame('classic');D.Player.invuln=99999;D.G.waveTime=999;});
  await sleep(1600);
  console.log('PIXMODE',JSON.stringify(await page.evaluate(probe)));
  console.log('GRAB',JSON.stringify(await page.evaluate(grab)));
  await sleep(200); await shot(page,'b13_beam_pix'); await sleep(500); await shot(page,'b13_beam_pix2');
  console.log('PIXBEAM',JSON.stringify(await page.evaluate(probe)));
  // explosions: bright shards + whatever dark smoke the sim wants to spawn
  await page.evaluate(()=>{const D=window.__DR,P=D.Player;
    D.FX.explode(P.x+230,P.y+140,0,1.8,0xffc447,{}); D.FX.explode(P.x-260,P.y+90,0,1.3,0xff2f6d,{});
    D.FX.explode(P.x+60,P.y+260,0,2.2,0xff8a3d,{});});
  await sleep(140); await shot(page,'b13_boom_pix');
  await sleep(400); await shot(page,'b13_boom_pix_late');
  console.log('BOOM',JSON.stringify(await page.evaluate(probe)));
  // EXISTING VISUALS and back, mid-run
  await page.evaluate(()=>document.querySelector('#visSeg button[data-v="mesh"]').click()); await sleep(600);
  console.log('GRAB2',JSON.stringify(await page.evaluate(grab))); await sleep(700);
  console.log('MESHPROBE',JSON.stringify(await page.evaluate(probe))); await shot(page,'b13_beam_mesh');
  await page.evaluate(()=>document.querySelector('#visSeg button[data-v="sprites"]').click()); await sleep(700);
  console.log('BACKPROBE',JSON.stringify(await page.evaluate(probe))); await shot(page,'b13_back_pix');
  console.log('ERRS',JSON.stringify(errs.slice(0,6)),'n='+errs.length);
  await browser.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
