const { chromium } = require('playwright-core');
const EXE = '/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
(async () => {
  const browser = await chromium.launch({ headless:true, executablePath:EXE,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required','--mute-audio'] });
  const page = await browser.newPage();
  const errs=[]; page.on('pageerror',e=>errs.push(e.message));
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load',timeout:60000});
  await page.waitForFunction(()=> window.__DR && window.__DR.ready, {timeout:30000});
  await page.evaluate(()=> window.__DR.Audio.unlock());
  await page.waitForTimeout(200);

  const r = await page.evaluate(async ()=>{
    const A = window.__DR.Audio, out={};
    const snap = ()=>({ V:A._V.length, grp:Object.keys(A._grp).reduce((m,k)=>{m[k]=A._grp[k].length;return m;},{}) });
    // synchronous burst: 400 lasers + 200 explosions + 200 hits in one task
    let peak=0;
    for(let i=0;i<400;i++){ A.laser((i%7)/3-1,'pulse'); if(A._V.length>peak) peak=A._V.length; }
    out.afterLasers = snap(); out.peakDuringLasers = peak;
    for(let i=0;i<200;i++){ A.explode((i%9)/4-1, 1+(i%3)); if(A._V.length>peak) peak=A._V.length; }
    out.afterBooms = snap(); out.peakOverall = peak;
    for(let i=0;i<200;i++){ A.hit(0); if(A._V.length>peak) peak=A._V.length; }
    out.peakFinal = peak;
    // spread burst over ~1s of frames (realistic worst case: every frame spams)
    let peak2=0;
    await new Promise(res=>{ let n=0; const id=setInterval(()=>{
      for(let k=0;k<6;k++) A.laser(0,'scatter');
      A.explode(0,2); A.hit(0); A.shieldHit(0);
      if(A._V.length>peak2) peak2=A._V.length;
      if(++n>60){ clearInterval(id); res(); } },16); });
    out.peakSpread = peak2;
    out.duringSpread = snap();
    await new Promise(r=>setTimeout(r,1200));
    out.settled = snap();
    // graph still healthy? play one sound and measure with an analyser
    const an = A.ctx.createAnalyser(); an.fftSize=2048;
    const oldDest = A.master; // tap
    A.master.connect(an);
    const buf = new Float32Array(an.fftSize);
    const rms = ()=>{ an.getFloatTimeDomainData(buf); let s=0; for(let i=0;i<buf.length;i++) s+=buf[i]*buf[i]; return Math.sqrt(s/buf.length); };
    await new Promise(r=>setTimeout(r,120));
    const idle = rms();
    A.bomb(0);
    let mx=0; for(let i=0;i<40;i++){ await new Promise(r=>setTimeout(r,16)); const v=rms(); if(v>mx) mx=v; }
    out.rms = { idle:+idle.toFixed(5), bombPeak:+mx.toFixed(5) };
    out.nodesAfter = A._V.length;
    return out;
  });
  console.log(JSON.stringify(r,null,1));
  console.log('pageerrors:', errs.length, errs.slice(0,3).join(' | '));
  await browser.close();
  process.exit(errs.length?1:0);
})().catch(e=>{console.error(e);process.exit(2);});
