const { chromium } = require('/tmp/pw/node_modules/playwright-core');
const fs = require('fs');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl',
  '--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const URL='http://localhost:8099/index.html';

async function boot(browser, vp){
  const ctx=await browser.newContext({viewport:{width:vp.w,height:vp.h},
    isMobile:!!vp.touch, hasTouch:!!vp.touch, deviceScaleFactor:vp.dsf||1});
  const page=await ctx.newPage();
  const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
  page.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text().slice(0,160)); });
  page.on('requestfailed',r=>errs.push('REQFAIL: '+r.url().slice(0,60)));
  await page.goto(URL,{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.waitForTimeout(1500);
  return {ctx,page,errs};
}
// start a run and populate the scene with enemies
async function play(page, mode){
  await page.evaluate((m)=>{
    const D=window.__DR;
    D.UI.startGame(m||'classic');
    D.Player.invuln=99999;
    D.G.waveTime=999;
  }, mode);
  await page.waitForTimeout(1500);
  await page.evaluate(()=>{
    const D=window.__DR;
    const names=['lander','swarm','mutant','bomber','pod','baiter','turret'];
    for(let i=0;i<7;i++) D.EnemySys.spawn(names[i%names.length], D.Player.x-500+i*180, D.Player.y+60+((i*53)%180), {});
    D.G.score=12450; D.G.combo=3; D.G.bombs=4;
  });
  await page.waitForTimeout(1200);
}
async function shot(page, file){
  const b64 = await page.screenshot({encoding:'base64'});
  fs.writeFileSync(file, Buffer.from(b64,'base64'));
  return b64;
}
// decode a PNG in the page and return row/col statistics
async function pixels(page, b64, fn){
  return page.evaluate(async ({b64, src})=>{
    const img=new Image(); img.src='data:image/png;base64,'+b64;
    await img.decode();
    const c=document.createElement('canvas'); c.width=img.width; c.height=img.height;
    const g=c.getContext('2d'); g.drawImage(img,0,0);
    const d=g.getImageData(0,0,c.width,c.height);
    const fn=new Function('data','w','h','return ('+src+')(data,w,h)');
    return fn(d.data,c.width,c.height);
  },{b64, src:fn.toString()});
}
async function measure(page){
  return page.evaluate(()=>{
    const D=window.__DR, cam=D.camera, T=D.THREE;
    const rect=id=>{const e=document.getElementById(id); if(!e) return null; const r=e.getBoundingClientRect();
      return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),
        vis:getComputedStyle(e).display!=='none'};};
    const proj=(x,y,z)=>{const v=new T.Vector3(x,y,z).project(cam);
      return {x:(v.x*0.5+0.5)*innerWidth, y:(-v.y*0.5+0.5)*innerHeight};};
    const hullBox=(root,skip)=>{ const m=new T.Box3();
      root.updateMatrixWorld(true);
      root.traverse(o=>{ if(!o.isMesh||o.isSprite) return; if(skip&&skip(o)) return;
        if(!o.geometry) return; if(!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const b=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); m.union(b); });
      return m; };
    const boxW=(b)=>{ let lo=1e9,hi=-1e9,hiy=-1e9,loy=1e9;
      for(const xx of [b.min.x,b.max.x]) for(const yy of [b.min.y,b.max.y]) for(const zz of [b.min.z,b.max.z]){
        const p=proj(xx,yy,zz); lo=Math.min(lo,p.x); hi=Math.max(hi,p.x); loy=Math.min(loy,p.y); hiy=Math.max(hiy,p.y); }
      return {w:Math.round(hi-lo),h:Math.round(hiy-loy)}; };
    const shipW = ()=>boxW(hullBox(D.Player.mesh,o=>o.parent===D.Player.mesh&&o.geometry&&o.geometry.type==='SphereGeometry')).w;
    const enemyW = ()=>{ const e=D.Game.enemies.find(e=>e.alive&&e.mesh&&e.mesh.visible); if(!e) return null;
      return boxW(hullBox(e.mesh)).w; };
    const humH = ()=>{ const h=D.Game.humans.find(h=>h.alive&&h.mesh&&h.mesh.visible); if(!h) return null;
      return boxW(hullBox(h.mesh)).h; };
    return {
      cam:{x:Math.round(cam.position.x),y:Math.round(cam.position.y),z:Math.round(cam.position.z),fov:+cam.fov.toFixed(2)},
      camY:+D.G.camY.toFixed(1), camZ:Math.round(window.__DR.CAM_Z||0),
      frame: JSON.parse(JSON.stringify(D.CamFrame||{})),
      art:{ship:+D.ArtScale.ship.toFixed(2),enemy:+D.ArtScale.enemy.toFixed(2),hum:+D.ArtScale.hum.toFixed(2),k:+D.ArtScale.k.toFixed(3)},
      shipW:shipW(), enemyW:enemyW(), humH:humH(),
      pxUnit:+(((innerHeight*0.5)/(D.CAM_Z*Math.tan(D.camera.fov*Math.PI/360)))).toFixed(4),
      hud:{top:rect('.hudtop')?Math.round(document.querySelector('.hudtop').getBoundingClientRect().bottom):0,
           radar:rect('radarWrap'), human:rect('humanWrap'), gauges:rect('gauges'),
           zone:rect('tZone'), fire:rect('tFire'), bomb:rect('tBomb'), hyper:rect('tHyper'),
           wpn:rect('tWpn'), boost:rect('tBoost'), pause:rect('tPause')},
      state:D.G.state, wave:D.G.wave, lives:D.G.lives,
      humans:D.Game.humans.filter(h=>h.alive).length, enemies:D.Game.enemies.filter(e=>e.alive).length,
      isTouch:D.IS_TOUCH, quality:(document.querySelector('#qSeg button.on')||{dataset:{}}).dataset.q,
      terrainMin:Math.round(D.Terrain.amp*30+0), amp:+D.Terrain.amp.toFixed(2)
    };
  });
}
/* dev-only: this sandbox only has the 1148 headless shell, so inject it unless EXE says otherwise */
const _EXE=process.env.EXE||'/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const chromium2=Object.create(chromium);
chromium2.launch=(o={})=>chromium.launch(Object.assign({executablePath:_EXE},o));
module.exports={chromium:chromium2,boot,play,shot,pixels,measure,ARGS};
module.exports.resizeUrl=async function(page,url,maxW){
  return page.evaluate(async({url,maxW})=>{
    const img=new Image(); img.src=url; await img.decode();
    const s=Math.min(1,maxW/img.width);
    const c=document.createElement('canvas'); c.width=Math.round(img.width*s); c.height=Math.round(img.height*s);
    const g=c.getContext('2d'); g.drawImage(img,0,0,c.width,c.height);
    return c.toDataURL('image/jpeg',0.7);
  },{url,maxW});
};
module.exports.readPixels=async function(page,url,fnSrc){
  return page.evaluate(async({url,src})=>{
    const img=new Image(); img.src=url; await img.decode();
    const c=document.createElement('canvas'); c.width=img.width; c.height=img.height;
    const g=c.getContext('2d'); g.drawImage(img,0,0);
    const d=g.getImageData(0,0,c.width,c.height).data;
    return new Function('data','w','h','return ('+src+')(data,w,h)')(d,c.width,c.height);
  },{url,src:fnSrc});
};
