const { chromium } = require('/tmp/pw/node_modules/playwright');
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:30000});
const r=await p.evaluate(()=>{
  const btn=document.querySelector('#titleBtns .btn');
  const logo=document.querySelector('.logo');
  const cs=getComputedStyle(btn);
  return {btnText:btn.textContent.slice(0,30), rect:btn.getBoundingClientRect().toJSON(),
    fs:cs.fontSize, color:cs.color, ff:cs.fontFamily.slice(0,40),
    logoTxt:(logo.textContent||'').slice(0,20), logoRect:logo.getBoundingClientRect().toJSON(),
    fontsReady:document.fonts.status, ovOn:document.querySelector('.ov.on')?.id};
});
console.log(JSON.stringify(r,null,1));
await b.close();})().catch(e=>{console.log('FAIL',String(e).split('\n')[0])});
