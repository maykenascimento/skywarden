/* B12 checks: L1 laser/nose, L3 audio unlock, L4 ship speed.
   The sim is stepped by hand (SwiftShader is slow) - no rAF waiting. */
const { chromium } = require('/tmp/pw/node_modules/playwright-core');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl',
  '--ignore-gpu-blocklist','--enable-features=Vulkan','--mute-audio'];
const URL='http://localhost:8099/index.html';
const out=[]; const say=(...a)=>{ const s=a.join(' '); out.push(s); console.log(s); };

async function boot(browser,vp,extra){
  const ctx=await browser.newContext(Object.assign({viewport:{width:vp.w,height:vp.h},
    isMobile:!!vp.touch, hasTouch:!!vp.touch, deviceScaleFactor:1},extra||{}));
  const page=await ctx.newPage();
  const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERROR: '+e.message.slice(0,160)));
  page.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text().slice(0,160)); });
  await page.goto(URL,{waitUntil:'load',timeout:60000});
  await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
  await page.waitForFunction('window.__DR.Sprites.loaded || window.__DR.Sprites.err',null,{timeout:60000});
  await page.waitForTimeout(600);
  return {ctx,page,errs};
}
const EV=(page,fn,arg)=>page.evaluate(fn,arg);

/* fire while flying at full speed and measure the drawn tail for 10 frames */
const L1=(dir)=>{
  const D=window.__DR, T=D.TUNING, P=D.Player, B=D.Bullets;
  D.UI.startGame('classic'); D.G.waveTime=99999; P.invuln=99999;
  const dt=1/120, cap=T.shipMaxSpeed;
  D.Input.keys.left=D.Input.keys.right=D.Input.keys.up=D.Input.keys.down=D.Input.keys.fire=false;
  P.x=6000; P.y=600; P.vx=dir*cap; P.dir=dir; P.vy=0;
  if(dir>0) D.Input.keys.right=true; else D.Input.keys.left=true;
  for(let i=0;i<24;i++) D.step(dt);             // reach full speed and hold it
  D.Sprites.update(1/60);                        // the skin follows the sim before we measure
  const finite=Number.isFinite(P.vx)&&Number.isFinite(P.x);
  const sk=P._sprSkin(), noseOff=P.noseOff();
  const info={ finite, dir, spritesOn:D.Sprites.on, row:sk?sk.row:null,
    ink:sk?sk.info.boxes[sk.row]:null, k:sk?+sk.k.toFixed(3):null,
    ox:sk?sk.info.ox:null, oy:sk?sk.info.oy:null, ch:sk?sk.info.ch:null,
    meshNose:+P._noseMesh().toFixed(1), noseOff:+noseOff.toFixed(1),
    sprOrder:P._spr?P._spr.mesh.renderOrder:null, bulletOrder:B.mesh.renderOrder };
  B.clearAll();
  D.Input.keys.fire=true; P.fireCd=0; D.step(dt); D.Input.keys.fire=false;
  const b=B.pool.find(b=>b.alive);
  if(!b) return Object.assign(info,{err:'no bullet'});
  info.muzzle=Object.assign({},P.muzzle()); info.bulletVx=+b.vx.toFixed(0); info.shipVx=+P.vx.toFixed(0);
  info.rows=[];
  for(let f=0;f<10;f++){
    if(dir>0) D.Input.keys.right=true; else D.Input.keys.left=true;
    D.step(dt); D.step(dt); D.Sprites.update(1/60);   // one rendered frame
    const i=B.pool.indexOf(b), a=B.mesh.instanceMatrix.array, o=i*16;
    if(i<0||!B.mesh.count){ info.breakAt=f+1; info.brk={i,count:B.mesh.count,alive:b.alive,life:+(b.life||0).toFixed(2),state:D.G.state}; break; }
    const tailR=a[o+12]-a[o+0];                      // rendered tail x (camera space)
    const spr=P._spr&&P._spr.mesh;
    const noseR=(spr&&spr.visible)?spr.position.x+P.dir*noseOff:null;
    const ang=Math.atan2(b.vy,b.vx);
    const kpx=(window.innerHeight*0.5)/(D.CAM_Z*Math.tan(46*Math.PI/360));
    info.rows.push({ f:f+1, lenPx:+(b.len*kpx).toFixed(0),
      gapW:+((b.x-b.len*Math.cos(ang))-(P.x+P.dir*noseOff)).toFixed(1),
      gapR:(noseR==null?null:+(tailR-noseR).toFixed(1)), row:P._spr?P._spr.row:null,
      head:+(b.x-(P.x+P.dir*noseOff)).toFixed(0) });
  }
  return info;
};

