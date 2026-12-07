const { chromium } = require('/tmp/pw/node_modules/playwright-core');
const EXEC='/freehand-home/.cache/ms-playwright/chromium_headless_shell-1148/chrome-linux/headless_shell';
const SECS = +(process.argv[2]||120);
(async()=>{
 const b=await chromium.launch({executablePath:EXEC,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 const p=await b.newPage({viewport:{width:1280,height:720}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://127.0.0.1:8099/index.html',{waitUntil:'load'});
 await p.waitForFunction(()=>window.__DR&&window.__DR.ready,{timeout:60000});
 const out=await p.evaluate((SECS)=>{
  const D=window.__DR,G=D.G;
  let t=0,nTaken=0,nAbd=0,nLostAbd=0,nLostOther=0,firstAbd=-1,maxGrab=0,maxCarry=0,mi=0;
  const oa=D.UI.alert.bind(D.UI);
  D.UI.alert=(txt,k,d)=>{ if(txt==='COLONIST TAKEN'){nTaken++; if(firstAbd<0)firstAbd=t;} return oa(txt,k,d); };
  const wrap=h=>{ if(!h||h.__b13) return; h.__b13=1;
    const a=h.abducted; h.abducted=function(e){nAbd++; return a.call(this,e);};
    const l=h.lost; h.lost=function(){ if(this.capturedBy)nLostAbd++; else nLostOther++; return l.call(this); }; };
  D.Game.start('classic','normal'); G.state='playing';
  D.Game.beginWave=function(){}; G.waveState='active';
  const P=D.Player, dt=1/60, steps=Math.round(SECS/dt);
  const marks=[0,15,30,60,90,120].filter(m=>m<=SECS+1e-6);
  const samples={}; const alive=()=>D.Humanoid.count();
  samples[0]=alive(); D.Game.humans.forEach(wrap);
  for(let i=0;i<steps;i++){
    t+=dt; P.invuln=1e9; P.dead=false; if(D.Input.clear)D.Input.clear();
    D.step(dt);
    let grab=0,carry=0;
    for(const e of D.Game.enemies){ if(!e.alive||e.type!=='lander') continue;
      if(e.state==='grab')grab++; if(e.carry&&e.carry.alive)carry++; }
    if(grab>maxGrab)maxGrab=grab; if(carry>maxCarry)maxCarry=carry;
    while(mi<marks.length && t>=marks[mi]-1e-9){ samples[marks[mi]]=alive(); mi++; if(mi%1===0)D.Game.humans.forEach(wrap); }
  }
  D.Game.humans.forEach(wrap);
  return {samples,nTaken,nAbd,nLostAbd,nLostOther,firstAbd:+firstAbd.toFixed(1),maxGrab,maxCarry,
          wave:G.wave,humTotal:D.Game.humTotal,state:G.state,perMin:+(nTaken/(SECS/60)).toFixed(1)};
 },SECS);
 console.log(JSON.stringify(out));
 console.log('errs',JSON.stringify([...new Set(errs)].slice(0,3)));
 await b.close();
})().catch(e=>console.log('FAIL',String(e).split('\n')[0]));
