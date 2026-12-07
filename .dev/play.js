const { chromium } = require('/tmp/pw/node_modules/playwright');
const SHOT='/workspace/.dev/shots';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
const b=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--mute-audio']});
const ctx=await b.newContext({viewport:{width:1280,height:720}});
const p=await ctx.newPage();
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR: '+e.message));
p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE: '+m.text().slice(0,200)); });
await p.goto('http://localhost:8099/index.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:40000});
const S=async()=>await p.evaluate(()=>window.__DR.stats());
const shot=async n=>{await p.screenshot({path:SHOT+'/'+n+'.png'});};
const R={};
try{
 // --- 1. start classic game via real clicks
 await p.click('#titleBtns .btn[data-act="classic"]');
 await sleep(2500);
 R.afterStart=await S(); await shot('01_play_start');
 // --- 2. move around
 await p.keyboard.down('ArrowRight'); await sleep(700); await p.keyboard.up('ArrowRight');
 await p.keyboard.down('ArrowUp'); await sleep(400); await p.keyboard.up('ArrowUp');
 R.afterMove=await S();
 // --- 3. fire a lot
 for(let i=0;i<25;i++){ await p.keyboard.down('Space'); await sleep(60); await p.keyboard.up('Space'); await sleep(90); }
 R.afterFire=await S(); await shot('02_play_fire');
 // --- 4. let it run with AI-ish movement
 for(let i=0;i<12;i++){ await p.keyboard.down(i%2?'ArrowLeft':'ArrowRight'); await sleep(300); await p.keyboard.up(i%2?'ArrowLeft':'ArrowRight'); await p.keyboard.down('Space'); await sleep(80); await p.keyboard.up('Space'); await sleep(120);}
 R.afterPlay=await S(); await shot('03_play_mid');
 // --- 5. smart bomb
 await p.evaluate(()=>{window.__DR.G.bombs=Math.max(1,window.__DR.G.bombs);});
 await p.keyboard.press('KeyX'); await sleep(500); R.afterBomb=await S(); await shot('04_bomb');
 // --- 6. hyperspace
 await p.keyboard.press('KeyH'); await sleep(500); R.afterHype=await S();
 // --- 7. pause
 await p.keyboard.press('Escape'); await sleep(600); R.paused=await S(); await shot('05_pause');
 await p.keyboard.press('Escape'); await sleep(400);
 // --- 8. enhanced mode with boss
 await p.evaluate(()=>{window.__DR.UI.toTitle();});
 await sleep(600);
 await p.click('#titleBtns .btn[data-act="enhanced"]'); await sleep(2000);
 R.enhStart=await S(); await shot('06_enhanced');
 // --- 9. force boss
 await p.evaluate(()=>{ try{ window.__DR.Boss.spawn ? window.__DR.Boss.spawn() : null; }catch(e){} });
 await sleep(1500); R.boss=await S(); await shot('07_boss');
}catch(e){ R.ERROR=String(e).split('\n')[0]; }
R.errs=errs.slice(0,10);
for(const k in R){ const v=R[k];
  if(typeof v==='object'&&v&&!v.length){
    console.log(k.padEnd(11)+' st='+v.state+' w'+v.wave+'/'+v.waveState+' sc='+v.score+' lv='+v.lives
      +' en='+v.enemies+'['+Object.keys(v.byType||{}).map(t=>t+':'+v.byType[t]).join(',')+']'
      +' bu='+v.bullets+' mi='+v.mines+' pk='+v.pickups+' hu='+v.hums
      +' p=('+v.px+','+v.py+') cam='+v.camX+' resc='+v.rescued+' kill='+v.kills+' boss='+v.boss);
  } else console.log(k.padEnd(11)+JSON.stringify(v));
}
await b.close();})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
