const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs');
const ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio','--autoplay-policy=no-user-gesture-required'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const read=`(()=>{const D=window.__DR,P=D.Pix,r=D.renderer;
  const w=P.ART_W,h=P.ART_H,b=new Uint8Array(w*h*4);
  r.readRenderTargetPixels(P.rt,0,0,w,h,b);
  let dark=0,bright=0,n=0,live=0,darkP=0;
  for(let i=0;i<b.length;i+=4){const L=b[i]*0.30+b[i+1]*0.59+b[i+2]*0.11; if(L<25)dark++; else if(L>150)bright++;}
  for(let i=0;i<D.FX.max;i++){ if(D.FX.life[i]>0){ n++; const c=D.FX.col,i3=i*3;
    if(c[i3]*0.30+c[i3+1]*0.59+c[i3+2]*0.11<0.25) darkP++; } }
  
  return {dark,bright,particles:live,darkParticles:darkP};})()`;
(async()=>{
  const browser=await chromium.launch({args:ARGS,executablePath:EXE});
  const page=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage();
  const errs=[]; page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
  page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text().slice(0,140));});
  await page.goto('http://127.0.0.1:8099/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await sleep(700);
  await page.evaluate(()=>{const D=window.__DR;D.UI.startGame('classic');D.Player.invuln=99999;D.G.waveTime=999;});
  await sleep(2500);
  console.log('BASE',JSON.stringify(await page.evaluate(read)));
  // count rect calls for one frame while a lander is grabbing (is the beam drawn?)
  await page.evaluate(()=>{const D=window.__DR,P=D.Player;let h=null;
    for(const x of D.Humanoid.pool) if(x.alive&&x.state==='walk'){h=x;break;}
    const e=D.EnemySys.spawn('lander',h.x+24,h.y+200,{}); e.vx=0;e.vy=0;e.state='grab';e.carry=h;h.abducted(e);e.grabT=0.1;
    window.__rc=0; const o=D.Pix.rect.bind(D.Pix); D.Pix.rect=function(...a){window.__rc++;return o(...a);};
    window.__beamCells=0;});
  await sleep(500);
  console.log('BEAMRECTS',JSON.stringify(await page.evaluate(()=>({rectCalls:window.__rc,pixOn:window.__DR.PIX_ON,
    beamVisible:(()=>{for(const e of window.__DR.Game.enemies) if(e.alive&&e.type==='lander'&&e.carry){const b=e.mesh.userData.beam;return !!(b&&b.visible);}})()}))));
  await page.evaluate(()=>{const D=window.__DR,P=D.Player;
    D.FX.explode(P.x+230,P.y+140,0,1.8,0xffc447,{}); D.FX.explode(P.x-260,P.y+90,0,1.3,0xff2f6d,{});
    D.FX.explode(P.x+60,P.y+260,0,2.2,0xff8a3d,{});});
  await sleep(150);
  console.log('BOOM',JSON.stringify(await page.evaluate(read)));
  await sleep(600);
  console.log('BOOM2',JSON.stringify(await page.evaluate(read)));
  console.log('ERRS',JSON.stringify(errs.slice(0,5)),'n='+errs.length);
  await browser.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1);});
