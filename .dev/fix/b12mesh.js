/* L1 with the mesh ship (VISUALS = EXISTING VISUALS) + a visual proof shot. */
const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl',
  '--ignore-gpu-blocklist','--enable-features=Vulkan','--mute-audio'];
const URL='http://localhost:8099/index.html';
(async()=>{
  const b=await chromium.launch({args:ARGS});
  for(const mesh of [false,true]){
    const ctx=await b.newContext({viewport:{width:1022,height:806},deviceScaleFactor:1});
    const page=await ctx.newPage(); const errs=[];
    page.on('pageerror',e=>errs.push(e.message.slice(0,140)));
    page.on('console',m=>{ if(m.type()==='error') errs.push('C:'+m.text().slice(0,140)); });
    await page.goto(URL,{waitUntil:'load',timeout:60000});
    await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
    await page.waitForFunction('window.__DR.Sprites.loaded || window.__DR.Sprites.err',null,{timeout:60000});
    if(mesh){ await page.evaluate(()=>document.querySelector('#visSeg button[data-v="mesh"]').click()); }
    await page.waitForTimeout(400);
    const r=await page.evaluate(()=>{
      const D=window.__DR,T=D.TUNING,P=D.Player,B=D.Bullets;
      D.UI.startGame('classic'); D.G.waveTime=99999; P.invuln=99999;
      const dt=1/120;
      D.Input.keys.left=D.Input.keys.right=D.Input.keys.up=D.Input.keys.down=false;
      D.Input.keys.right=true; P.x=6000; P.y=600; P.vx=T.shipMaxSpeed; P.dir=1; P.vy=0;
      for(let i=0;i<24;i++) D.step(dt);
      D.Sprites.update(1/60);
      const out={ spritesOn:D.Sprites.on, skin:!!P._spr, noseOff:+P.noseOff().toFixed(1),
        muzzle:Object.assign({},P.muzzle(),{dx:+(P.muzzle().x-P.x).toFixed(1)}), bulletOrder:B.mesh.renderOrder, rows:[] };
      D.Input.keys.fire=true; P.fireCd=0; D.step(dt); D.Input.keys.fire=false;
      const bl=B.pool.find(x=>x.alive);
      if(!bl) return Object.assign(out,{err:'no bullet'});
      out.bulletVx=+bl.vx.toFixed(0);
      for(let f=0;f<10;f++){
        D.Input.keys.right=true; D.step(dt); D.step(dt); D.Sprites.update(1/60);
        const i=B.pool.indexOf(bl); if(i<0||!B.mesh.count) break;
        const a=B.mesh.instanceMatrix.array, o=i*16;
        const nose=P.x+P.noseOff();
        out.rows.push({ f:f+1, gap:+((bl.x-bl.len*Math.cos(Math.atan2(bl.vy,bl.vx)))-nose).toFixed(1),
          head:+(bl.x-nose).toFixed(0), tailR:+(a[o+12]-a[o+0]).toFixed(1) });
      }
      return out;
    });
    const gaps=(r.rows||[]).map(q=>q.gap);
    console.log((mesh?'MESH ':'SPRITE ')+'skin='+r.skin+' spritesOn='+r.spritesOn+' noseOff='+r.noseOff+
      '  muzzleY='+(r.muzzle?r.muzzle.y:'-')+'  bulletVx='+r.bulletVx+
      '  minGap='+(gaps.length?Math.min(...gaps).toFixed(1):'n/a')+'  frames='+gaps.length);
    console.log('   gaps: '+gaps.join(', '));
    console.log('   errors: '+(errs.length?errs.join(' | '):'none'));
    await ctx.close();
  }
  await b.close();
})().catch(e=>{console.error('FATAL',e);process.exit(1);});

