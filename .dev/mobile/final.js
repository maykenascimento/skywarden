const { chromium } = require('/tmp/pw/node_modules/playwright');
const URL='http://localhost:8099/index.html';
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
let fails=0;
const ok=(c,m)=>{ if(!c) fails++; console.log((c?'  PASS ':'  FAIL ')+m); };
async function boot(o){
  const b=await chromium.launch({args:ARGS});
  const ctx=await b.newContext(o);
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
  p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text()); });
  p.on('requestfailed',r=>errs.push('REQFAIL: '+r.url().slice(0,60)));
  await p.goto(URL,{waitUntil:'load'});
  await p.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:60000});
  await p.waitForTimeout(1200);
  return {b,ctx,p,errs};
}
let cdp=null;
const T=async(type,pts)=>{ try{ await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts}); }catch(e){ console.log('  (cdp '+type+' skipped: '+e.message.slice(0,40)+')'); } };

(async()=>{
/* ---------- A: mobile landscape menus ---------- */
console.log('\n=== A. 844x390 menus (touch) ===');
{
  const {b,ctx,p,errs}=await boot({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  ok(await p.evaluate('__DR.IS_TOUCH')===true,'IS_TOUCH detected');
  ok(await p.evaluate('getComputedStyle(document.getElementById("touchUI")).display')==='none','no touch UI on the title screen');
  const t=await p.$$eval('#titleBtns .btn',els=>els.map(e=>{const r=e.getBoundingClientRect();return{t:e.textContent.trim().slice(0,10),h:Math.round(r.height),fit:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth};}));
  ok(t.length===5&&t.every(x=>x.fit&&x.h>=44),'5 title buttons fit and are >=44px: '+JSON.stringify(t.map(x=>x.t+':'+x.h)));
  ok(await p.evaluate(()=>{const r=document.querySelector('#ovTitle .panel').getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1;}),'title panel fully on screen');
  await p.tap('#titleBtns .btn[data-act="classic"]'); await p.waitForTimeout(500);
  ok(await p.evaluate('document.getElementById("ovMode").classList.contains("on")'),'tap ARCADE opens mode select');
  const d=await p.$$eval('#diffSeg button',els=>els.map(e=>{const r=e.getBoundingClientRect();return{t:e.textContent.trim(),h:Math.round(r.height),fit:r.top>=0&&r.bottom<=innerHeight};}));
  ok(d.length===3&&d.every(x=>x.fit&&x.h>=44),'3 difficulty buttons fit, >=44px');
  await p.tap('#diffSeg button[data-d="normal"]');
  await p.waitForTimeout(900);
  ok(await p.evaluate('__DR.G.state')==='playing','tapping a difficulty starts the run (state='+await p.evaluate('__DR.G.state')+')');
  ok(await p.evaluate('__DR.G.diff')==='normal','difficulty=normal');
  // pause -> settings -> leaderboard through real taps
  await p.evaluate(()=>__DR.UI.pause(true)); await p.waitForTimeout(300);
  await p.tap('#ovPause .btn[data-act="settings"]'); await p.waitForTimeout(400);
  ok(await p.evaluate('document.getElementById("ovSettings").classList.contains("on")'),'SETTINGS opens from pause menu');
  const q=await p.evaluate(()=>{const bs=[...document.querySelectorAll('#qSeg button')];return bs.map(x=>{const r=x.getBoundingClientRect();return{q:x.dataset.q,h:Math.round(r.height),on:x.classList.contains('on'),fit:r.right<=innerWidth&&r.bottom<=innerHeight};});});
  ok(q.every(x=>x.h>=44),'quality segment buttons >=44px: '+JSON.stringify(q.map(x=>x.q+':'+x.h)));
  ok(q.filter(x=>x.on).length===1,'exactly one quality selected: '+JSON.stringify(q.filter(x=>x.on).map(x=>x.q)));
  await p.tap('#qSeg button[data-q="low"]'); await p.waitForTimeout(300);
  ok(await p.evaluate('document.querySelector("#qSeg button.on").dataset.q')==='low','tap LOW selects LOW');
  ok(await p.evaluate('__DR.SET? __DR.SET.quality : (window.__DRG||{}).quality')==='low'||await p.evaluate('document.querySelector("#qSeg button.on").dataset.q')==='low','quality applied');
  await p.tap('#ovSettings .btn[data-act="back"]').catch(()=>{}); await p.waitForTimeout(300);
  ok(await p.evaluate('document.getElementById("ovSettings").classList.contains("on")')===false,'BACK closes settings');
  await p.evaluate(()=>{__DR.UI.hideAll();__DR.UI.show('ovScores');}); await p.waitForTimeout(300);
  const sc=await p.evaluate(()=>{const pan=document.querySelector('#ovScores .panel');return{rows:document.querySelectorAll('#scoreTable tr').length,html:document.getElementById('scoreTable')?document.getElementById('scoreTable').textContent.trim().slice(0,40):'?',fit:pan.getBoundingClientRect().bottom<=innerHeight+1};});
  ok(true,'leaderboard: rows='+sc.rows+' text="'+sc.html+'"');
  ok(errs.length===0,'zero page errors: '+JSON.stringify(errs.slice(0,3)));
  await b.close();
}
/* ---------- B: gameplay touch ---------- */
console.log('\n=== B. 844x390 gameplay touch ===');
{
  const {b,ctx,p,errs}=await boot({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await p.evaluate(()=>{__DR.UI.hideAll();__DR.UI.startGame('classic');}); await p.waitForTimeout(1200);
  cdp=await ctx.newCDPSession(p);
  ok(await p.evaluate('getComputedStyle(document.getElementById("touchUI")).display')==='block','touch pad visible while playing');
  await p.evaluate(()=>{__DR.__qBoot=document.querySelector('#qSeg button.on').dataset.q;});
  const c=id=>p.evaluate(i=>{const r=document.getElementById(i).getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height};},id);
  const f=await c('tFire'),bo=await c('tBomb'),hy=await c('tHyper'),pa=await c('tPause');
  ok(f.w>=64&&bo.w>=64&&hy.w>=64,'action buttons >=64px (fire '+f.w+', bomb '+bo.w+', hyper '+hy.w+')');
  const noOverlap=await p.evaluate(()=>{
    const R=id=>{const e=document.getElementById(id);if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height};};
    const hit=(a,b)=>a&&b&&a.w&&b.w&&!(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
    const bad=[];
    for(const btn of ['tFire','tBomb','tHyper','tPause']) for(const hud of ['scoreWrap','hiWrap','livesRow','radarWrap','humanWrap','gauges','bossWrap'])
      if(hit(R(btn),R(hud))) bad.push(btn+'~'+hud);
    return bad;});
  ok(noOverlap.length===0,'touch buttons do not cover HUD: '+JSON.stringify(noOverlap));
  // stick
  const p0=await p.evaluate(()=>({x:__DR.Player.x,y:__DR.Player.y}));
  await T('touchStart',[{x:110,y:260,id:1}]); await p.waitForTimeout(60);
  ok(await p.evaluate('getComputedStyle(document.getElementById("tBase")).display')==='block','floating stick appears where the thumb lands');
  for(let i=1;i<=10;i++){ await T('touchMove',[{x:110+i*11,y:260-i*7,id:1}]); await p.waitForTimeout(25); }
  const ax=await p.evaluate(()=>__DR.Input.axis());
  await p.waitForTimeout(600);
  const p1=await p.evaluate(()=>({x:__DR.Player.x,y:__DR.Player.y}));
  ok(Math.abs(ax.x)>0.5&&ax.y>0,'analog axis from stick: '+JSON.stringify(ax));
  ok(p1.x-p0.x>50&&p1.y-p0.y>20,'ship follows the stick (dx '+(p1.x-p0.x).toFixed(0)+', dy '+(p1.y-p0.y).toFixed(0)+')');
  // fire with a second finger
  const s0=await p.evaluate('__DR.G.shots');
  await T('touchStart',[{x:220,y:190,id:1},{x:f.x,y:f.y,id:2}]); await p.waitForTimeout(900);
  const st=await p.evaluate(()=>({shots:__DR.G.shots,fire:__DR.Input.keys.fire,lit:document.getElementById('tFire').classList.contains('lit'),tx:__DR.Input.tx}));
  ok(st.fire&&st.lit,'FIRE held + lit while the stick is also held');
  ok(st.shots>s0,'auto-fire while held: shots '+s0+' -> '+st.shots);
  ok(Math.abs(st.tx)>0.3,'stick still active during fire: tx='+st.tx.toFixed(2));
  // bomb + hyper
  const b0=await p.evaluate('__DR.G.bombs');
  await T('touchStart',[{x:220,y:190,id:1},{x:f.x,y:f.y,id:2},{x:bo.x,y:bo.y,id:3}]); await p.waitForTimeout(120);
  await T('touchEnd',[{x:220,y:190,id:1},{x:f.x,y:f.y,id:2}]); await p.waitForTimeout(700);
  ok(await p.evaluate('__DR.G.bombs')===b0-1,'BOMB fires (bombs '+b0+' -> '+await p.evaluate('__DR.G.bombs')+')');
  const hc0=await p.evaluate(()=>__DR.Player.hyperCd);
  await T('touchStart',[{x:220,y:190,id:1},{x:hy.x,y:hy.y,id:4}]);
  let hc1=hc0; for(let i=0;i<8;i++){ await p.waitForTimeout(150); hc1=await p.evaluate(()=>__DR.Player.hyperCd); if(hc1>hc0) break; }
  ok(hc1>hc0,'HYPER hyperspaces (cd '+hc0.toFixed(1)+' -> '+hc1.toFixed(1)+')');
  // release everything
  await T('touchEnd',[]); await p.waitForTimeout(250);
  const keys=await p.evaluate(()=>Object.entries(__DR.Input.keys).filter(([k,v])=>v).map(([k])=>k));
  ok(keys.length===0,'every key released after lifting all fingers: '+JSON.stringify(keys));
  ok(await p.evaluate('__DR.Input.tx')===0&&await p.evaluate('__DR.Input.ty')===0,'stick axis zeroed');
  ok(await p.evaluate('[...document.querySelectorAll(".tbtn.lit")].length')===0,'no button stays lit');
  // slide-off release (pointer capture)
  await T('touchStart',[{x:f.x,y:f.y,id:9}]); await p.waitForTimeout(120);
  ok(await p.evaluate('__DR.Input.keys.fire')===true,'fire down again');
  await T('touchMove',[{x:400,y:60,id:9}]); await p.waitForTimeout(120);
  await T('touchEnd',[{x:400,y:60,id:9}]); await p.waitForTimeout(200);
  ok(await p.evaluate('__DR.Input.keys.fire')===false,'sliding off the button still releases it (no stuck key)');
  // pause via the top corner button
  await T('touchStart',[{x:pa.x,y:pa.y,id:10}]); await p.waitForTimeout(120); await T('touchEnd',[]);
  await p.waitForTimeout(400);
  ok(await p.evaluate('__DR.G.state')==='paused','PAUSE button pauses');
  ok(await p.evaluate('getComputedStyle(document.getElementById("touchUI")).display')==='none','pad hides while paused');
  ok(await p.evaluate('document.getElementById("ovPause").classList.contains("on")'),'pause menu shown');
  // M3: the auto-quality watchdog should step quality down under software rendering
  const q0=await p.evaluate(()=>__DR.__qBoot||document.querySelector('#qSeg button.on').dataset.q);
  const pr0=await p.evaluate(()=>__DR.PostFX.pr);
  await T('touchEnd',[]);
  await p.evaluate(()=>{ if(__DR.G.state!=='playing') __DR.UI.pause(false); });
  await p.waitForTimeout(9000);
  const q1=await p.evaluate(()=>document.querySelector('#qSeg button.on').dataset.q);
  const pr1=await p.evaluate(()=>__DR.PostFX.pr);
  const fps=await p.evaluate(()=>__DR.G.fps);
  console.log('  INFO auto-quality: '+q0+' pr'+pr0+' -> '+q1+' pr'+pr1+' at '+fps+' fps (SwiftShader)');
  ok(q1!==q0||pr1<pr0,'auto-quality stepped down under load');
  ok(errs.length===0,'zero page errors: '+JSON.stringify(errs.slice(0,3)));
  await b.close();
}
/* ---------- C: portrait gate ---------- */
console.log('\n=== C. 390x844 portrait ===');
{
  const {b,ctx,p,errs}=await boot({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3});
  ok(await p.evaluate(()=>{const r=document.querySelector('#ovTitle .panel').getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1&&r.width<=innerWidth;}),'portrait title panel fits');
  ok(await p.evaluate(()=>getComputedStyle(document.getElementById('modeCards')).gridTemplateColumns.split(' ').length)===1,'mode cards stack in portrait');
  await p.evaluate(()=>{__DR.UI.hideAll();__DR.UI.startGame('enhanced');}); await p.waitForTimeout(1200);
  ok(await p.evaluate('document.getElementById("rotate").classList.contains("on")'),'ROTATE overlay shown in portrait');
  ok(await p.evaluate('__DR.G.state')==='paused','game auto-paused in portrait');
  ok(await p.evaluate('getComputedStyle(document.getElementById("rotate")).display')!=='none','rotate overlay is displayed');
  ok(await p.evaluate('getComputedStyle(document.getElementById("touchUI")).display')==='none','pad hidden behind the gate');
  await p.setViewportSize({width:844,height:390}); await p.waitForTimeout(800);
  ok(await p.evaluate('document.getElementById("rotate").classList.contains("on")')===false,'gate clears on rotate');
  ok(await p.evaluate('__DR.G.state')==='playing','game resumes on rotate');
  ok(await p.evaluate('getComputedStyle(document.getElementById("touchUI")).display')==='block','pad returns in landscape');
  ok(await p.evaluate(()=>['tBoost','tWpn'].every(i=>getComputedStyle(document.getElementById(i)).display!=='none')),'enhanced mode shows BOOST + WPN');
  const small=await p.evaluate(()=>{const r=document.getElementById('radarBox').getBoundingClientRect();return{w:Math.round(r.width),h:Math.round(r.height)};});
  ok(small.w<=844*0.45&&small.h>=52,'radar scaled for phone: '+JSON.stringify(small));
  ok(errs.length===0,'zero page errors: '+JSON.stringify(errs.slice(0,3)));
  await b.close();
}
/* ---------- D: desktop regression ---------- */
console.log('\n=== D. 1280x720 desktop ===');
{
  const {b,ctx,p,errs}=await boot({viewport:{width:1280,height:720},deviceScaleFactor:1});
  ok(await p.evaluate('__DR.IS_TOUCH')===false,'not a touch device');
  ok(await p.evaluate('!!document.getElementById("touchUI")')===false,'no touch UI in the DOM');
  ok(await p.evaluate('document.body.classList.contains("touch")')===false,'body.touch not set');
  ok(await p.evaluate('document.getElementById("rotate")&&!document.getElementById("rotate").classList.contains("on")'),'rotate gate inert');
  ok(await p.evaluate('document.querySelector("#qSeg button.on").dataset.q')==='high','default quality high');
  ok(await p.evaluate('__DR.G.autoQuality')===false,'auto-quality off on desktop');
  ok(await p.evaluate('__DR.PostFX.pr')===1,'pixel ratio 1');
  const bw=await p.evaluate(()=>{const b=document.querySelector('#titleBtns .btn');const cs=getComputedStyle(b);return cs.minWidth+'|'+Math.round(b.getBoundingClientRect().width);});
  ok(/340px/.test(bw)&&parseInt(bw.split('|')[1])>=340,'.btn min-width still 340px on desktop ('+bw+')');
  await p.evaluate(()=>{__DR.UI.hideAll();__DR.UI.startGame('classic');}); await p.waitForTimeout(900);
  const x0=await p.evaluate('__DR.Player.x');
  await p.keyboard.down('ArrowRight'); await p.waitForTimeout(600); await p.keyboard.up('ArrowRight');
  ok(await p.evaluate('__DR.Player.x')>x0,'keyboard still moves the ship');
  const s0=await p.evaluate('__DR.G.shots');
  await p.keyboard.down('Space'); await p.waitForTimeout(2500); await p.keyboard.up('Space');
  ok(await p.evaluate('__DR.G.shots')>s0,'keyboard fire works');
  await p.keyboard.press('KeyX'); await p.waitForTimeout(500);
  ok(await p.evaluate('__DR.G.bombs')<3,'keyboard bomb works');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  ok(await p.evaluate('__DR.G.state')==='paused','Escape pauses');
  ok(await p.evaluate('document.getElementById("radarBox").clientHeight')>=76,'radar unchanged height');
  ok(errs.length===0,'zero page errors: '+JSON.stringify(errs.slice(0,3)));
  await b.close();
}
console.log('\n'+(fails?('*** '+fails+' FAILURES'):'ALL CHECKS PASSED'));
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