(async()=>{
  const browser=await chromium.launch({args:ARGS});

  /* ---------------- L4: ship speed ---------------- */
  {
    const {ctx,page,errs}=await boot(browser,{w:1022,h:806});
    const r=await EV(page,()=>{
      const D=window.__DR, T=D.TUNING, P=D.Player;
      D.UI.startGame('classic'); D.G.waveTime=99999; P.invuln=99999;
      const dt=1/120, dSpd=D.G.diffCfg.spd;
      const cap=T.shipMaxSpeed*(1+T.shipDiffSpd*(dSpd-1));
      const res={cap,dSpd};
      const clr=()=>{ D.Input.keys.left=D.Input.keys.right=D.Input.keys.up=D.Input.keys.down=D.Input.keys.fire=D.Input.keys.boost=false; };
      const step=n=>{ for(let i=0;i<n;i++) D.step(dt); };
      P.x=6000; P.y=600; P.vx=0; P.vy=0; P.dir=1; clr(); step(2);
      D.Input.keys.right=true;
      let t=0,t90=0,t100=0;
      while(t<2){ D.step(dt); t+=dt;
        if(!t90&&Math.abs(P.vx)>=cap*0.9) t90=t;
        if(!t100&&Math.abs(P.vx)>=cap*0.999){ t100=t; break; } }
      res.t90=+t90.toFixed(3); res.t100=+t100.toFixed(3); res.vTop=+P.vx.toFixed(1);
      D.G.mode='enhanced'; P.boost=100; D.Input.keys.boost=true; step(40);
      res.vBoost=+P.vx.toFixed(1); D.Input.keys.boost=false; D.G.mode='classic'; clr();
      const cd0=P.x; let ct=0,cd=0;
      while(ct<3){ D.step(dt); ct+=dt; cd+=Math.abs(P.vx)*dt; if(Math.abs(P.vx)<cap*0.05) break; }
      res.coastT=+ct.toFixed(2); res.coastU=+cd.toFixed(0);
      P.vx=cap; D.Input.keys.left=true; let rt=0;
      while(rt<2){ D.step(dt); rt+=dt; if(P.vx<=-cap*0.9) break; }
      res.revT=+rt.toFixed(3); res.revV=+P.vx.toFixed(0);
      clr(); P.vx=0; step(4); D.Input.keys.up=true; step(24);
      res.vVert=+P.vy.toFixed(1); clr();
      return res;
    });
    say('L4  top speed cap='+r.cap+' u/s (diff spd '+r.dSpd+')   measured '+r.vTop);
    say('L4  0->90% '+r.t90+' s    0->100% '+r.t100+' s    boosted '+r.vBoost+' u/s (x'+(r.vBoost/r.cap).toFixed(2)+')');
    say('L4  coast to <5%: '+r.coastT+' s / '+r.coastU+' u     full-speed reverse to -90%: '+r.revT+' s');
    say('L4  vertical rate '+r.vVert+' u/s (TUNING.shipVertSpeed '+r.cap/1+'->'+(r.vVert).toFixed(0)+')');
    say('L4  errors: '+(errs.length?errs.join(' | '):'none'));
    await ctx.close();
  }

  /* ---------------- L1: laser vs the nose, both directions ---------------- */
  for(const dir of [1,-1]){
    const {ctx,page,errs}=await boot(browser,{w:1022,h:806});
    const r=await EV(page,L1,dir);
    say('');
    say('L1  dir='+dir+'  sprites on='+r.spritesOn+'  cell row='+r.row+'  ink='+JSON.stringify(r.ink)+
        '  origin='+r.ox+','+r.oy+'  cell h='+r.ch+'  k='+r.k);
    say('L1  noseOff='+r.noseOff+' u (mesh hull '+r.meshNose+')   muzzle='+JSON.stringify(r.muzzle));
    say('L1  renderOrder  bullets='+r.bulletOrder+'  ship sprite='+r.sprOrder+
        '   bullet vx='+r.bulletVx+'  ship vx='+r.shipVx+'  finite='+r.finite);
    for(const q of r.rows) say('      frame '+String(q.f).padStart(2)+
        '  streak '+String(q.lenPx).padStart(3)+'px  head +'+String(q.head).padStart(4)+
        'u   tail-nose '+String(q.gapW).padStart(7)+'u  (drawn '+String(q.gapR).padStart(7)+'u, row '+q.row+')');
    if(r.rows&&r.rows.length){
      const g=Math.min(...r.rows.map(q=>q.gapW)), gr=Math.min(...r.rows.map(q=>q.gapR==null?1e9:q.gapR));
      say('L1  verdict dir='+dir+':  min(tail-nose) world '+g.toFixed(1)+' u, drawn '+gr.toFixed(1)+
          ' u  '+(g>=-0.5&&gr>=-0.5?'PASS':'FAIL'));
    } else say('L1  verdict dir='+dir+': '+JSON.stringify(r));
    say('L1  errors: '+(errs.length?errs.join(' | '):'none'));
    await ctx.close();
  }

  /* ---------------- L3: audio on a mobile UA ---------------- */
  {
    const UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari/604.1';
    const {ctx,page,errs}=await boot(browser,{w:390,h:844,touch:true},{userAgent:UA});
    const pre=await EV(page,()=>{ const A=window.__DR.Audio;
      return { hasAC:!!(window.AudioContext||window.webkitAudioContext), state:A.ctx?A.ctx.state:'none',
        bound:!!A._bound, waked:!!A._waked }; });
    say('');
    say('L3  iPhone UA  AudioContext='+pre.hasAC+'  state before any gesture='+pre.state+
        '  gesture listeners='+pre.bound+'  wake listeners='+pre.waked);
    await page.touchscreen.tap(195,600);
    await page.waitForTimeout(500);
    const t1=await EV(page,()=>{ const A=window.__DR.Audio;
      return { state:A.ctx?A.ctx.state:'none', ready:A.ready, running:A.running(), aud:!!A._aud,
        src:A._aud?(A._aud.src||'').slice(0,26):null, paused:A._aud?A._aud.paused:null,
        sess:(navigator.audioSession?navigator.audioSession.type:'n/a'), listening:A._bound }; });
    say('L3  after touchend:  ctx.state='+t1.state+' ready='+t1.ready+' running='+t1.running+
        '  <audio>='+t1.aud+' ('+t1.src+', paused='+t1.paused+')  audioSession='+t1.sess+'  still listening='+t1.listening);
    const p=await EV(page,()=>{ const D=window.__DR;
      if(D.Audio._aud) D.Audio._aud.pause();               // simulate a locked run start
      if(D.Audio.ctx&&D.Audio.ctx.suspend) D.Audio.ctx.suspend();
      D.UI.startGame('classic');
      const el=document.getElementById('sndPrompt');
      return { state:D.Audio.ctx?D.Audio.ctx.state:'none', chip:el?el.style.opacity:'missing',
        text:el?el.textContent:null, listening:D.Audio._bound }; });
    say('L3  run start while locked: ctx='+p.state+'  chip opacity='+p.chip+' "'+p.text+'"  listeners kept='+p.listening);
    await page.touchscreen.tap(195,700);
    await page.waitForTimeout(600);
    const t2=await EV(page,()=>{ const A=window.__DR.Audio, el=document.getElementById('sndPrompt');
      return { state:A.ctx?A.ctx.state:'none', running:A.running(), chip:el?el.style.opacity:'missing', listening:A._bound }; });
    say('L3  after tap:       ctx.state='+t2.state+' running='+t2.running+'  chip='+t2.chip+'  still listening='+t2.listening);
    await EV(page,()=>{ const A=window.__DR.Audio; if(A.ctx&&A.ctx.suspend) A.ctx.suspend(); });
    await page.keyboard.press('KeyM');
    await page.waitForTimeout(400);
    const k=await EV(page,()=>{ const A=window.__DR.Audio; return { state:A.ctx?A.ctx.state:'none', muted:A.muted }; });
    say('L3  suspended -> keydown: ctx.state='+k.state+'  (M also toggled mute='+k.muted+')');
    const m=await EV(page,()=>{ const A=window.__DR.Audio; if(A.muted) A.toggleMute();
      return { state:A.ctx.state, music:A.ready?1:0 }; });
    say('L3  unmuted -> ctx.state='+m.state);
    say('L3  errors: '+(errs.length?errs.join(' | '):'none'));
    await ctx.close();
  }
  await browser.close();
  require('fs').writeFileSync('/workspace/.dev/fix/b12.log',out.join('\n')+'\n');
})().catch(e=>{ console.error('FATAL',e); process.exit(1); });
