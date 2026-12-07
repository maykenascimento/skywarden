const { chromium } = require('/tmp/pw/node_modules/playwright');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const ok=(c,m)=>console.log((c?'  PASS ':'  FAIL ')+m);
const fit=(r,v)=>r.x>=-1&&r.y>=-1&&r.x+r.width<=v.w+1&&r.y+r.height<=v.h+1;
(async()=>{
  const b=await chromium.launch({args:ARGS});
  for(const vp of [{width:844,height:390},{width:667,height:375},{width:390,height:844,land:false}]){
    const mob={viewport:{width:vp.width,height:vp.height},isMobile:true,hasTouch:true,deviceScaleFactor:2};
    const ctx=await b.newContext(mob); const p=await ctx.newPage(); const errs=[];
    p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text());});
    console.log('\n=== menus @ '+vp.width+'x'+vp.height+(vp.land===false?' (portrait)':'')+' ===');
    await p.goto('http://localhost:8099/index.html'); await p.waitForFunction('window.__DR && window.__DR.ready'); await p.waitForTimeout(1800);
    const V={w:vp.width,h:vp.height};
    // seed scores then open the leaderboard
    await p.evaluate(()=>{ localStorage.setItem('skywarden.save.v1', JSON.stringify({settings:{quality:'high'},scores:[{name:'ACE',mode:'classic',wave:12,score:123456},{name:'NOVA',mode:'enhanced',wave:7,score:98000},{name:'ZED',mode:'classic',wave:3,score:1200}]})); });
    await p.reload(); await p.waitForFunction('window.__DR && window.__DR.ready'); await p.waitForTimeout(1200);
    await p.evaluate(()=>{ __DR.UI.hideAll(); __DR.UI.renderScores(); __DR.UI.show('ovScores'); });
    await p.waitForTimeout(400);
    const lb=await p.evaluate(()=>{const t=document.getElementById('scoreBody'),pn=t.closest('.panel');const pr=pn.getBoundingClientRect();const r={rows:t.querySelectorAll('tr').length,first:(t.querySelector('tr')||{}).textContent||'',panel:{w:Math.round(pr.width),h:Math.round(pr.height),x:Math.round(pr.x),y:Math.round(pr.y)},scroll:pn.scrollHeight>pn.clientHeight+2};return r;});
    ok(lb.rows>=3,'leaderboard renders '+lb.rows+' rows: '+lb.first.slice(0,28));
    ok(fit({x:lb.panel.x,y:lb.panel.y,width:lb.panel.w,height:lb.panel.h},V),'leaderboard panel on screen '+JSON.stringify(lb.panel)+' scrollable='+lb.scroll);
    // BACK button tappable
    const back=await p.evaluate(()=>{const e=document.querySelector('#ovScores [data-act="back"]');const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,w:Math.round(r.width),h:Math.round(r.height)};});
    await p.tap('#ovScores [data-act="back"]'); await p.waitForTimeout(250);
    ok(await p.evaluate('!document.getElementById("ovScores").classList.contains("on")'),'leaderboard BACK closes ('+back.w+'x'+back.h+')');
    // controls overlay
    await p.evaluate(()=>{__DR.UI.show('ovControls');}); await p.waitForTimeout(300);
    const co=await p.evaluate(()=>{const pn=document.querySelector('#ovControls .panel');const r=pn.getBoundingClientRect();const bs=[...document.querySelectorAll('#ovControls .btn')].map(e=>{const b=e.getBoundingClientRect();return Math.round(b.height);});return{w:Math.round(r.width),h:Math.round(r.height),y:Math.round(r.y),bot:Math.round(r.bottom),btnH:bs,scroll:pn.scrollHeight>pn.clientHeight+2};});
    ok(co.y>=-1&&co.bot<=V.h+1,'controls panel fits '+JSON.stringify(co));
    ok(Math.min(...co.btnH)>=44,'controls buttons >=44px '+JSON.stringify(co.btnH));
    await p.evaluate(()=>__DR.UI.hideAll());
    // pause menu + game over menu in a live run
    await p.evaluate(()=>{__DR.UI.startGame('classic');}); await p.waitForTimeout(1500);
    await p.evaluate(()=>__DR.UI.pause(true)); await p.waitForTimeout(300);
    const pm=await p.evaluate(()=>{const pn=document.querySelector('#ovPause .panel');const r=pn.getBoundingClientRect();return{w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.x),y:Math.round(r.y),btns:[...document.querySelectorAll('#ovPause .btn')].map(e=>{const b=e.getBoundingClientRect();return Math.round(b.height);})};});
    ok(fit({x:pm.x,y:pm.y,width:pm.w,height:pm.h},V),'pause panel on screen '+JSON.stringify(pm));
    ok(Math.min(...pm.btns)>=44,'pause buttons >=44px '+JSON.stringify(pm.btns));
    await p.tap('#ovPause [data-act="resume"]'); await p.waitForTimeout(300);
    ok(await p.evaluate('__DR.G.state')==='playing','tap RESUME resumes');
    // force a high-score game over so the callsign row appears
    await p.evaluate(()=>{ __DR.G.score=999999; __DR.G.hi=0; __DR.Game.gameOver(); });
    await p.waitForTimeout(1500);
    const ov=await p.evaluate(()=>{const pn=document.querySelector('#ovOver .panel');const r=pn.getBoundingClientRect();const ni=document.getElementById('nameInput');const nr=document.getElementById('nameRow');const niR=ni.getBoundingClientRect();return{y:Math.round(r.y),bot:Math.round(r.bottom),h:Math.round(r.height),nameShown:getComputedStyle(nr).display!=='none',inputH:Math.round(niR.height),focused:document.activeElement===ni,btns:[...document.querySelectorAll('#ovOver .btn')].map(e=>{const b=e.getBoundingClientRect();return Math.round(b.height);})};});
    ok(ov.y>=-1&&ov.bot<=V.h+1,'game over panel fits '+JSON.stringify(ov));
    ok(ov.nameShown&&ov.inputH>=44,'callsign input visible & >=44px (h='+ov.inputH+')');
    ok(!ov.focused,'soft keyboard not auto-popped on touch');
    ok(Math.min(...ov.btns)>=44,'game over buttons >=44px '+JSON.stringify(ov.btns));
    await p.evaluate(()=>{document.getElementById('nameInput').value='TESTER';});
    await p.tap('#ovOver [data-act="retry"]'); await p.waitForTimeout(800);
    ok(await p.evaluate('__DR.G.state')==='playing','tap RETRY restarts');
    const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('skywarden.save.v1')).scores.map(s=>s.name+':'+s.score).join(','));
    console.log('  INFO scores recorded: '+saved.slice(0,90));
    ok(errs.length===0,'zero page errors '+JSON.stringify(errs.slice(0,3)));
    await ctx.close();
  }
  await b.close();
})();
