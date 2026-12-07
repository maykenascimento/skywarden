const {chromium,boot,play,ARGS}=require('./lib.js');
(async()=>{
  const b=await chromium.launch({args:ARGS});
  for(const which of ['desk','phone']){
    const vp = which==='desk'?{w:1280,h:720}:{w:740,h:360,touch:true,dsf:2};
    const {page,errs}=await boot(b,vp);
    await play(page,'classic');
    await page.waitForTimeout(25000);
    const r=await page.evaluate(()=>{const D=window.__DR;
      const bad=[]; const chk=(n,v)=>{ if(typeof v!=='number'||!isFinite(v)) bad.push(n+'='+v); };
      chk('camY',D.G.camY); chk('camX',D.G.camX); chk('camZ',D.CAM_Z); chk('py',D.Player.y); chk('px',D.Player.x);
      (D.EnemySys.list||[]).forEach((e,i)=>{chk('e'+i+'.x',e.x);chk('e'+i+'.y',e.y);});
      (D.Humanoid.list||[]).forEach((h,i)=>chk('h'+i+'.y',h.y));
      return {state:D.G.state,wave:D.G.wave,lives:D.G.lives,humans:(D.Humanoid.list||[]).length,
        enemies:(D.EnemySys.list||[]).length,score:D.G.score,quality:(window.SET&&SET.quality)||'?',
        camY:Math.round(D.G.camY),camZ:Math.round(D.CAM_Z),follow:D.CamFrame.follow,
        shipW:Math.round(55*D.ArtScale.ship*D.CamFrame.k),bad};});
    console.log(which,JSON.stringify(r),'errs',errs.length,errs.slice(0,3).join(' | '));
  }
  await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
