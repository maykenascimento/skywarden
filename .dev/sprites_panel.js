const { chromium } = require('/tmp/pw/node_modules/playwright-core');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio'];
(async()=>{
  const b=await chromium.launch({args:ARGS, executablePath:process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell'});
  for(const vp of [{width:1280,height:720},{width:1280,height:600},{width:1024,height:768},{width:1440,height:900},{width:740,height:360},{width:667,height:375}]){
    const ctx=await b.newContext({viewport:vp, hasTouch:vp.width<800});
    const p=await ctx.newPage(); const errs=[];
    p.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
    await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
    await p.waitForFunction('window.__DR && window.__DR.ready',null,{timeout:90000});
    await p.evaluate(()=>window.__DR.UI.startGame('classic'));
    await p.waitForTimeout(500);
    await p.evaluate(()=>window.__DR.UI.pause(true));
    await p.waitForTimeout(250);
    await p.locator('[data-act="settings"]:visible').first().click();
    await p.waitForTimeout(250);
    const out=await p.evaluate(()=>{
      const ov=document.querySelector('#ovSettings'); const pan=ov.querySelector('.panel')||ov.firstElementChild;
      const row=[...ov.querySelectorAll('.setRow')].find(r=>r.textContent.includes('VISUALS'));
      const seg=row.querySelector('#visSeg');
      const btnInfo=[...seg.querySelectorAll('button')].map(x=>{const r=x.getBoundingClientRect();
        return String(x.textContent).trim()+' @'+r.x.toFixed(0)+','+r.y.toFixed(0)+' '+r.width.toFixed(0)+'x'+r.height.toFixed(0)+(x.classList.contains('on')?' ON':'');});
      const withRow={sh:pan.scrollHeight, ch:pan.clientHeight, rowH:+row.getBoundingClientRect().height.toFixed(1),
        rowW:+row.getBoundingClientRect().width.toFixed(1), btns:btnInfo,
        rowInside:+row.getBoundingClientRect().right.toFixed(1)<=(pan.getBoundingClientRect().right+0.5).toFixed(1)};
      row.style.display='none';
      const without={sh:pan.scrollHeight, ch:pan.clientHeight};
      row.style.display='';
      const cs=getComputedStyle(pan);
      return {withRow, without, overflowY:cs.overflowY, panelH:+pan.getBoundingClientRect().height.toFixed(1)};
    });
    console.log(vp.width+'x'+vp.height, JSON.stringify(out), 'errs:', errs.length?errs:'none');
    await ctx.close();
  }
  await b.close();
})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
