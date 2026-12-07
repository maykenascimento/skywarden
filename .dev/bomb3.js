const { chromium } = require('/tmp/pw/node_modules/playwright');
const fs=require('fs'); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const out=[]; const say=(k,v)=>out.push(k+' '+JSON.stringify(v));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:720}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
await p.evaluate(()=>document.querySelector('#titleBtns .btn[data-act="classic"]').click()); await sleep(2000);
say('state',await p.evaluate(()=>({st:window.__DR.G.state,ov:document.querySelector('.ov.on')?document.querySelector('.ov.on').id:null,
  keymapX:window.__DR.KEYMAP?window.__DR.KEYMAP.KeyX:'no-KEYMAP-exposed',bombs:window.__DR.G.bombs,alive:window.__DR.Player.alive})));
// force pressed.bomb directly
await p.evaluate(()=>{window.__DR.G.bombs=5; window.__DR.Input.pressed.bomb=true;});
await sleep(1800);
say('forced',await p.evaluate(()=>({bombs:window.__DR.G.bombs,pressedB:!!window.__DR.Input.pressed.bomb})));
// real key with frames in between
await p.evaluate(()=>{window.__DR.G.bombs=5;});
await p.keyboard.down('KeyX'); await sleep(400); await p.keyboard.up('KeyX'); await sleep(1800);
say('keydown',await p.evaluate(()=>({bombs:window.__DR.G.bombs})));
say('errs',[...new Set(errs)].slice(0,4));
fs.writeFileSync('/workspace/.dev/bomb3.txt',out.join('\n'));
await b.close();})().catch(e=>fs.writeFileSync('/workspace/.dev/bomb3.txt','FAIL '+String(e).split('\n')[0]));
