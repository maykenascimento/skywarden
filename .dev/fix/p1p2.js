/* P1 (mode-panel LAUNCH/BACK buttons) + P2 (radar caption) geometry probe.
   LD_LIBRARY_PATH=/workspace/.dev/libs:/freehand-home/clibs/usr/lib/aarch64-linux-gnu \
   FONTCONFIG_PATH=/workspace/.dev/fonts FONTCONFIG_FILE=/workspace/.dev/fonts/fonts.conf \
   node p1p2.js <tag> [dsf]                                                      */
const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const fs=require('fs');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl',
  '--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
const EXE='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const URL=process.env.URL||'http://localhost:8099/index.html';
const TAG=process.argv[2]||'run';
const DSF=+(process.argv[3]||2);
const VPS=[{n:'740x360',w:740,h:360,touch:true},
           {n:'844x390',w:844,h:390,touch:true},
           {n:'667x375',w:667,h:375,touch:true},
           {n:'1280x720',w:1280,h:720,touch:false}];

(async()=>{
  const b=await chromium.launch({args:ARGS,executablePath:EXE});
  const out={};
  for(const vp of VPS){
    const ctx=await b.newContext({viewport:{width:vp.w,height:vp.h},isMobile:vp.touch,hasTouch:vp.touch,deviceScaleFactor:DSF});
    const page=await ctx.newPage();
    const errs=[];
    page.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
    page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text().slice(0,140));});
    page.on('requestfailed',r=>errs.push('REQFAIL: '+r.url().slice(0,50)));
    await page.goto(URL,{waitUntil:'load',timeout:60000});
    await page.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
    await page.waitForTimeout(1200);
    const rec={touch:vp.touch};

    /* ---------- P1: mode panel ---------- */
    await page.click("[data-act=\"classic\"]"); await page.waitForTimeout(1600);
    rec.mode=await page.evaluate(()=>{
      const p=document.querySelector('#ovMode .panel');
      const pr=p.getBoundingClientRect();
      const btns=[...p.querySelectorAll('.menuBtns .btn')];
      const inside=(r,q)=> r.left>=q.left-0.5 && r.right<=q.right+0.5 && r.top>=q.top-0.5 && r.bottom<=q.bottom+0.5;
      return {
        panel:{l:+pr.left.toFixed(1),t:+pr.top.toFixed(1),r:+pr.right.toFixed(1),b:+pr.bottom.toFixed(1),
               w:+pr.width.toFixed(1),h:+pr.height.toFixed(1)},
        innerW:+(p.clientWidth - parseFloat(getComputedStyle(p).paddingLeft) - parseFloat(getComputedStyle(p).paddingRight)).toFixed(1),
        ovX:p.scrollWidth-p.clientWidth, ovY:p.scrollHeight-p.clientHeight,
        scrollbarH:p.offsetHeight-p.clientHeight,          // borders + horizontal scrollbar
        btns:btns.map(el=>{const r=el.getBoundingClientRect();
          return {txt:el.textContent.trim(), l:+r.left.toFixed(1),t:+r.top.toFixed(1),r:+r.right.toFixed(1),
                  b:+r.bottom.toFixed(1), w:+r.width.toFixed(1), h:+r.height.toFixed(1),
                  inside:inside(r,pr)};}),
        allInside: btns.every(el=>inside(el.getBoundingClientRect(),pr)),
        panelOnScreen: pr.left>=0 && pr.right<=innerWidth && pr.top>=0 && pr.bottom<=innerHeight
      };
    });
    fs.writeFileSync('.dev/fixshots/'+TAG+'_mode_'+vp.n+'.png', await page.screenshot());

    /* ---------- run + HUD ---------- */
    await page.evaluate(()=>{ window.__DR.UI.startGame('classic'); });
    await page.waitForTimeout(1200);
    const probe=()=>{
      const g=id=>document.getElementById(id);
      const rect=el=>{ if(!el) return null; const r=el.getBoundingClientRect();
        return {x:+r.x.toFixed(1),y:+r.y.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1),
                l:+r.left.toFixed(1),t:+r.top.toFixed(1),r:+r.right.toFixed(1),b:+r.bottom.toFixed(1)}; };
      const inter=(a,c)=>{ if(!a||!c) return false;
        return (Math.min(a.r,c.r)-Math.max(a.l,c.l))>0.5 && (Math.min(a.b,c.b)-Math.max(a.t,c.t))>0.5; };
      const inside=(a,c)=> a&&c && a.l>=c.l-0.5 && a.r<=c.r+0.5 && a.t>=c.t-0.5 && a.b<=c.b+0.5;
      const wrap=rect(g('radarWrap')), box=rect(g('radarBox')), lbl=rect(g('radarLbl'));
      const spans=[...g('radarLbl').children]
        .filter(s=>getComputedStyle(s).display!=='none')
        .map(s=>({txt:s.textContent, rect:rect(s), fs:getComputedStyle(s).fontSize}));
      const hum=rect(g('humanWrap')), wave=rect(g('waveVal')), hudC=rect(g('hudCenter'));
      return {
        radarWrap:wrap, radarBox:box, radarLbl:lbl,
        lblText:[...g('radarLbl').children].filter(s=>getComputedStyle(s).display!=='none')
                 .map(s=>s.textContent),
        fs:getComputedStyle(g('radarLbl')).fontSize,
        spans,
        spansIntersect: inter(spans[0].rect,spans[1].rect),
        spansInsideWrap: spans.every(s=>inside(s.rect,wrap)),
        lblInsideWrap: inside(lbl,wrap),
        lblOneLine: lbl.h<=16 && spans.every(s=>s.rect.h<=16),
        human:hum, wave:wave, hudCenter:hudC,
        lblOverHuman: inter(lbl,hum), lblOverWave: inter(lbl,wave), lblOverHudCenter: inter(lbl,hudC),
        span0OverHuman: inter(spans[0].rect,hum), span1OverHuman: inter(spans[1].rect,hum),
        span0OverWave: inter(spans[0].rect,wave), span1OverWave: inter(spans[1].rect,wave),
        state:window.__DR.G.state
      };
    };
    rec.hud=await page.evaluate(probe);
    fs.writeFileSync('.dev/fixshots/'+TAG+'_play_'+vp.n+'.png', await page.screenshot());
    /* stress: the longest status the radar can print */
    await page.evaluate(()=>{ document.getElementById('radarStat').textContent='ORBITAL · NO SURFACE'; });
    await page.waitForTimeout(150);
    rec.hudLong=await page.evaluate(probe);
    rec.errors=errs.slice(); rec.errCount=errs.length;
    out[vp.n]=rec;
    await ctx.close();
  }
  await b.close();
  console.log(JSON.stringify(out,null,1));
})().catch(e=>{console.error('FAIL',e);process.exit(1);});
