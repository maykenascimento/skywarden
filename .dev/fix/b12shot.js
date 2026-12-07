/* Visual proof: fly at full speed and fire, then look at the pixels over the hull. */
const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const {pixels}=require('./lib.js');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl',
  '--ignore-gpu-blocklist','--enable-features=Vulkan','--mute-audio'];
(async()=>{
  const b=await chromium.launch({args:ARGS});
  const ctx=await b.newContext({viewport:{width:1022,height:806},deviceScaleFactor:1});
  const page=await ctx.newPage(); const errs=[];
  page.on('pageerror',e=>errs.push(e.message.slice(0,140)));
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.waitForFunction('window.__DR.Sprites.loaded || window.__DR.Sprites.err',null,{timeout:60000});
  await page.evaluate(()=>{ const D=window.__DR; D.UI.startGame('classic'); D.Player.invuln=99999; D.G.waveTime=99999; });
  const hold=async(dir,ms)=>{ await page.evaluate(d=>{ const D=window.__DR;
      D.Input.keys.left=D.Input.keys.right=D.Input.keys.up=D.Input.keys.down=D.Input.keys.fire=false;
      D.Player.x=6000; D.Player.y=600; D.Player.vx=d*window.__DR.TUNING.shipMaxSpeed; D.Player.dir=d;
      if(d>0) D.Input.keys.right=true; else D.Input.keys.left=true;
      D.Input.keys.fire=true; },dir); await page.waitForTimeout(ms); };
  const box=()=>page.evaluate(()=>{ const D=window.__DR, P=D.Player, T=D.THREE;
    const mp=P.mesh.position;                       // already camera-relative (rx)
    const v=new T.Vector3(mp.x,mp.y,0).project(D.camera);
    const cx=(v.x*0.5+0.5)*innerWidth, cy=(-v.y*0.5+0.5)*innerHeight;
    const u=(innerHeight*0.5)/(D.CAM_Z*Math.tan(46*Math.PI/360));    // px per world unit
    const w=(36*2+30)*u, h=44*u;                 // fixed box: sprite nose span + margin
    return {x:Math.round(cx-w/2),y:Math.round(cy-h/2),w:Math.round(w),h:Math.round(h),
      bullets:D.Bullets.mesh.count, speed:Math.round(Math.abs(P.vx)), dir:P.dir}; });
  /* row scan through the ship's centre line: where does the bright beam start? */
  const scan=async()=>{ const png=(await page.screenshot()).toString('base64');
    const c=await page.evaluate(()=>{ const D=window.__DR,P=D.Player,T=D.THREE,mp=P.mesh.position;
      const v=new T.Vector3(mp.x,mp.y,0).project(D.camera);
      const u=(innerHeight*0.5)/(D.CAM_Z*Math.tan(46*Math.PI/360));
      return {cx:(v.x*0.5+0.5)*innerWidth, cy:(-v.y*0.5+0.5)*innerHeight, u, nose:P.noseOff()*u}; });
    return await pixels(page,png,`function(data,w,h){ const c=${JSON.stringify(c)};
      const y0=Math.round(c.cy), xs=[];
      for(let y=y0-2;y<=y0+2;y++) for(let x=0;x<w;x++){ const i=(y*w+x)*4;
        if(data[i]>235&&data[i+1]>235&&data[i+2]>235) xs.push(Math.round(x-c.cx)); }
      xs.sort((a,b)=>a-b);
      return { left:xs.length?xs[0]:null, right:xs.length?xs[xs.length-1]:null,
        behind:xs.filter(v=>v<-c.nose*0.5).length, nosePx:+c.nose.toFixed(0), n:xs.length }; }`); };
  const bright=async()=>{ const png=(await page.screenshot()).toString('base64'); const bx=await box();
    const n=await pixels(page,png,`function(data,w,h){ const bx=${JSON.stringify(bx)}; let n=0,tot=0;
      for(let y=Math.max(0,bx.y);y<Math.min(h,bx.y+bx.h);y++) for(let x=Math.max(0,bx.x);x<Math.min(w,bx.x+bx.w);x++){
        const i=(y*w+x)*4; tot++; if(data[i]>235&&data[i+1]>235&&data[i+2]>235) n++; }
      return {n,tot}; }`);
    return Object.assign(n,bx); };
  /* --- the pre-B12 behaviour, restored at runtime, for a before/after number --- */
  if(process.env.OLD){
    await page.evaluate(()=>{ const D=window.__DR,P=D.Player,T=D.TUNING;
      T.laserNoseGuard=0; T.laserVelInherit=0; T.laserBulletOrder=0;
      D.Bullets.mesh.renderOrder=0; D.Bullets.gmesh.renderOrder=0;
      P.noseOff=()=>0; P.muzzle=()=>({x:P.x,y:P.y,nose:0}); });
    await hold(1,2500);
    const o=await bright();
    await page.screenshot({path:'/workspace/.dev/fixshots/b12_OLD_laser_right.png'});
    const sc=await scan();
    console.log('OLD (pre-B12) right: bright px over hull = '+o.n+'/'+o.tot+' ('+(100*o.n/o.tot).toFixed(1)+'%)');
    console.log('OLD row scan: nose at +'+sc.nosePx+'px, bright from '+sc.left+'px to '+sc.right+
      'px, '+sc.behind+' bright px behind the nose ('+sc.n+' total)');
    await b.close(); return;
  }
  await hold(1,2500);
  const on=await bright(); const scR=await scan();
  await page.screenshot({path:'/workspace/.dev/fixshots/b12_laser_right.png'});
  await page.evaluate(()=>{ window.__DR.Input.keys.fire=false; });
  await page.waitForTimeout(1200);
  const off=await bright();
  await page.screenshot({path:'/workspace/.dev/fixshots/b12_nofire_right.png'});
  await hold(-1,2500);
  const onL=await bright();
  await page.screenshot({path:'/workspace/.dev/fixshots/b12_laser_left.png'});
  console.log('firing right : bright px over hull = '+on.n+'/'+on.tot+' ('+(100*on.n/on.tot).toFixed(1)+'%)');
  console.log('  row scan: nose at +'+scR.nosePx+'px, beam from '+scR.left+'px to +'+scR.right+
    'px, '+scR.behind+' bright px behind the nose ('+scR.n+' total)');
  console.log('not firing   : box '+JSON.stringify(off)+'  bright px over hull = '+off.n+' ('+(100*off.n/off.tot).toFixed(1)+'%)');
  console.log('firing left  : box '+JSON.stringify(onL)+'  bright px over hull = '+onL.n+' ('+(100*onL.n/onL.tot).toFixed(1)+'%)');
  console.log('errors: '+(errs.length?errs.join(' | '):'none'));
  await b.close();
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
