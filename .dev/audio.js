const { chromium } = require('playwright-core');
const EXE = '/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';

(async () => {
  const browser = await chromium.launch({
    headless: true, executablePath: EXE,
    args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
           '--autoplay-policy=no-user-gesture-required','--no-sandbox']
  });
  const ctx = await browser.newContext({ viewport:{width:1280,height:720} });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if(m.type()==='error') errs.push('CONSOLE: '+m.text()); });
  page.on('pageerror', e => errs.push('PAGEERROR: '+e.message));
  await page.goto('http://localhost:8099/index.html', { waitUntil:'load', timeout:60000 });
  await page.waitForFunction(()=> window.__DR && window.__DR.ready, {timeout:30000});
  await page.waitForTimeout(1500);

  // --- boot state
  const boot = await page.evaluate(()=>({
    ready: !!window.__DR.ready,
    loadMsg: (document.getElementById('loadMsg')||{}).textContent||'',
    errbox: (document.getElementById('errbox')||{}).textContent||'',
    errVisible: (document.getElementById('errbox')||{}).style.display,
    state: window.__DR.G.state
  }));
  console.log('BOOT ' + JSON.stringify(boot));

  // --- tap an analyser onto the master so we can prove signal is generated
  await page.evaluate(()=>{
    const A = window.__DR.Audio;
    A.unlock();
    const an = A.ctx.createAnalyser(); an.fftSize = 2048;
    A.master.connect(an);
    window.__AN = an;
    window.__rms = ()=>{ const b=new Float32Array(an.fftSize); an.getFloatTimeDomainData(b);
      let s=0; for(let i=0;i<b.length;i++) s+=b[i]*b[i]; return Math.sqrt(s/b.length); };
    return { state:A.ctx.state, sr:A.ctx.sampleRate, hasNoise:!!A.noiseBuf, hasCrush:!!A.crushBuf, curve:A.curve?A.curve.length:0 };
  }).then(r=>console.log('CTX ' + JSON.stringify(r)));

  // --- every Audio method, once, must not throw
  const res = await page.evaluate(async ()=>{
    const A = window.__DR.Audio, out = [], sleep = ms=>new Promise(r=>setTimeout(r,ms));
    const calls = [
      ['unlock', []],
      ['laser', [0,'pulse']], ['laser', [-0.5,'scatter']], ['laser', [0.5,'rail']], ['laser', [0,'seeker']], ['laser', [0,undefined]],
      ['enemyShot', [-0.3]],
      ['explode', [0,0.5]], ['explode', [0.4,1]], ['explode', [-0.4,3]], ['explode', [0,undefined]],
      ['hit', [0.2]],
      ['shieldHit', [0]],
      ['abduction', [0.3]],
      ['rescue', [0.1]],
      ['land', [0]],
      ['bomb', [0]],
      ['hyperspace', []],
      ['mutate', [-0.2]],
      ['wave', []],
      ['upgrade', []],
      ['bossAlert', []],
      ['bossHit', [0.2]],
      ['planetDeath', []],
      ['death', []],
      ['overheat', []],
      ['ui', [true]], ['ui', [false]],
      ['pickup', [0.3]],
      ['engineStart', []],
      ['engineUpdate', [0.5, 300, 0.2, true]],
      ['engineUpdate', [1, 900, -0.4, true]],
      ['musicSet', [1, 3]],
      ['musicSet', [0]],
      ['musicSet', [0.4]],
      ['musicPlay', []],
      ['tick', []],
      ['setVolumes', []],
      ['toggleMute', []],
      ['toggleMute', []],
      ['engineStop', []],
      ['musicStop', []]
    ];
    for(const [m,args] of calls){
      try{ const r = A[m].apply(A,args); out.push(m+'('+args.map(a=>JSON.stringify(a)).join(',')+') ok'); }
      catch(e){ out.push('THREW '+m+'('+args.join(',')+'): '+e.message); }
      await sleep(40);
    }
    return out;
  });
  const threw = res.filter(s=>s.startsWith('THREW'));
  console.log('CALLS ' + res.length + ' attempted, ' + threw.length + ' threw');
  threw.forEach(t=>console.log('  ' + t));

  // --- signal proof: fire a loud sound and measure RMS
  const sig = await page.evaluate(async ()=>{
    const A = window.__DR.Audio, sleep = ms=>new Promise(r=>setTimeout(r,ms));
    A.musicPlay(); A.musicSet(1,4);
    await sleep(300);
    const idle = window.__rms();
    A.bomb(0);
    let peak = 0;
    for(let i=0;i<40;i++){ await sleep(25); peak = Math.max(peak, window.__rms()); }
    await sleep(1200);
    const after = window.__rms();
    return { idle:+idle.toFixed(5), bombPeak:+peak.toFixed(5), after:+after.toFixed(5), ctxState:A.ctx.state };
  });
  console.log('SIGNAL ' + JSON.stringify(sig));

  // --- voice limiter stress: 400 lasers + 200 explosions in ~2 s
  const stress = await page.evaluate(async ()=>{
    const A = window.__DR.Audio, sleep = ms=>new Promise(r=>setTimeout(r,ms));
    let maxV = 0, maxNodes = 0;
    const t0 = performance.now();
    for(let i=0;i<400;i++){
      A.laser(Math.sin(i)*0.8, ['pulse','scatter','rail','seeker'][i%4]);
      if(i%3===0) A.explode(Math.sin(i)*0.5, 1+((i%3)));
      if(i%5===0) A.hit(0.2);
      if(i%7===0) A.enemyShot(-0.3);
      if(i%20===0){ A.engineUpdate(0.8, 400, 0, true); A.tick(); }
      maxV = Math.max(maxV, A._V.length);
      let n=0; for(const v of A._V) n+=v.nodes.length; maxNodes=Math.max(maxNodes,n);
      if(i%25===0) await sleep(8);
    }
    const during = { ms:Math.round(performance.now()-t0), maxVoices:maxV, maxNodes:maxNodes, liveVoices:A._V.length };
    await sleep(2500);
    return { during:during, afterVoices:A._V.length, afterNodes:A._V.reduce((a,v)=>a+v.nodes.length,0) };
  });
  console.log('STRESS ' + JSON.stringify(stress));

  // --- live run: real gameplay for a few seconds, watching for errors
  await page.evaluate(async ()=>{
    const D = window.__DR;
    D.UI.startGame('enhanced');
  });
  await page.waitForTimeout(1000);
  await page.evaluate(()=>{
    const D = window.__DR;
    D.G.lives = 9;
    window.__holdFire = setInterval(()=>{ D.Input.keys[' ']=true; D.Input.pressed[' ']=true; }, 16);
  });
  await page.waitForTimeout(6000);
  const run = await page.evaluate(()=>{
    clearInterval(window.__holdFire);
    const D=window.__DR;
    return { stats:D.stats(), voices:D.Audio._V.length, ctx:D.Audio.ctx.state };
  });
  console.log('RUN ' + JSON.stringify(run));

  // --- pause/resume/mute paths
  await page.evaluate(()=>{ const D=window.__DR; D.UI.pause(true); D.UI.pause(false); D.Audio.toggleMute(); D.Audio.toggleMute(); D.UI.toTitle(); });
  await page.waitForTimeout(1500);
  const fin = await page.evaluate(()=>{ const A=window.__DR.Audio; return { state:window.__DR.G.state, voices:A._V.length, engineOn:A.engineOn, engineGain:A.engine?+A.engine.g.gain.value.toFixed(4):-1, music:!!A._sched }; });
  console.log('FINAL ' + JSON.stringify(fin));
  console.log('ERRORS(' + errs.length + '):');
  errs.slice(0,20).forEach(e=>console.log('  '+e));
  await browser.close();
  process.exit(threw.length || errs.length ? 1 : 0);
})().catch(e=>{ console.error('HARNESS FAIL', e); process.exit(2); });
