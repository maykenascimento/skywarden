const { chromium } = require('/tmp/pw/node_modules/playwright');
const fs = require('fs');
const ARGS = process.argv.slice(2);
const OUT = process.env.SHOT_DIR || '/workspace/.dev/shots';

(async () => {
  const browser = await chromium.launch({
    headless: true, ignoreDefaultArgs:false, dumpio:false,
    args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
           '--enable-webgl','--ignore-gpu-blocklist','--enable-features=Vulkan',
           '--autoplay-policy=no-user-gesture-required','--mute-audio']
  });
  const ctx = await browser.newContext({ viewport:{width:1280,height:720}, deviceScaleFactor:1 });
  const page = await ctx.newPage();
  const errs = [], logs = [];
  page.on('console', m => { const t=m.text(); logs.push(m.type()+': '+t); });
  page.on('pageerror', e => errs.push('PAGEERROR: '+e.message));
  page.on('requestfailed', r => errs.push('REQFAIL: '+r.url().slice(0,80)+' '+(r.failure()||{}).errorText));
  await page.goto('http://localhost:8099/index.html', { waitUntil:'load', timeout:60000 });
  await page.waitForTimeout(4000);
  // wait for the game to expose state
  let booted=false;
  try { booted = await page.waitForFunction(()=> window.__DR && window.__DR.ready, {timeout:20000}).then(()=>true).catch(()=>false); } catch(e){}
  const info = await page.evaluate(()=>({
    hasDR: !!window.__DR,
    keys: window.__DR? Object.keys(window.__DR).slice(0,40):[],
    errbox: (document.getElementById('errbox')||{}).textContent || '',
    errVisible: (document.getElementById('errbox')||{}).style ? document.getElementById('errbox').style.display : 'n/a',
    loadMsg: (document.getElementById('loadMsg')||{}).textContent||'',
    canvas: (()=>{const c=document.getElementById('gl'); return c? c.width+'x'+c.height : 'none';})()
  }));
  console.log('BOOTED='+booted);
  console.log('INFO='+JSON.stringify(info));
  console.log('ERRS('+errs.length+'):\n'+errs.slice(0,25).join('\n'));
  const wl = logs.filter(l=>!/^\s*$/.test(l));
  console.log('LOGS(last 15):\n'+wl.slice(-15).join('\n'));
  await page.screenshot({ path: OUT+'/boot.png' });
  await browser.close();
})().catch(e=>{ console.error('HARNESS FAIL', e); process.exit(1); });
