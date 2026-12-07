const {chromium}=require('/tmp/pw/node_modules/playwright-core');
const ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl',
  '--ignore-gpu-blocklist','--enable-features=Vulkan','--autoplay-policy=no-user-gesture-required','--mute-audio'];
(async()=>{
  const browser=await chromium.launch({args:ARGS,executablePath:'/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell'});
  const page=await browser.newPage();
  const errs=[];
  page.on('pageerror',e=>errs.push('PAGEERROR: '+e.message+'\n'+(e.stack||'').split('\n').slice(0,4).join('\n')));
  page.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE: '+m.text().slice(0,300));});
  await page.goto('http://localhost:8099/index.html',{waitUntil:'load',timeout:60000});
  await new Promise(r=>setTimeout(r,6000));
  const st=await page.evaluate(()=>({ready:!!(window.__DR&&window.__DR.ready), pix:!!(window.Pix), dr:!!window.__DR}));
  console.log('STATE',JSON.stringify(st));
  console.log('ERRS\n'+errs.slice(0,6).join('\n---\n'));
  await browser.close();
})();
